import {convertImage,outputName,inspectHeader} from '/image-conversion/converter.mjs';
import {zipSync,unzipSync} from '/vendor/fflate.mjs';
const report=document.getElementById('qa-result'),checks=[];
function ok(v,n){if(!v)throw Error(n);checks.push(n)}
async function blob(c,type){return new Promise(r=>c.toBlob(r,type,.95))}
async function pixels(b){const i=await createImageBitmap(b),c=document.createElement('canvas');c.width=i.width;c.height=i.height;const ctx=c.getContext('2d');ctx.drawImage(i,0,0);i.close();return {w:c.width,h:c.height,corner:[...ctx.getImageData(1,1,1,1).data],center:[...ctx.getImageData(25,24,1,1).data]}}
try{
 const c=document.createElement('canvas');c.width=96;c.height=64;const x=c.getContext('2d');x.fillStyle='#ef3010';x.fillRect(16,12,42,40);x.fillStyle='#168035';x.fillRect(60,8,28,45);
 const png=new File([await blob(c,'image/png')],'same.png',{type:'image/png'});x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,96,64);
 const jpg=new File([await blob(c,'image/jpeg')],'same.jpg',{type:'image/jpeg'}),files={};
 for(const [slug,input,type] of [['png-to-jpg',png,'image/jpeg'],['jpg-to-png',jpg,'image/png'],['png-to-svg',png,'image/svg+xml'],['png-to-webp',png,'image/webp']]){
  const o=await convertImage(slug,input,{background:'#0000ff',quality:95,colors:16,detail:'high'}),a=new Uint8Array(await o.blob.arrayBuffer());
  ok(o.blob.type===type,slug+' MIME');
  let p;
  if(type==='image/svg+xml'){
   const text=await o.blob.text(),doc=new DOMParser().parseFromString(text,type);
   ok(doc.querySelectorAll('path').length>0&&!doc.querySelector('image,script,foreignObject')&&!doc.querySelector('parsererror'),slug+' genuine vector paths');
   const url=URL.createObjectURL(o.blob);
   try{const im=new Image();im.src=url;await im.decode();ok(im.naturalWidth===96&&im.naturalHeight===64,slug+' dimensions')}finally{URL.revokeObjectURL(url)}
  }else{
   p=await pixels(o.blob);ok(p.w===96&&p.h===64,slug+' dimensions');
   if(type==='image/jpeg')ok(a[0]===255&&a[1]===216&&p.corner[2]>230&&p.corner[0]<20,slug+' JPEG signature and background');
   if(type==='image/png')ok([137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v),slug+' PNG signature');
   if(type==='image/webp')ok(String.fromCharCode(...a.slice(0,4))==='RIFF'&&String.fromCharCode(...a.slice(8,12))==='WEBP'&&p.corner[3]===0,slug+' WebP signature and transparency');
  }
  files[slug+'.'+o.extension]=a;
 }
 const used=new Set();ok(outputName('same.png','jpg',used)==='same.jpg'&&outputName('same.png','jpg',used)==='same-2.jpg','duplicate names');
 const z=unzipSync(zipSync(files,{level:0}));ok(Object.keys(z).length===4&&Object.keys(files).every(k=>z[k].length===files[k].length),'ZIP readback');
 let rejected=false;try{await convertImage('png-to-jpg',new File(['bad'],'bad.png'))}catch{rejected=true}ok(rejected,'invalid file rejected');
 report.textContent=JSON.stringify({status:'PASS',checks});
}catch(e){report.textContent=JSON.stringify({status:'FAIL',error:e.message,checks})}
