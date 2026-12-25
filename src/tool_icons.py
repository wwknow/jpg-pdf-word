"""Semantic line icons for WWKNOW PDF Tools, independently drawn SVG geometry."""
from html import escape
from collections import Counter

# Each entry is an explicit semantic group, not a visual category fallback.
GROUPS = {
'merge':'merge-pdf alternate-merge combine-single-page',
'split':'split-pdf divide-pages',
'extract':'extract-pages extract-images extract-attachments extract-tables',
'delete':'delete-pages remove-blank-pages',
'order':'organize-pdf reverse-pages',
'rotate':'rotate-pdf rotate-custom deskew-pdf',
'add':'add-blank-page',
'watermark':'add-watermark add-stamps',
'number':'page-numbers bates-numbering page-labels',
'metadata':'edit-metadata view-metadata remove-metadata',
'measure':'page-dimensions fix-page-size',
'flatten':'flatten-pdf rasterize-pdf',
'compress':'compress-pdf',
'crop':'crop-pdf',
'layout':'n-up-pdf pdf-booklet',
'header':'header-footer',
'annotation':'remove-annotations edit-pdf',
'lock':'encrypt-pdf change-permissions',
'unlock':'decrypt-pdf remove-restrictions',
'optimize':'linearize-pdf repair-pdf',
'ocr':'ocr-pdf image-to-text searchable-pdf image-to-searchable-pdf',
'sign':'sign-pdf digital-sign-pdf',
'form':'form-creator form-filler pdf-form-export',
'attach':'add-attachments edit-attachments remove-attachments',
'bookmark':'bookmark table-of-contents',
'color':'invert-colors pdf-to-greyscale adjust-colors posterize-pdf background-color text-color',
'scan':'scanner-effect',
'compare':'compare-pdfs',
'image':'add-image-to-pdf png-to-jpg jpg-to-png png-to-svg png-to-webp svg-to-png webp-to-png',
'check':'pdf-structure-check validate-pdfa validate-pdfua validate-facturx validate-signature-pdf',
'redact':'redact-pdf sanitize-pdf',
'archive':'pdf-to-zip',
'workflow':'pdf-workflow',
'layers':'pdf-layers',
'workbench':'pdf-multi-tool',
'outline':'font-to-outline',
'ai':'prepare-pdf-for-ai',
'access':'pdfua-remediate',
}
P={
'merge':'<path d="M3 4h7v7H3zM14 4h7v7h-7zM12 14v7m-4-4 4 4 4-4M6.5 11v2H17.5v-2"/>',
'split':'<path d="M8 3h8v7H8zM12 10v4M6 14h12M6 14v4m12-4v4M3 18h6v3H3zM15 18h6v3h-6z"/>',
'extract':'<path d="M4 3h10l4 4v6M14 3v5h5M4 3v18h8M13 16h8m-3-3 3 3-3 3"/>',
'delete':'<path d="M6 3h8l4 4v5M14 3v5h4M6 3v18h6M15 15l6 6m0-6-6 6"/>',
'order':'<path d="M3 6h13M3 12h13M3 18h13M20 3v18m-3-3 3 3 3-3"/>',
'rotate':'<path d="M6 8h9v12H6zM15 4a8 8 0 0 1 6 8m-4-1 4 1 1-4"/>',
'add':'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 14h6m-3-3v6"/>',
'watermark':'<path d="M5 3h9l5 5v13H5zM14 3v6h5M7 17l10-6M8 13h2m4 6h2"/>',
'number':'<path d="M6 3h8l4 4v14H6zM14 3v5h4M10 11l2-1v7m-2 0h4"/>',
'metadata':'<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h6M8 13h.01M8 17h.01"/>',
'measure':'<path d="M5 3h14v18H5zM8 7h8M8 7l2-2m-2 2 2 2m6-2-2-2m2 2-2 2M9 13h6M9 17h6"/>',
'flatten':'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
'compress':'<path d="M5 4v5h5M19 4v5h-5M5 20v-5h5M19 20v-5h-5M4 3l6 6m10-6-6 6M4 21l6-6m10 6-6-6"/>',
'crop':'<path d="M6 3v15h15M3 6h15v15M9 15l6-6"/>',
'layout':'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M4 12h16"/>',
'header':'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M5 7h14M5 17h14M9 11h6m-6 3h6"/>',
'annotation':'<path d="M5 4h14v16H5zM8 15l7-7 2 2-7 7H8z"/>',
'lock':'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
'unlock':'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2m-3 9v3"/>',
'optimize':'<path d="M12 3l-4 8h5l-1 10 7-12h-6z"/>',
'ocr':'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M7 9h10M7 12h7M7 15h10"/>',
'sign':'<path d="M4 19c4-1 7-8 8-7s-1 5 1 5 3-3 4-2l3 2M5 8l10-5 3 4-10 5-3 1z"/>',
'form':'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 8l1 1 2-2M12 8h5M7 14l1 1 2-2M12 14h5"/>',
'attach':'<path d="M8 12l6-6a4 4 0 0 1 6 6l-9 9a5 5 0 0 1-7-7l9-9m-5 9 6-6a2 2 0 0 1 3 3l-6 6"/>',
'bookmark':'<path d="M6 3h12v18l-6-4-6 4zM10 8h4"/>',
'color':'<circle cx="12" cy="12" r="9"/><path d="M12 3v18m0-18a9 9 0 0 1 0 18" fill="currentColor" opacity=".28"/>',
'scan':'<path d="M4 8V4h4m8 0h4v4M4 16v4h4m8 0h4v-4M3 12h18M8 8h8M8 16h8"/>',
'compare':'<rect x="3" y="4" width="8" height="16" rx="1"/><rect x="13" y="4" width="8" height="16" rx="1"/><path d="M5 8h4m6 0h4M5 12h4m6 3h4"/>',
'image':'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 4 6"/>',
'check':'<path d="M5 3h9l5 5v13H5zM14 3v6h5m-10 6 2 2 4-4"/>',
'redact':'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5" /><path d="M8 13h8" stroke-width="4"/>',
'archive':'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M11 3v3h2v3h-2v3h2v3h-2v3h2"/>',
'workflow':'<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M9 6h9v9m-3-3 3 3 3-3"/>',
'layers':'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
'workbench':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M12 8h6M12 12h6M12 16h4M5 8h2m-2 4h2m-2 4h2"/>',
'outline':'<path d="m5 20 6-16h2l6 16m-12-6h10M4 20h4m8 0h4"/><circle cx="12" cy="4" r="1"/>',
'ai':'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 15l3-3 2 3 3-3M16 9v4"/>',
'access':'<circle cx="12" cy="5" r="2"/><path d="M5 10h14m-7-1v5m0 0-4 7m4-7 4 7"/>'
}
FORMATS={'jpg':'JPG','png':'PNG','image':'IMG','text':'TXT','docx':'DOC','webp':'WEBP','bmp':'BMP','word':'DOC','excel':'XLS','powerpoint':'PPT','rtf':'RTF','csv':'CSV','txt':'TXT','odt':'ODT','ods':'ODS','odp':'ODP','json':'JSON','markdown':'MD','tiff':'TIFF','svg':'SVG','cbz':'CBZ','gif':'GIF','avif':'AVIF','xml':'XML','pptx':'PPT','pdfa':'PDF/A','odg':'ODG','pages':'PAGES','numbers':'NUM','keynote':'KEY','wpd':'WPD','pub':'PUB','vsd':'VSD','psd':'PSD','epub':'EPUB','fb2':'FB2','mobi':'MOBI','xps':'XPS','heic':'HEIC','wps':'WPS','email':'MAIL'}
MAP={}
for kind,slugs in GROUPS.items():
 for slug in slugs.split():
  if slug in MAP:raise ValueError('Duplicate icon assignment: '+slug)
  MAP[slug]=kind
def wrap(path):
 return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+path+'</svg>'
def tool_icon(slug,category=None):
 if slug in MAP:return wrap(P[MAP[slug]])
 if slug.startswith('pdf-to-') and slug[7:] in FORMATS:
  fmt=FORMATS[slug[7:]];direction='out'
 elif slug.endswith('-to-pdf') and slug[:-7] in FORMATS:
  fmt=FORMATS[slug[:-7]];direction='in'
 else:raise ValueError('No semantic icon: '+slug)
 arrow='<path d="M16 11h6m-3-3 3 3-3 3"/>' if direction=='out' else '<path d="M22 11h-6m3-3-3 3 3 3"/>'
 text='<text x="10" y="16" text-anchor="middle" font-size="'+('3.2' if len(fmt)>4 else '4.0')+'" font-weight="700" fill="currentColor" stroke="none">'+escape(fmt)+'</text>'
 return wrap('<path d="M3 3h9l4 4v14H3zM12 3v5h4"/>'+arrow+text)
