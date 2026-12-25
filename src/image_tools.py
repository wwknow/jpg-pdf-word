"""Browser-only image converters, shared by production and standalone builds."""
from pathlib import Path
import json,html
DATA=json.loads((Path(__file__).resolve().parent/'image-conversion/translations.json').read_text())
SLUGS=('png-to-jpg','jpg-to-png','png-to-svg','png-to-webp','svg-to-png','webp-to-png')
def body(lang,slug,name,desc,t,href,base,rows,tool_title):
 u=DATA[lang]['ui'];e=lambda x:html.escape(str(x),quote=True)
 def field(k,label,markup):return '<div class="field"><label for="img-'+k+'">'+e(label)+'</label>'+markup+'</div>'
 opts=[]
 if slug in ('png-to-jpg','png-to-webp'):
  opts.append(field('quality',u['quality'],'<input id="img-quality" name="quality" type="number" min="10" max="100" step="1" value="90" required data-setting>'))
 if slug=='png-to-jpg':opts.append(field('background',u['background'],'<input id="img-background" name="background" type="color" value="#ffffff" data-setting>'))
 if slug=='png-to-svg':
  opts.append(field('colors',u['colors'],'<select name="colors" id="img-colors" data-setting>'+''.join('<option value="'+str(n)+'"'+(' selected' if n==16 else '')+'>'+str(n)+'</option>' for n in (4,8,16,32,64))+'</select>'))
  opts.append(field('detail',u['detail'],'<select name="detail" id="img-detail" data-setting>'+''.join('<option value="'+k+'"'+(' selected' if k=='medium' else '')+'>'+e(u[k])+'</option>' for k in ('low','medium','high'))+'</select>'))
 if slug in ('svg-to-png','webp-to-png'):
  for k in ('width','height'):
   opts.append(field(k,u[k],'<input id="img-'+k+'" name="'+k+'" type="number" step="1" min="1" max="16384" data-setting>'))
 accept={ 'svg-to-png':'.svg,image/svg+xml', 'webp-to-png':'.webp,image/webp' }.get(slug) or ('.jpg,.jpeg,image/jpeg' if slug=='jpg-to-png' else '.png,image/png')
 choose=t('Choose files','选择文件','選擇檔案');note=u['svgNote'] if slug=='png-to-svg' else u[{'svg-to-png':'staticSvgNote','webp-to-png':'staticWebpNote'}.get(slug,'rasterNote')]
 links=''.join('<a href="'+e(href(x[0]))+'">'+e(tool_title(x))+'</a>' for x in rows if x[0] in set(SLUGS)|{'jpg-to-pdf','png-to-pdf','image-to-pdf','webp-to-pdf','svg-to-pdf'} if x[0]!=slug)
 version="?v=png-inputs-1" if slug in ("svg-to-png","webp-to-png") else ""
 text=json.dumps(u,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
 return f"""<div class="crumb"><a href="{e(href())}">{e(t('All tools','全部工具'))}</a> / {e(name)}</div><div class="toolhead"><h1>{e(name)}</h1><p>{e(desc)}</p></div><section class="work"><form id="image-converter" data-slug="{slug}"><div class="drop" id="image-drop"><strong>{e(t('Choose files or drop them here','选择文件或拖放至此','選擇檔案或拖放至此'))}</strong><p>{e(t('Processed on your device','在您的设备内处理','在您的裝置內處理'))}</p><label class="control" style="position:relative;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer">{e(choose)}<input type="file" id="image-input" accept="{accept}" multiple aria-label="{e(choose)}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer"></label></div><ul id="image-file-list" class="filelist"></ul><button type="button" id="image-clear" class="control" disabled>{e(t('Clear files','清空文件','清除檔案'))}</button><div class="options">{''.join(opts)}</div><div class="runbar"><button type="submit" class="primary" id="image-run" disabled>{e(t('Process files','开始处理','開始處理'))}</button><button type="button" class="control" id="image-zip" hidden disabled>{e(u['zip'])}</button></div><p class="status" id="image-status" role="status" aria-live="polite"></p><div class="image-results" id="image-results"></div></form></section><section class="details"><h2>{e(t('How to use this tool','如何使用','如何使用'))}</h2><ol><li>{e(t('Select the required input files.','选择需要处理的文件。','選擇需要處理的檔案。'))}</li><li>{e(t('Review file order and any tool settings.','确认文件顺序及处理设置。','確認檔案順序及處理設定。'))}</li><li>{e(t('Process and download the result. Keep the original files.','处理并下载结果，保留原始文件。','處理並下載結果，保留原始檔案。'))}</li></ol><p class="hint">{e(note)}</p><p class="hint">50 × 32 MiB · 32 MP / 16384 px · 128 MiB → 80 MiB</p><h2>{e(t('Related tools','相关工具','相關工具'))}</h2><div class="related">{links}</div></section><script type="application/json" id="image-ui-text">{text}</script><script type="module" src="{base}/image-conversion/ui.mjs{version}"></script>"""
