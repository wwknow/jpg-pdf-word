
import * as q from './vendor/qpdf/index.js';
import {removeRestrictions} from './owner-restrictions.mjs';

self.onmessage=async e=>{
 const {slug,bytes,password,owner}=e.data;
 try{
   let r;

   if(slug==='encrypt-pdf'){
     r=await q.encrypt(bytes,{
       userPassword:password,
       ownerPassword:owner
     });

     const locked=await q.inspect(r.bytes);
     const opened=await q.inspect(r.bytes,password);

     if(!locked.encrypted||!locked.needsPassword||
        !opened.pageCount)
       throw Error('Encryption verification failed');

   }else if(slug==='remove-restrictions'){
     r=await removeRestrictions(q,bytes,password);
   }else if(slug==='decrypt-pdf'){
     const info=await q.inspect(bytes,password);

     if(!info.encrypted)
       throw Error('PDF is not encrypted');

     r=await q.decrypt(bytes,password);

     if((await q.inspect(r.bytes)).encrypted)
       throw Error('Decryption verification failed');

   }else if(
     slug==='linearize-pdf'||
     slug==='repair-pdf'
   ){
     r=await q.optimize(bytes,{
       objectStreams:'generate',
       compressStreams:true,
       recompressFlate:true,
       removeUnreferenced:true,
       linearize:slug==='linearize-pdf'
     });

     await q.check(r.bytes);

   }else{
     throw Error('Unsupported tool');
   }

   if(!r.bytes?.length)
     throw Error('Empty PDF output');

   self.postMessage(
     {bytes:r.bytes},
     [r.bytes.buffer]
   );

 }catch(err){
   self.postMessage({
     error:err?.code==='WRONG_PASSWORD'
       ?'Incorrect PDF password'
       :'Unable to process this PDF'
   });
 }
};
