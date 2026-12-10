import {readFileSync,writeFileSync} from 'node:fs';
import M from '@kenjiuno/msgreader';
import PostalMime from 'postal-mime';
const file=process.argv[2],ext=process.argv[3];
const b=readFileSync(file);
if(!b.length||b.length>20*1024*1024)throw Error('Invalid email size');
const str=x=>typeof x==='string'?x.slice(0,2000000):'';
const arr=x=>Array.isArray(x)?x:[];
const addr=x=>[str(x?.name),str(x?.address||x?.email)].filter(Boolean).join(' ');
let d;
if(ext==='eml'){
 const x=await PostalMime.parse(b,{maxNestingDepth:20,maxHeadersSize:262144});
 if(!x.headers?.length||!x.headers.some(h=>['from','to','subject','date','message-id','mime-version'].includes(h.key.toLowerCase())))throw Error('Invalid RFC822 email');
 d={subject:str(x.subject),from:addr(x.from),to:arr(x.to).map(addr),cc:arr(x.cc).map(addr),bcc:arr(x.bcc).map(addr),date:str(x.date),text:str(x.text),html:str(x.html),attachments:arr(x.attachments).map(a=>({name:str(a.filename||'attachment'),size:a.content?.byteLength||0}))};
}else if(ext==='msg'){
 if(b.subarray(0,8).toString('hex')!=='d0cf11e0a1b11ae1')throw Error('Invalid Outlook message');
 const Reader=M.default;
 const buffer=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
 let r=new Reader(buffer),x=r.getFileData();
 if(x.error||!/^IPM\.Note(?:\.|$)/i.test(x.messageClass||'')&&!x.body&&!x.bodyHtml)throw Error('Unsupported Outlook item');
 const cp=Number(x.internetCodepage||x.messageCodepage||0);
 if([932,936,949,950,1250,1251,1252,1253,1254,1255,1256,1257,1258].includes(cp)){r=new Reader(buffer);r.parserConfig={ansiEncoding:'cp'+cp};x=r.getFileData();if(x.error)throw Error('Invalid message encoding')}
 const recipients=k=>arr(x.recipients).filter(y=>y.recipType===k).map(y=>addr({name:y.name,address:y.smtpAddress||y.email}));
 let h=str(x.bodyHtml);
 if(!h&&x.html?.length){try{h=new TextDecoder(cp===932?'shift_jis':'utf-8').decode(x.html).slice(0,2000000)}catch{}}
 d={subject:str(x.subject),from:addr({name:x.senderName,address:x.senderSmtpAddress||x.senderEmail}),to:recipients('to'),cc:recipients('cc'),bcc:recipients('bcc'),date:str(x.clientSubmitTime||x.messageDeliveryTime),text:str(x.body),html:h,attachments:arr(x.attachments).map(a=>({name:str(a.fileName||a.fileNameShort||a.name||'attachment'),size:Number(a.contentLength)||0}))};
}else throw Error('Unsupported email');
if(d.attachments.length>200||d.to.length+d.cc.length+d.bcc.length>2000)throw Error('Email complexity exceeds limit');
writeFileSync(process.argv[4],JSON.stringify(d),{mode:0o600});
