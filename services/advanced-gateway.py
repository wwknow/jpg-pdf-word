"""Isolated conversion worker. Run without network, as unprivileged user."""
import os,sys,subprocess,tempfile,zipfile,re,io,signal,socketserver,struct,time,contextvars
from pathlib import Path,PurePosixPath
from http.server import BaseHTTPRequestHandler
from lxml import etree
MAX=20*1024*1024
OUT=80*1024*1024
FORMATS={'epub-to-pdf':{'epub'},'fb2-to-pdf':{'fb2'},'mobi-to-pdf':{'mobi'},'xps-to-pdf':{'xps','oxps'},'heic-to-pdf':{'heic','heif'},'font-to-outline':{'pdf'},'pdf-to-svg':{'pdf'},'email-to-pdf':{'eml','msg'}}
DEADLINE=contextvars.ContextVar(
    'conversion_deadline',default=None
)

def remaining(limit):
 end=DEADLINE.get()
 if end is None:return limit
 left=end-time.monotonic()
 if left<=0:
  raise ValueError('Conversion time budget exhausted')
 return min(limit,left)

def run(args,cwd,timeout=65):
 timeout=remaining(timeout)
 with open(Path(cwd)/'diagnostic.log','ab') as log:
  proc=subprocess.Popen(args,cwd=cwd,stdout=log,stderr=log,start_new_session=True,env={**os.environ,'HOME':str(cwd),'TMPDIR':str(cwd),'QT_QPA_PLATFORM':'offscreen','CALIBRE_CONFIG_DIRECTORY':str(Path(cwd)/'config')})
  try:
   if proc.wait(timeout): raise ValueError('Conversion engine rejected the input')
  except subprocess.TimeoutExpired:
   os.killpg(proc.pid,signal.SIGKILL);proc.wait();raise ValueError('Conversion timed out')
def xmlcheck(b):
 if len(b)>16*1024*1024: raise ValueError('XML exceeds limit')
 if re.search(br'<!\s*(DOCTYPE|ENTITY)',b,re.I):raise ValueError('External XML declarations forbidden')
 root=etree.fromstring(b,etree.XMLParser(resolve_entities=False,no_network=True,load_dtd=False,huge_tree=False))
 if root.getroottree().docinfo.doctype:
  raise ValueError('XML document type forbidden')
 return root
def archivecheck(data,ext):
 with zipfile.ZipFile(io.BytesIO(data)) as z:
  a=z.infolist();seen=set();total=0
  if len(a)>4000:raise ValueError('Too many archive entries')
  for f in a:
   path=PurePosixPath(f.filename)
   if path.is_absolute() or '..' in path.parts or '\\' in f.filename or f.filename in seen or f.flag_bits&1 or (f.external_attr>>16)&0o170000==0o120000:raise ValueError('Unsafe archive entry')
   seen.add(f.filename);total+=f.file_size
   if total>100*1024*1024 or f.file_size>32*1024*1024 or (f.file_size>1024*1024 and f.file_size/max(1,f.compress_size)>300):raise ValueError('Archive expansion limit')
   if f.filename.lower().endswith(('.xml','.rels','.opf','.ncx','.xhtml','.fpage','.fdoc','.fdseq')):xmlcheck(z.read(f))
  if z.testzip():raise ValueError('Corrupted archive')
  if ext=='epub':
   if z.read('mimetype')!=b'application/epub+zip' or 'META-INF/container.xml' not in seen:raise ValueError('Invalid EPUB')
  elif '[Content_Types].xml' not in seen or '_rels/.rels' not in seen or not any(x.lower().endswith('.fpage') for x in seen):raise ValueError('Invalid XPS')
def validate(data,ext):
 if not data or len(data)>MAX:raise ValueError('Invalid input size')
 if ext in ('epub','xps','oxps'):archivecheck(data,ext)
 elif ext=='fb2':
  if etree.QName(xmlcheck(data)).localname!='FictionBook':raise ValueError('Invalid FictionBook')
 elif ext=='mobi':
  if len(data)<86 or data[60:68]!=b'BOOKMOBI':raise ValueError('Invalid MOBI')
  n=int.from_bytes(data[76:78],'big')
  if n<1 or 78+8*n>len(data):raise ValueError('Invalid MOBI record table')
  offs=[int.from_bytes(data[78+8*i:82+8*i],'big') for i in range(n)]
  if offs!=sorted(set(offs)) or offs[0]<78+8*n or offs[-1]>=len(data):raise ValueError('Invalid MOBI record offsets')
 elif ext=='pdf':
  if not data.startswith(b'%PDF-'):raise ValueError('Invalid PDF')
 elif ext in ('heic','heif'):
  if len(data)<16 or data[4:8]!=b'ftyp' or not any(x in data[8:64] for x in (b'heic',b'heix',b'hevc',b'hevx',b'mif1',b'msf1')):raise ValueError('Invalid HEIF')
