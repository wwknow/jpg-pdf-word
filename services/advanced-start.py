import errno,fcntl,os,socket,stat
from pathlib import Path

# Only the dedicated runtime directory is writable.
directory=Path('/socket')
endpoint=directory/'advanced.sock'
lock=os.open(directory/'advanced.lock',os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW,0o600)
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
os.set_inheritable(lock,True)
if endpoint.exists() or endpoint.is_symlink():
 if not stat.S_ISSOCK(endpoint.lstat().st_mode):
  raise SystemExit('Unexpected runtime socket type')
 with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as probe:
  probe.settimeout(2)
  try:
   probe.connect(str(endpoint))
  except ConnectionRefusedError:
   endpoint.unlink()
  else:
   raise SystemExit('Another conversion worker is active')
os.execv('/usr/bin/python3',['python3','/worker.py',str(endpoint)])
