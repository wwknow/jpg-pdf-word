import {convertImage,outputName} from './converter.mjs?v=png-inputs-1';
const form=document.getElementById('image-converter');
if(form){
 const $=id=>document.getElementById(id),lang=JSON.parse($('image-ui-text').textContent);
 const tx=k=>lang[k]||k;
 const slug=form.dataset.slug,input=$('image-input'),list=$('image-file-list'),drop=$('image-drop'),run=$('image-run'),status=$('image-status'),results=$('image-results'),zip=$('image-zip'),clear=$('image-clear');
 let files=[],outputs=[],urls=[],busy=false;
 const say=(v,k='')=>{status.textContent=v;status.className='status '+k};
 const objectURL=b=>{const u=URL.createObjectURL(b);urls.push(u);return u};
 function reset(){urls.forEach(URL.revokeObjectURL);urls=[];outputs=[];results.replaceChildren();zip.hidden=true;zip.disabled=true}
 function size(n){return n>=1048576?(n/1048576).toFixed(2)+' MiB':(n/1024).toFixed(1)+' KiB'}
 function render(){list.replaceChildren();for(const [i,f] of files.entries()){const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.textContent=f.name+' · '+size(f.size);b.type='button';b.className='control';b.textContent='×';b.setAttribute('aria-label',tx('remove'));b.disabled=busy;b.onclick=()=>{files.splice(i,1);reset();say('');render()};li.append(s,b);list.append(li)}
 run.disabled=busy||!files.length;clear.disabled=busy||!files.length;input.disabled=busy;form.querySelectorAll('[data-setting]').forEach(x=>x.disabled=busy)}
 function add(incoming){if(busy)return;reset();let wrong=false,limited=false;for(const f of incoming){if(!(slug==='jpg-to-png'?/\.jpe?g$/i:slug==='svg-to-png'?/\.svg$/i:slug==='webp-to-png'?/\.webp$/i:/\.png$/i).test(f.name)){wrong=true;continue}if(files.length>=50||!f.size||f.size>32*1024*1024||files.reduce((n,x)=>n+x.size,0)+f.size>128*1024*1024){limited=true;continue}files.push(f)}
 say(limited?tx('limit'):wrong?tx('invalid'):'',limited||wrong?'error':'');render()}
 input.addEventListener('change',()=>{add(input.files);input.value=''});
 drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag')});drop.addEventListener('dragleave',()=>drop.classList.remove('drag'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');add(e.dataTransfer.files)});
 clear.addEventListener('click',()=>{if(busy)return;files=[];reset();say('');render()});
 form.addEventListener('change',e=>{if(e.target!==input&&!busy){reset();say('')}});
 function element(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x}
 function present(f,o){const card=element('article','image-result'),top=element('p','',o.name),row=element('div','image-preview-row');
 for(const [label,blob] of [['original',o.previewBlob||f],['result',o.blob]]){const col=element('figure','image-preview'),cap=element('figcaption','',tx(label)),img=element('img');img.src=objectURL(blob);img.alt=tx(label);img.loading='lazy';col.append(cap,img);row.append(col)}
 const info=element('p','hint',(o.sourceWidth&&(o.sourceWidth!==o.width||o.sourceHeight!==o.height)?o.sourceWidth+' × '+o.sourceHeight+' → ':'')+o.width+' × '+o.height+' px · '+size(f.size)+' → '+size(o.blob.size));
 const a=element('a','primary',tx('download'));a.href=objectURL(o.blob);a.download=o.name;
 card.append(top,row,info,a);if(o.traceReduced)card.append(element('p','hint',tx('traceReduced')));results.append(card)}
 form.addEventListener('submit',async e=>{e.preventDefault();if(busy||!files.length)return;
 const opts=Object.fromEntries(new FormData(form));busy=true;reset();render();const used=new Set();let bytes=0,failures=0;
 try{for(const [i,f] of files.entries()){say(tx('processing')+' '+(i+1)+'/'+files.length);await new Promise(r=>setTimeout(r,0));try{const o=await convertImage(slug,f,opts);if(bytes+o.blob.size>80*1024*1024)throw Error('outputLimit');o.name=outputName(f.name,o.extension,used);bytes+=o.blob.size;outputs.push(o);present(f,o)}catch(err){failures++;results.append(element('p','status error',f.name+' — '+tx(['invalid','limit','unsupported','traceLimit','outputLimit','unsafeSvg','animated'].includes(err.message)?err.message:'failed')))}}
 say(tx('done')+' '+outputs.length+'/'+files.length,failures?'error':'ok');
 zip.hidden=outputs.length<2;zip.disabled=outputs.length<2;
 }finally{busy=false;render()}});
 zip.addEventListener('click',async()=>{if(busy||outputs.length<2)return;busy=true;zip.disabled=true;render();try{const {zipSync}=await import('../vendor/fflate.mjs');const entries=Object.create(null);for(const o of outputs)entries[o.name]=new Uint8Array(await o.blob.arrayBuffer());const blob=new Blob([zipSync(entries,{level:0})],{type:'application/zip'});const a=element('a');a.href=objectURL(blob);a.download=slug+'.zip';a.click()}catch{say(tx('failed'),'error')}finally{busy=false;zip.disabled=false;render()}});
 window.addEventListener('pagehide',()=>{urls.forEach(URL.revokeObjectURL);urls=[]});render();
}
