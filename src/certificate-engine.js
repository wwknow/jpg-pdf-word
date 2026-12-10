export async function executeCertificate(slug,files,o={},progress=()=>{}){
 const sign=slug==='digital-sign-pdf',pdfs=files.filter(f=>/\.pdf$/i.test(f.name)),certs=files.filter(f=>/\.(p12|pfx)$/i.test(f.name));
 if(!sign&&slug!=='validate-signature-pdf')throw Error('Unsupported certificate operation');
 if(pdfs.length!==1||files.length!==(sign?2:1)||certs.length!==(sign?1:0)||!pdfs[0].size||pdfs[0].size>30*1024*1024)throw Error('Choose one PDF up to 30 MB'+(sign?' and one P12/PFX certificate':''));
 if(sign&&(!certs[0].size||certs[0].size>2*1024*1024))throw Error('Certificate maximum 2 MB');
 const password=String(o.certificatePassword||'');if(password.length>512)throw Error('Certificate password too long');
 const bytes=new Uint8Array(await pdfs[0].arrayBuffer()),cert=sign?new Uint8Array(await certs[0].arrayBuffer()):null;
 const w=new Worker(new URL('./certificate-worker.js',import.meta.url),{type:'module'});
 try{const r=await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Certificate operation timed out')),90000);w.onmessage=e=>{clearTimeout(t);e.data.error?rej(Error(e.data.error)):res(e.data)};w.onerror=()=>{clearTimeout(t);rej(Error('Certificate worker failed'))};w.postMessage({mode:sign?'sign':'verify',bytes,cert,password},cert?[bytes.buffer,cert.buffer]:[bytes.buffer])});progress(1,1);return sign?{bytes:r.bytes,name:'certificate-signed.pdf',type:'application/pdf'}:{bytes:new TextEncoder().encode(JSON.stringify(r.report,null,2)),name:'signature-integrity-report.json',type:'application/json',messageCode:r.report.status==='integrity-match'?'signature-integrity-match':'signature-inconclusive'}}finally{w.terminate();if(cert?.byteLength)cert.fill(0)}
}
