const MAX_BYTES=32*1024*1024, MAX_PIXELS=32000000, MAX_TRACE=1000000;
const formats={'png-to-jpg':['png','jpg','image/jpeg'],'jpg-to-png':['jpg','png','image/png'],'png-to-svg':['png','svg','image/svg+xml'],'png-to-webp':['png','webp','image/webp']};
const fail=code=>{throw new Error(code)};
export function inspectHeader(a,kind){
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength);let w,h;
 if(kind==='png'){
  if(a.length<33||![137,80,78,71,13,10,26,10].every((x,i)=>a[i]===x)||v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)fail('invalid');
  w=v.getUint32(16);h=v.getUint32(20);
 }else{
  if(a.length<4||a[0]!==255||a[1]!==216)fail('invalid');
  let i=2;
  while(i<a.length){
   if(a[i++]!==255)fail('invalid');
   while(a[i]===255)i++;
   const m=a[i++];if(m===217||m===218)break;
   if(m===1||(m>=208&&m<=215))continue;
   if(i+2>a.length)break;const n=v.getUint16(i);
   if(n<2||i+n>a.length)break;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)){
    if(n<8)fail('invalid');h=v.getUint16(i+3);w=v.getUint16(i+5);break;
   }
   i+=n;
  }
 }
 if(!w||!h)fail('invalid');
 if(w>16384||h>16384||w*h>MAX_PIXELS)fail('limit');
 return {width:w,height:h};
}
function encode(c,type,q){return new Promise((resolve,reject)=>c.toBlob(b=>b&&b.type===type?resolve(b):reject(Error('unsupported')),type,q))}
function trace(image,colors,detail,width,height){
 return new Promise((resolve,reject)=>{
  let worker;try{worker=new Worker(new URL('./trace-worker.js',import.meta.url))}catch{reject(Error('unsupported'));return}
  const done=(err,value)=>{clearTimeout(timer);worker.terminate();err?reject(Error(err)):resolve(value)};
  const timer=setTimeout(()=>done('traceLimit'),45000);
  worker.onmessage=e=>e.data?.ok?done(null,e.data.svg):done(e.data?.code||'failed');
  worker.onerror=()=>done('failed');
  worker.postMessage({image,colors,detail,width,height},[image.data.buffer]);
 });
}
export async function convertImage(slug,file,options={}){
 if(slug==="svg-to-png"||slug==="webp-to-png"){const {reversePNG}=await import("./png-inputs.mjs");return reversePNG(slug==="svg-to-png"?"svg":"webp",file,options)}
 const spec=formats[slug];if(!spec)fail('unsupported');
 if(!file.size||file.size>MAX_BYTES)fail('limit');
 const a=new Uint8Array(await file.arrayBuffer());inspectHeader(a,spec[0]);
 let bitmap,c;
 try{
  try{bitmap=await createImageBitmap(new Blob([a],{type:spec[0]==='png'?'image/png':'image/jpeg'}))}catch{fail('invalid')}
  const width=bitmap.width,height=bitmap.height;
  if(!width||!height||width*height>MAX_PIXELS)fail('limit');
  c=document.createElement('canvas');
  let ratio=spec[1]==='svg'?Math.min(1,Math.sqrt(MAX_TRACE/(width*height))):1;
  c.width=Math.max(1,Math.floor(width*ratio));c.height=Math.max(1,Math.floor(height*ratio));
  const ctx=c.getContext('2d',{alpha:spec[1]!=='jpg',willReadFrequently:spec[1]==='svg'});
  if(!ctx)fail('unsupported');
  if(spec[1]==='jpg'){const bg=/^#[0-9a-f]{6}$/i.test(options.background||'')?options.background:'#ffffff';ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}
  ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();bitmap=null;
  let blob;
  if(spec[1]==='svg'){
   const colors=[4,8,16,32,64].includes(+options.colors)?+options.colors:16;
   const detail=['low','medium','high'].includes(options.detail)?options.detail:'medium';
   const svg=await trace(ctx.getImageData(0,0,c.width,c.height),colors,detail,width,height);
   blob=new Blob([svg],{type:spec[2]});
  }else{
   let q=Number(options.quality??90)/100;q=Number.isFinite(q)?Math.min(1,Math.max(.1,q)):.9;
   blob=await encode(c,spec[2],q);
  }
  if(blob.size>64*1024*1024)fail('outputLimit');
  return {blob,width,height,extension:spec[1],traceReduced:ratio<1};
 }finally{if(bitmap)bitmap.close();if(c)c.width=c.height=0}
}
export function outputName(name,ext,used){
 const stem=(name.replace(/\.[^.]*$/,'').replace(/[\/\\\x00-\x1f\x7f<>:"|?*]/g,'_').replace(/^\.+|\.+$/g,'').slice(0,120)||'image');
 let n=stem+'.'+ext,i=2;
 while(used.has(n.toLowerCase()))n=stem+'-'+i+++'.'+ext;
 used.add(n.toLowerCase());return n;
}
