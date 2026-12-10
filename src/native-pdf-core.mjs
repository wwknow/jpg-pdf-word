export function withDocument(api,bytes,fn){
 const M=api.pdfium,{malloc,free}=M.wasmExports;
 if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>50*1024*1024)throw Error('Choose a PDF up to 50 MB');
 const ptr=malloc(bytes.length);if(!ptr)throw Error('Memory allocation failed');
 let doc=0;try{
  for(let i=0;i<bytes.length;i++)M.setValue(ptr+i,bytes[i],'i8');
  doc=api.FPDF_LoadMemDocument(ptr,bytes.length,'');if(!doc)throw Error('Unable to open PDF');
  const n=api.FPDF_GetPageCount(doc);if(n<1||n>300)throw Error('Page limit exceeded');
  return fn(doc,n);
 }finally{if(doc)api.FPDF_CloseDocument(doc);free(ptr)}
}
function page(api,doc,i,fn){const p=api.FPDF_LoadPage(doc,i);if(!p)throw Error('Page load failed');try{return fn(p)}finally{api.FPDF_ClosePage(p)}}
function save(api,doc){const M=api.pdfium,{malloc,free}=M.wasmExports,wr=api.PDFiumExt_OpenFileWriter();if(!wr)throw Error('Writer failed');let ptr=0;try{if(!api.PDFiumExt_SaveAsCopy(doc,wr))throw Error('Save failed');const n=api.PDFiumExt_GetFileWriterSize(wr);if(n<5||n>100*1024*1024)throw Error('Invalid output size');ptr=malloc(n);if(!ptr||api.PDFiumExt_GetFileWriterData(wr,ptr,n)!==n)throw Error('Output readback failed');const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=M.getValue(ptr+i,'i8');return b}finally{if(ptr)free(ptr);api.PDFiumExt_CloseFileWriter(wr)}}
function getColor(api,obj,stroke=false){const M=api.pdfium,{malloc,free}=M.wasmExports,p=malloc(16);try{if(!(stroke?api.FPDFPageObj_GetStrokeColor:api.FPDFPageObj_GetFillColor)(obj,p,p+4,p+8,p+12))throw Error('Unsupported color');return [0,4,8,12].map(i=>M.getValue(p+i,'i32')>>>0)}finally{free(p)}}
export function recolorText(api,bytes,color){
 if(!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid text color');
 const rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16));
 return withDocument(api,bytes,(doc,n)=>{
  let changed=0;
  for(let i=0;i<n;i++)page(api,doc,i,p=>{
   let count=0;
   const visit=(obj,depth)=>{if(depth>16)throw Error('Nested form limit exceeded');const type=api.FPDFPageObj_GetType(obj);
    if(type===5){const m=api.FPDFFormObj_CountObjects(obj);for(let j=0;j<m;j++)visit(api.FPDFFormObj_GetObject(obj,j),depth+1);return}
    if(type!==1)return;
    const mode=api.FPDFTextObj_GetTextRenderMode(obj);
    if(mode===3||mode===7)return;
    if(![0,1,2,4,5,6].includes(mode))throw Error('Unsupported text render mode');
    if([0,2,4,6].includes(mode)&&!api.FPDFPageObj_SetFillColor(obj,...rgb,getColor(api,obj)[3]))throw Error('Fill edit failed');
    if([1,2,5,6].includes(mode)&&!api.FPDFPageObj_SetStrokeColor(obj,...rgb,getColor(api,obj,true)[3]))throw Error('Stroke edit failed');
    count++;
   };
   const m=api.FPDFPage_CountObjects(p);if(m>100000)throw Error('Object limit exceeded');for(let j=0;j<m;j++)visit(api.FPDFPage_GetObject(p,j),0);
   if(count&&!api.FPDFPage_GenerateContent(p))throw Error('Generate PDF content failed');changed+=count;
  });
  if(!changed)throw Error('No visible native text to recolor');
  const out=save(api,doc);
  // Independent reopen and verify every changed text object retained target color.
  const checked=withDocument(api,out,(other,k)=>{if(k!==n)throw Error('Page count changed');let total=0;for(let i=0;i<k;i++)page(api,other,i,p=>{
   const visit=(obj,depth)=>{if(depth>16)throw Error('Nested form limit exceeded');const type=api.FPDFPageObj_GetType(obj);if(type===5){for(let j=0;j<api.FPDFFormObj_CountObjects(obj);j++)visit(api.FPDFFormObj_GetObject(obj,j),depth+1);return}if(type!==1)return;const mode=api.FPDFTextObj_GetTextRenderMode(obj);if(mode===3||mode===7)return;const eq=stroke=>getColor(api,obj,stroke).slice(0,3).every((c,j)=>c===rgb[j]);if([0,2,4,6].includes(mode)&&!eq(false)||[1,2,5,6].includes(mode)&&!eq(true))throw Error('Text color output mismatch');total++};for(let j=0;j<api.FPDFPage_CountObjects(p);j++)visit(api.FPDFPage_GetObject(p,j),0)
  });return total});
  if(checked!==changed)throw Error('Text object count changed');return {bytes:out,changed};
 });
}
export function redactNativeProbe(api,bytes,rectangles){
 return withDocument(api,bytes,(doc,n)=>{
  const M=api.pdfium,{malloc,free}=M.wasmExports;
  if(!Array.isArray(rectangles)||!rectangles.length||rectangles.length>100)throw Error('Invalid rectangles');
  for(const r of rectangles){if(!Number.isInteger(r.page)||r.page<1||r.page>n||![r.left,r.bottom,r.right,r.top].every(Number.isFinite)||r.left>=r.right||r.bottom>=r.top)throw Error('Invalid rectangle')}
  for(let i=0;i<n;i++)page(api,doc,i,p=>{
   const selected=rectangles.filter(r=>r.page===i+1);if(!selected.length)return;
   if(api.FPDFPage_GetRotation(p)!==0)throw Error('Rotate page to zero before redaction');
   for(const r of selected){
    const a=api.FPDFPage_CreateAnnot(p,28);if(!a)throw Error('Create redaction annotation failed');
    const rect=malloc(16);
    try{[r.left,r.top,r.right,r.bottom].forEach((v,k)=>M.setValue(rect+k*4,v,'float'));if(!api.FPDFAnnot_SetRect(a,rect))throw Error('Set redaction region failed');if(!api.FPDFAnnot_SetColor(a,0,0,0,0,255))throw Error('Set redaction color failed')}finally{free(rect);api.FPDFPage_CloseAnnot(a)}
   }
   if(!api.EPDFPage_ApplyRedactions(p)||!api.FPDFPage_GenerateContent(p))throw Error('Native redaction failed');
  });return save(api,doc)
 });
}
export function inspectPdf(api,bytes){return withDocument(api,bytes,(doc,n)=>{const M=api.pdfium,{malloc,free}=M.wasmExports,all=[];for(let i=0;i<n;i++)page(api,doc,i,p=>{const t=api.FPDFText_LoadPage(p);let ptr=0;try{const count=api.FPDFText_CountChars(t);ptr=malloc((count+1)*2);api.FPDFText_GetText(t,0,count,ptr);const text=M.UTF16ToString(ptr);const objects=[];for(let j=0;j<api.FPDFPage_CountObjects(p);j++){const obj=api.FPDFPage_GetObject(p,j),type=api.FPDFPageObj_GetType(obj);objects.push({type,color:[1,2].includes(type)?getColor(api,obj):null})}all.push({text,objects})}finally{if(ptr)free(ptr);api.FPDFText_ClosePage(t)}});return all})}
