const formats={'epub-to-pdf':['epub'],'fb2-to-pdf':['fb2'],'mobi-to-pdf':['mobi'],'xps-to-pdf':['xps','oxps'],'heic-to-pdf':['heic','heif'],'font-to-outline':['pdf'],'pdf-to-svg':['pdf'],'wps-to-pdf':['wps'],'email-to-pdf':['eml','msg']};
const safeName=(name)=>name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/^\.+/,'').slice(0,100)||'document';
function localColor(bytes,color){return new Promise((resolve,reject)=>{const w=new Worker(new URL('./native-pdf-worker.mjs',import.meta.url),{type:'module'});let timer=setTimeout(()=>{w.terminate();reject(Error('PDF processing timed out'))},90000);const finish=(err,result)=>{clearTimeout(timer);w.terminate();err?reject(Error(err)):resolve(result)};w.onerror=()=>finish('PDF engine failed');w.onmessage=({data})=>finish(data.error,data.bytes);w.postMessage({bytes,color},[bytes.buffer])})}
export async function executeV20(slug,files,o={},progress=()=>{}){
 if(!files.length||files.length>10)throw Error('Choose 1–10 files');
 if(['text-color','sanitize-pdf'].includes(slug)){if(files.length!==1||files[0].size>50*1024*1024)throw Error('Choose one PDF up to 50 MB');const a=new Uint8Array(await files[0].arrayBuffer());let b;if(slug==='text-color')b=await localColor(a,String(o.color||'#000000'));else if(o.visualRebuild==='yes'){
 const keys=['flattenForms','metadata','annotations','javascript','attachments','links','structure','markinfo'];

 if(o.visualConsent!=='yes'||!keys.every(k=>o[k]==='yes'))
  throw Error('Select all eight cleanup options and confirm image-only rebuild.');

 const {sanitizePdf,features}=await import('./sanitize-core.mjs');
 const clean=await sanitizePdf(a,o);

 const rebuilt=await (
  await import('./engine-privacy.js')
 ).executePrivacy(
  'deskew-pdf',
  [new File([clean.bytes],'visual.pdf',{type:'application/pdf'})],
  {angle:0},
  progress
 );

 const {PDFDocument}=await import('./vendor/pdf-lib.esm.min.js');

 const final=await sanitizePdf(rebuilt.bytes,o);
 const result=await PDFDocument.load(
  final.bytes,{updateMetadata:false}
 );

 if(Object.values(features(result)).some(Boolean))
  throw Error('Unexpected document features after visual rebuild');

 return {...rebuilt,bytes:final.bytes,name:'sanitized-visible-pages.pdf'};

 }else b=(await (await import('./sanitize-core.mjs')).sanitizePdf(a,o)).bytes;progress(1,1);return {bytes:b,name:slug+'.pdf',type:'application/pdf'}}
 if(files.reduce((n,f)=>n+f.size,0)>40*1024*1024)throw Error('Maximum total input 40 MB');
 const entries={},outputs=[];let total=0;
 for(const [i,f] of files.entries()){const ext=f.name.toLowerCase().split('.').at(-1);if(!formats[slug]?.includes(ext)||f.size>20*1024*1024)throw Error('Unsupported input or file larger than 20 MB');const office=slug==='wps-to-pdf';const r=await fetch(new URL(office?'./api/office':'./api/advanced',import.meta.url),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/octet-stream','X-WWKNOW-Format':ext,...(!office?{'X-WWKNOW-Tool':slug}:{}),...(slug==='email-to-pdf'?{'X-WWKNOW-Paper':o.paper||'a4','X-WWKNOW-CC':o.cc==='yes'?'yes':'no','X-WWKNOW-Attachments':o.attachments==='yes'?'yes':'no'}:{})},body:f,signal:AbortSignal.timeout(95000)});if(!r.ok)throw Error('Conversion failed (HTTP '+r.status+')');const b=new Uint8Array(await r.arrayBuffer()),z=slug==='pdf-to-svg';if(z?!(b[0]===80&&b[1]===75):new TextDecoder().decode(b.slice(0,5))!=='%PDF-')throw Error('Invalid output');total+=b.length;if(total>100*1024*1024)throw Error('Total output exceeds 100 MB');const name=(files.length>1?String(i+1).padStart(2,'0')+'-':'')+safeName(f.name.replace(/\.[^.]+$/,''))+(z?'.zip':'.pdf');entries[name]=b;outputs.push({bytes:b,name,type:z?'application/zip':'application/pdf'});progress(i+1,files.length)}
 if(outputs.length===1)return outputs[0];const {zipSync}=await import('./vendor/fflate.mjs');return {bytes:zipSync(entries,{level:1}),name:slug+'.zip',type:'application/zip'}
}
