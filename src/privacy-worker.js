import * as q from './vendor/qpdf/index.js';
// Some producers emit unsorted embedded-file name trees. QPDF lists their
// entries but its ordered lookup cannot remove a key. Normalize only after
// that specific native failure; do not alter unrelated catalog name trees.
async function normalizeAttachmentTree(bytes,keys){
 const {PDFDocument,PDFDict,PDFArray,PDFName,PDFString,PDFHexString}=await import('./vendor/pdf-lib.esm.min.js');
 const d=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});
 const N=PDFName.of, names=d.catalog.lookupMaybe(N('Names'),PDFDict);
 const root=names?.lookupMaybe(N('EmbeddedFiles'),PDFDict);
 if(!root)throw Error('Embedded-file name tree not found');
 const entries=[],seen=new Set(),decoded=new Set(),enc=new TextEncoder();
 function walk(node,depth=0){
  if(depth>32||seen.has(node)||seen.size>=10000)throw Error('Invalid attachment name tree');
  seen.add(node);
  const arr=node.lookupMaybe(N('Names'),PDFArray),kids=node.lookupMaybe(N('Kids'),PDFArray);
  if(arr&&kids)throw Error('Ambiguous attachment name tree');
  if(arr){
   if(arr.size()%2||entries.length+arr.size()/2>10000)throw Error('Invalid attachment names');
   for(let i=0;i<arr.size();i+=2){
    const k=arr.lookup(i),v=arr.get(i+1);
    if(!(k instanceof PDFString||k instanceof PDFHexString)||!(d.context.lookup(v) instanceof PDFDict))throw Error('Invalid attachment entry');
    const text=k.decodeText();
    if(!text||decoded.has(text))throw Error('Duplicate or empty attachment key');
    decoded.add(text);entries.push({key:arr.get(i),value:v,sort:enc.encode(text)});
   }
  }else if(kids){
   for(let i=0;i<kids.size();i++)walk(kids.lookup(i,PDFDict),depth+1);
  }else throw Error('Empty attachment name-tree node');
 }
 walk(root);
 if(keys.some(k=>!decoded.has(k)))throw Error('Selected attachment missing');
 const compare=(a,b)=>{for(let i=0;i<Math.min(a.length,b.length);i++){if(a[i]!==b[i])return a[i]-b[i]}return a.length-b.length};
 entries.sort((a,b)=>compare(a.sort,b.sort));
 root.set(N('Names'),d.context.obj(entries.flatMap(e=>[e.key,e.value])));
 root.delete(N('Kids'));root.delete(N('Limits'));
 return d.save({updateFieldAppearances:false});
}
async function removeNamedAttachments(bytes,keys){
 const args=['input.pdf',...keys.map(k=>'--remove-attachment='+k),'output.pdf'];
 let r=await q.run(args,{'input.pdf':bytes});
 if(r.exitCode!==0&&r.exitCode!==3&&/attachment .* not found/i.test(r.stderr||'')){
  const normalized=await normalizeAttachmentTree(bytes,keys);
  await q.check(normalized);
  r=await q.run(args,{'input.pdf':normalized});
 }
 if(r.exitCode!==0&&r.exitCode!==3)throw Error('QPDF attachment update failed');
 return r;
}
self.onmessage=async e=>{const {message,bytes,password,owner,permissions,keys}=e.data;try{const i=await q.inspect(bytes);if(i.encrypted)throw Error('Start with an unencrypted PDF');let out;if(message==='permissions'){const r=await q.encrypt(bytes,{userPassword:password,ownerPassword:owner,permissions});out=r.bytes;const check=await q.inspect(out,password);if(!check.encrypted||check.pageCount!==i.pageCount)throw Error('Permission output validation failed')}else if(message==='attachments'){const r=await removeNamedAttachments(bytes,keys);out=r.files['output.pdf'];if(!out?.length)throw Error('No output PDF');await q.check(out)}else throw Error('Unsupported operation');self.postMessage({bytes:out},[out.buffer])}catch(e){self.postMessage({error:e?.code==='WRONG_PASSWORD'?'Start with an unencrypted PDF':String(e?.message||'PDF operation failed').slice(0,200)})}};
