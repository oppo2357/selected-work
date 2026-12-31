"""Download the two indexed tables. Raw pages stay local."""
import requests,json,time,concurrent.futures,pathlib
def pages(kind):
 root=pathlib.Path('raw')/kind
 root.mkdir(exist_ok=True,parents=True)
 s=requests.Session()
 for offset in range(0,30000,100):
  p=root/f'{offset:05}.json'
  if p.exists() and len(json.loads(p.read_bytes()))==100:continue
  params=dict(limit=100,offset=offset)
  if kind=='transactions':params['action']='claim created'
  r=s.get('https://indexer.poidh.xyz/api/v1/'+kind,params=params,timeout=30)
  r.raise_for_status()
  a=r.json()
  assert isinstance(a,list) and (kind!='transactions' or all(x['action']=='claim created' for x in a))
  p.write_bytes(r.content)
  if offset%2000==0:print(kind,offset,len(a),flush=True)
  if len(a)<100:return offset+len(a)
  time.sleep(.3)
 raise RuntimeError('pagination bound')
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(2) as pool:print(list(pool.map(pages,['claims','transactions'])))
