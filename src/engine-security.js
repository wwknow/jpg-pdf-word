
export async function executeSecurity(slug,files,o={},progress=()=>{}){
 if(files.length!==1)throw Error('Choose one PDF');
 if(files[0].size>100*1024*1024)
   throw Error('PDF exceeds the 100 MB tool limit');

 const bytes=new Uint8Array(await files[0].arrayBuffer());
 const password=String(o.password||'');
 const owner=String(o.owner||'');

 if(slug==='encrypt-pdf'){
   if(!password||!owner||password===owner)
     throw Error('Enter distinct, nonempty user and owner passwords');

   if(new TextEncoder().encode(password).length>127||
      new TextEncoder().encode(owner).length>127)
     throw Error('Password is too long');
 }

 if(slug==='remove-restrictions'&&(!password||new TextEncoder().encode(password).length>127))
   throw Error('Enter the document owner password (max 127 UTF-8 bytes)');

 if(slug==='decrypt-pdf'&&!password)
   throw Error('Enter the correct PDF password');

 const worker=new Worker(
   new URL('./qpdf-worker.js',import.meta.url),
   {type:'module'}
 );

 try{
   const r=await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{
       reject(Error('Processing timed out'));
     },180000);

     worker.onmessage=e=>{
       clearTimeout(timer);
       if(e.data.error)reject(Error(e.data.error));
       else resolve(e.data);
     };

     worker.onerror=()=>{
       clearTimeout(timer);
       reject(Error('PDF worker failed'));
     };

     worker.postMessage(
       {slug,bytes,password,owner},
       [bytes.buffer]
     );
   });

   progress(1,1);

   return {
     bytes:r.bytes,
     name:slug+'.pdf',
     type:'application/pdf'
   };
 }finally{
   worker.terminate();
 }
}
