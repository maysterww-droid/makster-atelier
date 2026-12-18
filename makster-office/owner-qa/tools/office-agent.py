"""Send one prepared package using a scoped server token. No AI or publishing calls."""
import argparse,json,urllib.request,urllib.error,urllib.parse,uuid
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--endpoint',required=True);ap.add_argument('--token-file',required=True);ap.add_argument('--package');ap.add_argument('--submit',action='store_true');ap.add_argument('--context',action='store_true');a=ap.parse_args()
if a.endpoint!='https://gkqntgfrbngspvrsqvmx.supabase.co/functions/v1/makster-office-qa70':raise SystemExit('Only existing MAKSTER QA endpoint allowed')
token=Path(a.token_file).read_text().strip()
def call(route,body=None,key=None):
 u=a.endpoint+'?route='+urllib.parse.quote('/agent/'+route,safe='');b=None if body is None else json.dumps(body,ensure_ascii=False).encode();headers={'Authorization':'Bearer '+token,'content-type':'application/json','idempotency-key':key or str(uuid.uuid4())}
 try:
  with urllib.request.urlopen(urllib.request.Request(u,data=b,headers=headers),timeout=90) as r:return json.load(r)
 except urllib.error.HTTPError as e:raise SystemExit('Office '+str(e.code)+': '+e.read().decode()[:200])
if a.context:print(json.dumps(call('context'),ensure_ascii=False))
if a.package:
 p=json.loads(Path(a.package).read_text());result=call('import',p,'package-'+p['packageId']);print(json.dumps({'import':result},ensure_ascii=False))
 if a.submit:print(json.dumps({'submit':call('action',{'kind':'submit','packageId':result['id']},'submit-'+p['packageId'])},ensure_ascii=False))
