const formats={"word-to-pdf":["docx","doc","dotx"],"excel-to-pdf":["xlsx","xls","xltx"],"powerpoint-to-pdf":["pptx","ppt","pps","potx","ppsx"],"rtf-to-pdf":["rtf"],"csv-to-pdf":["csv"],"txt-to-pdf":["txt"],"odt-to-pdf":["odt","ott","fodt"],"ods-to-pdf":["ods","ots","fods"],"odp-to-pdf":["odp","otp","fodp"],"odg-to-pdf":["odg","otg","fodg"],"pages-to-pdf":["pages"],"numbers-to-pdf":["numbers"],"keynote-to-pdf":["key"],"wpd-to-pdf":["wpd"],"pub-to-pdf":["pub"],"vsd-to-pdf":["vsd","vsdx"],"psd-to-pdf":["psd"]};
export async function executeOffice(slug,files,o={},progress=()=>{}){
 const file=files[0],ext=file?.name.toLowerCase().split('.').at(-1);if(!formats[slug]?.includes(ext)||files.length!==1)throw Error('Choose a supported file');
 if(file.size>20*1024*1024)throw Error('Maximum file size is 20 MB');
 const r=await fetch(new URL('./api/office',import.meta.url),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/octet-stream','X-WWKNOW-Format':ext},body:file,signal:AbortSignal.timeout(95000)});
 if(!r.ok)throw Error(r.status===429?'Converter busy; try again shortly':'Office conversion failed (HTTP '+r.status+')');
 const b=new Uint8Array(await r.arrayBuffer());if(new TextDecoder().decode(b.slice(0,5))!=='%PDF-')throw Error('Invalid PDF response');
 progress(1,1);return {bytes:b,name:'converted.pdf',type:'application/pdf'}
}
