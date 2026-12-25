import {convertImage} from '/image-conversion/converter.mjs';
const checks=[],out=document.querySelector('#qa-result');
function ok(v,n){if(!v)throw Error(n);checks.push(n)}
async function reject(f,code,n){try{await f()}catch(e){ok(e.message===code,n+' ('+e.message+')');return}throw Error(n+' unexpectedly accepted')}
const ns='http://www.w3.org/2000/svg',file=s=>new File([s],'drawing.svg',{type:'image/svg+xml'}),svg=(attrs,body)=>file('<svg xmlns="'+ns+'" '+attrs+'>'+body+'</svg>'),shape='<rect x="1" y="1" width="6" height="4" fill="#ff0000"/>';
const png=(f,ops)=>convertImage('svg-to-png',f,ops),web=(f,ops)=>convertImage('webp-to-png',f,ops);
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
async function pixels(b){const i=await createImageBitmap(b),c=canvas(i.width,i.height),g=c.getContext('2d');g.drawImage(i,0,0);i.close();return {w:c.width,h:c.height,data:g.getImageData(0,0,c.width,c.height).data}}
try{
 const s=svg('viewBox="0 0 10 8"',shape);let o=await png(s),p=await pixels(o.blob),bytes=new Uint8Array(await o.blob.arrayBuffer());
 ok(o.blob.type==='image/png'&&bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10','SVG output real PNG bytes');
 ok(p.w===10&&p.h===8,'viewBox intrinsic dimensions');ok(p.data[3]===0&&p.data[(2*10+2)*4]===255&&p.data[(2*10+2)*4+3]===255,'transparent corner, red opaque interior');
 ok(o.previewBlob?.type==='image/svg+xml','sanitized original preview');
 o=await png(s,{width:'20'});p=await pixels(o.blob);ok(p.w===20&&p.h===16,'width-only proportional vector rasterization');
 o=await png(s,{height:'4'});ok(o.width===5&&o.height===4,'height-only proportional resize');
 o=await png(s,{width:'23',height:'19'});ok(o.width===23&&o.height===19,'custom two-dimensional viewport');
 o=await png(svg('width="20px" viewBox="0 0 10 8"',shape));ok(o.width===20&&o.height===16,'one intrinsic dimension and viewBox');
 o=await png(svg('width="8" height="8"','<defs><linearGradient id="g"><stop offset="0" stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></defs><rect width="8" height="8" fill="url(#g)"/>'));ok((await pixels(o.blob)).data[3]===255,'local gradient supported');
 for(const [f,code,name] of [[svg('viewBox="0 0 4 4"','<script/>'),'unsafeSvg','script element denied (empty fixture)'],[svg('viewBox="0 0 4 4"','<foreignObject/>'),'unsafeSvg','foreign content denied'],[svg('viewBox="0 0 4 4"','<image href="https://example.invalid/fixture.png"/>'),'unsafeSvg','external resource denied before rendering'],[svg('width="8192" height="8192"',shape),'limit','intrinsic pixel limit'],[file('<svg>'),'invalid','malformed XML'],[file('<!DOCTYPE svg><svg xmlns="'+ns+'" width="1" height="1"/>'),'unsafeSvg','DOCTYPE denied'],[file('not svg'),'invalid','spoofed SVG'],[svg('width="10" height="0"',shape),'invalid','invalid dimension']])await reject(()=>png(f),code,name);
 await reject(()=>png(s,{width:'20000'}),'limit','output dimension cap');
 const c=canvas(11,9),g=c.getContext('2d');g.fillStyle='rgba(24,164,80,.5)';g.fillRect(2,2,7,5);
 const b=await new Promise(r=>c.toBlob(r,'image/webp',.86)),f=new File([b],'sample.webp',{type:'image/webp'}),src=await pixels(f);
 o=await web(f);p=await pixels(o.blob);bytes=new Uint8Array(await o.blob.arrayBuffer());
 ok(bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10'&&p.w===11&&p.h===9,'genuine WebP to real PNG');
 ok(p.data.every((v,i)=>v===src.data[i]),'all decoded WebP channels match PNG at native size');
 ok(p.data[3]===0&&p.data[(3*11+3)*4+3]>0&&p.data[(3*11+3)*4+3]<255,'WebP transparent and partial alpha preserved');
 o=await web(f,{width:'22'});ok(o.width===22&&o.height===18,'WebP resize');
 await reject(()=>web(new File([s],'fake.webp')),'invalid','spoofed WebP');
 const trunc=new Uint8Array(await f.arrayBuffer()).slice(0,-1);await reject(()=>web(new File([trunc],'short.webp')),'invalid','truncated RIFF rejected');
 await reject(()=>web(new File([Uint8Array.from(atob('UklGRsQAAABXRUJQVlA4WAoAAAACAAAAAwAAAgAAQU5JTQYAAAAAAAAAAABBTk1GSgAAAAAAAAAAAAMAAAIAAGQAAAJWUDggMgAAADABAJ0BKgQAAwABQCYloAADcAD+8ut///mwP/bz/wR6Af//0uD//pcH//S4P/SkAAAAQU5NRkYAAAAAAAAAAAADAAACAABkAAAAVlA4IC4AAAA0AQCdASoEAAMAAAAmJaAAA3AA/vtV4///S4P/+lwf/9Lg/9Lg//rV5Vesq6AA'),c=>c.charCodeAt(0))],'two-frames.webp')),'animated','genuine two-frame animated WebP rejected');
 // A header claiming animation must not be handed to the browser's still decoder.
 const hdr=new Uint8Array(30);hdr.set([82,73,70,70,22,0,0,0,87,69,66,80,86,80,56,88,10,0,0,0,2]);
 await reject(()=>web(new File([hdr],'animated.webp')),'animated','animation flag explicit rejection');
 out.textContent=JSON.stringify({status:'PASS',checks});
}catch(e){out.textContent=JSON.stringify({status:'FAIL',error:e.message,checks})}
