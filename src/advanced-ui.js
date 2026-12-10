import {openRender,getFields} from './engine-advanced.js';
import {setupMultiEdit} from './multi-edit-ui.js';
import {setupLayers} from './layer-ui.js';
import {setupSignature} from './signature-ui.js';
export function setupAdvanced(form,slug,tr){
 if(slug==='pdf-layers')return setupLayers(form,tr);
 const overlay=['edit-pdf','sign-pdf','add-stamps','add-image-to-pdf'].includes(slug),fill=slug==='form-filler';if(!overlay&&!fill)return ()=>{};
 const section=document.createElement('div');section.className='options';form.querySelector('.options').after(section);
 let current=null,revision=0,doc=null,task=null;
 if(slug==='sign-pdf')setupSignature(form,tr);
 const pageInput=form.querySelector('#opt-page');
 const get=id=>form.querySelector('#opt-'+id);
 const editor=slug==='edit-pdf'?setupMultiEdit(form,tr,()=>doc?.numPages):null;
 async function update(f){
 const rev=++revision;if(task){try{task.cancel()}catch{}task=null}if(doc){try{await doc.destroy()}catch{}doc=null}section.replaceChildren();if(!f)return;
 try{
 if(fill){const fields=await getFields(f);if(rev!==revision)return;
 const hint=document.createElement('p');hint.textContent=tr('Existing form fields: edit supported values below. Latin ASCII text only.','现有表单字段：修改下方支持的字段。文字暂限 ASCII。','現有表單欄位：修改下方支援的欄位。文字暫限 ASCII。');section.append(hint);
 const out=get('values'),values=Object.create(null),write=()=>{out.value=JSON.stringify(values,null,2);out.dispatchEvent(new Event('change',{bubbles:true}))};
 for(const f of fields){const label=document.createElement('label');label.textContent=f.name+' ('+f.type+')';label.style.display='block';section.append(label);let el;if(f.type==='unsupported')continue;if(f.type==='text'||f.type==='checkbox'){el=document.createElement('input');el.type=f.type;el.value=f.type==='text'?f.value:'';if(f.type==='checkbox')el.checked=f.value}else{el=document.createElement('select');el.multiple=f.type==='multiselect';if(!el.multiple){const opt=document.createElement('option');opt.value='';opt.textContent=tr('Choose…','请选择…','請選擇…');el.append(opt)}for(const v of f.options){const opt=document.createElement('option');opt.value=v;opt.textContent=v;opt.selected=Array.isArray(f.value)?f.value.includes(v):f.value===v;el.append(opt)}}el.className='control';label.append(el);el.addEventListener('change',()=>{values[f.name]=f.type==='checkbox'?el.checked:el.multiple?[...el.selectedOptions].map(o=>o.value):el.value;write()})}
 if(!fields.length)hint.textContent=tr('No AcroForm fields found.','未发现 AcroForm 字段。','未發現 AcroForm 欄位。');return}
 const d=await openRender(f);if(rev!==revision){await d.destroy();return}doc=d;const n=Number(pageInput.value||1);if(!Number.isInteger(n)||n<1||n>d.numPages)throw Error('Page outside 1–'+d.numPages);
 const p=await d.getPage(n);if(p.rotate!==0)throw Error('Rotate this page to 0° first');const v=p.getViewport({scale:1}),viewport=p.getViewport({scale:Math.min(1.5,720/v.width,900/v.height)});
 const hint=document.createElement('p');hint.textContent=tr('Click the preview to place the top-left corner of the overlay.','点击预览确定叠加内容左上角。','點擊預覽確定疊加內容左上角。');section.append(hint);
 const wrap=document.createElement('div');wrap.style.cssText='position:relative;display:inline-block;max-width:100%;line-height:0';const c=document.createElement('canvas');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height);c.style.cssText='display:block;max-width:100%;height:auto;cursor:crosshair;border:1px solid #bbb';wrap.append(c);const marker=document.createElement('span');marker.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);width:13px;height:13px;border-radius:50%;background:#1768dd;border:2px solid white';wrap.append(marker);section.append(wrap);
 const mark=()=>{marker.style.left=Math.min(95,Math.max(0,Number(get('x').value||10)))+'%';marker.style.top=Math.min(95,Math.max(0,Number(get('y').value||10)))+'%'};mark();
 c.addEventListener('click',e=>{const b=c.getBoundingClientRect();get('x').value=Math.round(Math.min(95,Math.max(0,(e.clientX-b.left)/b.width*100)));get('y').value=Math.round(Math.min(95,Math.max(0,(e.clientY-b.top)/b.height*100)));for(const k of ['x','y'])get(k).dispatchEvent(new Event('change',{bubbles:true}));mark()});
 for(const k of ['x','y'])get(k).oninput=mark;
 task=p.render({canvasContext:c.getContext('2d'),viewport,background:'#fff'});await task.promise;task=null;if(rev===revision)editor?.preview(wrap,n,v.width,v.height);
 }catch(e){if(rev===revision){section.replaceChildren();const p=document.createElement('p');p.textContent=String(e.message||e);section.append(p)}}
 }
 if(pageInput)pageInput.addEventListener('change',()=>{if(current)update(current)});
 return files=>{const f=files[0]||null;if(f!==current){current=f;editor?.reset();if(fill)get('values').value='';update(f)}};
}
