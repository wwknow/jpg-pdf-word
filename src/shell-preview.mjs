import {shellText as T} from './shell-i18n.mjs';
const lang=document.documentElement.lang, txt=i=>T(lang,i), q=id=>document.getElementById(id);
const modal=document.createElement('div');
modal.id='preview-modal';modal.className='dialog-backdrop';modal.hidden=true;
const dialog=document.createElement('section');dialog.className='settings-dialog preview-dialog';
dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','preview-title');
const head=document.createElement('div');head.className='dialog-head';
const title=document.createElement('h2');title.id='preview-title';title.textContent=txt(8);
const close=document.createElement('button');close.type='button';close.id='preview-close-btn';close.className='control icon-button';close.textContent='×';close.setAttribute('aria-label',txt(9));
head.append(title,close);
const content=document.createElement('div');content.id='preview-content';content.className='preview-content';
const controls=document.createElement('div');controls.className='preview-actions';
const download=document.createElement('a');download.id='preview-download-btn';download.className='control';download.textContent=txt(12);download.setAttribute('download','');
controls.append(download);
dialog.append(head,content,controls);modal.append(dialog);document.body.append(modal);
let url=null,focusBefore=null;
function closePreview(){
 if(modal.hidden)return;
 modal.hidden=true;content.replaceChildren();
 if(url)URL.revokeObjectURL(url);url=null;download.removeAttribute('href');
 try{focusBefore?.focus()}catch{}
}
function showPreview(file){
 if(!file || typeof file.name!=='string' || typeof file.size!=='number' || typeof file.arrayBuffer!=='function')return false;
 if(file.size>25*1024*1024)return false;
 if(url)URL.revokeObjectURL(url);url=null;content.replaceChildren();
 const ext=file.name.split('.').pop().toLowerCase();
 const image=['jpg','jpeg','png','webp','gif','bmp'].includes(ext);
 const pdf=ext==='pdf', plain=['txt','csv','md','json','xml'].includes(ext);
 if(!image&&!pdf&&!plain){content.textContent='Preview not available for this format.'}
 else if(plain && file.size<=1024*1024){
  const pre=document.createElement('pre');pre.className='preview-text';pre.textContent='Loading…';content.append(pre);
  file.text().then(s=>{if(!modal.hidden)pre.textContent=s.slice(0,200000)}).catch(()=>{pre.textContent='Unable to read file'});
 }else if(plain){content.textContent='File too large to preview as text.'}
 else{
  url=URL.createObjectURL(file);
  if(image){const img=document.createElement('img');img.src=url;img.alt=file.name;img.className='preview-image';content.append(img)}
  else{const pdfViewer=document.createElement('iframe');pdfViewer.src=url;pdfViewer.title=file.name;pdfViewer.className='preview-pdf';content.append(pdfViewer)}
 }
 if(!url)url=URL.createObjectURL(file);
 download.href=url;download.download=file.name;
 focusBefore=document.activeElement;title.textContent=txt(8)+' · '+file.name;
 modal.hidden=false;close.focus();
 return true;
}
close.addEventListener('click',closePreview);
modal.addEventListener('click',e=>{if(e.target===modal)closePreview()});
document.addEventListener('keydown',e=>{
 if(modal.hidden)return;
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePreview()}
 if(e.key==='Tab'){
  const nodes=[close,download].filter(x=>!x.hidden);
  const i=nodes.indexOf(document.activeElement);
  if(e.shiftKey&&i===0){e.preventDefault();nodes[nodes.length-1].focus()}
  if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus()}
 }
},true);
window.addEventListener('wwknow-preview-file',e=>showPreview(e.detail?.file));
const input=q('file-input'),drop=q('drop'),clear=q('clear');
if(input){
 let selected=null;
 const btn=document.createElement('button');btn.type='button';btn.id='preview-file-btn';btn.className='control';btn.textContent=txt(8);
 btn.disabled=true;clear?.insertAdjacentElement('afterend',btn);
 function select(file){selected=file instanceof File?file:null;btn.disabled=!selected}
 input.addEventListener('change',()=>select(input.files?.[0]),true);
 drop?.addEventListener('drop',e=>select(e.dataTransfer?.files?.[0]),true);
 clear?.addEventListener('click',()=>select(null));
 const list=q('file-list');
 if(list)new MutationObserver(()=>{if(!list.querySelector('li'))select(null)}).observe(list,{childList:true});
 btn.addEventListener('click',()=>{
  if(!selected)return;
  if(window.parent!==window){
   try{
    if(window.parent.location.origin===location.origin){
     window.parent.dispatchEvent(new CustomEvent('wwknow-preview-file',{detail:{file:selected}}));
     return;
    }
   }catch{}
  }
  showPreview(selected);
 });
}
