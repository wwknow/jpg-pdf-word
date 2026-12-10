import {translate} from './locale-runtime.mjs';
const $=(id)=>document.getElementById(id);
const lang=document.documentElement.lang, zh=lang.startsWith('zh'), tw=lang==='zh-TW';
const tr=(en,cn,tc=cn)=>translate(lang,en,cn,tc);
const themes=['light','dark','system'];
function applyTheme(mode){const effective=mode==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):mode;document.documentElement.dataset.theme=effective;$('theme').value=mode;}
let mode='light';try{mode=localStorage.getItem('wwknow-pdf-theme')||'light'}catch{}if(!themes.includes(mode))mode='light';applyTheme(mode);
$('theme').addEventListener('change',()=>{mode=$('theme').value;try{localStorage.setItem('wwknow-pdf-theme',mode)}catch{}applyTheme(mode)});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(mode==='system')applyTheme(mode)});

const search=$('search');
if(search){
  let category='all', previous=null;
  const cards=[...document.querySelectorAll('#tool-grid .card')];
  const groups=[...document.querySelectorAll('.category-group')];

  function filter(){
    const q=search.value.trim().toLocaleLowerCase();

    if(q && previous===null){
      previous=groups.map(g=>g.open);
    }

    let count=0;

    for(const card of cards){
      const text=(
        card.textContent+' '+card.href.split('/').pop()
      ).toLocaleLowerCase();

      card.hidden=!((category==='all'||
        card.dataset.category===category)&&text.includes(q));

      if(!card.hidden)count++;
    }

    groups.forEach((group,i)=>{
      const matches=!!group.querySelector('.card:not([hidden])');

      group.hidden=!matches;

      if(q && matches)group.open=true;
      else if(!q && previous!==null)group.open=previous[i];
    });

    if(!q)previous=null;

    const empty=$('empty');
    if(empty)empty.hidden=!!count;
  }

  search.addEventListener('input',filter);

  document.querySelectorAll('.tab').forEach(button=>{
    button.addEventListener('click',()=>{
      category=button.dataset.category;

      document.querySelectorAll('.tab').forEach(x=>{
        x.setAttribute('aria-pressed',String(x===button));
      });

      filter();
    });
  });

  window.addEventListener('load',()=>{
    const hint=$('search-shortcut');
    const record=$('shortcut-search-record');

    const update=()=>{
      if(!hint)return;

      try{
        const data=JSON.parse(
          localStorage.getItem('wwknow-shortcuts-v1')||'{}'
        );

        hint.textContent=typeof data.search==='string'
          ? data.search : 'Ctrl + K';
      }catch{
        hint.textContent='Ctrl + K';
      }
    };

    update();

    if(record){
      new MutationObserver(update).observe(record,{
        childList:true,characterData:true,subtree:true
      });
    }
  });
}

