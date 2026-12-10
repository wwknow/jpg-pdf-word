const profileSets={
 'pdf-to-pdfa':['PDF/A-1b','PDF/A-2b','PDF/A-3b','PDF/A-4'],
 'validate-pdfa':['PDF/A-1b','PDF/A-2b','PDF/A-3b','PDF/A-4'],
 'pdfua-remediate':['PDF/UA-1','PDF/UA-2'],
 'validate-pdfua':['PDF/UA-1','PDF/UA-2']
};
export async function executePDFA(slug,files,o={},progress=()=>{}){
 if(files.length!==1||!files[0].name.toLowerCase().endsWith('.pdf')||!files[0].size||files[0].size>20*1024*1024)throw Error('Choose one PDF up to 20 MB');
 const f=files[0],map={
 'pdf-to-pdfa':{ext:'pdfa-convert',convert:true,default:'PDF/A-2b'},
 'validate-pdfa':{ext:'pdfa-validate',default:'PDF/A-2b'},
 'pdfua-remediate':{ext:'pdfua-convert',convert:true,default:'PDF/UA-1'},
 'validate-pdfua':{ext:'pdfua-validate',default:'PDF/UA-1'},
 'validate-facturx':{ext:'facturx-validate',default:'Factur-X'}
 },cfg=map[slug];if(!cfg)throw Error('Unsupported conformance tool');
 const profile=String(o.profile||cfg.default);if(profile!==cfg.default&&!profileSets[slug]?.includes(profile))throw Error('Unsupported compliance profile');
 const language=String(o.language||'en-US');if(!/^[a-z]{2,3}(?:-[A-Z]{2})?$/.test(language))throw Error('Invalid document language');
 const r=await fetch(new URL('./api/office',import.meta.url),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/octet-stream','X-WWKNOW-Format':cfg.ext,'X-WWKNOW-Profile':profile,'X-WWKNOW-Language':language},body:f,signal:AbortSignal.timeout(95000)});
 if(!r.ok)throw Error(r.status===429?'Converter busy; try again shortly':r.status===422?'The document could not be repaired or validated':'PDF compliance request failed (HTTP '+r.status+')');
 const bytes=new Uint8Array(await r.arrayBuffer());progress(1,1);
 if(cfg.convert){if(r.headers.get('x-wwknow-conformant')!=='true'||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Compliance confirmation missing');return {bytes,name:slug==='pdf-to-pdfa'?'archive-'+profile.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf':'accessible-'+profile.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf',type:'application/pdf',messageCode:'pdf-compliant'}}
 const report=JSON.parse(new TextDecoder().decode(bytes));if(report.profile!==profile||typeof report.compliant!=='boolean'||!Array.isArray(report.violations))throw Error('Invalid compliance report');
 return {bytes,name:'pdf-compliance-report.json',type:'application/json',messageCode:report.compliant?'pdf-compliant':'pdf-noncompliant'};
}