def pages(f,cwd):
 info=subprocess.check_output(['pdfinfo',str(f)],cwd=cwd,timeout=remaining(15),stderr=subprocess.DEVNULL).decode()
 m=re.search(r'^Pages:\s+(\d+)',info,re.M)
 if not m or not 1<=int(m[1])<=100:raise ValueError('Supported page count: 1–100')
 return int(m[1])
def mail_to_pdf(src,out,ext,cwd,options):
 from bs4 import BeautifulSoup
 from html import escape
 import json
 parser=os.environ.get('WWKNOW_MAIL_PARSER','/mail/mail-parse.mjs')
 run(['node',parser,str(src),ext,str(cwd/'mail.json')],cwd,20)
 raw=(cwd/'mail.json').read_bytes()
 if len(raw)>8*1024*1024:raise ValueError('Parsed email exceeds limit')
 d=json.loads(raw)
 def clean(x):return escape(str(x or '')[:2000000],quote=True)
 paper=options.get('paper','a4').lower()
 if paper not in ('a4','letter','legal'):raise ValueError('Invalid paper size')
 cc=options.get('cc','yes')=='yes';attach=options.get('attachments','yes')=='yes'
 if options.get('cc','yes') not in ('yes','no') or options.get('attachments','yes') not in ('yes','no'):raise ValueError('Invalid email options')
 text=d.get('text') or ''
 if not text and d.get('html'):
  soup=BeautifulSoup(d['html'],'html.parser')
  for t in soup(['script','style','iframe','object','embed','head','form','svg']):t.decompose()
  text=soup.get_text('\n',strip=True)
 fields=[('From',d.get('from')),('To',', '.join(d.get('to',[]))),('Date',d.get('date'))]
 if cc:fields.extend([('CC',', '.join(d.get('cc',[]))),('BCC',', '.join(d.get('bcc',[])))])
 rows=''.join('<p><b>'+k+':</b> '+clean(v)+'</p>' for k,v in fields if v)
 listing=''
 if attach and d.get('attachments'):
  listing='<h2>Attachments</h2><ul>'+''.join('<li>'+clean(a.get('name'))+' ('+str(max(0,int(a.get('size',0))))+' bytes)</li>' for a in d['attachments'])+'</ul>'
 body=''.join('<p>'+clean(line)+'</p>' if line else '<p>&nbsp;</p>' for line in text.replace('\r\n','\n').replace('\r','\n').split('\n'))
 page='<!doctype html><html><head><meta charset="utf-8"><title>Email</title><style>body{font-family:sans-serif;font-size:11pt}h1{font-size:18pt}p{margin:0 0 .5em;overflow-wrap:anywhere}h2{font-size:13pt}</style></head><body><h1>'+clean(d.get('subject') or '(No subject)')+'</h1>'+rows+'<hr>'+body+listing+'</body></html>'
 htmlfile=cwd/'message.html';htmlfile.write_text(page,encoding='utf-8')
 run(['ebook-convert',str(htmlfile),str(out),'--paper-size',paper,'--pdf-default-font-size','11','--margin-left','36','--margin-right','36','--margin-top','36','--margin-bottom','36'],cwd)
def convert(slug,ext,data,options=None):
 token=DEADLINE.set(time.monotonic()+75)
 try:return convert_impl(slug,ext,data,options)
 finally:DEADLINE.reset(token)

