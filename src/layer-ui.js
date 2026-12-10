import {inspectLayers} from './engine-layers.js';
export function setupLayers(form,tr){
 const options=form.querySelector('.options'),raw=form.querySelector('#opt-layerChanges'),action=form.querySelector('#opt-layerAction');
 if(!options||!raw||!action)throw Error('Layer controls unavailable');
 const panel=document.createElement('div');panel.className='options';options.after(panel);let file=null,revision=0;
 return async files=>{const next=files[0]||null;if(next===file)return;file=next;const rev=++revision;raw.value='';action.value='edit';panel.replaceChildren();if(!next)return;
  try{const info=await inspectLayers(next);if(rev!==revision)return;const p=document.createElement('p');p.textContent=info.editable?tr('Toggle default visibility below. Hidden layer content remains in the PDF.','调整下方图层默认可见状态。隐藏内容仍存在于 PDF 中。','調整下方圖層預設可見狀態。隱藏內容仍存在於 PDF 中。'):tr('This document has no editable default layer configuration. You can export the inspection report.','本文档没有可编辑的默认图层配置，可导出检查报告。','本文件沒有可編輯的預設圖層配置，可匯出檢查報告。');panel.append(p);
   const states=info.groups.map(x=>({...x}));const write=()=>{raw.value=JSON.stringify(states.filter(g=>typeof g.visible==='boolean').map(({id,visible})=>({id,visible})),null,2);raw.dispatchEvent(new Event('change',{bubbles:true}))};
   for(const g of states){const label=document.createElement('label'),c=document.createElement('input');label.style.display='block';c.type='checkbox';c.checked=g.visible===true;c.indeterminate=g.visible===null;c.disabled=!info.editable||g.locked;label.append(c,document.createTextNode(' '+g.name+' ('+g.id+')'+(g.locked?' · '+tr('locked','锁定','鎖定'):'')));panel.append(label);c.addEventListener('change',()=>{g.visible=c.checked;write()})}
   if(!info.editable)action.value='report';write();
  }catch(e){if(rev===revision){const p=document.createElement('p');p.textContent=String(e.message||e);panel.append(p)}}
 }
}
