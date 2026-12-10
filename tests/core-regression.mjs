import * as L from './vendor/pdf-lib.esm.min.js';
import {execute} from './engine.js';
import {openRender} from './engine-advanced.js';
import {unzipSync} from './vendor/fflate.mjs';
const output=document.getElementById('qa-result'),results=[];
const file=(bytes,name='qa.pdf',type='application/pdf')=>new File([bytes],name,{type});
const d=await L.PDFDocument.create({updateMetadata:false}),font=await d.embedFont(L.StandardFonts.Helvetica);
for(let i=0;i<3;i++){const p=d.addPage([300,400]);p.drawText('PAGE '+(i+1),{x:30,y:300,font,size:20});p.drawRectangle({x:50,y:100,width:100,height:40,color:L.rgb(0,.8,0)});}
d.setTitle('Regression fixture');d.setAuthor('QA');
const bytes=await d.save(),pdf=file(bytes),a=[pdf],two=[pdf,file(bytes,'second.pdf')];
const json=x=>JSON.parse(new TextDecoder().decode(x.bytes));
const read=async x=>L.PDFDocument.load(x.bytes,{updateMetadata:false});
const count=async(x,n)=>(await read(x)).getPageCount()===n;
async function text(x){const doc=await openRender(file(x.bytes));try{return await Promise.all(Array.from({length:doc.numPages},async(_,i)=>(await(await doc.getPage(i+1)).getTextContent()).items.map(t=>t.str||'').join(' ')))}finally{await doc.destroy()}}
const zip=x=>Object.entries(unzipSync(x.bytes));
const checkZip=(x,n,ext)=>zip(x).length===n&&zip(x).every(([k,v])=>k.endsWith(ext)&&v.length>10);
const cases=[
 ['merge-pdf',two,{},x=>count(x,6)],
 ['split-pdf',a,{},async x=>checkZip(x,3,'.pdf')&&(await Promise.all(zip(x).map(async([k,v])=>(await L.PDFDocument.load(v)).getPageCount()===1))).every(Boolean)],
 ['extract-pages',a,{pages:'3,1'},async x=>(await text(x)).join('|')==='PAGE 3|PAGE 1'],
 ['delete-pages',a,{pages:'2'},async x=>(await text(x)).join('|')==='PAGE 1|PAGE 3'],
 ['organize-pdf',a,{pages:'2,3,1'},async x=>(await text(x)).join('|')==='PAGE 2|PAGE 3|PAGE 1'],
 ['reverse-pages',a,{},async x=>(await text(x)).join('|')==='PAGE 3|PAGE 2|PAGE 1'],
 ['rotate-pdf',a,{pages:'2',angle:'90'},async x=>(await read(x)).getPages().map(p=>p.getRotation().angle).join(',')==='0,90,0'],
 ['add-blank-page',a,{},x=>count(x,4)],
 ['alternate-merge',two,{},async x=>(await text(x)).join('|')==='PAGE 1|PAGE 1|PAGE 2|PAGE 2|PAGE 3|PAGE 3'],
 ['crop-pdf',a,{margin:'5'},async x=>(await read(x)).getPages().every(p=>p.getCropBox().width===270&&p.getCropBox().height===360)],
 ['n-up-pdf',a,{nup:'2',paper:'a4'},x=>count(x,2)],
 ['fix-page-size',a,{paper:'letter'},async x=>(await read(x)).getPages().every(p=>p.getWidth()===612&&p.getHeight()===792)],
 ['page-numbers',a,{},async x=>(await text(x)).every((t,i)=>t.includes('PAGE '+(i+1))&&t.endsWith(String(i+1)))],
 ['edit-metadata',a,{title:'Updated title',author:'New author'},async x=>{const r=await read(x);return r.getTitle()==='Updated title'&&r.getAuthor()==='New author'}],
 ['view-metadata',a,{},x=>json(x).title==='Regression fixture'&&json(x).pageCount===3],
 ['page-dimensions',a,{},x=>json(x).length===3&&json(x)[0].width_pt===300],
 ['remove-metadata',a,{},async x=>!(await read(x)).context.trailerInfo.Info],
 ['add-watermark',a,{text:'QA WATERMARK'},x=>count(x,3)],
 ['header-footer',a,{header:'QA Header',footer:'QA Footer'},x=>count(x,3)],
 ['pdf-to-text',a,{},x=>new TextDecoder().decode(x.bytes).includes('PAGE 3')],
 ['prepare-pdf-for-ai',a,{},x=>json(x).length===3&&json(x)[1].text==='PAGE 2'],
 ['pdf-to-jpg',a,{scale:'1'},x=>checkZip(x,3,'.jpg')],
 ['pdf-to-png',a,{scale:'1'},x=>checkZip(x,3,'.png')],
 ['pdf-to-webp',a,{scale:'1'},x=>checkZip(x,3,'.webp')],
 ['pdf-to-bmp',a,{scale:'1'},x=>checkZip(x,3,'.bmp')],
 ['rasterize-pdf',a,{scale:'1'},async x=>(await text(x)).every(t=>t==='')&&await count(x,3)],
 ['pdf-to-zip',two,{},x=>checkZip(x,2,'.pdf')],
 ['linearize-pdf',a,{},async x=>await count(x,3)&&new TextDecoder().decode(x.bytes.slice(0,1000)).includes('/Linearized')],
 ['repair-pdf',a,{},x=>count(x,3)]
];
const canvas=document.createElement('canvas');canvas.width=80;canvas.height=60;canvas.getContext('2d').fillRect(0,0,80,60);
for(const [ext,type] of [['png','image/png'],['jpg','image/jpeg'],['webp','image/webp']]){
 const blob=await new Promise(r=>canvas.toBlob(r,type));
 const im=file(blob,'image.'+ext,type);
 cases.push([ext+'-to-pdf',[im],{},x=>count(x,1)]);
}
const formdoc=await L.PDFDocument.create(),fp=formdoc.addPage([300,400]),form=formdoc.getForm(),tf=form.createTextField('name');tf.setText('QA FORM');tf.addToPage(fp,{x:20,y:80,width:150,height:30});const ff=file(await formdoc.save());
cases.push(['flatten-pdf',[ff],{},async x=>(await read(x)).getForm().getFields().length===0&&(await text(x))[0].includes('QA FORM')]);
for(const [slug,files,opts,validate] of cases){try{const result=await execute(slug,files,opts);if(!await validate(result))throw Error('Readback assertion failed');results.push({slug,status:'PASS'});}catch(e){results.push({slug,status:'FAIL',error:e.message});}output.textContent=JSON.stringify({status:'RUNNING',results});}
for(const [slug,files,opts] of [['extract-pages',a,{pages:'4'}],['organize-pdf',a,{pages:'1,1,2'}],['delete-pages',a,{pages:'1-3'}],['merge-pdf',a,{}],['rotate-pdf',a,{angle:'45'}]]){
 try{await execute(slug,files,opts);results.push({slug,status:'FAIL',negative:true,error:'Invalid input accepted'});}catch(e){results.push({slug,status:'PASS',negative:true});}
}
output.textContent=JSON.stringify({status:results.some(x=>x.status==='FAIL')?'FAIL':'PASS',results});
