export function setupSignature(form,tr){
 const opts=form.querySelector('.options'),text=form.querySelector('#opt-text'),size=form.querySelector('#opt-size');
 if(!opts||!text||!size)throw Error('Signature controls unavailable');
 const panel=document.createElement('div');panel.className='field';
 const select=document.createElement('select');select.id='signature-mode';select.name='signatureMode';select.className='control';
 for(const [v,label] of [['typed',tr('Typed signature','键入签名','鍵入簽名')],['draw',tr('Draw signature','手写签名','手寫簽名')],['image',tr('Upload signature image','上传签名图片','上傳簽名影像')]]){const o=document.createElement('option');o.value=v;o.textContent=label;select.append(o)}
 const label=document.createElement('label');label.htmlFor=select.id;label.textContent=tr('Signature appearance','签名方式','簽名方式');panel.append(label,select);
 const data=document.createElement('input');data.type='hidden';data.name='signatureData';panel.append(data);
 const area=document.createElement('div');area.style.cssText='max-width:100%;margin-top:12px';panel.append(area);
 const canvas=document.createElement('canvas');canvas.width=800;canvas.height=240;canvas.id='signature-drawing';canvas.style.cssText='display:block;width:100%;max-width:500px;height:auto;border:1px solid #999;border-radius:6px;touch-action:none;background:#fff;cursor:crosshair';canvas.setAttribute('aria-label',tr('Draw your signature here','在此手写签名','在此手寫簽名'));
 const g=canvas.getContext('2d');g.strokeStyle='#202020';g.fillStyle='#202020';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';
 const clear=document.createElement('button');clear.type='button';clear.className='control';clear.textContent=tr('Clear signature','清除签名','清除簽名');
 const upload=document.createElement('input');upload.type='file';upload.accept='.png,.jpg,.jpeg,image/png,image/jpeg';upload.id='signature-image';upload.setAttribute('aria-label',tr('Choose signature image','选择签名图片','選擇簽名影像'));
 const preview=document.createElement('img');preview.style.cssText='max-width:280px;max-height:120px;object-fit:contain;background:#fff;border:1px solid #aaa;margin-top:8px';preview.alt=tr('Signature preview','签名预览','簽名預覽');preview.hidden=true;
 const message=document.createElement('p');message.setAttribute('role','status');
 const widthLabel=document.createElement('label');widthLabel.textContent=tr('Signature width (% of page)','签名宽度（页面百分比）','簽名寬度（頁面百分比）');
 const width=document.createElement('input');width.name='signatureWidth';width.type='number';width.min='5';width.max='90';width.value='30';width.className='control';widthLabel.append(width);
 area.append(canvas,clear,upload,preview,widthLabel,message);opts.prepend(panel);
 let pointer=null,rev=0;
 function change(){data.dispatchEvent(new Event('change',{bubbles:true}))}
 function reset(){rev++;pointer=null;g.clearRect(0,0,canvas.width,canvas.height);upload.value='';data.value='';preview.removeAttribute('src');preview.hidden=true;message.textContent='';change()}
 function crop(c){const w=c.width,h=c.height,a=c.getContext('2d').getImageData(0,0,w,h).data;let l=w,r=-1,t=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(a[(y*w+x)*4+3]>12){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}}if(r<l)return '';const out=document.createElement('canvas');out.width=r-l+9;out.height=b-t+9;out.getContext('2d').drawImage(c,l,t,r-l+1,b-t+1,4,4,r-l+1,b-t+1);const png=out.toDataURL('image/png');out.width=out.height=0;return png}
 function save(c){data.value=crop(c);if(data.value.length>3000000){data.value='';throw Error('Signature exceeds size limit')}change()}
 function point(e){const b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height]}
 canvas.addEventListener('pointerdown',e=>{if(pointer!==null||e.button!==0)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);const [x,y]=point(e);g.beginPath();g.arc(x,y,2.5,0,Math.PI*2);g.fill();g.beginPath();g.moveTo(x,y)});
 canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;const [x,y]=point(e);g.lineTo(x,y);g.stroke();g.beginPath();g.moveTo(x,y)});
 const end=e=>{if(pointer!==e.pointerId)return;pointer=null;try{save(canvas)}catch(err){message.textContent=String(err.message||err)}};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 clear.onclick=reset;
 upload.onchange=async()=>{const token=++rev,f=upload.files[0];data.value='';preview.hidden=true;change();if(!f)return;let im,c;try{if(f.size>5*1024*1024||!/\.(png|jpe?g)$/i.test(f.name))throw Error('Choose PNG or JPEG up to 5 MB');im=await createImageBitmap(f);if(token!==rev||select.value!=='image')return;const s=Math.min(1,1000/Math.max(im.width,im.height));c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);save(c);if(!data.value)throw Error('Empty signature image');preview.src=data.value;preview.hidden=false;message.textContent=''}catch(err){if(token===rev){data.value='';change();message.textContent=String(err.message||err)}}finally{im?.close();if(c)c.width=c.height=0}};
 function show(el,on){el.hidden=!on;el.style.display=on?'':'none'}
 function mode(){reset();const typed=select.value==='typed',draw=select.value==='draw';text.required=typed;text.disabled=!typed;size.disabled=!typed;show(text.closest('.field'),typed);show(size.closest('.field'),typed);show(area,!typed);show(canvas,draw);show(clear,draw);show(upload,!typed&&!draw);show(widthLabel,!typed);width.disabled=typed;preview.hidden=true}
 select.addEventListener('change',mode);mode();
 form.querySelector('#clear')?.addEventListener('click',reset);
}
