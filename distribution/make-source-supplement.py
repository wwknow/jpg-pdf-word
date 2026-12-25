#!/usr/bin/env python3
# Create the exact corresponding-source supplement from the signed Debian index.
import json,hashlib,io,tarfile,lzma,subprocess,re
from pathlib import Path
from urllib.request import Request,urlopen
d=Path(__file__).resolve().parent;p=d/'expat-source-evidence'
j=json.loads((p/'expat-source-manifest.json').read_bytes());m=json.loads((d/'binary-manifest.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise RuntimeError(msg)
name='jpg-pdf-word-v1.2.0-expat-corresponding-source.tar'
need(j['component']=='expat' and j['version']=='2.5.0-1+deb12u6','Unexpected component/version')
need(m['source_supplement']['source_version']==j['version'] and m['source_supplement']['source']=='expat','Supplement identity drift')
need(sha((p/'InRelease').read_bytes())==j['InRelease_sha256'] and sha((p/'debian-keyring.gpg').read_bytes())==j['archive_keyring_sha256'],'Signed metadata drift')
subprocess.run(['gpgv','--keyring',str(p/'debian-keyring.gpg'),str(p/'InRelease')],check=True)
raw=(p/'Sources.xz').read_bytes();need(sha(raw)==j['signed_index_sha256'],'Source index checksum')
rows=re.search(r'(?m)^SHA256:\n((?: [^\n]+\n)+)',(p/'InRelease').read_text()).group(1)
need((j['signed_index_sha256']+' '+str(len(raw))+' main/source/Sources.xz') in [' '.join(x.split()) for x in rows.splitlines()],'Source index not signed')
stanza=(p/'signed-source-stanza.txt').read_text().strip();need(stanza in lzma.decompress(raw).decode().split('\n\n'),'Component exact source stanza absent')
need('Version: '+j['version'] in stanza,'Version mismatch')
proof=['expat-source-manifest.json','signed-source-stanza.txt','InRelease','Sources.xz','debian-keyring.gpg','libexpat1-copyright.txt']
blobs={n:(p/n).read_bytes() for n in proof}
for n,a in j['source_files'].items():
 url=j['origin']+'/'+n
 with urlopen(Request(url,headers={'User-Agent':'WWKNOW-public-source-release'}),timeout=60) as res:b=res.read()
 need(len(b)==a['bytes'] and sha(b)==a['sha256'],'Exact Debian source artifact hash mismatch: '+n)
 blobs[n]=b
out=d/name
need(not out.exists(),'Unexpected existing source supplement')
with tarfile.open(out,'w',format=tarfile.USTAR_FORMAT) as t:
 for n,b in sorted(blobs.items()):
  i=tarfile.TarInfo(n);i.size=len(b);i.mode=0o644;i.mtime=0
  t.addfile(i,io.BytesIO(b))
a=m['source_supplement']
need(out.stat().st_size==a['bytes'] and sha(out.read_bytes())==a['sha256'],'Deterministic supplement digest drift')
print('EXACT_EXPAT_SOURCE_SUPPLEMENT_PASS',name,sha(out.read_bytes()))
