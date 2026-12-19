"""Aggregate public claims. No wallet addresses or free text in output."""
from pathlib import Path
import json,re,datetime as dt,collections as c
def rows(kind):
 for p in sorted((Path("raw")/kind).glob("*.json")):
  yield from json.loads(p.read_bytes())
def key(x):
 return (x['chainId'],x['bountyId'],x.get('claimId',x.get('id')))
events={}
for x in rows('transactions'):
 assert key(x) not in events,key(x)
 events[key(x)]=x
rx=re.compile(r'\b(?:agents?|AI agent|autonomous|bot|Muse|GPT|ChatGPT|x402|clawd|openclaw|eliza|MCP|a2a|zerebro|langchain|crewai|autogen|AI-powered|agentic)\b',re.I)
AI=re.compile(r'\b(?:ai|llms?|chatgpt|claude|gemini|gpt|openclaw|codex)\b',re.I)
data=[];miss=c.Counter()
for r in rows('claims'):
 t=events.get(key(r))
 if not t:miss['no_event']+=1;continue
 d=dt.datetime.fromtimestamp(t['timestamp'],dt.timezone.utc).date().isoformat()
 if not '2026-01-01'<=d<'2026-12-19':continue
 s=(r['title'] or '')+' '+(r['description'] or '')
 data.append((d,key(r)[:2],r['issuer'].lower(),bool(rx.search(s)),bool(AI.search(s)),r['isAccepted'],r['id']))
assert len({(r[1],r[-1]) for r in data})==len(data)
def summary(a):
 return [len(a),sum(x[3] for x in a),sum(x[4] for x in a),len(set(x[2] for x in a)),len(set(x[1] for x in a))]
def group(a,i):
 g=c.defaultdict(list)
 for r in a:g[r[i]].append(r)
 return g
def period(m):return [x for x in data if x[0][5:7]==m and x[0][-2:]<='18']
if __name__=='__main__':
 print('joined',len(data),miss)
 for m in ['11','12']:
  a=period(m);print(m,summary(a))
  print('top by mentions',c.Counter(x[1] for x in a if x[3]).most_common(4))
 for i in [1,2]:
  a,b=[group(period(m),i) for m in ['11','12']];shared=a.keys()&b.keys()
  print(i,len(shared),[summary([x for k in shared for x in g[k]]) for g in (a,b)])
