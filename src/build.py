from pathlib import Path
import html,json,shutil,os,re,hashlib
from i18n import LANGUAGES,BASE,load_approved,load_complete
from legacy_shell import decorate,icon,faq_pairs
from about_content import render_about

def home_social(doc, title, description):
 import re
 from html import escape
 for attr,key,value in (
  ('property','og:title',title+' | WWKNOW PDF'),
  ('property','og:description',description),
  ('name','twitter:title',title+' | WWKNOW PDF'),
  ('name','twitter:description',description)):
  tag='<meta '+attr+'="'+key+'" content="'+escape(value,quote=True)+'">'
  pattern=r"""<meta\b[^>]*\b(?:name|property)=["']"""+re.escape(key)+r"""["'][^>]*>"""
  doc,n=re.subn(pattern,lambda _:tag,doc,flags=re.I)
  if not n:
   doc=doc.replace('</head>',tag+'</head>',1)
 return doc


# Localized first-paint workbench and human-readable sample placeholders.
WORKBENCH_LABELS={'Add image or signature': ('Add image or signature', '添加图片或签名', '新增圖片或簽名'), 'Add text': ('Add text', '添加文字', '新增文字'), 'Blank page': ('Blank page', '空白页', '空白頁'), 'Color': ('Color', '颜色', '顏色'), 'Delete': ('Delete', '删除', '刪除'), 'Deselect': ('Deselect', '取消选择', '取消選取'), 'Download selected': ('Download selected', '下载选中页', '下載選取頁'), 'Duplicate': ('Duplicate', '复制', '複製'), 'Export PDF': ('Export PDF', '导出 PDF', '匯出 PDF'), 'Image height': ('Image height', '图片高度', '圖片高度'), 'Image or signature file': ('Image or signature file', '图片或签名文件', '圖片或簽名檔案'), 'Image width': ('Image width', '图片宽度', '圖片寬度'), 'Import PDFs': ('Import PDFs', '导入 PDF', '匯入 PDF'), 'Import PDFs to begin.': ('Import PDFs to begin.', '导入 PDF 开始操作。', '匯入 PDF 開始操作。'), 'Insert after page': ('Insert after page', '在当前页后插入', '在目前頁後插入'), 'Overlay on current page (coordinates in PDF points from bottom left, unrotated page). This does not replace existing text.': ('Overlay on current page (coordinates in PDF points from bottom left, unrotated page). This does not replace existing text.', '在当前页叠加内容（以未旋转页面左下角为原点，单位点）。不会替换原有文字。', '在目前頁疊加內容（以未旋轉頁面左下角為原點，單位點）。不會取代原有文字。'), 'Redo': ('Redo', '重做'), 'Reset': ('Reset', '重置'), 'Rotate left': ('Rotate left', '左旋转', '左旋轉'), 'Rotate right': ('Rotate right', '右旋转', '右旋轉'), 'Select all': ('Select all', '全选', '全選'), 'Size': ('Size', '字号', '字級'), 'Split selected': ('Split selected', '拆分选中页', '拆分選取頁'), 'Text / typed signature / stamp': ('Text / typed signature / stamp', '文字／键入签名／印章', '文字／鍵入簽名／印章'), 'Undo': ('Undo', '撤销', '復原')}
WORKBENCH_BUTTONS=['Import PDFs', 'Insert after page', 'Blank page', 'Select all', 'Deselect', 'Rotate left', 'Rotate right', 'Duplicate', 'Delete', 'Undo', 'Redo', 'Reset', 'Download selected', 'Split selected', 'Export PDF', 'Add text', 'Add image or signature']
WORKBENCH_FIELDS=[('Text / typed signature / stamp', 'text', ''), ('X', 'number', '30'), ('Y', 'number', '40'), ('Size', 'number', '16'), ('Color', 'color', '#000000'), ('Image width', 'number', '100'), ('Image height', 'number', '50'), ('Image or signature file', 'file', '')]
WORKBENCH_FILE_LABELS={'en': ('Choose files', 'No file selected'), 'zh': ('选择文件', '未选择文件'), 'zh-TW': ('選擇檔案', '未選擇檔案'), 'ar': ('اختيار ملف', 'لم يتم اختيار ملف'), 'be': ('Выбраць файл', 'Файл не выбраны'), 'da': ('Vælg fil', 'Ingen fil valgt'), 'de': ('Datei auswählen', 'Keine Datei ausgewählt'), 'es': ('Elegir archivo', 'Ningún archivo seleccionado'), 'fr': ('Choisir un fichier', 'Aucun fichier sélectionné'), 'id': ('Pilih file', 'Belum ada file dipilih'), 'it': ('Scegli file', 'Nessun file selezionato'), 'nl': ('Bestand kiezen', 'Geen bestand gekozen'), 'pt': ('Escolher arquivo', 'Nenhum arquivo selecionado'), 'tr': ('Dosya seç', 'Dosya seçilmedi'), 'vi': ('Chọn tệp', 'Chưa chọn tệp')}
def workbench_markup(lang, runtime_packs):
 def tr(k):
  if k in ('X','Y'):return k
  if lang in runtime_packs:return runtime_packs[lang][k]
  a=WORKBENCH_LABELS[k]
  return a[0] if lang=='en' else a[1] if lang=='zh' else a[-1]
 def e(x):return html.escape(x,quote=True)
 def buttons(keys):
  return ''.join('<button type="button" class="control" disabled>'+e(tr(k))+'</button>' for k in keys)
 choose,empty=WORKBENCH_FILE_LABELS[lang]
 f=[]
 for k,typ,val in WORKBENCH_FIELDS:
  if typ=='file':
   f.append('<label class="wb-file-field">'+e(tr(k))+'<span class="wb-file-wrap"><span class="control wb-file-button">'+e(choose)+'</span><input type="file" class="wb-image-input" aria-label="'+e(choose)+'" accept="image/png,image/jpeg,.png,.jpg,.jpeg" disabled></span><span class="wb-file-name" data-empty="'+e(empty)+'">'+e(empty)+'</span></label>')
  else:f.append('<label>'+e(tr(k))+'<input class="control" type="'+typ+'" value="'+e(val)+'"></label>')
 return '<div class="wb-toolbar">'+buttons(WORKBENCH_BUTTONS[:15])+'</div><div class="wb-layout"><div class="wb-pages"></div><div class="wb-preview"><p>'+e(tr('Import PDFs to begin.'))+'</p></div></div><div class="wb-edit"><p>'+e(tr('Overlay on current page (coordinates in PDF points from bottom left, unrotated page). This does not replace existing text.'))+'</p><div class="wb-toolbar wb-fields">'+''.join(f)+buttons(WORKBENCH_BUTTONS[15:])+'</div></div><p class="status" role="status"></p><input type="file" accept=".pdf,application/pdf" multiple hidden disabled>'

