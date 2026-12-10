"""Strict translation coverage and source revision validation."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
LANGUAGES={'en':'English','zh':'简体中文','zh-TW':'繁體中文','ar':'العربية','be':'Беларуская','da':'Dansk','de':'Deutsch','es':'Español','fr':'Français','id':'Bahasa Indonesia','it':'Italiano','nl':'Nederlands','pt':'Português','tr':'Türkçe','vi':'Tiếng Việt'}
BASE=('en','zh','zh-TW')
def read(name):return json.loads((ROOT/'locales'/name).read_text())
def audit(lang):
 p=read(lang+'.json')
 src=read('source-inventory.json')
 ui=read('actual-ui-source.json')
 if set(src['ui']) != set(ui):
  raise ValueError(
   'SOURCE_UI_INVENTORY_MISMATCH: missing='
   +str(sorted(set(ui)-set(src['ui'])))
   +' extra='+str(sorted(set(src['ui'])-set(ui)))
  )
 for section,expected in (
  ('catalog',src['catalog']),
  ('ui',ui),
  ('runtime',src['runtime'])
 ):
  actual=p.get(section,{})
  if not isinstance(actual,dict):
   raise ValueError('INVALID_LOCALE_SECTION: '+lang+':'+section)
  unknown=set(actual)-set(expected)
  if unknown:
   raise ValueError(
    'UNREGISTERED_LOCALE_KEYS: '+lang+':'+section
    +':'+str(sorted(unknown))
   )
 missing_ui=sorted(k for k in ui if not isinstance(p.get('ui',{}).get(k),str) or not p['ui'][k].strip())
 missing_catalog=[]
 stale=[]
 for slug,entry in src['catalog'].items():
  x=p.get('catalog',{}).get(slug,{})
  if not x.get('title') or not x.get('description'):missing_catalog.append(slug)
  elif x.get('source_title')!=entry['title'] or x.get('source_description')!=entry['description']:stale.append(slug)
 missing_runtime=sorted(k for k in src['runtime'] if not p.get('runtime',{}).get(k))
 return {'language':lang,'catalog_total':len(src['catalog']),'catalog_ready':len(src['catalog'])-len(missing_catalog)-len(stale),'ui_total':len(ui),'ui_ready':len(ui)-len(missing_ui),'runtime_total':len(src['runtime']),'runtime_ready':len(src['runtime'])-len(missing_runtime),'missing_ui':missing_ui,'missing_catalog':missing_catalog,'stale_catalog':stale,'missing_runtime':missing_runtime,'approved':p.get('status')=='reviewed_and_approved'}
def load_complete(lang, require_approval=True):
 a=audit(lang)
 p=read(lang+'.json')
 src=read('source-inventory.json')
 ui=read('actual-ui-source.json')
 for section,expected in (
  ('catalog',src['catalog']),
  ('ui',ui),
  ('runtime',src['runtime'])
 ):
  actual=p.get(section,{})
  if not isinstance(actual,dict) or set(actual)!=set(expected):
   raise ValueError(
    'LOCALE_KEYSET_MISMATCH: '+lang+':'+section
   )
 if (require_approval and not a['approved']) or any(a[k] for k in ('missing_ui','missing_catalog','stale_catalog','missing_runtime')):
  raise ValueError('Incomplete or unreviewed locale: '+lang)
 return read(lang+'.json')
def load_approved(lang):
 return load_complete(lang,require_approval=True)
if __name__=='__main__':
 results=[audit(l) for l in LANGUAGES if l not in BASE]
 (ROOT/'locales'/'coverage.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
 for r in results:
  print(r['language'],r['catalog_ready'],r['catalog_total'],r['ui_ready'],r['ui_total'],r['runtime_ready'],r['runtime_total'],'APPROVED' if r['approved'] else 'DRAFT')
