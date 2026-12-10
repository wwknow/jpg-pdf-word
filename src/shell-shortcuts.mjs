import {shellText as T} from './shell-i18n.mjs';
const q=id=>document.getElementById(id), lang=document.documentElement.lang;
const txt=i=>T(lang,i);
const defaults={search:'Ctrl+K',settings:'Ctrl+Shift+M'};
const store='wwknow-shortcuts-v1';
function valid(x){
 if(typeof x!=='string'||x.length>24)return false;
 if(x==='/')return true;
 if(!/^(?:(?:Ctrl|Alt|Meta|Shift)\+)+(?:[A-Z0-9]|\/|,|\.)$/.test(x))return false;
 if(!/(?:Ctrl|Alt|Meta)\+/.test(x))return false;
 if(/^(?:Ctrl|Meta)\+(?:[RWTLPNSFOQ])$/.test(x))return false;
 if(/^(?:Ctrl|Meta)\+Shift\+(?:I|J|C)$/.test(x))return false;
 return true;
}
let bindings={...defaults};
try{
 const old=JSON.parse(localStorage.getItem(store)||'null');
 if(old&&valid(old.search)&&valid(old.settings)&&old.search!==old.settings)
  bindings={search:old.search,settings:old.settings};
}catch{}
const settings=q('shortcuts-modal'),fields=settings?.querySelector('.settings-fields');
let pending=null;
function combo(e){
 let k=e.key;
 if(k==='Escape')return 'Escape';
 if(k==='/' && !e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey)return '/';
 if(k.length!==1)return '';
 k=k.toUpperCase();
 if(!/^[A-Z0-9/,\.]$/.test(k))return '';
 return (e.ctrlKey?'Ctrl+':'')+(e.metaKey?'Meta+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+k;
}
function save(){try{localStorage.setItem(store,JSON.stringify(bindings))}catch{}}
let status;
const buttons={};
function inform(message){if(status){status.textContent=message;status.setAttribute('role','status')}}
function refresh(){
 for(const action of ['search','settings'])if(buttons[action])buttons[action].textContent=pending===action?txt(11):bindings[action];
}
if(fields){
 const title=q('settings-title');
 if(title)title.textContent=txt(0);
 for(const [tag,index] of [['wide',1],['compact',2]]){
  const span=fields.querySelector('[data-shell-label="'+tag+'"]');
  if(span)span.textContent=txt(index);
 }
 const wrap=document.createElement('div');wrap.className='shortcut-editor';
 const h=document.createElement('h3');h.textContent=txt(3);wrap.append(h);
 for(const [action,index] of [['search',4],['settings',0]]){
  const row=document.createElement('div');row.className='shortcut-row';
  const name=document.createElement('span');name.textContent=txt(index);
  const b=document.createElement('button');b.type='button';b.className='control shortcut-record';
  b.id='shortcut-'+action+'-record';buttons[action]=b;
  b.addEventListener('click',()=>{pending=action;inform('');refresh();b.focus()});
  row.append(name,b);wrap.append(row);
 }
 const actions=document.createElement('div');actions.className='shortcut-actions';
 const make=(id,label,fn)=>{
  const b=document.createElement('button');b.type='button';b.id=id;b.className='control';b.textContent=label;
  b.addEventListener('click',fn);actions.append(b);return b;
 };
 make('shortcuts-export',txt(6),()=>{
  const payload={version:1,shortcuts:bindings,preferences:{
   wide:!!q('full-width-toggle')?.checked,compact:!!q('compact-mode-toggle')?.checked}};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='wwknow-pdf-preferences.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 });
 const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
 input.hidden=true;input.id='shortcuts-file';actions.append(input);
 make('shortcuts-import',txt(5),()=>input.click());
 input.addEventListener('change',async()=>{
  const f=input.files?.[0];input.value='';
  if(!f||f.size>16384){inform('Invalid settings file');return}
  try{
   const obj=JSON.parse(await f.text()),x=obj.shortcuts;
   if(obj.version!==1||!x||!valid(x.search)||!valid(x.settings)||x.search===x.settings)throw Error();
   const pr=obj.preferences||{};
   if(typeof pr.wide!=='boolean'||typeof pr.compact!=='boolean')throw Error();
   bindings={search:x.search,settings:x.settings};save();refresh();
   const wide=q('full-width-toggle'),compact=q('compact-mode-toggle');
   if(wide){wide.checked=pr.wide;wide.dispatchEvent(new Event('change',{bubbles:true}))}
   if(compact){compact.checked=pr.compact;compact.dispatchEvent(new Event('change',{bubbles:true}))}
   inform('✓');
  }catch{inform('Invalid settings file')}
 });
 make('shortcuts-reset',txt(7),()=>{
  bindings={...defaults};save();pending=null;refresh();inform('');
 });
 status=document.createElement('p');status.className='hint';status.id='shortcuts-status';
 wrap.append(actions,status);fields.append(wrap);refresh();
}
document.addEventListener('keydown',e=>{
 if(e.repeat||e.isComposing)return;
 const key=combo(e);
 if(pending){
  if(e.key==='Escape'){pending=null;refresh();e.preventDefault();e.stopImmediatePropagation();return}
  if(!valid(key))return;
  if(Object.entries(bindings).some(([a,v])=>a!==pending&&v===key)){inform('Shortcut already assigned');e.preventDefault();return}
  bindings[pending]=key;save();pending=null;refresh();inform('✓');e.preventDefault();e.stopImmediatePropagation();return;
 }
 if(!key)return;
 const editable=e.target?.closest?.('input,textarea,select,[contenteditable="true"]');
 if(editable && key!=='Ctrl+K' && key!=='Meta+K')return;
 if(key===bindings.search){
  const search=q('search');
  if(search && !q('tool-interface')?.hidden)return;
  if(search){e.preventDefault();e.stopImmediatePropagation();search.focus();search.select()}return;
 }
 if(key===bindings.settings){
  e.preventDefault();e.stopImmediatePropagation();q('open-shortcuts-btn')?.click();return;
 }
 if(key==='Ctrl+K'||key==='Meta+K'){
  if(bindings.search!==key){e.preventDefault();e.stopImmediatePropagation()}
 }
},true);
