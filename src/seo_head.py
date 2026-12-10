
import json
from pathlib import Path
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit

ORIGIN="https://pdf.controlcn.com"
class HeadScan(HTMLParser):
 def __init__(self):
  super().__init__();self.meta={};self.title="";self.h1="";self.capture="";self.schema=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag in ("title","h1"):self.capture=tag
  if tag=="meta":self.meta.setdefault(a.get("name",a.get("property","")),[]).append(a.get("content",""))
  if tag=="script" and a.get("type")=="application/ld+json":self.schema+=1
 def handle_endtag(self,tag):
  if tag==self.capture:self.capture=""
 def handle_data(self,text):
  if self.capture=="title":self.title+=text
  if self.capture=="h1":self.h1+=text
def scan(doc):
 a=HeadScan();a.feed(doc);return a
def enrich_tree(out,requested,base,rows):
 routes=json.loads((Path(__file__).resolve().parent/"locales"/"seo-release-plan.json").read_text())["routes"]
 tools={r[0] for r in rows}
 for r in routes:
  lang=r["language"]
  if lang not in requested:continue
  f=out/r["relative_file"]
  doc=f.read_text(encoding="utf-8");a=scan(doc)
  assert a.title.strip() and len(a.meta["description"])==1 and a.meta["description"][0].strip(),f
  title=a.title.strip();desc=a.meta["description"][0]
  slug=r["slug"];url=ORIGIN+base+urlsplit(r["canonical"]).path
  tags=[]
  for attr,k,v in (
   ("property","og:title",title),("property","og:description",desc),
   ("property","og:type","website"),("property","og:url",url),
   ("property","og:site_name","WWKNOW PDF Tools"),("name","twitter:card","summary"),
   ("name","twitter:title",title),("name","twitter:description",desc)):
   if k not in a.meta:tags.append('<meta '+attr+'="'+k+'" content="'+escape(v,quote=True)+'">')
  if not a.schema:
   node={"@context":"https://schema.org","@type":"WebPage","name":a.h1.strip() or title,"description":desc,"url":url,"inLanguage":lang,"isPartOf":{"@type":"WebSite","name":"WWKNOW PDF Tools","url":ORIGIN+base+"/"}}
   if not slug:
    node={"@context":"https://schema.org","@type":"WebSite","name":"WWKNOW PDF Tools","description":desc,"url":url,"inLanguage":lang,"publisher":{"@type":"Organization","name":"WWKNOW LLC","url":"https://wwknow.com/"}}
   elif slug in tools:
    node["mainEntity"]={"@type":"WebApplication","name":a.h1.strip() or title,"description":desc,"url":url,"inLanguage":lang,"applicationCategory":"UtilitiesApplication","operatingSystem":"Web browser","isAccessibleForFree":True}
   elif slug=="about":node["@type"]="AboutPage"
   elif slug=="contact":node["@type"]="ContactPage"
   tags.append('<script type="application/ld+json">'+json.dumps(node,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")+'</script>')
  if tags:
   assert doc.count("</head>")==1,f
   f.write_text(doc.replace("</head>","".join(tags)+"</head>",1),encoding="utf-8")
