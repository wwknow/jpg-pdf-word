// Static input policy: only a well-bounded WebP bitstream or an SVG drawn from
// this local shape vocabulary. The untrusted SVG is never inserted into HTML.
const NS='http://www.w3.org/2000/svg';
const nodes=new Set('svg g rect circle ellipse line polyline polygon path text tspan defs linearGradient radialGradient stop clipPath title desc'.split(' '));
const attrs=new Set('id x y x1 y1 x2 y2 cx cy r rx ry width height viewBox preserveAspectRatio d points transform fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit opacity font-size font-family font-weight font-style text-anchor dominant-baseline dx dy gradientUnits gradientTransform spreadMethod fx fy fr offset stop-color stop-opacity clip-path clip-rule clipPathUnits version'.split(' '));
const fail=s=>{throw Error(s)};
export function bounded(w,h){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1)fail('invalid');
 if(w>16384||h>16384||w*h>32000000)fail('limit');
 return [w,h];
}
function target(w,h,options){
 const pick=v=>v==null||v===''?null:/^[1-9]\d{0,4}$/.test(String(v))?Number(v):fail('invalid');
 const x=pick(options.width),y=pick(options.height);
 return bounded(x??(y?Math.max(1,Math.round(w*y/h)):w),y??(x?Math.max(1,Math.round(h*x/w)):h));
}
export function webpInfo(a){
 if(a.length<20)fail('invalid');
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength),tag=i=>String.fromCharCode(...a.subarray(i,i+4)),u24=i=>a[i]+256*a[i+1]+65536*a[i+2];
 if(tag(0)!=='RIFF'||tag(8)!=='WEBP'||d.getUint32(4,true)!==a.length-8)fail('invalid');
 let i=12,ext,frame,parts=0;
 while(i<a.length){
  if(i+8>a.length||++parts>2048)fail('invalid');
  const k=tag(i),n=d.getUint32(i+4,true),p=i+8;i=p+n+(n&1);
  if(i>a.length)fail('invalid');
  if(k==='ANIM'||k==='ANMF')fail('animated');
  if(k==='VP8X'){
   if(n!==10||ext||parts!==1)fail('invalid');
   if(a[p]&2)fail('animated');
   ext=bounded(u24(p+4)+1,u24(p+7)+1);
  }else if(k==='VP8L'){
   if(frame||n<5||a[p]!==47)fail('invalid');
   const v=d.getUint32(p+1,true);if(v>>>29)fail('invalid');
   frame=bounded((v&16383)+1,((v>>>14)&16383)+1);
  }else if(k==='VP8 '){
   if(frame||n<10||(a[p]&1)||a[p+3]!==157||a[p+4]!==1||a[p+5]!==42)fail('invalid');
   frame=bounded(d.getUint16(p+6,true)&16383,d.getUint16(p+8,true)&16383);
  }
 }
 if(!frame||(ext&&(ext[0]!==frame[0]||ext[1]!==frame[1])))fail('invalid');
 return frame;
}
function svgInfo(a){
 if(a.byteLength>2*1024*1024)fail('limit');
 let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(a)}catch{fail('invalid')}
 s=s.replace(/^<\?xml\s+version=["']1\.[01]["'](?:\s+encoding=["']utf-8["'])?(?:\s+standalone=["'](?:yes|no)["'])?\s*\?>/i,'');
 if(/<!DOCTYPE|<!ENTITY|<\?/i.test(s))fail('unsafeSvg');
 const doc=new DOMParser().parseFromString(s,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||root.namespaceURI!==NS||doc.getElementsByTagName('parsererror').length)fail('invalid');
 let count=0,totalAttrs=0;
 function visit(el,depth){
  if(++count>5000||depth>64)fail('limit');
  if(el.namespaceURI!==NS||el.prefix||!nodes.has(el.localName)||(depth&&el.localName==='svg'))fail('unsafeSvg');
  for(const attr of el.attributes){
   if(attr.name==='xmlns'&&attr.value===NS)continue;
   let v=attr.value.trim();
   if(++totalAttrs>40000||v.length>200000)fail('limit');
   if(attr.namespaceURI||!attrs.has(attr.name)||/[\\\x00-\x1f]/.test(v)||/[@:;/'"<>]/.test(v))fail('unsafeSvg');
   if(/url/i.test(v)&&!/^url\(#[A-Za-z_][\w.-]*\)$/.test(v))fail('unsafeSvg');
  }
  for(const child of el.children)visit(child,depth+1);
 }
 visit(root,0);
 const raw=root.getAttribute('viewBox'),vb=raw&&raw.trim().split(/[\s,]+/).map(Number);
 if(raw!==null&&(!vb||vb.length!==4||!vb.every(Number.isFinite)||!(vb[2]>0&&vb[3]>0)))fail('invalid');
 function axis(k){
  const val=root.getAttribute(k);if(val===null||val.trim()==='100%')return null;
  if(!/^(?:\d+\.?\d*|\.\d+)(?:px)?$/.test(val.trim()))fail('invalid');
  const n=parseFloat(val);if(!(n>0&&Number.isFinite(n)))fail('invalid');return n;
 }
 let w=axis('width'),h=axis('height');
 if(w==null&&h==null&&vb){w=vb[2];h=vb[3]}else if(w==null&&h!=null&&vb){w=h*vb[2]/vb[3]}else if(h==null&&w!=null&&vb){h=w*vb[3]/vb[2]}
 if(!w||!h)fail('invalid');
 const dims=bounded(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
 if(!vb)root.setAttribute('viewBox','0 0 '+w+' '+h);
 return {root,dims};
}
function safeBlob(root,w,h){
 root.setAttribute('width',String(w));root.setAttribute('height',String(h));
 return new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'});
}
export async function reversePNG(kind,file,options={}){
 if(!file.size||file.size>(kind==='svg'?2:32)*1024*1024)fail('limit');
 const a=new Uint8Array(await file.arrayBuffer());let root,dims,img,url,c,previewBlob;
 try{
  if(kind==='svg'){({root,dims}=svgInfo(a));previewBlob=safeBlob(root,...dims)}
  else{dims=webpInfo(a);try{img=await createImageBitmap(new Blob([a],{type:'image/webp'}))}catch{fail('invalid')}dims=bounded(img.width,img.height)}
  const [width,height]=target(...dims,options);
  if(root){
   url=URL.createObjectURL(safeBlob(root,width,height));img=new Image();
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('invalid'));img.src=url});
  }
  c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext('2d',{alpha:true});if(!g)fail('unsupported');
  g.drawImage(img,0,0,width,height);
  const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b&&b.type==='image/png'?resolve(b):reject(Error('unsupported')),'image/png'));
  if(blob.size>64*1024*1024)fail('outputLimit');
  return {blob,width,height,sourceWidth:dims[0],sourceHeight:dims[1],previewBlob,extension:'png'};
 }finally{img?.close?.();if(url)URL.revokeObjectURL(url);if(c)c.width=c.height=0}
}
