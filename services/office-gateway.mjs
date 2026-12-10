import http from 'node:http';
import fs from 'node:fs';
import {inflateRawSync,crc32} from 'node:zlib';
const socket='/run/wwknow-office/office.sock',max=20*1024*1024;
let busy=false;
function send(res,code,msg){res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(msg)}
// Conservative admission checks, not a substitute for the isolated converter.
// No user data is persisted by these functions.
const mainParts={
 docx:['word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'],
 dotx:['word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml'],
 xlsx:['xl/workbook.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'],
 xltx:['xl/workbook.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.template.main+xml'],
 pptx:['ppt/presentation.xml','application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'],
 potx:['ppt/presentation.xml','application/vnd.openxmlformats-officedocument.presentationml.template.main+xml'],
 ppsx:['ppt/presentation.xml',['application/vnd.openxmlformats-officedocument.presentationml.slideshow.main+xml','application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml']],
 vsdx:['visio/document.xml','application/vnd.ms-visio.drawing.main+xml']
};
const odfTypes={odt:'text',ott:'text-template',ods:'spreadsheet',ots:'spreadsheet-template',odp:'presentation',otp:'presentation-template',odg:'graphics',otg:'graphics-template'};
const flatTypes={fodt:['text','text'],fods:['spreadsheet','spreadsheet'],fodp:['presentation','presentation'],fodg:['graphics','drawing']};
const iwork=new Set(['pages','numbers','key']);
const compound={doc:['worddocument'],xls:['workbook','book'],ppt:['powerpoint document'],pps:['powerpoint document'],vsd:['visiodocument'],pub:['contents'],wps:['mn0','contents']};
const utf8=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
const archiveLimit=128*1024*1024,entryLimit=32*1024*1024;
const forbiddenXML=/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i;
const own=(o,k)=>Object.hasOwn(o,k);
function xmlText(b){
 if(b[0]===255&&b[1]===254||b[0]===60&&b[1]===0)return new TextDecoder('utf-16le',{fatal:true}).decode(b);
 if(b[0]===254&&b[1]===255||b[0]===0&&b[1]===60)return new TextDecoder('utf-16be',{fatal:true}).decode(b);
 return utf8(b);
}
function hasMainType(xml,part,mime){
 if(forbiddenXML.test(xml)||/macroEnabled|vbaProject/i.test(xml))return false;
 const get=(tag,name)=>new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(["\\x27])([^"\\x27]*)\\1').exec(tag)?.[2];
 let matches=0;
 for(const m of xml.matchAll(/<(?:[\w.-]+:)?Override\b[^<>]*>/g))if(get(m[0],'PartName')==='/'+part){if(!(Array.isArray(mime)?mime:[mime]).includes(get(m[0],'ContentType')))return false;matches++}
 return matches===1;
}
function validateZip(b,ext){
 try{
 let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50&&i+22+b.readUInt16LE(i+20)===b.length){end=i;break}
 if(end<0||b.readUInt16LE(end+4)||b.readUInt16LE(end+6)||b.readUInt16LE(end+8)!==b.readUInt16LE(end+10))return false;
 const count=b.readUInt16LE(end+10),size=b.readUInt32LE(end+12),off=b.readUInt32LE(end+16);if(count<1||count>4096||off+size!==end)return false;
 let pos=off,total=0,mimeOK=false,typesOK=false;const seen=new Set(),ranges=[];
 for(let i=0;i<count;i++){
  if(pos+46>end||b.readUInt32LE(pos)!==0x02014b50)return false;
  const flags=b.readUInt16LE(pos+8),method=b.readUInt16LE(pos+10),crc=b.readUInt32LE(pos+16),comp=b.readUInt32LE(pos+20),len=b.readUInt32LE(pos+24),n=b.readUInt16LE(pos+28),x=b.readUInt16LE(pos+30),c=b.readUInt16LE(pos+32),local=b.readUInt32LE(pos+42);
  if((flags&~0x80e)||![0,8].includes(method)||b.readUInt16LE(pos+34)||pos+46+n+x+c>end||len>entryLimit||(total+=len)>archiveLimit||local+30>off||((b.readUInt32LE(pos+38)>>>16)&0xf000)===0xa000)return false;
  const nb=b.subarray(pos+46,pos+46+n),name=utf8(nb),key=name.toLowerCase();
  if(!name||name.startsWith('/')||/[\x00-\x1f\\:]/.test(name)||name.split('/').some(z=>z==='..'||z==='.')||seen.has(key)||/vbaProject|macroEnabled|(?:^|\/)(?:macros|scripts|basic|activex|embeddings)(?:\/|$)/i.test(name))return false;
  seen.add(key);if(b.readUInt32LE(local)!==0x04034b50||b.readUInt16LE(local+6)!==flags||b.readUInt16LE(local+8)!==method)return false;
  const ln=b.readUInt16LE(local+26),le=b.readUInt16LE(local+28),at=local+30+ln+le;
  if(ln!==n||at+comp>off||!b.subarray(local+30,local+30+ln).equals(nb))return false;
  let tail=at+comp;
  if(flags&8){
   const matches=q=>q+12<=off&&b.readUInt32LE(q)===crc&&b.readUInt32LE(q+4)===comp&&b.readUInt32LE(q+8)===len;
   if(tail+4<=off&&b.readUInt32LE(tail)===0x08074b50&&matches(tail+4))tail+=16;else if(matches(tail))tail+=12;else return false;
  }else if(b.readUInt32LE(local+14)!==crc||b.readUInt32LE(local+18)!==comp||b.readUInt32LE(local+22)!==len)return false;
  ranges.push([local,tail]);
  const compressed=b.subarray(at,at+comp),data=method===0?compressed:inflateRawSync(compressed,{maxOutputLength:Math.max(1,len+1)});
  if(data.length!==len||crc32(data)!==crc)return false;
  if(key==='mimetype'&&own(odfTypes,ext))mimeOK=local===0&&method===0&&len<=128&&utf8(data)==='application/vnd.oasis.opendocument.'+odfTypes[ext];
  if(key==='[content_types].xml'&&own(mainParts,ext))typesOK=len<=1048576&&hasMainType(xmlText(data),...mainParts[ext]);
  if(/\.(?:xml|rels)$/i.test(name)&&forbiddenXML.test(xmlText(data)))return false;
  if(iwork.has(ext)&&/\.(zip|pkg)$/i.test(name))return false;
  pos+=46+n+x+c;
 }
 if(pos!==end)return false;
 // Conservative classic ZIP subset: reject unaccounted local records, gaps and overlap.
 ranges.sort((a,b)=>a[0]-b[0]);let previous=0;for(const [from,to] of ranges){if(from!==previous||to>off)return false;previous=to}if(previous!==off)return false;
 if(own(mainParts,ext))return typesOK&&seen.has(mainParts[ext][0].toLowerCase());
 if(own(odfTypes,ext))return mimeOK&&seen.has('content.xml')&&seen.has('meta-inf/manifest.xml');
 if(iwork.has(ext))return seen.has('index/document.iwa')&&seen.has('metadata/properties.plist')&&(ext!=='key'||[...seen].some(n=>/^index\/(?:master)?slide[-.]/.test(n)));
 return false;
 }catch{return false}
}
function validateCompound(b,ext){
 try{
 if(b.length<512||!b.subarray(0,8).equals(Buffer.from('d0cf11e0a1b11ae1','hex'))||b.readUInt16LE(28)!==0xfffe)return false;
 const major=b.readUInt16LE(26),shift=b.readUInt16LE(30);if(!((major===3&&shift===9)||(major===4&&shift===12))||b.readUInt16LE(32)!==6)return false;
 const sz=1<<shift,total=Math.floor(b.length/sz)-1;if(total<1||b.length%sz)return false;
 const END=0xfffffffe,FREE=0xffffffff,valid=i=>Number.isInteger(i)&&i>=0&&i<total,sector=i=>{if(!valid(i))throw Error('Invalid sector');return b.subarray((i+1)*sz,(i+2)*sz)};
 const nf=b.readUInt32LE(44),nd=b.readUInt32LE(72),fat=[];if(!nf||nf>total||nd>128)return false;
 function add(i){if(i!==FREE){if(!valid(i))throw Error('Bad FAT');fat.push(i)}}
 for(let i=0;i<109;i++)add(b.readUInt32LE(76+i*4));
 let q=b.readUInt32LE(68),seenD=new Set();for(let i=0;i<nd;i++){if(seenD.has(q))return false;seenD.add(q);const s=sector(q);for(let j=0;j<sz/4-1;j++)add(s.readUInt32LE(j*4));q=s.readUInt32LE(sz-4)}
 if(fat.length!==nf||new Set(fat).size!==fat.length||(nd&&q!==END))return false;
 const next=i=>{const ix=Math.floor(i/(sz/4));if(ix>=fat.length)throw Error('Invalid FAT lookup');return sector(fat[ix]).readUInt32LE(i%(sz/4)*4)};
 const names=new Set(),visited=new Set();let roots=0,dir=b.readUInt32LE(48),entries=0;
 while(dir!==END){
  if(visited.has(dir)||visited.size*sz>=2*1024*1024)return false;visited.add(dir);const s=sector(dir);
  for(let i=0;i<sz;i+=128){const type=s[i+66];if(type===0)continue;if(![1,2,5].includes(type)||++entries>8192)return false;const len=s.readUInt16LE(i+64);if(len<2||len>64||len%2||s.readUInt16LE(i+len-2)!==0)return false;const name=s.toString('utf16le',i,i+len-2).toLowerCase();if(/vba|macro|encryptedpackage|encryptioninfo|objectpool/i.test(name)){
 const emptyPublisherStorage =
  ext==='pub' &&
  name==='vba' &&
  type===1 &&
  s.readUInt32LE(i+76)===FREE &&
  s.readUInt32LE(i+120)===0 &&
  s.readUInt32LE(i+124)===0;
 if(!emptyPublisherStorage)return false;
}if(type===5)roots++;names.add(name)}
  dir=next(dir);
 }
 return roots===1&&compound[ext].some(n=>names.has(n))&&(ext!=='pub'||names.has('quill')||names.has('quillsub'))&&(ext!=='wps'||(names.has('mm')&&names.has('mn0'))||(names.has('contents')&&names.has('\u0001compobj')));
 }catch{return false}
}
function validateOfficeInput(data,ext){
 if(!Buffer.isBuffer(data)||!data.length||data.length>20*1024*1024)return false;
 if(own(mainParts,ext)||own(odfTypes,ext)||iwork.has(ext))return validateZip(data,ext);
 if(ext==='wps'&&data.length>=64&&data.subarray(0,4).equals(Buffer.from('01fe0100','hex')))return true;
 if(own(compound,ext))return validateCompound(data,ext);
 if(own(flatTypes,ext)){try{const s=xmlText(data).replace(/^\ufeff/,'');const [type,body]=flatTypes[ext];return /^\s*(?:<\?xml[^?]*\?>\s*)?<office:document[\s>]/.test(s)&&s.includes('urn:oasis:names:tc:opendocument:xmlns:office:1.0')&&new RegExp('office:mimetype\\s*=\\s*["\\x27]application/vnd\\.oasis\\.opendocument\\.'+type+'["\\x27]').test(s)&&s.includes('<office:'+body)&&s.includes('</office:document>')&&!/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<office:script|<script:|<xi:include/i.test(s)}catch{return false}}
 if(ext==='wpd')return data.length>=16&&data.subarray(0,4).equals(Buffer.from('ff575043','hex'))&&data.readUInt32LE(4)>=16&&data.readUInt32LE(4)<data.length&&data.readUInt16LE(12)===0;
 if(ext==='psd'){
  if(data.length<40||data.toString('ascii',0,4)!=='8BPS'||data.readUInt16BE(4)!==1||data.subarray(6,12).some(x=>x!==0))return false;
  const c=data.readUInt16BE(12),h=data.readUInt32BE(14),w=data.readUInt32BE(18);if(!(c>=1&&c<=24&&h>0&&w>0&&h<=16000&&w<=16000&&h*w<=16000000&&h*w*c<=64*1024*1024&&data.readUInt16BE(22)===8&&[1,3,4].includes(data.readUInt16BE(24))))return false;
  let at=26;for(let i=0;i<3;i++){if(at+4>data.length)return false;const len=data.readUInt32BE(at);at+=4+len;if(at>data.length)return false}return at+2<data.length&&data.readUInt16BE(at)<=3;
 }
 return ['rtf','csv','txt'].includes(ext);
}

