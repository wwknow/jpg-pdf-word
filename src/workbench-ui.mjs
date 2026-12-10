import {translate} from './locale-runtime.mjs';
import {createWorkbench} from './workbench-core.mjs';
import {openRender} from './engine-advanced.js';
const L=await import('./vendor/pdf-lib.esm.min.js'),w=createWorkbench(L,{maxPages:100,maxInputBytes:100*1024*1024});
const root=document.getElementById('workbench');
const lang=document.documentElement.lang, t=(e,c,b=c)=>translate(lang,e,c,b);
const el=(tag,txt='',cls='')=>{const x=document.createElement(tag);x.textContent=txt;if(cls)x.className=cls;return x};
const toolbar=el('div','','wb-toolbar'),layout=el('div','','wb-layout'),pages=el('div','','wb-pages'),preview=el('div','','wb-preview'),edit=el('div','','wb-edit'),status=el('p','','status');
status.setAttribute('role','status');root.append(toolbar,layout,edit,status);layout.append(pages,preview);
let focus=null,busy=false,dragId=null;const buttons=[];
const current=()=>w.snapshot();const selected=()=>current().selected;
const show=s=>{status.textContent=s};
const run=async(fn)=>{if(busy)return;busy=true;buttons.forEach(b=>b.disabled=true);try{await fn();await render();show(t('Ready','就绪','就緒'))}catch(e){show(t('Unable to process: ','处理失败：','處理失敗：')+e.message)}finally{busy=false;buttons.forEach(b=>b.disabled=false)}};
function button(label,fn,parent=toolbar){const b=el('button',label,'control');b.type='button';b.onclick=()=>run(fn);buttons.push(b);parent.append(b);return b}
const picker=el('input');picker.type='file';picker.accept='.pdf,application/pdf';picker.multiple=true;picker.hidden=true;root.append(picker);
let insertMode=false;const importFiles=async files=>{let at=insertMode&&focus?current().pages.findIndex(p=>p.id===focus)+1:current().pages.length;for(const f of files){const ids=await w.insert(new Uint8Array(await f.arrayBuffer()),at);at+=ids.length;focus=ids[0]}};
picker.onchange=()=>{const f=[...picker.files];picker.value='';run(()=>importFiles(f))};
button(t('Import PDFs','导入 PDF','匯入 PDF'),()=>{insertMode=false;picker.click()});
button(t('Insert after page','在当前页后插入','在目前頁後插入'),()=>{insertMode=true;picker.click()});
button(t('Blank page','空白页','空白頁'),()=>{focus=w.blank(focus?current().pages.findIndex(p=>p.id===focus)+1:current().pages.length)});
button(t('Select all','全选','全選'),()=>w.select(current().pages.map(p=>p.id)));
button(t('Deselect','取消选择','取消選取'),()=>w.select([]));
button(t('Rotate left','左旋转','左旋轉'),()=>w.rotate(selected(),-90));
button(t('Rotate right','右旋转','右旋轉'),()=>w.rotate(selected(),90));
button(t('Duplicate','复制','複製'),()=>{focus=w.duplicate(selected())[0]});
button(t('Delete','删除','刪除'),()=>w.remove(selected()));
button(t('Undo','撤销','復原'),()=>w.undo());
button(t('Redo','重做'),()=>w.redo());
button(t('Reset','重置'),()=>{if(confirm(t('Reset the page list? You can undo this.','重置页面列表？可以撤销。','重置頁面清單？可以復原。')))w.reset()});
let downloadURL;function download(bytes,name,type='application/pdf'){if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=URL.createObjectURL(new Blob([bytes],{type}));const a=el('a');a.href=downloadURL;a.download=name;a.click()}
button(t('Download selected','下载选中页','下載選取頁'),async()=>download(await w.output(selected()),'selected.pdf'));
button(t('Split selected','拆分选中页','拆分選取頁'),async()=>{const {zipSync}=await import('./vendor/fflate.mjs');download(zipSync(Object.fromEntries((await w.split(selected())).map(x=>[x.name,x.bytes]))),'pages.zip','application/zip')});
button(t('Export PDF','导出 PDF','匯出 PDF'),async()=>download(await w.output(),'document.pdf'));
const fields=el('div','','wb-toolbar');edit.append(el('p',t('Overlay on current page (coordinates in PDF points from bottom left, unrotated page). This does not replace existing text.','在当前页叠加内容（以未旋转页面左下角为原点，单位点）。不会替换原有文字。','在目前頁疊加內容（以未旋轉頁面左下角為原點，單位點）。不會取代原有文字。')),fields);
const field=(label,type,value)=>{const box=el('label',label);const x=el('input');x.type=type;x.value=value;x.className='control';box.append(x);fields.append(box);return x};
const txt=field(t('Text / typed signature / stamp','文字／键入签名／印章','文字／鍵入簽名／印章'),'text','');
const x=field('X','number','30'),y=field('Y','number','40'),sz=field(t('Size','字号','字級'),'number','16'),color=field(t('Color','颜色','顏色'),'color','#000000'),iw=field(t('Image width','图片宽度','圖片寬度'),'number','100'),ih=field(t('Image height','图片高度','圖片高度'),'number','50');
const image=field(t('Image or signature file','图片或签名文件','圖片或簽名檔案'),'file','');image.accept='image/png,image/jpeg,.png,.jpg,.jpeg';
function target(){if(!focus)throw Error('Select a page');return focus}
button(t('Add text','添加文字','新增文字'),async()=>{const id=target(),value=txt.value.trim(),size=Number(sz.value),xx=Number(x.value),yy=Number(y.value);if(!value||value.length>2000||!Number.isFinite(size)||size<4||size>200)throw Error('Invalid text');try{const font=await L.PDFDocument.create().then(d=>d.embedFont(L.StandardFonts.Helvetica));font.encodeText(value);w.addText(id,{text:value,x:xx,y:yy,size,color:color.value})}catch(e){if(!/WinAnsi cannot encode/.test(e.message))throw e;const c=el('canvas'),ctx=c.getContext('2d');ctx.font=(size*3)+'px sans-serif';const width=Math.ceil(ctx.measureText(value).width)+6,height=Math.ceil(size*4);if(width>12000||width*height>16000000)throw Error('Text too large');c.width=width;c.height=height;const g=c.getContext('2d');g.font=(size*3)+'px sans-serif';g.fillStyle=color.value;g.textBaseline='middle';g.fillText(value,3,height/2);const b=await new Promise(r=>c.toBlob(r,'image/png'));await w.addImage(id,{bytes:new Uint8Array(await b.arrayBuffer()),type:'image/png',x:xx,y:yy,width:width/3,height:height/3})}},fields);
button(t('Add image or signature','添加图片或签名','新增圖片或簽名'),async()=>{const f=image.files[0];if(!f)throw Error('Choose an image');await w.addImage(target(),{bytes:new Uint8Array(await f.arrayBuffer()),type:/\.png$/i.test(f.name)?'image/png':'image/jpeg',x:Number(x.value),y:Number(y.value),width:Number(iw.value),height:Number(ih.value)});image.value=''},fields);
async function render(){const s=current();pages.replaceChildren();preview.replaceChildren();if(!s.pages.some(p=>p.id===focus))focus=s.pages[0]?.id??null;if(!focus){preview.append(el('p',t('Import PDFs to begin.','导入 PDF 开始操作。','匯入 PDF 開始操作。')));return}
const ids=s.pages.map(p=>p.id);for(const [i,p] of s.pages.entries()){const item=el('div','','wb-page');item.dataset.pageId=p.id;item.draggable=true;item.ondragstart=()=>dragId=p.id;item.ondragover=e=>e.preventDefault();item.ondrop=e=>{e.preventDefault();if(!dragId||dragId===p.id)return;const order=ids.filter(id=>id!==dragId);order.splice(order.indexOf(p.id),0,dragId);run(()=>w.reorder(order))};const cb=el('input');cb.type='checkbox';cb.checked=s.selected.includes(p.id);cb.setAttribute('aria-label',t('Select page ','选择页面 ','選取頁面 ')+(i+1));cb.onchange=()=>run(()=>w.select(cb.checked?[...selected(),p.id]:selected().filter(id=>id!==p.id)));const label=el('button',t('Page ','第 ','第 ')+(i+1)+(lang.startsWith('zh')?' 页':''),'control');label.type='button';label.onclick=()=>run(()=>{focus=p.id});const cv=el('canvas');cv.setAttribute('aria-label','Page '+(i+1));cv.onclick=()=>run(()=>{focus=p.id});const move=d=>{const order=[...ids],j=i+d;if(j<0||j>=order.length)return;[order[i],order[j]]=[order[j],order[i]];w.reorder(order)};const a=el('button','↑','control'),b=el('button','↓','control');a.type=b.type='button';a.onclick=()=>run(()=>move(-1));b.onclick=()=>run(()=>move(1));item.append(cb,label,a,b,cv);if(p.id===focus)item.setAttribute('aria-current','true');pages.append(item)}
const doc=await openRender(new File([await w.output()],'preview.pdf'));try{for(let i=0;i<s.pages.length;i++){const p=await doc.getPage(i+1),v=p.getViewport({scale:1}),cv=pages.children[i].querySelector('canvas'),scale=Math.min(140/v.width,190/v.height,1);const vp=p.getViewport({scale});cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height);await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;if(s.pages[i].id===focus){const large=el('canvas'),big=p.getViewport({scale:Math.min(780/v.width,1100/v.height,1.6)});large.width=Math.ceil(big.width);large.height=Math.ceil(big.height);await p.render({canvasContext:large.getContext('2d'),viewport:big}).promise;preview.append(large)}p.cleanup()}}finally{await doc.destroy()}}
await render();
