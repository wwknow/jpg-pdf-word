import * as L from './vendor/pdf-lib.esm.min.js';
const report=document.createElement('pre');report.id='qa-result';document.body.append(report);
const wait=async(fn,n=120)=>{for(let i=0;i<n;i++){if(fn())return;await new Promise(r=>setTimeout(r,100))}throw Error('Timed out')};
const results=[];const assert=(v,m)=>{if(!v)throw Error(m);results.push(m)};
const buttons=()=>[...document.querySelectorAll('#workbench button')];
const btn=label=>buttons().find(x=>x.textContent===label);
const idle=()=>wait(()=>btn('Export PDF')&&!btn('Export PDF').disabled&&document.querySelector('#workbench .status').textContent==='Ready');
const click=async label=>{btn(label).click();await idle()};
let lastBlob=null;const original=URL.createObjectURL.bind(URL);URL.createObjectURL=x=>{if(x instanceof Blob&&x.type==='application/pdf')lastBlob=x;return original(x)};
const errors=[];window.addEventListener('error',e=>errors.push(String(e.message)));window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
try{
 await wait(()=>btn('Export PDF')&&!btn('Export PDF').disabled);
 const d=await L.PDFDocument.create();const a=d.addPage([300,400]),b=d.addPage([400,500]);a.drawText('First page');b.drawText('Second page');
 const f=new File([await d.save()],'qa.pdf',{type:'application/pdf'}),input=document.querySelector('#workbench input[type=file][multiple]'),dt=new DataTransfer();dt.items.add(f);input.files=dt.files;input.dispatchEvent(new Event('change'));
 await idle();assert(document.querySelectorAll('.wb-page canvas').length===2,'two page thumbnails');assert(document.querySelector('.wb-preview canvas').width>0,'large preview rendered');
 await click('Select all');await click('Rotate right');await click('Duplicate');assert(document.querySelectorAll('.wb-page').length===4,'duplicate pages');
 await click('Undo');assert(document.querySelectorAll('.wb-page').length===2,'undo');
 await click('Redo');assert(document.querySelectorAll('.wb-page').length===4,'redo');
 await click('Delete');assert(document.querySelectorAll('.wb-page').length===2,'delete selected');
 await click('Blank page');assert(document.querySelectorAll('.wb-page').length===3,'insert blank');
 const text=document.querySelector('.wb-edit input[type=text]');text.value='Browser QA overlay';
 await click('Add text');await click('Export PDF');await wait(()=>lastBlob!==null);
 const result=await L.PDFDocument.load(await lastBlob.arrayBuffer());assert(result.getPageCount()===3,'download PDF readback');assert(result.getPages().filter(p=>p.getRotation().angle===90).length===2,'rotation preserved');
 assert(errors.length===0,'no runtime exceptions');report.textContent=JSON.stringify({status:'PASS',checks:results});
}catch(e){report.textContent=JSON.stringify({status:'FAIL',message:e.message,checks:results,errors,ui:document.querySelector('#workbench .status')?.textContent})}