async function boundedBody(r,limit){
 const parts=[];let total=0;
 for await(const chunk of r.body){total+=chunk.length;if(total>limit)throw Error('Response too large');parts.push(chunk)}
 return Buffer.concat(parts);
}
async function pdfaProcess(data,ext,res,headers){
 const profiles={
 'pdfa-convert':['PDF/A-1b','PDF/A-2b','PDF/A-3b','PDF/A-4'],
 'pdfa-validate':['PDF/A-1b','PDF/A-2b','PDF/A-3b','PDF/A-4'],
 'pdfua-convert':['PDF/UA-1','PDF/UA-2'],
 'pdfua-validate':['PDF/UA-1','PDF/UA-2'],
 'facturx-validate':['Factur-X']
 };
 const defaults={'pdfa-convert':'PDF/A-2b','pdfa-validate':'PDF/A-2b','pdfua-convert':'PDF/UA-1','pdfua-validate':'PDF/UA-1','facturx-validate':'Factur-X'};
 const profile=String(headers['x-wwknow-profile']||defaults[ext]||''),language=String(headers['x-wwknow-language']||'en-US');
 if(!profiles[ext]?.includes(profile)){send(res,400,'Unsupported compliance profile');return}
 if(!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(language)){send(res,400,'Invalid document language');return}
 if(!data.subarray(0,5).equals(Buffer.from('%PDF-'))){send(res,415,'Invalid PDF');return}
 const convert=['pdfa-convert','pdfua-convert'].includes(ext),deadline=AbortSignal.timeout(75000);
 async function call(path,bytes){
  const form=new FormData();form.append('files',new Blob([bytes],{type:'application/pdf'}),'document.pdf');form.append('profile',profile);if(path==='remediate'&&ext==='pdfua-convert')form.append('language',language);
  const r=await fetch('http://127.0.0.1:3000/forms/pdf/'+path,{method:'POST',body:form,signal:deadline});
  if(!r.ok){await r.body?.cancel();throw Error('PDF compliance engine rejected document')}
  return r;
 }
 async function validate(bytes){
  const r=await call('validate',bytes),v=JSON.parse((await boundedBody(r,4*1024*1024)).toString('utf8'))['document.pdf'];
  if(!v||v.profile!==profile||typeof v.compliant!=='boolean'||!Array.isArray(v.violations)||v.compliant&&v.violations.some(x=>x.severity==='fatal'))throw Error('Invalid compliance report');
  return {profile:v.profile,compliant:v.compliant,violations:v.violations,engine:'Gotenberg 9.12.0',scope:'Engine profile check only; not independent certification, tax acceptance, signature verification or a human accessibility review.'};
 }
 try{
  if(!convert){
   const report=await validate(data),body=Buffer.from(JSON.stringify(report,null,2));
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="pdf-compliance-report.json"','Content-Length':body.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);return;
  }
  const r=await call('remediate',data),residual=r.headers.get('gotenberg-remediation-residual'),output=await boundedBody(r,50*1024*1024);
  if(residual!=='0'||!output.subarray(0,5).equals(Buffer.from('%PDF-'))){send(res,422,'Compliance could not be established');return}
  const report=await validate(output);
  if(!report.compliant||report.violations.some(x=>x.severity==='fatal')){send(res,422,'Compliance could not be established');return}
  res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="conformant.pdf"','Content-Length':output.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-WWKNOW-Conformant':'true'});res.end(output);
 }catch{if(!res.headersSent)send(res,422,'PDF compliance processing failed or timed out');else res.end()}
}

