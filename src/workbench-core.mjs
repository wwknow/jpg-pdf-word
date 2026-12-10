// Independent page-workbench state and PDF output engine.
export function createWorkbench(pdf,{maxPages=500,maxInputBytes=100*1024*1024,maxHistory=40}={}){
 const {PDFDocument,degrees}=pdf;
 const sources=new Map(),images=new Map();let sequence=0;
 let state={pages:[],selected:[]},undo=[],redo=[];
 const copy=s=>({pages:s.pages.map(p=>({...p,edits:p.edits.map(e=>({...e}))})),selected:[...s.selected]});
 const uid=()=>String(++sequence);
 const known=ids=>{if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!state.pages.some(p=>p.id===id)))throw Error('Invalid page selection');return new Set(ids)};
 const commit=next=>{if(next.pages.length>maxPages)throw Error('Page limit exceeded');undo.push(copy(state));if(undo.length>maxHistory)undo.shift();state=copy(next);redo=[]};
 const editPage=(p,edits)=>({...p,edits});
 const snapshot=()=>copy(state);
 async function insert(bytes,at=state.pages.length){
  if(!Number.isInteger(at)||at<0||at>state.pages.length||!bytes?.length)throw Error('Invalid insertion');
  if(bytes.length+[...sources.values()].reduce((a,s)=>a+s.byteLength,0)>maxInputBytes)throw Error('Input budget exceeded');
  const doc=await PDFDocument.load(bytes,{updateMetadata:false});
  const n=doc.getPageCount();if(n<1||state.pages.length+n>maxPages)throw Error('Page limit exceeded');
  const source=uid(),added=doc.getPages().map((p,i)=>({id:uid(),source,index:i,width:p.getWidth(),height:p.getHeight(),rotation:p.getRotation().angle,edits:[]}));
  sources.set(source,{doc,byteLength:bytes.length});
  commit({...state,pages:[...state.pages.slice(0,at),...added,...state.pages.slice(at)]});return added.map(p=>p.id);
 }
 function blank(at=state.pages.length,width=595.28,height=841.89){
  if(!Number.isInteger(at)||at<0||at>state.pages.length||![width,height].every(v=>Number.isFinite(v)&&v>=36&&v<=14400))throw Error('Invalid blank page');
  const p={id:uid(),source:null,index:null,width,height,rotation:0,edits:[]};commit({...state,pages:[...state.pages.slice(0,at),p,...state.pages.slice(at)]});return p.id;
 }
 function select(ids){known(ids);state={...state,selected:[...ids]}}
 function reorder(ids){known(ids);if(ids.length!==state.pages.length)throw Error('Order must contain all pages');const m=new Map(state.pages.map(p=>[p.id,p]));commit({...state,pages:ids.map(id=>m.get(id))})}
 function rotate(ids,angle){const set=known(ids);if(!set.size||![90,-90,180,-180].includes(angle))throw Error('Invalid rotation');commit({...state,pages:state.pages.map(p=>set.has(p.id)?{...p,rotation:((p.rotation+angle)%360+360)%360}:p)})}
 function duplicate(ids){const set=known(ids);if(!set.size)throw Error('Select pages');const created=[];const pages=state.pages.flatMap(p=>{if(!set.has(p.id))return[p];const q={...p,id:uid(),edits:p.edits.map(e=>({...e}))};created.push(q.id);return[p,q]});commit({...state,pages,selected:created});return created}
 function remove(ids){const set=known(ids);if(!set.size)throw Error('Select pages');commit({pages:state.pages.filter(p=>!set.has(p.id)),selected:state.selected.filter(id=>!set.has(id))})}
 function addText(id,{text,x,y,size=16,color='#000000'}){
  known([id]);if(typeof text!=='string'||!text.trim()||text.length>2000||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(size)||size<4||size>200||!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid text edit');
  const p=state.pages.find(p=>p.id===id);if(x<0||x>p.width||y<0||y>p.height||p.edits.length>=100)throw Error('Text position outside page');
  commit({...state,pages:state.pages.map(p=>p.id===id?editPage(p,[...p.edits,{kind:'text',text,x,y,size,color}]):p)});
 }
 async function addImage(id,{bytes,type,x,y,width,height}){
  known([id]);const p=state.pages.find(p=>p.id===id);
  if(!bytes?.length||bytes.length>5*1024*1024||![x,y,width,height].every(Number.isFinite)||x<0||y<0||width<=0||height<=0||x+width>p.width+.001||y+height>p.height+.001||!['image/png','image/jpeg'].includes(type)||p.edits.length>=100)throw Error('Invalid image or position');
  if(bytes.length+[...images.values()].reduce((a,b)=>a+b.bytes.length,0)>20*1024*1024)throw Error('Image budget exceeded');
  const check=await PDFDocument.create();
  const img=await (type==='image/png'?check.embedPng(bytes):check.embedJpg(bytes));
  if(img.width*img.height>16000000)throw Error('Image pixel limit exceeded');
  const image=uid();images.set(image,{bytes:bytes.slice(),type});
  commit({...state,pages:state.pages.map(p=>p.id===id?editPage(p,[...p.edits,{kind:'image',image,x,y,width,height}]):p)});
 }
 function undoStep(){if(!undo.length)return false;redo.push(copy(state));state=undo.pop();return true}
 function redoStep(){if(!redo.length)return false;undo.push(copy(state));state=redo.pop();return true}
 function reset(){commit({pages:[],selected:[]})}
 async function output(ids=state.pages.map(p=>p.id)){
  const set=known(ids);if(!set.size)throw Error('Select pages');
  const out=await PDFDocument.create({updateMetadata:false});let font=null;
  for(const p of state.pages.filter(p=>set.has(p.id))){
   let page;
   if(p.source===null)page=out.addPage([p.width,p.height]);else{const [copied]=await out.copyPages(sources.get(p.source).doc,[p.index]);page=out.addPage(copied)}
   page.setRotation(degrees(p.rotation));
   for(const e of p.edits){if(e.kind==='image'){const i=images.get(e.image);const im=await (i.type==='image/png'?out.embedPng(i.bytes):out.embedJpg(i.bytes));page.drawImage(im,{x:e.x,y:e.y,width:e.width,height:e.height});continue}if(e.kind!=='text')throw Error('Unknown edit');font??=await out.embedFont(pdf.StandardFonts.Helvetica);const rgb=e.color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);page.drawText(e.text,{x:e.x,y:e.y,size:e.size,font,color:pdf.rgb(...rgb)})}
  }
  const bytes=await out.save();const check=await PDFDocument.load(bytes,{updateMetadata:false});if(check.getPageCount()!==set.size)throw Error('Page readback mismatch');return bytes;
 }
 async function split(ids){known(ids);if(!ids.length)throw Error('Select pages');return Promise.all(state.pages.filter(p=>ids.includes(p.id)).map(async(p,i)=>({name:'page-'+(i+1)+'.pdf',bytes:await output([p.id])})))}
 return {snapshot,insert,blank,select,reorder,rotate,duplicate,remove,addText,addImage,undo:undoStep,redo:redoStep,reset,output,split};
}
