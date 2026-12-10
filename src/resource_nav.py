from pathlib import Path
from html import escape,unescape
import re,json,xml.etree.ElementTree as ET
from urllib.parse import urlsplit
ORIGIN='https://pdf.controlcn.com'
NS='http://www.sitemaps.org/schemas/sitemap/0.9'
XHTML='http://www.w3.org/1999/xhtml'
LABELS={'en':'PDF guides & articles','zh':'PDF 教程与文章','zh-TW':'PDF 教程與文章（簡體中文）','ar':'أدلة PDF (English)','be':'Дапаможнікі PDF (English)','da':'PDF-vejledninger (English)','de':'PDF-Anleitungen (English)','es':'Guías PDF (English)','fr':'Guides PDF (English)','id':'Panduan PDF (English)','it':'Guide PDF (English)','nl':'PDF-handleidingen (English)','pt':'Guias PDF (English)','tr':'PDF kılavuzları (English)','vi':'Hướng dẫn PDF (English)'}
CSS="""#site-header .faq-resource-menu{position:relative;min-width:0;margin:0;padding:0;border:0}
#site-header .faq-resource-menu>summary{display:flex;align-items:center;gap:6px;list-style:none;cursor:pointer;color:var(--text);position:relative}
#site-header .faq-resource-menu>summary::-webkit-details-marker{display:none}
#site-header .faq-resource-menu>summary:hover{color:var(--accent)}
#site-header .desktop-nav .faq-resource-menu>summary{font-size:14px;font-weight:550;text-align:center;overflow-wrap:anywhere;justify-content:center}
#site-header .desktop-nav .faq-resource-items{position:absolute;inset-block-start:calc(100% + 14px);inset-inline-start:50%;transform:translateX(-50%);min-width:200px;width:max-content;max-width:min(320px,90vw);padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 22px rgba(0,0,0,.12);z-index:50}
html[dir=rtl] #site-header .desktop-nav .faq-resource-items{transform:translateX(50%)}
#site-header .desktop-nav .faq-resource-items a{display:block;padding:10px 12px;text-align:start}
#site-header .mobile-menu .faq-resource-menu>summary{padding:11px 5px;border-bottom:1px solid var(--line)}
#site-header .mobile-menu .faq-resource-items{padding-inline-start:16px}
#site-header .mobile-menu .faq-resource-items a{border-bottom:1px solid var(--line)}
#site-header .faq-resource-menu:not([open])>.faq-resource-items{display:none}
#site-header .faq-resource-menu>summary:focus-visible{outline:2px solid var(--accent);outline-offset:4px}
.guide-catalog-item{border-top:1px solid var(--line);padding:16px 0}
.guide-catalog-item h2{font-size:1.12rem;margin:0 0 8px}
.guide-catalog-item p{margin:0;line-height:1.65}
.guide-catalog-item a{color:var(--accent)}

#site-header .faq-resource-menu>summary::after {
    content:none!important;
    display:none!important;
}
#site-header .faq-resource-menu>summary::marker {
    content:"";
}
#site-header .faq-chevron {
    display:block;
    width:10px;
    height:10px;
    flex:0 0 10px;
    margin:0;
    align-self:center;
}
#site-header .faq-resource-menu[open] .faq-chevron {
    transform:rotate(180deg);
}
#site-header .mobile-menu .faq-resource-menu>summary {
    justify-content:space-between;
}
"""
JS="""const menus=[...document.querySelectorAll('#site-header .faq-resource-menu')];
document.addEventListener('click',e=>{for(const m of menus)if(!m.contains(e.target))m.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){for(const m of menus)if(m.open){m.open=false;m.querySelector('summary').focus();}}});
for(const m of menus)m.addEventListener('toggle',()=>{if(m.open)for(const other of menus)if(other!==m)other.open=false;});
"""
def language(doc):
 m=re.search(r'<html\b[^>]*\blang="([^"]+)"',doc)
 assert m and m.group(1) in LABELS
 return m.group(1)
CHEVRON='<svg class="faq-chevron" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8 9.5 4.5"/></svg>'
CSS_NAME='resource-nav-ae14cef7b60a.css'
def nav(doc):
 lang=language(doc)
 target='/zh/guides/' if lang in ('zh','zh-TW') else '/guides/'
 if 'class="faq-resource-menu"' in doc:
  assert doc.count('class="faq-resource-menu"')==2
  def upgrade(m):
   block=m.group(0)
   if 'class="faq-chevron"' not in block:
    block=block.replace('</summary>',CHEVRON+'</summary>',1)
   return block
  doc=re.sub(r'<details class="faq-resource-menu"><summary>.*?</summary>',upgrade,doc,flags=re.S)
  doc=re.sub(r'href="/resource-nav(?:-[a-f0-9]+)?\.css"',lambda _: 'href="/'+CSS_NAME+'"',doc)
  return doc
 def rewrite(m):
  block=m.group(0)
  def dropdown(a):
   anchor=a.group(0);label=a.group(2)
   return '<details class="faq-resource-menu"><summary>'+label+CHEVRON+'</summary><div class="faq-resource-items">'+anchor+'<a href="'+target+'">'+escape(LABELS[lang])+'</a></div></details>'
  block,n=re.subn(r'<a href="(/(?:[^"/]+/)?faq)">([^<]+)</a>',dropdown,block,count=1)
  assert n==1,('FAQ_ANCHOR',lang)
  return block
 doc,n=re.subn(r'<nav id="(?:desktop-nav|mobile-menu)"[^>]*>.*?</nav>',rewrite,doc,flags=re.S)
 assert n==2
 assert doc.count('</head>')==1 and doc.count('</body>')==1
 return doc.replace('</head>','<link rel="stylesheet" href="/'+CSS_NAME+'"></head>',1).replace('</body>','<script type="module" src="/resource-nav.mjs"></script></body>',1)
