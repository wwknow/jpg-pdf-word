import * as L from './vendor/pdf-lib.esm.min.js';
import {executeV20} from './engine-v20.mjs';
import {features} from './sanitize-core.mjs';
import {openRender} from './engine-advanced.js';
const report=document.getElementById('qa-result'),checks=[];
function assert(x,m){if(!x)throw Error(m);checks.push(m)}
try{
 const {PDFDocument,PDFName,PDFString,StandardFonts,rgb}=L,N=PDFName.of;
 const d=await PDFDocument.create({updateMetadata:false}),p=d.addPage([300,300]),font=await d.embedFont(StandardFonts.Helvetica);
 p.drawRectangle({x:20,y:210,width:80,height:60,color:rgb(0,1,0)});
 p.drawText('VISIBLE CONTENT',{x:20,y:160,font,size:14});
 const group=d.context.register(d.context.obj({Type:'OCG',Name:PDFString.of('Hidden layer')}));
 d.catalog.set(N('OCProperties'),d.context.obj({OCGs:[group],D:{BaseState:'ON',OFF:[group],Order:[group]}}));
 p.node.Resources().set(N('Properties'),d.context.obj({Hidden:group}));
 p.pushOperators(L.PDFOperator.of('BDC',[N('OC'),N('Hidden')]));
 p.drawRectangle({x:20,y:20,width:80,height:60,color:rgb(1,0,0)});
 p.drawText('HIDDEN SAMPLE',{x:20,y:100,font,size:14});
 p.pushOperators(L.PDFOperator.of('EMC',[]));
 d.setTitle('QA metadata');await d.attach(new Uint8Array([1,2,3]),'qa.txt');
 const bytes=await d.save(),file=new File([bytes],'qa.pdf',{type:'application/pdf'});
 const before=features(await PDFDocument.load(bytes,{updateMetadata:false}));
 assert(before.layers&&before.fonts&&before.metadata&&before.attachments,'fixture has layers, fonts, metadata and attachment');
 const opts=Object.fromEntries(['flattenForms','metadata','annotations','javascript','attachments','links','structure','markinfo'].map(k=>[k,'yes']));
 let rejected=false;try{await executeV20('sanitize-pdf',[file],{...opts,visualRebuild:'yes'})}catch{rejected=true}
 assert(rejected,'explicit confirmation required');
 const selective=await executeV20('sanitize-pdf',[file],opts);
 const sel=features(await PDFDocument.load(selective.bytes,{updateMetadata:false}));
 assert(sel.layers&&sel.fonts&&!sel.metadata&&!sel.attachments,'selective cleanup preserves layers and fonts');
 const rebuilt=await executeV20('sanitize-pdf',[file],{...opts,visualRebuild:'yes',visualConsent:'yes'});
 const after=features(await PDFDocument.load(rebuilt.bytes,{updateMetadata:false}));
 assert(!Object.values(after).some(Boolean),'all tracked structures removed');
 const pdf=await openRender(new File([rebuilt.bytes],'out.pdf'));
 assert(pdf.numPages===1,'page count preserved');
 const pg=await pdf.getPage(1),items=(await pg.getTextContent()).items;
 assert(!items.some(x=>x.str?.trim()),'no original searchable text');
 const view=pg.getViewport({scale:1}),canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;
 const ctx=canvas.getContext('2d');await pg.render({canvasContext:ctx,viewport:view,background:'#fff'}).promise;
 const green=ctx.getImageData(50,50,1,1).data,hidden=ctx.getImageData(50,250,1,1).data;
 assert(green[1]>220&&green[0]<40&&green[2]<40,'visible green rectangle preserved');
 assert(hidden[0]>230&&hidden[1]>230&&hidden[2]>230,'hidden red rectangle not rendered');
 assert(Object.keys(await pdf.getAttachments()||{}).length===0,'no attachments');
 await pdf.destroy();
 report.textContent=JSON.stringify({status:'PASS',checks,features:after});
}catch(e){report.textContent=JSON.stringify({status:'FAIL',checks,error:e.message,stack:e.stack})}