FORM_SAMPLES={'en': ('CONFIDENTIAL', 'APPROVED'), 'zh': ('保密', '已批准'), 'zh-TW': ('機密', '已核准'), 'ar': ('سري', 'معتمد'), 'be': ('Канфідэнцыйна', 'Ухвалена'), 'da': ('FORTROLIGT', 'GODKENDT'), 'de': ('VERTRAULICH', 'GENEHMIGT'), 'es': ('CONFIDENCIAL', 'APROBADO'), 'fr': ('CONFIDENTIEL', 'APPROUVÉ'), 'id': ('RAHASIA', 'DISETUJUI'), 'it': ('RISERVATO', 'APPROVATO'), 'nl': ('VERTROUWELIJK', 'GOEDGEKEURD'), 'pt': ('CONFIDENCIAL', 'APROVADO'), 'tr': ('GİZLİ', 'ONAYLANDI'), 'vi': ('BẢO MẬT', 'ĐÃ PHÊ DUYỆT')}
from tool_icons import tool_icon
from image_tools import SLUGS as IMAGE_SLUGS, body as image_body
root=Path(__file__).resolve().parent
base=os.environ.get('WWKNOW_BASE_PATH','/next').rstrip('/')
requested=os.environ.get('WWKNOW_LANGUAGES',','.join(LANGUAGES) if base=='/next' else ','.join(BASE)).split(',')
assert len(set(requested))==len(requested)
assert all(x in LANGUAGES for x in requested)
assert all(x in requested for x in BASE)
packs={x:(load_complete(x,require_approval=False) if base=='/next' or os.environ.get('WWKNOW_UNREVIEWED_LOCALES')=='1' else load_approved(x)) for x in requested if x not in BASE}
out=root/'dist';out.mkdir(exist_ok=True)
rows=json.loads((root/'tools.json').read_text());esc=html.escape
assert not base or re.fullmatch(r'/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*',base),base
for f in ['style.css','app.js','engine.js','engine-extra.js','engine-layout.js','engine-security.js','qpdf-worker.js','engine-ocr.js','engine-office.js','engine-tables.js','engine-advanced.js','advanced-ui.js','engine-imaging.js','engine-formats.js','document-check-worker.js','engine-privacy.js','privacy-worker.js','redact-ui.js','engine-pdfa.js','engine-workflow.js','engine-word.js','signature-ui.js','engine-layers.js','layer-ui.js','multi-edit-ui.js','certificate-engine.js','certificate-worker.js','owner-restrictions.mjs','workbench-core.mjs','workbench-ui.mjs','workbench.css','native-pdf-core.mjs','native-pdf-worker.mjs','engine-v20.mjs','sanitize-core.mjs','locale-runtime.mjs','legacy-shell.mjs','shell-i18n.mjs','shell-shortcuts.mjs','shell-preview.mjs']:shutil.copy2(root/f,out/f)
shutil.copytree(root/'image-conversion',out/'image-conversion',dirs_exist_ok=True)
style_name='style-'+hashlib.sha256((root/'style.css').read_bytes()).hexdigest()[:12]+'.css'
shutil.copy2(root/'style.css',out/style_name)
workbench_ui_name='workbench-ui-'+hashlib.sha256((root/'workbench-ui.mjs').read_bytes()).hexdigest()[:12]+'.mjs'
workbench_css_name='workbench-'+hashlib.sha256((root/'workbench.css').read_bytes()).hexdigest()[:12]+'.css'
shutil.copy2(root/'workbench-ui.mjs',out/workbench_ui_name)
shutil.copy2(root/'workbench.css',out/workbench_css_name)
(out/'wwknow-pdf-icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1768dd"/><path d="M20 13h17l9 9v29H20zM37 13v10h9M26 30h14M26 37h14M26 44h9" fill="none" stroke="#fff" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/></svg>')
runtime_packs={lang:{**data['ui'],**data['runtime']} for lang,data in packs.items()}
(out/'locale-data.mjs').write_text('export default '+json.dumps(runtime_packs,ensure_ascii=False)+';\n')
for lang in requested:
 i={'en':1,'zh':2,'zh-TW':3}.get(lang,1)
 prefix='' if lang=='en' else '/'+lang
 folder=out/prefix.lstrip('/');folder.mkdir(exist_ok=True)
 def t(a,b,c=None):
  if lang in packs:
   return packs[lang]['ui'][a]
  return a if lang=='en' else (c or b) if lang=='zh-TW' else b
 def tool_title(r):return packs[lang]['catalog'][r[0]]['title'] if lang in packs else r[i]
 def tool_desc(r):return packs[lang]['catalog'][r[0]]['description'] if lang in packs else r[i+3]
 direction='rtl' if lang=='ar' else 'ltr'
 def href(slug=''):return base+prefix+'/'+slug
 def page(title,desc,body,slug=''):
  links=''.join(f'<option value="{base+p+"/"+slug}"'+(' selected' if l==lang else '')+f'>{label}</option>' for l,p,label in [(x,'' if x=='en' else '/'+x,LANGUAGES[x]) for x in requested])
  return f'''<!doctype html><html lang="{lang}" dir="{direction}"><head><meta charset="utf-8"><script>if(new URLSearchParams(location.search).has('embedded'))document.documentElement.classList.add('tool-embedded');</script><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>{esc(title)} | WWKNOW PDF Tools</title><meta name="description" content="{esc(desc,quote=True)}"><link rel="stylesheet" href="{base}/{style_name}"><link rel="icon" href="{base}/wwknow-pdf-icon.svg" type="image/svg+xml"><script>try{{let v=localStorage.getItem('wwknow-pdf-theme')||'light';document.documentElement.dataset.theme=v==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):v}}catch{{}}</script></head><body><header><div class="shell bar"><a class="brand" href="{href()}"><span class="mark"><svg width="23" height="25" viewBox="0 0 24 26" fill="none" aria-hidden="true"><path d="M5 2h9l5 5v17H5zM14 2v6h5M8 12h8M8 16h8M8 20h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>WWKNOW PDF<small>{t("DOCUMENT TOOLS","文档工具","文件工具")}</small></span></a><div class="actions"><select class="control" aria-label="{t("Language","语言","語言")}" onchange="location.href=this.value">{links}</select><select class="control" id="theme" aria-label="{t('Theme','主题','主題')}"><option value="light">{t('Light','白天')}</option><option value="dark">{t('Dark','夜间','夜間')}</option><option value="system">{t('System','系统','系統')}</option></select></div></div></header><main class="shell">{body}</main><footer><div class="shell foot"><span>© 2026 WWKNOW LLC</span><nav><a href="{href('about')}">{t('About','关于我们','關於我們')}</a><a href="{href('privacy')}">{t('Privacy','隐私政策','隱私政策')}</a><a href="{href('terms')}">{t('Terms','使用条款','使用條款')}</a><a href="{href('licensing')}">{t('Licensing','授权许可','授權許可')}</a><a href="mailto:contact@wwknow.com">{t('Contact','联系我们','聯絡我們')}</a></nav></div></footer><script type="module" src="{base}/app.js"></script></body></html>'''

 _original_page=page
 def page(title,desc,body,slug=''):
  result=_original_page(title,desc,body,slug)
  from traffic_guides import refine
  return refine(decorate(result,slug,t,href,base),slug,lang)

 labels={'all':t('All tools','全部工具'),'organize':t('Organize PDF','整理 PDF'),'convert':t('Convert','格式转换','格式轉換'),'edit':t('Edit & inspect','编辑与检查','編輯與檢查')}
 syms={k:icon(k) for k in ('organize','convert','edit')}
 cards=''.join(f'<a class="card" data-category="{r[7]}" href="{href(r[0])}"><span class="symbol" aria-hidden="true">{tool_icon(r[0],r[7])}</span><h2>{esc(tool_title(r))}</h2><p>{esc(tool_desc(r))}</p></a>' for r in rows)
 tabs=''.join(f'<button class="tab" data-category="{k}" aria-pressed="{str(k=="all").lower()}">{v}</button>' for k,v in labels.items())
 headline=t('Everyday PDF work, made simpler.','让 PDF 文档处理更简单','讓 PDF 文件處理更簡單')
 desc=t('Choose a tool to organize, convert or edit documents. Most tools run in your browser; Office, formatted text, email, e-book, HEIC, XPS, vector export and PDF compliance tools upload files to our server. No account is required.','选择工具整理、转换或编辑文档。大部分工具在浏览器内处理；Office、格式化文本、邮件、电子书、HEIC、XPS、矢量导出及 PDF 合规工具上传至本站服务器，无需注册。','選擇工具整理、轉換或編輯文件。大部分工具在瀏覽器內處理；Office、格式化文字、郵件、電子書、HEIC、XPS、向量匯出及 PDF 合規工具上傳至本站伺服器，無需註冊。')
 home_title=t('The Privacy-First PDF Toolkit','专为隐私打造的 PDF 工具箱','專為隱私打造的 PDF 工具箱')
 home_desc=t('Privacy-first PDF tools for organizing, editing and converting documents. Most tools run in your browser; selected conversions use our server. No account required.','专为隐私打造的 PDF 工具箱，支持整理、编辑及转换文档。多数工具在浏览器本地处理，部分转换使用服务器，无需注册。','專為隱私打造的 PDF 工具箱，支援整理、編輯及轉換文件。多數工具在瀏覽器本機處理，部分轉換使用伺服器，無需註冊。')
 (folder/'index.html').write_text(home_social(page(home_title,home_desc,f'<section class="hero"><span class="eyebrow">{t("Your document workspace","文档效率工具","文件效率工具")}</span><h1>{headline}</h1><p>{desc}</p><input id="search" class="search" type="search" aria-label="{t("Find a tool","搜索工具","搜尋工具")}" placeholder="{t("Find a PDF tool…","搜索 PDF 工具…","搜尋 PDF 工具…")}"></section><div class="tabs">{tabs}</div><div class="grid">{cards}</div><p id="empty" hidden>{t("No matching tools.","未找到匹配工具。")}</p>'),home_title,home_desc))
 # Historical navigation pages: independent, working tool directories.
 groups=[
 ('tools',t('All PDF tools','全部 PDF 工具','全部 PDF 工具'),t('Browse every available tool.','浏览所有可用工具。','瀏覽所有可用工具。'),{r[0] for r in rows}),
 ('pdf-converter',t('PDF conversion tools','PDF 格式转换','PDF 格式轉換'),t('Convert PDF, images and office documents.','转换 PDF、图片及办公文档。','轉換 PDF、影像及辦公文件。'),{r[0] for r in rows if r[7]=='convert'}),
 ('pdf-editor',t('PDF editing tools','PDF 编辑工具','PDF 編輯工具'),t('Choose an editing, annotation or document inspection tool.','选择编辑、批注或文档检查工具。','選擇編輯、註解或文件檢查工具。'),{r[0] for r in rows if r[7]=='edit'}),
 ('pdf-merge-split',t('Merge and split PDF','PDF 合并与拆分','PDF 合併與分割'),t('Combine, split and organize pages.','合并、拆分及整理页面。','合併、分割及整理頁面。'),{'merge-pdf','split-pdf','extract-pages','delete-pages','organize-pdf','alternate-merge','divide-pages','reverse-pages','combine-single-page'}),
 ('pdf-security',t('PDF security and privacy tools','PDF 安全与隐私工具','PDF 安全與隱私工具'),t('Protect documents, inspect structure and remove selected information. Keep the original and review every output.','保护文档、检查结构及移除选定信息。请保留原件并复核输出。','保護文件、檢查結構及移除選定資訊。請保留原件並複核輸出。'),{'encrypt-pdf','decrypt-pdf','change-permissions','redact-pdf','remove-metadata','remove-annotations','remove-attachments','edit-attachments','pdf-structure-check','repair-pdf','sign-pdf'})
 ]
 for route,title,intro,ids in groups:
  selected=[r for r in rows if r[0] in ids]
  assert selected
  grid=''.join(f'<a class="card" data-category="{r[7]}" href="{href(r[0])}"><span class="symbol" aria-hidden="true">{tool_icon(r[0],r[7])}</span><h2>{esc(tool_title(r))}</h2><p>{esc(tool_desc(r))}</p></a>' for r in selected)
  body=f'<section class="hero"><h1>{esc(title)}</h1><p>{esc(intro)}</p><input id="search" class="search" type="search" aria-label="{t("Find a tool","搜索工具","搜尋工具")}" placeholder="{t("Find a tool…","搜索工具…","搜尋工具…")}"></section><div class="grid">{grid}</div><p id="empty" hidden>{t("No matching tools.","未找到匹配工具。","未找到符合的工具。")}</p><p><a href="{href()}">{t("All tools","全部工具","全部工具")}</a></p>'
  (folder/(route+'.html')).write_text(page(title,intro,body,route),encoding='utf-8')
 contact_title=t('Contact WWKNOW','联系 WWKNOW','聯絡 WWKNOW')
 contact_intro=t('Contact us for tool support, bug reports or accessibility issues. Include the tool name and error details; do not send private keys, passwords or sensitive documents.','工具支持、故障反馈或无障碍问题请联系我们。请注明工具名称和错误详情，勿发送私钥、密码或敏感文件。','工具支援、錯誤回報或無障礙問題請聯絡我們。請註明工具名稱及錯誤詳情，勿傳送私鑰、密碼或敏感文件。')
 (folder/'contact.html').write_text(page(contact_title,contact_intro,f'<article class="preview"><h1>{esc(contact_title)}</h1><p>{esc(contact_intro)}</p><p><a href="mailto:contact@wwknow.com">contact@wwknow.com</a></p></article>','contact'),encoding='utf-8')
 faq_title=t('PDF tools FAQ','PDF 工具常见问题','PDF 工具常見問題')
 faq=faq_pairs(t)
 faq_body='<article class="home-faq"><h1>'+esc(faq_title)+'</h1>'+''.join('<details><summary>'+esc(q)+icon('chevron')+'</summary><p>'+esc(a)+'</p></details>' for q,a in faq)+'</article>'
 (folder/'faq.html').write_text(page(faq_title,faq_title,faq_body,'faq'),encoding='utf-8')
 for r in rows:
  if r[0] in IMAGE_SLUGS:
   slug=r[0];name=tool_title(r);desc=tool_desc(r)
   result=page(name,desc,image_body(lang,slug,name,desc,t,href,base,rows,tool_title),slug)
   result=result.replace('</head>',f'<link rel="stylesheet" href="{base}/image-conversion/style.css"></head>',1)
   (folder/(slug+'.html')).write_text(result)
   continue
  slug,name,desc=r[0],tool_title(r),tool_desc(r); accept={'pdf':'.pdf,application/pdf','jpg':'.jpg,.jpeg,image/jpeg','png':'.png,image/png','image':'.jpg,.jpeg,.png,image/jpeg,image/png','webp':'.webp,image/webp','bmp':'.bmp,image/bmp','docx':'.docx,.doc,.dotx','xlsx':'.xlsx,.xls,.xltx','pptx':'.pptx,.ppt,.pps,.potx,.ppsx','rtf':'.rtf','csv':'.csv','txt':'.txt','odt':'.odt,.ott,.fodt','ods':'.ods,.ots,.fods','odp':'.odp,.otp,.fodp','mixed':'','odg':'.odg,.otg,.fodg','pages':'.pages','numbers':'.numbers','key':'.key','wpd':'.wpd','pub':'.pub','vsd':'.vsd,.vsdx','psd':'.psd','pdfcert':'.pdf,.p12,.pfx','pdfimage':'.pdf,.jpg,.jpeg,.png','tiff':'.tif,.tiff','svg':'.svg','cbz':'.cbz','gif':'.gif','avif':'.avif','json':'.json','xml':'.xml','md':'.md,.markdown','epub':'.epub','fb2':'.fb2','mobi':'.mobi','xps':'.xps,.oxps','heic':'.heic,.heif','wps':'.wps','email':'.eml,.msg,message/rfc822,application/vnd.ms-outlook'}[r[9]];multi=' multiple' if r[8]=='multi' else ''; opts=[]
  def field(key,label,placeholder='',required=False,typ='text'):
   opts.append(f'<div class="field"><label for="opt-{key}">{label}</label><input type="{typ}" id="opt-{key}" name="{key}" placeholder="{esc(placeholder,quote=True)}"'+(' required' if required else '')+'></div>')
  if slug=='text-color':opts.append(f'<div class="field"><label for="opt-color">{t("Text color","文字颜色","文字顏色")}</label><input id="opt-color" name="color" type="color" value="#000000"></div>')
  if slug=='email-to-pdf':
   opts.append(f'<div class="field"><label for="opt-paper">{t("Paper size","纸张尺寸","紙張尺寸")}</label><select id="opt-paper" name="paper"><option value="a4">A4</option><option value="letter">Letter</option><option value="legal">Legal</option></select></div>')
   for key,en,cn,tw in [('cc','Include CC and BCC','包含抄送及密送','包含副本及密件副本'),('attachments','Include attachment list','包含附件清单','包含附件清單')]:
    opts.append(f'<label class="field"><span>{t(en,cn,tw)}</span><input type="checkbox" name="{key}" value="yes" checked></label>')
  if slug=='sanitize-pdf':
   for key,en,cn,tw in [('flattenForms','Flatten forms','扁平化表单','平面化表單'),('metadata','Metadata and thumbnails','元数据及缩略图','中繼資料及縮圖'),('annotations','Remove annotations','移除批注','移除註解'),('javascript','Remove JavaScript','移除 JavaScript','移除 JavaScript'),('attachments','Remove attachments','移除附件','移除附件'),('links','Remove links and external actions','移除链接及外部动作','移除連結及外部動作'),('structure','Remove structure tree','移除结构树','移除結構樹'),('markinfo','Remove MarkInfo','移除 MarkInfo','移除 MarkInfo')]:
    opts.append(f'<label class="field"><span>{t(en,cn,tw)}</span><input type="checkbox" name="{key}" value="yes" checked></label>')
   opts.append(f'<label class="field"><span>{t("Flatten visible layers and remove fonts (image-only rebuild)","固定可见图层并移除字体（纯图像重建）","固定可見圖層並移除字型（純影像重建）")}</span><input type="checkbox" name="visualRebuild" value="yes"></label>')
   opts.append(f'<p class="hint">{t("Optional full visual rebuild removes all hidden layers, text and document structures; searchable text is lost. Keep all eight cleanup options selected. Use Font to outline for vector outlines instead.","可选完整视觉重建：移除隐藏图层、文字层及文档结构，可搜索文字将丢失。请保留上方八项选项。如需矢量轮廓，使用文字转轮廓工具。","可選完整視覺重建：移除隱藏圖層、文字層及文件結構，可搜尋文字將遺失。請保留上方八項選項。如需向量輪廓，使用文字轉輪廓工具。")}</p>')
   opts.append(f'<label class="field"><span>{t("Confirm image-only output if visual rebuild is selected","选择视觉重建时，我确认接受纯图像输出","選取視覺重建時，我確認接受純影像輸出")}</span><input type="checkbox" name="visualConsent" value="yes"></label>')
  if slug in ['extract-pages','delete-pages','organize-pdf','rotate-pdf']:field('pages',t('Page numbers / ranges','页码 / 范围','頁碼 / 範圍'),t('1,3-5' if slug!='rotate-pdf' else 'Blank = all pages','1,3-5' if slug!='rotate-pdf' else '留空 = 全部页面'),slug!='rotate-pdf')
  if slug=='rotate-pdf':opts.append(f'<div class="field"><label for="opt-angle">{t("Rotation","旋转角度","旋轉角度")}</label><select id="opt-angle" name="angle"><option>90</option><option>180</option><option>270</option></select></div>')
  if slug in ['pdf-to-jpg','pdf-to-png','pdf-to-webp','compress-pdf','rasterize-pdf','pdf-to-bmp']:opts.append(f'<div class="field"><label for="opt-scale">{t("Render scale","渲染倍率")}</label><select name="scale" id="opt-scale"><option value="0.5">0.5×</option><option value="1">1×</option><option value="1.5" selected>1.5×</option><option value="2">2×</option></select></div>')
  if slug=='compress-pdf':opts.append(f'<div class="field"><label for="opt-mode">{t("Compression mode","压缩模式","壓縮模式")}</label><select id="opt-mode" name="mode"><option value="structure">{t("Structure only","仅结构优化","僅結構最佳化")}</option><option value="image">{t("Lossy image mode","有损图像模式","有損影像模式")}</option></select></div>')
  if slug in ['compress-pdf','pdf-to-webp']:opts.append(f'<div class="field"><label for="opt-quality">{t("Image quality","图像质量","影像品質")}</label><select id="opt-quality" name="quality"><option value="0.45">45%</option><option value="0.72" selected>72%</option><option value="0.9">90%</option></select></div>')
  if slug=='crop-pdf':field('margin',t('Margin on each edge (%)','每边裁剪比例 (%)','每邊裁剪比例 (%)'),'5',True,'number')
  if slug=='add-watermark':field('text',t('Watermark text','水印文字','浮水印文字'),FORM_SAMPLES[lang][0],True)
  if slug in ['n-up-pdf','fix-page-size']:
   opts.append(f'<div class="field"><label for="opt-paper">{t("Paper size","纸张尺寸","紙張尺寸")}</label><select name="paper" id="opt-paper"><option value="a4">A4</option><option value="letter">Letter</option><option value="a3">A3</option></select></div>')
  if slug=='n-up-pdf':opts.append(f'<div class="field"><label for="opt-nup">{t("Pages per sheet","每张页数","每張頁數")}</label><select id="opt-nup" name="nup"><option value="2">2</option><option value="4">4</option></select></div>')
  if slug=='header-footer':
   field('header',t('Header','页眉','頁首'))
   field('footer',t('Footer','页脚','頁尾'))
  if slug in ['encrypt-pdf','decrypt-pdf']:
   field('password',t('PDF password','PDF 密码','PDF 密碼'),'',True,'password')
  if slug=='remove-restrictions':
   field('password',t('Document owner password','文档所有者密码','文件擁有者密碼'),'',True,'password')
  if slug=='encrypt-pdf':
   field('owner',t('Distinct owner password','不同的所有者密码','不同的擁有者密碼'),'',True,'password')
  if slug in ['ocr-pdf','image-to-text','searchable-pdf','image-to-searchable-pdf']:
   opts.append(f'<div class="field"><label for="opt-language">{t("Recognition language","识别语言","辨識語言")}</label><select name="language" id="opt-language"><option value="eng">English</option><option value="chi_sim">简体中文</option><option value="chi_tra">繁體中文</option><option value="chi_sim+eng">简体中文 + English</option><option value="chi_tra+eng">繁體中文 + English</option></select></div>')
  if slug in ['pdf-to-csv','pdf-to-excel','extract-tables']:
   field('columns',t('Optional column starts (PDF points; auto if empty)','可选列起点（PDF 点，留空自动识别）','選填欄起點（PDF 點，留空自動辨識）'),'40,180,320')
  def jsonfield(key,label,example):
   opts.append(f'<div class="field"><label for="opt-{key}">{label}</label><textarea class="control" id="opt-{key}" name="{key}" rows="5" placeholder="{esc(example,quote=True)}" required></textarea></div>')
  if slug in ['edit-pdf','sign-pdf','add-stamps']:
   field('text',t('Overlay text / signature','叠加文字或签名','疊加文字或簽名'),FORM_SAMPLES[lang][1],True)
   field('page',t('Page number','页码','頁碼'),'1',False,'number')
   field('x',t('Left position (%)','左侧位置 (%)','左側位置 (%)'),'10',False,'number')
   field('y',t('Top position (%)','顶部位置 (%)','頂部位置 (%)'),'10',False,'number')
   field('size',t('Text size (points)','文字大小（点）','文字大小（點）'),'18',False,'number')
  if slug=='form-creator':
   jsonfield('fields',t('Field definitions (JSON; coordinates in points from bottom left)','字段定义 JSON（左下角为原点，单位点）','欄位定義 JSON（左下角為原點，單位點）'),'[{"name":"Name","type":"text","page":1,"x":40,"y":80,"width":180,"height":24}]')
  if slug=='form-filler':
   jsonfield('values',t('Field values (JSON; or fill controls below)','字段值 JSON（或填写下方控件）','欄位值 JSON（或填寫下方控制項）'),'{"Name":"Example","Accepted":true}')
  if slug=='bookmark':
   jsonfield('bookmarks',t('Bookmarks (JSON; page numbers start at 1)','书签 JSON（页码从1开始）','書籤 JSON（頁碼從1開始）'),'[{"title":"Introduction","page":1}]')
  if slug=='rotate-custom':field('angle',t('Counterclockwise angle (-360 to 360)','逆时针角度（-360 至 360）','逆時針角度（-360 至 360）'),'45',False,'number')
  if slug=='divide-pages':
   opts.append(f'<div class="field"><label for="opt-axis">{t("Split direction","分割方向","分割方向")}</label><select name="axis" id="opt-axis"><option value="vertical">{t("Left / right","左右","左右")}</option><option value="horizontal">{t("Top / bottom","上下","上下")}</option></select></div>')
  if slug=='bates-numbering':
   field('prefix',t('ASCII prefix','ASCII 前缀','ASCII 前綴'),'DOC-')
   field('start',t('Starting number','起始编号','起始編號'),'1',False,'number')
   field('digits',t('Number width','编号位数','編號位數'),'6',False,'number')
  if slug in ['pdf-to-tiff','invert-colors','pdf-to-greyscale','adjust-colors','posterize-pdf','scanner-effect']:
   opts.append(f'<div class="field"><label for="opt-scale">{t("Render scale","渲染倍率","渲染倍率")}</label><select id="opt-scale" name="scale"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></div>')
  if slug=='adjust-colors':
   field('brightness',t('Brightness (-100 to 100)','亮度（-100 至 100）','亮度（-100 至 100）'),'0',False,'number')
   field('contrast',t('Contrast (-100 to 100)','对比度（-100 至 100）','對比度（-100 至 100）'),'0',False,'number')
  if slug=='posterize-pdf':field('levels',t('Levels per RGB channel (2–16)','RGB 各通道色阶（2–16）','RGB 各通道色階（2–16）'),'4',False,'number')
  if slug=='scanner-effect':field('threshold',t('Black/white threshold (0–255)','黑白阈值（0–255）','黑白閾值（0–255）'),'160',False,'number')
  if slug=='compare-pdfs':field('threshold',t('Pixel difference threshold (0–254)','像素差异阈值（0–254）','像素差異閾值（0–254）'),'20',False,'number')
  if slug=='background-color':
   opts.append(f'<div class="field"><label for="opt-color">{t("Background color","背景色","背景色")}</label><input type="color" name="color" id="opt-color" value="#e9f2ff"></div>')
  if slug=='add-image-to-pdf':
   field('page',t('Page number','页码','頁碼'),'1',False,'number')
   field('x',t('Left position (%)','左侧位置 (%)','左側位置 (%)'),'10',False,'number')
   field('y',t('Top position (%)','顶部位置 (%)','頂部位置 (%)'),'10',False,'number')
   field('width',t('Image width (%)','图片宽度 (%)','影像寬度 (%)'),'40',False,'number')
  if slug=='table-of-contents':
   jsonfield('contents',t('Entries (JSON; original page numbers)','目录条目 JSON（原始页码）','目錄條目 JSON（原始頁碼）'),'[{"title":"Introduction","page":1}]')
  if slug=='pdf-structure-check':
   field('password',t('PDF password if required','如有需要输入 PDF 密码','如有需要輸入 PDF 密碼'),'',False,'password')
  if slug=='page-labels':
   field('prefix',t('Label prefix','页码前缀','頁碼前綴'),'A-')
   field('start',t('Starting number','起始编号','起始編號'),'1',False,'number')
   opts.append(f'<div class="field"><label for="opt-style">{t("Numbering style","编号样式","編號樣式")}</label><select name="style" id="opt-style"><option value="D">1, 2, 3</option><option value="r">i, ii, iii</option><option value="R">I, II, III</option><option value="a">a, b, c</option><option value="A">A, B, C</option></select></div>')
  if slug=='redact-pdf':
   jsonfield('rectangles',t('Redaction rectangles (draw below or use JSON; top-left percentages)','脱敏区域（下方框选或 JSON；左上角百分比坐标）','去識別化區域（下方框選或 JSON；左上角百分比座標）'),'[{"page":1,"x":10,"y":10,"width":30,"height":8}]')
  if slug=='deskew-pdf':
   field('angle',t('Correction angle (-15 to 15; blank = auto)','校正角度（-15 至 15；留空自动）','校正角度（-15 至 15；留空自動）'),'',False,'number')
   opts[-1]=opts[-1].replace('type="number"','type="number" step="0.1" min="-15" max="15"')
  if slug=='change-permissions':
   field('password',t('PDF opening password','PDF 打开密码','PDF 開啟密碼'),'',True,'password')
   field('owner',t('Distinct owner password','不同的所有者密码','不同的擁有者密碼'),'',True,'password')
   opts.append(f'<div class="field"><label for="opt-print">{t("Printing","打印","列印")}</label><select id="opt-print" name="print"><option value="none">{t("Disallow","不允许","不允許")}</option><option value="low">{t("Low resolution","低分辨率","低解析度")}</option><option value="full">{t("Full","允许","允許")}</option></select></div>')
   opts.append(f'<div class="field"><label for="opt-modify">{t("Editing","编辑","編輯")}</label><select id="opt-modify" name="modify"><option value="none">{t("Disallow","不允许","不允許")}</option><option value="assembly">{t("Page assembly","页面整理","頁面整理")}</option><option value="form">{t("Form filling","填写表单","填寫表單")}</option><option value="annotate">{t("Annotations","批注","註解")}</option><option value="all">{t("All","全部","全部")}</option></select></div>')
   opts.append(f'<div class="field"><label for="opt-extract">{t("Text and image extraction","文字及图像提取","文字及影像擷取")}</label><select id="opt-extract" name="extract"><option value="no">{t("Disallow","不允许","不允許")}</option><option value="yes">{t("Allow","允许","允許")}</option></select></div>')
  if slug=='edit-attachments':
   jsonfield('keys',t('Attachment keys to remove (select below or JSON)','要移除的附件键（下方选择或 JSON）','要移除的附件鍵（下方選取或 JSON）'),'["example.txt"]')
  if slug in ['pdf-to-pdfa','validate-pdfa']:
   vals=['PDF/A-1b','PDF/A-2b','PDF/A-3b','PDF/A-4']
   opts.append(f'<div class="field"><label for="opt-profile">{t("PDF/A profile","PDF/A 标准","PDF/A 標準")}</label><select id="opt-profile" name="profile">'+''.join(f'<option value="{v}"'+(' selected' if v=='PDF/A-2b' else '')+f'>{v}</option>' for v in vals)+'</select></div>')
  if slug in ['pdfua-remediate','validate-pdfua']:
   vals=['PDF/UA-1','PDF/UA-2']
   opts.append(f'<div class="field"><label for="opt-profile">{t("PDF/UA profile","PDF/UA 标准","PDF/UA 標準")}</label><select id="opt-profile" name="profile">'+''.join(f'<option value="{v}"'+(' selected' if v=='PDF/UA-1' else '')+f'>{v}</option>' for v in vals)+'</select></div>')
   vals=[('en-US','English'),('zh-CN','简体中文'),('zh-TW','繁體中文'),('fr-FR','Français'),('de-DE','Deutsch'),('es-ES','Español'),('ja-JP','日本語')]
   opts.append(f'<div class="field"><label for="opt-language">{t("Document language","文档语言","文件語言")}</label><select id="opt-language" name="language">'+''.join(f'<option value="{v}"'+(' selected' if v=='en-US' else '')+f'>{label}</option>' for v,label in vals)+'</select></div>')
  if slug=='extract-tables':
   opts.append(f'<div class="field"><label for="opt-format">{t("Output format","输出格式","輸出格式")}</label><select name="format" id="opt-format"><option value="csv">CSV</option><option value="json">JSON</option><option value="markdown">Markdown</option></select></div>')
  if slug=='pdf-workflow':
   vals=[('','Skip','跳过','略過'),('reverse','Reverse pages','反转页序','反轉頁序'),('rotate90','Rotate 90°','旋转90°','旋轉90°'),('rotate180','Rotate 180°','旋转180°','旋轉180°'),('rotate270','Rotate 270°','旋转270°','旋轉270°'),('crop5','Crop 5% margins','裁切5%边距','裁切5%邊距'),('flatten','Flatten forms','表单扁平化','表單扁平化'),('remove-annotations','Remove annotations','移除批注','移除註解'),('remove-metadata','Remove metadata','移除元数据','移除中繼資料'),('number','Add page numbers','添加页码','新增頁碼'),('linearize','Optimize for web','网页快速加载','網頁快速載入')]
   for j in range(1,7):
    opts.append(f'<div class="field"><label for="opt-step{j}">{t("Step","步骤","步驟")} {j}</label><select name="step{j}" id="opt-step{j}">'+''.join(f'<option value="{k}">{t(en,cn,tw)}</option>' for k,en,cn,tw in vals)+'</select></div>')
  if slug=='pdf-to-docx':
   opts.append(f'<div class="field"><label for="opt-wordmode">{t("Word output mode","Word 输出模式","Word 輸出模式")}</label><select name="wordmode" id="opt-wordmode"><option value="layout">{t("Approximate editable layout","近似可编辑排版","近似可編輯版面")}</option><option value="plain">{t("Plain editable text","可编辑纯文字","可編輯純文字")}</option><option value="visual">{t("Visual image pages (not editable text)","视觉图片页面（文字不可编辑）","視覺影像頁面（文字不可編輯）")}</option></select></div>')
  if slug=='pdf-layers':
   opts.append(f'<div class="field"><label for="opt-layerAction">{t("Action","操作","操作")}</label><select name="layerAction" id="opt-layerAction"><option value="edit">{t("Save layer visibility","保存图层可见状态","儲存圖層可見狀態")}</option><option value="report">{t("Export inspection report","导出检查报告","匯出檢查報告")}</option></select></div>')
   jsonfield('layerChanges',t('Layer states (select below or provide JSON)','图层状态（下方选择或提供 JSON）','圖層狀態（下方選取或提供 JSON）'),'[{"id":"12 0 R","visible":false}]')
  if slug=='digital-sign-pdf':
   field('certificatePassword',t('Certificate password (not uploaded)','证书密码（不上传）','憑證密碼（不上傳）'),'',False,'password')
   opts.append(f'<p>{t("Select exactly one unsigned PDF and one P12/PFX certificate. No trusted timestamp or public trust check. Keep your original.","选择一份未签名 PDF 及一份 P12/PFX 证书。不含可信时间戳或公共信任检查，保留原件。","選擇一份未簽署 PDF 及一份 P12/PFX 憑證。不含可信時間戳或公開信任檢查，保留原件。")}</p>')
  if slug=='edit-metadata':
   for k,a,b in [('title','Title','标题'),('author','Author','作者'),('subject','Subject','主题'),('keywords','Keywords (comma-separated)','关键词（逗号分隔）')]:field(k,t(a,b))
  # Reverse image converters belong on directly related image/PDF tools only.
  image_pdf_links={'image-to-pdf','svg-to-pdf','webp-to-pdf','png-to-pdf','jpg-to-pdf','pdf-to-png','pdf-to-jpg','pdf-to-webp'}
  reverse_png={'svg-to-png','webp-to-png'}
  related=''.join(f'<a href="{href(x[0])}">{esc(tool_title(x) if x[0] in reverse_png else x[i])}</a>' for x in rows if x[7]==r[7] and x[0]!=slug and (x[0] not in reverse_png or slug in image_pdf_links))[:100000]
  body=f'''<div class="crumb"><a href="{href()}">{t('All tools','全部工具')}</a> / {esc(name)}</div><div class="toolhead"><h1>{esc(name)}</h1><p>{esc(desc)}</p></div><section class="work"><form id="tool-form" data-slug="{slug}" data-multi="{r[8]}" data-accept="{r[9]}"><div class="drop" id="drop"><strong>{t('Choose files or drop them here','选择文件或拖放至此','選擇檔案或拖放至此')}</strong><p>{t('Uploaded to our server for conversion · max 2 MB','上传至本站服务器转换 · 最大 2 MB','上傳至本站伺服器轉換 · 最大 2 MB') if r[9] in ['json','xml','md'] else t('Uploaded to our server for conversion · max 20 MB','上传至本站服务器转换 · 最大 20 MB','上傳至本站伺服器轉換 · 最大 20 MB') if r[9] in ['docx','xlsx','pptx','rtf','csv','txt','odt','ods','odp','odg','pages','numbers','key','wpd','pub','vsd','psd','epub','fb2','mobi','xps','heic','wps','email'] or slug in ['font-to-outline','pdf-to-svg','pdf-to-pdfa','validate-pdfa','pdfua-remediate','validate-pdfua','validate-facturx'] else t('Processed on your device','在您的设备内处理','在您的裝置內處理')}</p><label class="control" style="position:relative;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer">{t('Choose files','选择文件','選擇檔案')}<input type="file" id="file-input" accept="{accept}"{multi} aria-label="{t('Choose files','选择文件','選擇檔案')}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer"></label></div><ul id="file-list" class="filelist"></ul><button type="button" id="clear" class="control">{t('Clear files','清空文件','清除檔案')}</button><div class="options">{''.join(opts)}</div><div class="runbar"><button type="submit" class="primary" id="run" disabled>{t('Process files','开始处理','開始處理')}</button><div id="download"></div></div><p class="status" id="status" role="status" aria-live="polite"></p></form></section><section class="details"><h2>{t('How to use this tool','如何使用','如何使用')}</h2><ol><li>{t('Select the required input files.','选择需要处理的文件。','選擇需要處理的檔案。')}</li><li>{t('Review file order and any tool settings.','确认文件顺序及处理设置。','確認檔案順序及處理設定。')}</li><li>{t('Process and download the result. Keep the original files.','处理并下载结果，保留原始文件。','處理並下載結果，保留原始檔案。')}</li></ol><p class="hint">{t('Password-protected documents and very large files may not be supported. Editing or rebuilding a PDF can invalidate existing digital signatures or alter document-level features.','暂不支持部分加密文档和超大文件。编辑或重建PDF可能使现有数字签名失效或改变文档级功能。','暫不支援部分加密文件和超大檔案。編輯或重建PDF可能使現有數位簽章失效或改變文件級功能。')}</p><h2>{t('Related tools','相关工具','相關工具')}</h2><div class="related">{related}</div></section>'''
  if slug=='pdf-multi-tool':
   body=f'<div class="crumb"><a href="{href()}">{t("All tools","全部工具")}</a> / {esc(name)}</div><div class="toolhead"><h1>{esc(name)}</h1><p>{esc(desc)}</p></div><section class="work" id="workbench">{workbench_markup(lang,runtime_packs)}</section><p class="hint">{t("Files stay in this browser. Page copying may alter document-level features and invalidate digital signatures. Keep the original.","文件在浏览器本地处理。复制页面可能改变文档级功能并使数字签名失效，请保留原文件。","檔案在瀏覽器本機處理。複製頁面可能改變文件級功能並使數位簽章失效，請保留原檔。")}</p><script type="module" src="{base}/{workbench_ui_name}"></script>'
  output=page(name,desc,body,slug)
  if slug=='pdf-multi-tool':output=output.replace('</head>',f'<link rel="stylesheet" href="{base}/{workbench_css_name}"></head>',1)
  if slug in ['digital-sign-pdf','validate-signature-pdf']:output=output.replace('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'none\'; worker-src \'self\' blob:; object-src \'none\'; base-uri \'none\'; form-action \'none\'; font-src \'self\'">',1)
  (folder/(slug+'.html')).write_text(output)
 for slug,title,content in [('about',t('About','关于我们','關於我們'),t('WWKNOW LLC develops document tools for everyday PDF processing and format conversion.','WWKNOW LLC 开发用于日常 PDF 处理及格式转换的文档工具。','WWKNOW LLC 開發用於日常 PDF 處理及格式轉換的文件工具。')),('privacy',t('Privacy','隐私政策','隱私政策'),t('Local PDF and OCR tools process selected files in your browser. Office, formatted text, email, e-book, HEIC, XPS, vector export and PDF compliance tools send a file to our isolated server converter for temporary processing. We do not intentionally retain conversion files after processing; infrastructure may retain ordinary access logs. Theme preference is stored in the browser. Cloudflare may provide traffic measurement.','本地 PDF 和 OCR 工具在浏览器内处理文件。Office、格式化文本、邮件、电子书、HEIC、XPS、矢量导出及 PDF 合规工具将文件上传至本站隔离服务临时处理，不主动长期保留转换文件；基础设施可能保留普通访问日志。主题偏好保存在浏览器中。Cloudflare 可能提供访问统计。','本機 PDF 和 OCR 工具在瀏覽器內處理檔案。Office、格式化文字、郵件、電子書、HEIC、XPS、向量匯出及 PDF 合規工具將檔案上傳至本站隔離服務暫時處理，不主動長期保留轉換檔案；基礎設施可能保留一般存取記錄。主題偏好儲存在瀏覽器中。Cloudflare 可能提供流量統計。'))]:
  if slug=='about':
   (folder/'about.html').write_text(render_about(lang,href,page),encoding='utf-8')
   continue
  (folder/(slug+'.html')).write_text(page(title,content,f'<article class="preview"><h1>{title}</h1><p>{content}</p><p><a href="mailto:contact@wwknow.com">contact@wwknow.com</a></p></article>',slug))
 # Candidate policy pages; final publication requires review of actual service behavior and licensing.
 terms_title=t('Terms of use','使用条款','使用條款')
 terms_intro=t('These terms apply to the WWKNOW LLC document tools. Features may change.','本条款适用于 WWKNOW LLC 文档工具，功能可能调整。','本條款適用於 WWKNOW LLC 文件工具，功能可能調整。')
 terms_items=[
 (t('Authorized use','合法授权使用','合法授權使用'),t('Use documents you own or are authorized to process. Do not upload unlawful material, misuse the service, or attempt to disrupt other users.','仅处理您拥有或获授权处理的文件。不得上传违法材料、滥用服务或干扰其他用户。','僅處理您擁有或獲授權處理的檔案。不得上傳違法材料、濫用服務或干擾其他使用者。')),
 (t('Processing and privacy','处理与隐私','處理與隱私'),t('Check each tool’s processing notice before selecting a file. Local processing stays in the browser; server conversion requires sending the selected file to our service.','选择文件前请查看工具的处理提示。本地处理在浏览器内完成；服务器转换需要将选定文件发送至本站服务。','選取檔案前請查看工具的處理提示。本機處理在瀏覽器內完成；伺服器轉換需要將選定檔案傳送至本站服務。')),
 (t('Review your results','核对处理结果','核對處理結果'),t('Keep original documents and verify each output before relying on it. Conversion, editing and rebuilding may change layout, accessibility, signatures or document features.','请保留原文件，使用前核对输出。转换、编辑和重建可能改变排版、无障碍属性、签名或文档功能。','請保留原檔案，使用前核對輸出。轉換、編輯和重建可能改變版面、無障礙屬性、簽章或文件功能。')),
 (t('Service availability','服务可用性','服務可用性'),t('File, format, resource and request limits apply. The service may be unavailable during maintenance. Applicable mandatory legal rights remain unaffected.','服务设有文件、格式、资源及请求限制，维护期间可能不可用。适用法律规定的强制性权利不受影响。','服務設有檔案、格式、資源及請求限制，維護期間可能無法使用。適用法律規定的強制性權利不受影響。'))]
 terms_body=f'<article class="preview"><h1>{esc(terms_title)}</h1><p>{esc(terms_intro)}</p>'+''.join(f'<h2>{esc(a)}</h2><p>{esc(b)}</p>' for a,b in terms_items)+f'<p><a href="{href("privacy")}">{t("Privacy","隐私政策","隱私政策")}</a></p><p><a href="mailto:contact@wwknow.com">contact@wwknow.com</a></p></article>'
 (folder/'terms.html').write_text(page(terms_title,terms_intro,terms_body,'terms'))
 license_title=t('Open-source components and licensing','开源组件与许可','開源元件與授權')
 license_intro=t('WWKNOW PDF Tools uses independently developed application code and third-party components under their respective licenses. Component notices do not transfer ownership of third-party software.','WWKNOW PDF Tools 使用独立开发的应用代码及按各自许可使用的第三方组件。组件声明不改变第三方软件的权利归属。','WWKNOW PDF Tools 使用獨立開發的應用程式碼及按各自授權使用的第三方元件。元件聲明不改變第三方軟體的權利歸屬。')
 notices=[('ImageTracerJS 1.2.6','Unlicense','image-conversion/UNLICENSE'),('pdf-lib 1.17.1','MIT','notices/pdf-lib/LICENSE.md'),('PDF.js 5.4.624','Apache-2.0','notices/pdfjs-dist/LICENSE'),('fflate 0.8.2','MIT','notices/fflate/LICENSE'),('QPDF WASM 0.1.0','MIT wrapper; bundled notices','notices/qpdf-wasm/THIRD_PARTY_LICENSES'),('Tesseract.js / OCR','Component notices','notices/ocr/tesseract.LICENSE.md'),('EmbedPDF PDFium 2.15.1','MIT wrapper; PDFium notices','notices/embedpdf/LICENSE.pdfium'),('Certificate engine','Component inventory','notices/certificate-engine/inventory.json')]
 links=''.join(f'<li>{esc(n)} — {esc(l)} · <a href="{base}/{esc(path)}">{t("Notice","许可声明","授權聲明")}</a></li>' for n,l,path in notices)
 license_body=f'<article class="preview"><h1>{esc(license_title)}</h1><p>{esc(license_intro)}</p><h2>{t("Browser components","浏览器组件","瀏覽器元件")}</h2><ul>{links}</ul></article>'
 (folder/'licensing.html').write_text(page(license_title,license_intro,license_body,'licensing'))
# Preview is protected from indexing with page meta and HTTP X-Robots-Tag, not a root robots.txt rule.
if (out/'robots.txt').exists(): (out/'robots.txt').unlink()
(out/'icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#1768dd"/><path d="M12 6h10l7 7v21H12zM22 6v8h7M16 20h9M16 24h9M16 28h6" stroke="#fff" fill="none" stroke-width="2" stroke-linecap="round"/></svg>')
from seo_head import enrich_tree
enrich_tree(out,requested,base,rows)
if not base and (root/'indexnow-key.txt').is_file():
 key=(root/'indexnow-key.txt').read_text().strip()
 assert re.fullmatch(r'[0-9a-f]{32}',key)
 (out/(key+'.txt')).write_text(key)
print('BUILT',len(rows),'tools in',len(requested),'languages')