const server=http.createServer(async(req,res)=>{
 if(req.method!=='POST'||req.url!=='/convert'){send(res,405,'Method not allowed');return}
 if(!String(process.env.PUBLIC_ORIGINS||'http://localhost:8080,http://127.0.0.1:8080').split(',').map(s=>s.trim()).filter(Boolean).includes(req.headers.origin)||req.headers['content-type']!=='application/octet-stream'){send(res,403,'Invalid request origin or type');return}
 const ext=req.headers['x-wwknow-format'];if(!['docx','doc','dotx','xlsx','xls','xltx','pptx','ppt','pps','potx','ppsx','rtf','csv','txt','odt','ott','fodt','ods','ots','fods','odp','otp','fodp','odg','otg','fodg','pages','numbers','key','wpd','pub','vsd','vsdx','psd','wps','pdfa-convert','pdfa-validate','pdfua-convert','pdfua-validate','facturx-validate'].includes(ext)){send(res,415,'Unsupported format');return}
 const len=Number(req.headers['content-length']||0);if(len>max){send(res,413,'Maximum file size is 20 MB');return}
 if(busy){send(res,429,'Converter busy; try again shortly');return}
 busy=true;
 try{
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>max){send(res,413,'Maximum file size is 20 MB');return}chunks.push(c)}
 const data=Buffer.concat(chunks);if(!data.length){send(res,400,'Empty file');return}
 if(['pdfa-convert','pdfa-validate','pdfua-convert','pdfua-validate','facturx-validate'].includes(ext)){await pdfaProcess(data,ext,res,req.headers);return}
 if(!validateOfficeInput(data,ext)){send(res,415,'Invalid or unsupported document package');return}
 if(ext==='rtf'&&!data.subarray(0,5).equals(Buffer.from('{\\rtf'))){send(res,415,'Invalid RTF');return}
 if(['txt','csv'].includes(ext)){try{new TextDecoder('utf-8',{fatal:true}).decode(data);if(data.includes(0))throw Error()}catch{send(res,415,'Use UTF-8 text');return}}
 const f=new FormData();f.append('files',new Blob([data]),'document.'+ext);
 const r=await fetch('http://127.0.0.1:3000/forms/libreoffice/convert',{method:'POST',body:f,signal:AbortSignal.timeout(65000)});
 if(!r.ok){await r.body?.cancel();send(res,r.status===429?429:422,'Unable to convert document');return}
 const parts=[];let outSize=0;for await(const chunk of r.body){outSize+=chunk.length;if(outSize>50*1024*1024){send(res,422,'Output too large');return}parts.push(chunk)}
 const output=Buffer.concat(parts);if(output.subarray(0,5).toString()!=='%PDF-'){send(res,502,'Invalid conversion response');return}
 res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="converted.pdf"','Content-Length':output.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(output)
 }catch{if(!res.headersSent)send(res,502,'Conversion unavailable');else res.end()}finally{busy=false}
});
server.requestTimeout=30000;server.headersTimeout=10000;
if(fs.existsSync(socket)){if(!fs.lstatSync(socket).isSocket())throw Error('Unexpected socket path');fs.unlinkSync(socket)}
server.listen(socket,()=>{fs.chmodSync(socket,0o666);console.log('OFFICE_GATEWAY_READY')});