const form=$('tool-form');if(form){const slug=form.dataset.slug;let files=[],running=false;const input=$('file-input'),list=$('file-list'),drop=$('drop'),run=$('run'),status=$('status');const accept=form.dataset.accept;const multi=form.dataset.multi==='multi';const tell=(message,kind='')=>{status.textContent=message;status.className='status '+kind};
 let advancedUpdate=()=>{};if(['edit-pdf','sign-pdf','add-stamps','form-filler','add-image-to-pdf','pdf-layers'].includes(slug)){import('./advanced-ui.js').then(m=>{advancedUpdate=m.setupAdvanced(form,slug,tr);advancedUpdate(files)}).catch(e=>tell(String(e),'error'))}if(["redact-pdf","edit-attachments"].includes(slug)){import("./redact-ui.js").then(m=>{advancedUpdate=m.setupPrivacy(form,slug,tr);advancedUpdate(files)}).catch(e=>tell(String(e),"error"))}function render(){advancedUpdate(files);list.replaceChildren();files.forEach((f,i)=>{let li=document.createElement('li'),s=document.createElement('span');s.textContent=f.name+' · '+Math.max(1,Math.round(f.size/1024))+' KB';li.append(s);for(const [label,act,disabled] of [['↑',()=>{[files[i-1],files[i]]=[files[i],files[i-1]]},i===0],['↓',()=>{[files[i+1],files[i]]=[files[i],files[i+1]]},i===files.length-1],['×',()=>{files.splice(i,1)},false]]){let b=document.createElement('button');b.type='button';b.className='control';b.textContent=label;b.disabled=disabled||running;b.setAttribute('aria-label',label==='↑'?tr('Move up','上移'):label==='↓'?tr('Move down','下移'):tr('Remove','移除'));b.addEventListener('click',()=>{act();resetOutput();render()});li.append(b)}list.append(li)});run.disabled=running||files.length<(['merge-pdf','alternate-merge','add-attachments','compare-pdfs','add-image-to-pdf','digital-sign-pdf'].includes(slug)?2:1);input.disabled=running;$('clear').disabled=running||!files.length;}
 function resetOutput(){const box=$('download');if(box.dataset.url)URL.revokeObjectURL(box.dataset.url);box.replaceChildren();delete box.dataset.url;}form.addEventListener('change',e=>{if(e.target!==input&&!running)resetOutput()});function add(incoming){if(running)return;resetOutput();const valid=[...incoming].filter(f=>({pdf:/\.pdf$/i,jpg:/\.jpe?g$/i,png:/\.png$/i,image:/\.(jpe?g|png)$/i,webp:/\.webp$/i,bmp:/\.bmp$/i,docx:/\.(?:docx|doc|dotx)$/i,xlsx:/\.(?:xlsx|xls|xltx)$/i,pptx:/\.(?:pptx|ppt|pps|potx|ppsx)$/i,rtf:/\.rtf$/i,csv:/\.csv$/i,txt:/\.txt$/i,odt:/\.(?:odt|ott|fodt)$/i,ods:/\.(?:ods|ots|fods)$/i,odp:/\.(?:odp|otp|fodp)$/i,mixed:/./,pdfcert:/\.(pdf|p12|pfx)$/i,odg:/\.(?:odg|otg|fodg)$/i,pages:/\.(?:pages)$/i,numbers:/\.(?:numbers)$/i,key:/\.(?:key)$/i,wpd:/\.(?:wpd)$/i,pub:/\.(?:pub)$/i,vsd:/\.(?:vsd|vsdx)$/i,psd:/\.(?:psd)$/i,epub:/\.epub$/i,fb2:/\.fb2$/i,mobi:/\.mobi$/i,xps:/\.(?:xps|oxps)$/i,heic:/\.(?:heic|heif)$/i,wps:/\.wps$/i,email:/\.(?:eml|msg)$/i,pdfimage:/\.(pdf|jpe?g|png)$/i,tiff:/\.tiff?$/i,svg:/\.svg$/i,cbz:/\.cbz$/i,gif:/\.gif$/i,avif:/\.avif$/i,json:/\.json$/i,xml:/\.xml$/i,md:/\.(md|markdown)$/i}[accept]).test(f.name));if(valid.length!==incoming.length)tell(tr('Unsupported file type.','文件类型不支持。'));if(valid.length)files=multi?[...files,...valid]:valid.slice(0,1);render()}
 input.addEventListener('change',()=>{add(input.files);input.value=''});drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag')});drop.addEventListener('dragleave',()=>drop.classList.remove('drag'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');add(e.dataTransfer.files)});$('clear').addEventListener('click',()=>{files=[];resetOutput();tell('');render()});
 form.addEventListener('submit',async e=>{e.preventDefault();if(running||run.disabled)return;running=true;resetOutput();render();tell((['docx','xlsx','pptx','rtf','csv','txt','odt','ods','odp','odg','pages','numbers','key','wpd','pub','vsd','psd','json','xml','md','epub','fb2','mobi','xps','heic','wps','email'].includes(accept)||['font-to-outline','pdf-to-svg','pdf-to-pdfa','validate-pdfa','pdfua-remediate','validate-pdfua','validate-facturx'].includes(slug))?tr('Uploading for server conversion…','正在上传至本站转换…','正在上傳至本站轉換…'):tr('Processing locally…','正在本地处理…'));try{const {execute}=await import('./engine.js');const opts=Object.fromEntries(new FormData(form));if(slug==='remove-restrictions')form.querySelector('#opt-password').value='';if(slug==='digital-sign-pdf')form.querySelector('#opt-certificatePassword').value='';const result=await execute(slug,[...files],opts,(done,total)=>tell(tr('Processing ','正在处理 ')+done+'/'+total));let blob=new Blob([result.bytes],{type:result.type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=result.name;a.textContent=tr('Download result','下载结果','下載結果');a.className='primary';let old=$('download');if(old.dataset.url)URL.revokeObjectURL(old.dataset.url);old.replaceChildren(a);old.dataset.url=url;a.click();if(['pdfa-compliant','pdf-compliant'].includes(result.messageCode))tell(tr('The selected compliance check passed. Download the result.','所选标准检查通过，请下载结果。','所選標準檢查通過，請下載結果。'),'ok');else if(['pdfa-noncompliant','pdf-noncompliant'].includes(result.messageCode))tell(tr('The document is not compliant. Download the report to review the findings.','文档未通过所选标准检查，请下载报告查看问题。','文件未通過所選標準檢查，請下載報告查看問題。'));else if(result.messageCode==='signature-integrity-match')tell(tr('CMS integrity matched. Certificate trust is not checked.','CMS 完整性匹配；未检查证书信任。','CMS 完整性相符；未檢查憑證信任。'),'ok');else if(result.messageCode==='signature-inconclusive')tell(tr('Download the report: integrity not established.','请下载报告：未确认签名完整性。','請下載報告：未確認簽章完整性。'));else tell(tr('Done. Your file is ready.','处理完成，文件已生成。'),'ok')}catch(err){tell(tr('Unable to process: ','处理失败：')+(err?.message||err),'error')}finally{running=false;render()}});render();}
