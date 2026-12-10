const base=new URL('./vendor/',import.meta.url).href;
let pdf,zipper;
const enc=new TextEncoder();
const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
export function extractRows(items,manual){
 const runs=items.filter(x=>typeof x.str==='string'&&x.str.trim()).map(x=>({s:x.str.trim(),x:x.transform[4],y:x.transform[5],w:Math.abs(x.width),h:Math.max(3,Math.abs(x.transform[3]),Math.abs(x.height||0)),angle:Math.abs(x.transform[1])>0.5||Math.abs(x.transform[2])>0.5}));
 if(runs.some(x=>x.angle))throw Error('Rotated text is not supported');
 if(runs.length>50000)throw Error('Page contains too many text items');
 const lines=[];
 for(const r of runs.sort((a,b)=>b.y-a.y||a.x-b.x)){
  let line=lines.at(-1);
  if(!line||Math.abs(line.y-r.y)>Math.max(2,Math.min(r.h,line.h)*.35)){line={y:r.y,h:r.h,runs:[]};lines.push(line)}
  line.runs.push(r);
 }
 const merged=lines.map(line=>{const cells=[];for(const r of line.runs.sort((a,b)=>a.x-b.x)){const p=cells.at(-1);const gap=p?r.x-p.end:Infinity;
  if(p&&gap<=Math.max(3,Math.min(p.h,r.h)*.65)&&gap>=-Math.max(4,r.h)){p.s+=(gap>1?' ':'')+r.s;p.end=Math.max(p.end,r.x+r.w)}
  else cells.push({x:r.x,end:r.x+r.w,h:r.h,s:r.s})}return cells});
 const candidates=[];
 for(let i=0;i<merged.length;i++){const row=merged[i];if(row.length<2)continue;for(const c of row){let a=candidates.find(v=>Math.abs(v.x-c.x)<=8);if(!a){a={x:c.x,rows:new Set()};candidates.push(a)}a.rows.add(i)}}
 const anchors=manual?.length?manual:candidates.filter(x=>x.rows.size>=2).map(x=>x.x).sort((a,b)=>a-b);
 if(anchors.length<2||anchors.length>64)throw Error('No stable table columns detected. Try manual column starts or PDF to text.');
 if(anchors.some((x,i)=>i&&x-anchors[i-1]<3))throw Error('Column starts must be distinct');
 const mapped=merged.map(row=>{const record=Array(anchors.length).fill('');let used=0,unmatched=0;
  for(const c of row){let ix=-1;if(manual?.length){for(let i=0;i<anchors.length;i++)if(c.x>=anchors[i]-2)ix=i}else{let delta=Infinity;for(let i=0;i<anchors.length;i++){let d=Math.abs(c.x-anchors[i]);if(d<delta){delta=d;ix=i}}if(delta>12)ix=-1}
   if(ix<0){unmatched++;continue}if(!record[ix])used++;record[ix]+=(record[ix]?' ':'')+c.s;
  }
  return {record,used,unmatched};
 });
 const first=mapped.findIndex(x=>x.used>=2&&!x.unmatched),last=mapped.findLastIndex(x=>x.used>=2&&!x.unmatched);
 if(first<0)throw Error('No aligned rows detected');
 const records=[];
 for(const m of mapped.slice(first,last+1)){
  if(m.unmatched)throw Error('Unaligned text inside the table; use manual column starts or PDF to text.');
  if(m.used){if(m.record.some(s=>s.length>32767))throw Error('Cell text is too long');records.push(m.record)}
 }
 return records;
}
function csvCell(v){let s=String(v);if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',pkg='http://schemas.openxmlformats.org/package/2006/',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
async function workbook(pages){
 const parts={};const put=(k,v)=>parts[k]=enc.encode('<?xml version="1.0" encoding="UTF-8"?>'+v);
 let overrides='',sheets='',links='';
 for(let i=0;i<pages.length;i++){const n=i+1,rec=pages[i];overrides+='<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';sheets+='<sheet name="Page '+rec.page+'" sheetId="'+n+'" r:id="rId'+n+'"/>';links+='<Relationship Id="rId'+n+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+n+'.xml"/>';let data='';for(let j=0;j<rec.rows.length;j++){const row=rec.rows[j];data+='<row r="'+(j+1)+'">'+row.map((v,k)=>'<c r="'+col(k)+(j+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join('')+'</row>'}put('xl/worksheets/sheet'+n+'.xml','<worksheet xmlns="'+ns+'"><sheetData>'+data+'</sheetData></worksheet>')}
 put('[Content_Types].xml','<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+overrides+'</Types>');
 put('_rels/.rels','<Relationships xmlns="'+pkg+'relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 put('xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+sheets+'</sheets></workbook>');
 put('xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pkg+'relationships">'+links+'</Relationships>');
 zipper??=import(base+'fflate.mjs');return (await zipper).zipSync(parts,{level:6});
}
export async function executeTables(slug,files,o={},progress=()=>{}){
 if(files.length!==1||files[0].size>50*1024*1024)throw Error('Choose one PDF up to 50 MB');
 let manual=null;if(o.columns?.trim()){const parts=o.columns.split(',');manual=parts.map(x=>Number(x.trim()));if(parts.some(x=>!x.trim())||manual.length<2||manual.length>64||manual.some((x,i)=>!Number.isFinite(x)||x<0||(i&&x<=manual[i-1])))throw Error('Enter ascending column starts in PDF points, e.g. 40,180,320')}
 pdf??=import(base+'pdf.mjs').then(p=>{p.GlobalWorkerOptions.workerSrc=base+'pdf.worker.mjs';return p});
 const d=await (await pdf).getDocument({data:new Uint8Array(await files[0].arrayBuffer()),isEvalSupported:false,cMapUrl:base+'cmaps/',cMapPacked:true,standardFontDataUrl:base+'standard_fonts/',wasmUrl:base+'wasm/'}).promise;
 try{
  if(d.numPages>50)throw Error('Maximum 50 pages per job');
  const pages=[];let total=0,chars=0;
  for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i);try{const t=await p.getTextContent();if(p.rotate!==0)throw Error('Page rotation is not supported');let rows;try{rows=extractRows(t.items,manual)}catch(e){throw Error('Page '+i+': '+e.message)}total+=rows.length*rows[0].length;for(const r of rows)for(const s of r)chars+=s.length;if(total>200000||chars>8000000)throw Error('Extracted table exceeds size limit');pages.push({page:i,rows});progress(i,d.numPages)}finally{p.cleanup()}}
  if(slug==='extract-tables'&&o.format==='json')return {bytes:enc.encode(JSON.stringify({pages},null,2)),name:'tables.json',type:'application/json'};
  if(slug==='extract-tables'&&o.format==='markdown'){const escape=s=>String(s).replace(/\\/g,'\\\\').replace(/\|/g,'\\|').replace(/[<>&]/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[x])).replace(/\r?\n/g,' ');const md=pages.map(p=>{const width=p.rows[0].length,line=a=>'| '+a.map(escape).join(' | ')+' |';return '## Page '+p.page+'\n\n'+line(Array.from({length:width},(_,i)=>'Column '+(i+1)))+'\n'+line(Array(width).fill('---'))+'\n'+p.rows.map(line).join('\n')}).join('\n\n');return {bytes:enc.encode(md),name:'tables.md',type:'text/markdown;charset=utf-8'}}
  if(slug==='pdf-to-csv'||slug==='extract-tables'){const width=Math.max(...pages.map(p=>p.rows[0].length));const lines=[['Page',...Array.from({length:width},(_,i)=>'Column '+(i+1))].map(csvCell).join(',')];for(const p of pages)for(const r of p.rows)lines.push([String(p.page),...r,...Array(width-r.length).fill('')].map(csvCell).join(','));return {bytes:enc.encode('\ufeff'+lines.join('\r\n')),name:'tables.csv',type:'text/csv;charset=utf-8'}}
  return {bytes:await workbook(pages),name:'tables.xlsx',type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
 }finally{await d.destroy()}
}
