import json,shlex,subprocess,urllib.request,hashlib,sys
from pathlib import Path
p=Path(__file__).resolve().parent
m=json.loads((p/'binary-manifest.json').read_text())
def req(ok,msg):
 if not ok:raise RuntimeError(msg)
def runtime(role,cmd):
 return subprocess.check_output(['docker','run','--rm','--network','none','--entrypoint','sh','jpg-pdf-word-'+role+':local','-c',cmd],text=True)
a=[]
for block in runtime('frontend','cat /lib/apk/db/installed').strip().split('\n\n'):
 f={x[0]:x[2:] for x in block.splitlines() if len(x)>2 and x[1]==':'}
 if 'P' in f:a.append({'name':f['P'],'version':f.get('V'),'origin':f.get('o'),'license':f.get('L'),'commit':f.get('c')})
req(sorted(a,key=lambda x:x['name'])==sorted(m['frontend_packages'],key=lambda x:x['name']),'Alpine package drift')
fmt='\t'.join('$'+'{'+x+'}' for x in ('binary:Package','Version','source:Package','source:Version'))+'\n'
b=[dict(zip(['binary','version','source','source_version'],x.split('\t'))) for x in runtime('advanced','dpkg-query -W -f='+shlex.quote(fmt)).splitlines()]
req(sorted(b,key=lambda x:x['binary'])==sorted(m['advanced_packages'],key=lambda x:x['binary']),'Debian package drift')
req(runtime('advanced','node --version').strip()==m['node_version'],'Node version drift')
for role in ('frontend','advanced'):
 if role=='frontend':
  cmd="(find /usr/share/nginx/html/vendor /usr/share/nginx/html/notices /usr/share/nginx/html/image-conversion -type f; find /usr/share/nginx/html -maxdepth 1 -type f \\( -name '*.js' -o -name '*.mjs' -o -name '*.css' \\); echo /etc/nginx/conf.d/default.conf) | sort -u | xargs sha256sum"
 else:cmd='sha256sum /worker.py /start.py /mail/mail-parse.mjs /mail/package.json /mail/package-lock.json /usr/local/LICENSE'
 actual={x.split(None,1)[1]:x.split(None,1)[0] for x in runtime(role,cmd).splitlines()}
 req(actual==m['runtime_sha256'][role],'Runtime hash drift: '+role)
runtime('frontend','test -s /usr/share/nginx/html/image-conversion/png-inputs.mjs && test ! -e /usr/share/nginx/html/docs/media && test ! -e /usr/share/nginx/html/media/wwknow-pdf')
with urllib.request.urlopen('https://api.github.com/repos/wwknow/jpg-pdf-word/releases/tags/v1.0.0',timeout=30) as f:j=json.load(f)
a={x['name']:x for x in j['assets']}
req(not j['draft'] and not j['prerelease'],'Prior corresponding source release not public')
for n,x in m['prior_source_assets'].items():
 req(a[n]['size']==x['bytes'] and a[n]['digest']=='sha256:'+x['sha256'],'Source archive drift: '+n)
print('EXACT_PACKAGE_RUNTIME_AND_PUBLIC_SOURCE_CHECK_PASS')
