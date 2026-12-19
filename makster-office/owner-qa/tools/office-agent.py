"""Private device pairing and prepared-content transport. Never calls AI or publishes.
The executor owns the credential; the owner confirms a short code in HTTPS Office.
"""
import argparse,hashlib,json,os,secrets,urllib.request,urllib.error,urllib.parse,uuid
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--endpoint',required=True);ap.add_argument('--token-file',required=True);ap.add_argument('--package');ap.add_argument('--submit',action='store_true');ap.add_argument('--context',action='store_true');ap.add_argument('--pair',metavar='DEVICE_NAME');ap.add_argument('--finish-pair',action='store_true');ap.add_argument('--job');ap.add_argument('--claim',action='store_true');ap.add_argument('--heartbeat',action='store_true');ap.add_argument('--complete',nargs='+');ap.add_argument('--fail',choices=['SOURCE_UNAVAILABLE','MEDIA_FAILED','EXECUTOR_UNAVAILABLE','VALIDATION_FAILED']);ap.add_argument('--qa-comment');a=ap.parse_args()
if a.endpoint!='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa70':raise SystemExit('Only existing MAKSTER QA endpoint allowed')
credential=Path(a.token_file);pending=Path(a.token_file+'.pending');lease=Path(a.token_file+'.job');token=None
if credential.exists():token=credential.read_text().strip()
def private_write(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 # Reject symlinks and never print file contents. Provision on executor, not in Office.
 fd=os.open(str(path),os.O_WRONLY|os.O_CREAT|os.O_TRUNC|getattr(os,'O_NOFOLLOW',0),0o600)
 with os.fdopen(fd,'w') as f:os.fchmod(f.fileno(),0o600);f.write(data);f.flush();os.fsync(f.fileno())
def call(route,body=None,key=None,anonymous=False):
 u=a.endpoint+'?route='+urllib.parse.quote('/agent/'+route,safe='');b=None if body is None else json.dumps(body,ensure_ascii=False).encode();headers={'content-type':'application/json','idempotency-key':key or str(uuid.uuid4())}
 if not anonymous:
  if not token:raise SystemExit('Pair this executor first')
  headers['Authorization']='Bearer '+token
 try:
  with urllib.request.urlopen(urllib.request.Request(u,data=b,headers=headers),timeout=90) as r:return json.load(r)
 except urllib.error.HTTPError as e:
  try:code=json.load(e).get('error','REQUEST_FAILED')
  except Exception:code='REQUEST_FAILED'
  raise SystemExit('Office '+str(e.code)+': '+str(code)[:100])
if a.pair:
 if pending.exists():raise SystemExit('Pending pairing exists; finish it or remove only the expired pending file')
 candidate='mko_'+secrets.token_hex(32);poll=secrets.token_hex(32)
 r=call('pair/start',{'name':a.pair,'tokenHash':hashlib.sha256(candidate.encode()).hexdigest(),'pollHash':hashlib.sha256(poll.encode()).hexdigest()},anonymous=True)
 private_write(pending,json.dumps({'token':candidate,'pollSecret':poll,'pairId':r['pairId']}))
 print(json.dumps({'ownerCode':r['code'],'fingerprint':r['fingerprint'],'expiresAt':r['expiresAt'],'next':'Owner: Office → Подключение агента. Compare fingerprint, confirm; then executor uses --finish-pair'},ensure_ascii=False))
if a.finish_pair:
 p=json.loads(pending.read_text());r=call('pair/poll',{'pairId':p['pairId'],'pollSecret':p['pollSecret']},anonymous=True)
 if r['status']!='APPROVED':raise SystemExit('Owner confirmation is still pending')
 private_write(credential,p['token']);pending.unlink();token=p['token'];print(json.dumps({'connected':True,'agentId':r['agentId'],'expiresAt':r['expiresAt']}))
if a.context:print(json.dumps(call('context'),ensure_ascii=False))
if a.claim:
 if not a.job:raise SystemExit('--job required')
 r=call('action',{'kind':'job_claim','jobId':a.job});private_write(lease,json.dumps({'jobId':a.job,'runId':r['job']['smm']['runId']}));print(json.dumps({'claimed':True,'jobId':a.job,'leaseUntil':r['job']['smm']['leaseUntil']}))
def job_payload():
 p=json.loads(lease.read_text())
 if a.job and p['jobId']!=a.job:raise SystemExit('Wrong local job lease')
 return p
if a.heartbeat:print(json.dumps(call('action',{'kind':'job_heartbeat',**job_payload()})))
if a.package:
 p=json.loads(Path(a.package).read_text())
 if a.job:p.update(job_payload())
 digest=hashlib.sha256(json.dumps(p,sort_keys=True).encode()).hexdigest();r=call('import',p,'package-'+digest);print(json.dumps({'import':r},ensure_ascii=False))
 if a.submit:print(json.dumps({'submit':call('action',{'kind':'submit','packageId':r['id']},'submit-'+r['id']+'-v'+str(r['version']))},ensure_ascii=False))
if a.complete:print(json.dumps(call('action',{'kind':'job_complete',**job_payload(),'packageIds':a.complete})))
if a.fail:print(json.dumps(call('action',{'kind':'job_fail',**job_payload(),'error':a.fail})))
if a.qa_comment:
 if not a.job or not a.complete:raise SystemExit('--qa-comment requires --job and --complete package-id; only testOnly jobs allowed')
 print(json.dumps(call('action',{'kind':'qa_revision','jobId':a.job,'packageId':a.complete[0],'comment':a.qa_comment}),ensure_ascii=False))
