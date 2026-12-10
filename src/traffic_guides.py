from pathlib import Path
import json,re
from html import escape
DATA=json.loads((Path(__file__).resolve().parent/'traffic-guides.json').read_text())
def refine(doc,slug,lang):
 if slug not in DATA or lang not in DATA[slug]:return doc
 x=DATA[slug][lang]
 pattern=r'(<section class="details"><h2>.*?</h2>)<ol>.*?</ol><p class="hint">.*?</p>'
 body='<ol>'+''.join('<li>'+escape(v)+'</li>' for v in x[:3])+'</ol><p class="hint">'+escape(x[3])+'</p>'
 doc,n=re.subn(pattern,lambda m:m.group(1)+body,doc,count=1,flags=re.S)
 assert n==1,(slug,lang)
 return doc
