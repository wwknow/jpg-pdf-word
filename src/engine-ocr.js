
const base=new URL('./vendor/',import.meta.url).href;
const dir=base+'ocr/';
let tess,pdf;

export async function executeOCR(
 slug,files,o={},progress=()=>{}
){
 if(files.length!==1)
   throw Error('Choose one file');

 const f=files[0];

 if(f.size>50*1024*1024)
   throw Error('Input exceeds 50 MB');

 const lang=String(o.language||'eng');

 if(!['eng','chi_sim','chi_tra',
       'chi_sim+eng','chi_tra+eng'].includes(lang))
   throw Error('Invalid language');

 tess??=import(dir+'tesseract.esm.min.js');

 const mod=await tess;
 const create=mod.createWorker||
              mod.default?.createWorker;

 if(!create)throw Error('OCR engine unavailable');

 
 const searchable=[
   'searchable-pdf',
   'image-to-searchable-pdf'
 ].includes(slug);

 let doc,worker,output,PDFDocument;

 if(searchable){
   ({PDFDocument}=await import(
     base+'pdf-lib.esm.min.js'
   ));
   output=await PDFDocument.create();
 }


 try{
   if(['ocr-pdf','searchable-pdf'].includes(slug)){
     pdf??=import(base+'pdf.mjs').then(p=>{
       p.GlobalWorkerOptions.workerSrc=
         base+'pdf.worker.mjs';
       return p;
     });

     doc=await (await pdf).getDocument({
       data:new Uint8Array(await f.arrayBuffer()),
       isEvalSupported:false,
       cMapUrl:base+'cmaps/',
       cMapPacked:true,
       standardFontDataUrl:base+'standard_fonts/',
       wasmUrl:base+'wasm/'
     }).promise;

     if(doc.numPages>30)
       throw Error('Maximum 30 pages per OCR job');
   }

   worker=await create(lang,1,{
     workerPath:dir+'worker.min.js',
     corePath:dir+'core',
     langPath:dir+'lang',
     cacheMethod:'none',
     workerBlobURL:false
   });

   const count=doc?doc.numPages:1;
   const results=[];

   for(let i=1;i<=count;i++){
     let page,canvas,bitmap;

     try{
       canvas=document.createElement('canvas');

       if(doc){
         page=await doc.getPage(i);

         const v=page.getViewport({scale:1});
         const scale=Math.min(
           2.5,Math.sqrt(16000000/(v.width*v.height))
         );
         const view=page.getViewport({scale});

         canvas.width=Math.ceil(view.width);
         canvas.height=Math.ceil(view.height);

         await page.render({
           canvasContext:canvas.getContext(
             '2d',{alpha:false}
           ),
           viewport:view,
           background:'#fff'
         }).promise;

       }else{
         bitmap=await createImageBitmap(f);

         const scale=Math.min(
           1,Math.sqrt(
             16000000/(bitmap.width*bitmap.height)
           )
         );

         canvas.width=Math.max(
           1,Math.floor(bitmap.width*scale)
         );

         canvas.height=Math.max(
           1,Math.floor(bitmap.height*scale)
         );

         const g=canvas.getContext('2d',{alpha:false});

         g.fillStyle='#fff';
         g.fillRect(0,0,canvas.width,canvas.height);

         g.drawImage(
           bitmap,0,0,canvas.width,canvas.height
         );
       }

       
       const {data}=await worker.recognize(
         canvas,
         searchable
           ?{pdfTitle:'OCR document',pdfTextOnly:false}
           :{},
         searchable
           ?{text:true,pdf:true}
           :{text:true}
       );

       if(searchable){
         if(!data.pdf?.length)
           throw Error('OCR PDF generation failed');

         const p=await PDFDocument.load(
           Uint8Array.from(data.pdf)
         );

         if(p.getPageCount()!==1)
           throw Error('Unexpected OCR page count');

         const [copied]=await output.copyPages(p,[0]);

         if(doc){
           const v=page.getViewport({scale:1});
           const old=copied.getSize();

           copied.scale(
             v.width/old.width,
             v.height/old.height
           );
         }

         output.addPage(copied);
       }


       results.push(data.text.trim());
       progress(i,count);

     }finally{
       if(bitmap)bitmap.close();
       if(canvas)canvas.width=canvas.height=0;
       page?.cleanup();
     }
   }

   if(!results.some(x=>x.trim()))
     throw Error(
       'No text recognized; try another language or clearer scan'
     );

   
   if(searchable){
     return {
       bytes:await output.save(),
       name:'searchable.pdf',
       type:'application/pdf'
     };
   }

   return {
     bytes:new TextEncoder().encode(
       results.join('\n\n\f\n\n')
     ),
     name:'ocr-text.txt',
     type:'text/plain;charset=utf-8'
   };

 }finally{
   if(worker)await worker.terminate();
   if(doc)await doc.destroy();
 }
}