def meta(doc,name):
 p=r'<meta name="'+name+r'" content="([^"]*)">'
 m=re.search(p,doc)
 assert m,name
 return unescape(m.group(1))
def catalog(root,lang,articles):
 prefix='' if lang=='en' else '/zh'
 folder=root/(prefix.lstrip('/')+'/guides').lstrip('/')
 template=articles[0][1]
 title='PDF Guides & Articles' if lang=='en' else 'PDF 教程与文章'
 desc='Practical PDF guides: compression, OCR, document privacy and AI workflows.' if lang=='en' else '实用 PDF 原创教程：文件压缩、OCR 文字识别、文档隐私和 AI 知识库。'
 url=ORIGIN+prefix+'/guides/'
 doc=nav(template)
 body='<article class="preview"><h1>'+escape(title)+'</h1><p>'+escape(desc)+'</p>'
 for path,article in articles:
  h=re.search(r'<h1>(.*?)</h1>',article,re.S)
  assert h
  body+='<section class="guide-catalog-item"><h2><a href="'+escape(path,quote=True)+'">'+h.group(1)+'</a></h2><p>'+escape(meta(article,'description'))+'</p></section>'
 body+='</article>'
 doc,n=re.subn(r'(<main\b[^>]*>).*?(</main>)',lambda m:m.group(1)+body+m.group(2),doc,count=1,flags=re.S)
 assert n==1
 doc=re.sub(r'<title>.*?</title>','<title>'+escape(title)+' | WWKNOW PDF Tools</title>',doc,count=1,flags=re.S)
 doc=re.sub(r'<meta\b[^>]*(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>','',doc)
 doc=re.sub(r'<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>','',doc)
 doc=re.sub(r'<script\b[^>]*type="application/ld\+json"[^>]*>.*?</script>','',doc,flags=re.S)
 def select(m):
  block=m.group(0)
  if 'value="/guides/' not in block:return block
  opening=block[:block.index('>')+1]
  return opening+''.join('<option value="'+p+'/guides/"'+(' selected' if l==lang else '')+'>'+name+'</option>' for l,p,name in [('en','','English'),('zh','/zh','简体中文')])+'</select>'
 doc,n=re.subn(r'<select\b[^>]*>.*?</select>',select,doc,flags=re.S)
 assert n>=2
 tags='<meta name="description" content="'+escape(desc,quote=True)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+url+'">'
 for l,p in [('en',''),('zh','/zh'),('x-default','')]:tags+='<link rel="alternate" hreflang="'+l+'" href="'+ORIGIN+p+'/guides/">'
 tags+='<meta property="og:type" content="website"><meta property="og:title" content="'+escape(title,quote=True)+'"><meta property="og:description" content="'+escape(desc,quote=True)+'"><meta property="og:url" content="'+url+'">'
 schema={'@context':'https://schema.org','@type':'CollectionPage','name':title,'url':url,'inLanguage':lang,'mainEntity':{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'url':ORIGIN+path} for i,(path,_) in enumerate(articles)]}}
 tags+='<script type="application/ld+json">'+json.dumps(schema,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 doc=doc.replace('</head>',tags+'</head>',1)
 assert doc.count('rel="canonical"')==1 and doc.count('hreflang=')==3
 return nav(doc)
def prepare(root):
 root=Path(root).resolve()
 ET.register_namespace('',NS);ET.register_namespace('xhtml',XHTML)
 tree=ET.parse(root/'sitemap.xml');xml=tree.getroot()
 urls=[x.text for x in xml.findall('.//{*}loc')]
 assert len(urls)==len(set(urls))
 changes={}
 articles={'en':[],'zh':[]}
 for u in urls:
  parts=urlsplit(u);p=parts.path
  assert parts.scheme=='https' and parts.netloc=='pdf.controlcn.com'
  assert not p.startswith(('/legacy/','/next/'))
  if p in ('/guides/','/zh/guides/'):continue
  f=root/(p.lstrip('/')+'index.html' if p.endswith('/') else p.lstrip('/')+'.html')
  assert f.resolve().is_relative_to(root) and f.is_file() and not f.is_symlink(),f
  doc=f.read_text()
  changes[f]=nav(doc)
  if p.startswith(('/guides/','/zh/guides/')) and not p.endswith('/'):
   articles['zh' if p.startswith('/zh/') else 'en'].append((p,doc))
 assert all(articles.values())
 for lang,items in articles.items():
  p='/guides/' if lang=='en' else '/zh/guides/'
  url=ORIGIN+p
  changes[root/(p.lstrip('/')+'index.html')]=catalog(root,lang,items)
  if url not in urls:
   n=ET.SubElement(xml,'{'+NS+'}url');ET.SubElement(n,'{'+NS+'}loc').text=url
   for l,pre in [('en',''),('zh','/zh'),('x-default','')]:
    ET.SubElement(n,'{'+XHTML+'}link',rel='alternate',hreflang=l,href=ORIGIN+pre+'/guides/')
 changes[root/'sitemap.xml']=ET.tostring(xml,encoding='unicode',xml_declaration=True)
 changes[root/CSS_NAME]=CSS
 changes[root/'resource-nav.mjs']=JS
 return changes
def publish(root):
 changes=prepare(root)
 for f,t in changes.items():
  if not f.exists() or f.read_text()!=t:
   f.parent.mkdir(parents=True,exist_ok=True);f.write_text(t)
 print('RESOURCE_NAV_GENERATED',len(changes))
