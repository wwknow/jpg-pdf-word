import * as L from './vendor/pdf-lib.esm.min.js';
import {executeV20} from './engine-v20.mjs';
import {executeSecurity} from './engine-security.js';
import {execute} from './engine.js';
import {openRender} from './engine-advanced.js';
import * as q from './vendor/qpdf/index.js';
const report=document.getElementById('qa-result'),checks=[];
const assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
const file=(b,n='qa.pdf')=>new File([b],n,{type:'application/pdf'});
try{
 const d=await L.PDFDocument.create({updateMetadata:false}),f=await d.embedFont(L.StandardFonts.Helvetica);
 const p=d.addPage([300,300]);p.drawText('COLOR SAMPLE',{x:20,y:180,size:16,font:f});p.drawRectangle({x:20,y:30,width:50,height:40,color:L.rgb(0,1,0)});
 d.addPage([300,300]).drawText('SECOND PAGE',{x:20,y:180,size:16,font:f});
 const b=await d.save();
 const color=await executeV20('text-color',[file(b)],{color:'#a032f0'});
 const pdf=await openRender(file(color.bytes));
 assert(pdf.numPages===2,'native color worker page count');
 const pg=await pdf.getPage(1);
 assert((await pg.getTextContent()).items.some(t=>t.str==='COLOR SAMPLE'),'native color worker text retained');
 const ops=await pg.getOperatorList();
 const v=pg.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=v.width;canvas.height=v.height;const ctx=canvas.getContext('2d');
 await pg.render({canvasContext:ctx,viewport:v,background:'#fff'}).promise;
 const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let purple=0,green=0;for(let i=0;i<data.length;i+=4){if(Math.abs(data[i]-160)<5&&Math.abs(data[i+1]-50)<5&&Math.abs(data[i+2]-240)<5)purple++;if(data[i]<5&&data[i+1]>250&&data[i+2]<5)green++}
 assert(purple>20&&green>100,'native color visible and original vector retained');
 await pdf.destroy();
 const enc=await executeSecurity('encrypt-pdf',[file(b)],{password:'fixture-user-only',owner:'fixture-owner-only'});
 assert((await q.inspect(enc.bytes)).encrypted,'encrypted fixture created');
 let rejected=false;try{await executeSecurity('remove-restrictions',[file(enc.bytes)],{password:'fixture-user-only'})}catch{rejected=true}
 assert(rejected,'owner-only operation rejects user password');
 const dec=await executeSecurity('remove-restrictions',[file(enc.bytes)],{password:'fixture-owner-only'});
 assert(!(await q.inspect(dec.bytes)).encrypted,'owner-authorized output valid');
 assert((await L.PDFDocument.load(dec.bytes)).getPageCount()===2,'owner-authorized output page count');
 const merged=await execute('merge-pdf',[file(b,'a.pdf'),file(b,'b.pdf')]);
 assert((await L.PDFDocument.load(merged.bytes)).getPageCount()===4,'existing merge regression');
 const rotated=await execute('rotate-pdf',[file(b)],{angle:'90',pages:'1'});
 const rd=await L.PDFDocument.load(rotated.bytes);
 assert(rd.getPages()[0].getRotation().angle===90&&rd.getPages()[1].getRotation().angle===0,'existing selective rotate regression');
 report.textContent=JSON.stringify({status:'PASS',checks});
}catch(e){report.textContent=JSON.stringify({status:'FAIL',checks,error:e.message,stack:e.stack})}