def convert_impl(slug,ext,data,options=None):
 options=options or {}

 if ext not in FORMATS.get(slug,set()):raise ValueError('Unsupported format')
 validate(data,ext)
 with tempfile.TemporaryDirectory(prefix='wwkn-pdf-') as td:
  cwd=Path(td);src=cwd/('input.'+ext);src.write_bytes(data);out=cwd/'output.pdf'
  if slug=='email-to-pdf':mail_to_pdf(src,out,ext,cwd,options)
  elif ext in ('epub','fb2','mobi'):run(['ebook-convert',str(src),str(out),'--paper-size','a4'],cwd)
  elif ext in ('xps','oxps'):run(['xpstopdf',str(src),str(out)],cwd)
  elif ext in ('heic','heif'):
   from PIL import Image
   run(['heif-convert',str(src),str(cwd/'image.png')],cwd)
   images=[]
   for f in sorted(cwd.glob('image*.png')):
    with Image.open(f) as im:
     if im.width*im.height>24000000 or len(images)>=30:raise ValueError('Image size limit')
     rgba=im.convert('RGBA');white=Image.new('RGB',rgba.size,'white');white.paste(rgba,mask=rgba.getchannel('A'));images.append(white)
   if not images:raise ValueError('No image decoded')
   images[0].save(out,save_all=True,append_images=images[1:],resolution=96)
  else:
   n=pages(src,cwd);parts=[]
   for i in range(1,n+1):
    svg=cwd/('page-%04d.svg'%i)
    run(['pdftocairo','-svg','-f',str(i),'-l',str(i),str(src),str(svg)],cwd,20)
    if not svg.is_file() or svg.stat().st_size>OUT:raise ValueError('SVG output exceeds limit')
    xml=xmlcheck(svg.read_bytes())
    if etree.QName(xml).localname!='svg':raise ValueError('Invalid SVG output')
    if slug=='font-to-outline':
     part=svg.with_suffix('.pdf');run(['rsvg-convert','-f','pdf','-o',str(part),str(svg)],cwd,20);parts.append(part)
    else:parts.append(svg)
    if sum(f.stat().st_size for f in parts)>OUT:raise ValueError('Output exceeds limit')
   if slug=='pdf-to-svg':
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED) as z:
     for f in parts:z.write(f,f.name)
    if len(buf.getvalue())>OUT:raise ValueError('Output exceeds limit')
    return buf.getvalue(),'application/zip'
   run(['pdfunite',*[str(f) for f in parts],str(out)],cwd,30)
   if pages(out,cwd)!=n:raise ValueError('Page count changed')
  if not out.is_file() or out.stat().st_size>OUT:raise ValueError('Invalid PDF output')
  b=out.read_bytes()
  if not b.startswith(b'%PDF-'):raise ValueError('Invalid PDF output')
  pages(out,cwd)
  return b,'application/pdf'
class Handler(BaseHTTPRequestHandler):
 protocol_version='HTTP/1.0'
 def log_message(self,*args):pass
 def do_POST(self):
  if self.path!='/convert' or self.headers.get('Origin') not in {v.strip() for v in os.environ.get('PUBLIC_ORIGINS','http://localhost:8080,http://127.0.0.1:8080').split(',') if v.strip()} or self.headers.get('Content-Type')!='application/octet-stream':
   self.send_error(403);return
  try:
   if self.headers.get('Transfer-Encoding'):raise ValueError('Unsupported transfer encoding')
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<=MAX:raise ValueError('Invalid input size')
   self.connection.settimeout(30)
   b=self.rfile.read(n)
   if len(b)!=n:raise ValueError('Incomplete input')
   data,typ=convert(self.headers.get('X-WWKNOW-Tool',''),self.headers.get('X-WWKNOW-Format',''),b,{'paper':self.headers.get('X-WWKNOW-Paper','a4'),'cc':self.headers.get('X-WWKNOW-CC','yes'),'attachments':self.headers.get('X-WWKNOW-Attachments','yes')})
   self.send_response(200);self.send_header('Content-Type',typ);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(data)
  except (ValueError,KeyError,zipfile.BadZipFile,etree.XMLSyntaxError,subprocess.SubprocessError,TimeoutError):self.send_error(422,'Invalid or unsupported document')
  except (BrokenPipeError,ConnectionResetError):pass
  except Exception:self.send_error(500,'Conversion failed')
if __name__=='__main__':
 path=sys.argv[1]
 if os.path.exists(path):raise SystemExit('Socket exists; remove only after stopping prior worker')
 with socketserver.UnixStreamServer(path,Handler) as server:
  os.chmod(path,0o660);server.serve_forever()
