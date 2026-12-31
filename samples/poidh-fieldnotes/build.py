from study import *
from compare import out
patterns=[r"\b(?:I am|I'm|I’m) an? (?:autonomous |AI |software |coding ){1,3}agent\b",r"\bI (?:used|asked) (?:ChatGPT|Claude|Gemini|GPT|AI|Codex)\b"]
hits=[set(),set()]
for r in rows('claims'):
 for j,p in enumerate(patterns):
  if re.search(p,r['description'] or '',re.I): hits[j].add(key(r))
def metrics(a):
 return [sum((*r[1],r[-1]) in h for r in a) for h in hits]
out['signals']=[metrics([x for x in data if int(x[0][5:7])==m]) for m in range(1,13)]
out['examples']=[]
for h in hits:
 r=next(r for r in data if (*r[1],r[-1]) in h and r[-1] in (7523,8820))
 out['examples'].append([*r[1],r[-1]])
w=[group(period(m),2) for m in ['11','12']]
out['returning']=[summary([r for k in w[0].keys()&w[1].keys() for r in g[k]])[:2] for g in w]
out['wallets']=len(set(r[2] for r in data))
out['bounties']=len(set(r[1] for r in data))
out['early']=summary([r for r in data if r[0]<'2026-09'])[:2]
out['chains']=dict(c.Counter(r[1][0] for r in data))
Path('results.json').write_text(json.dumps(out,indent=2))
print(out['monthly'],out['signals'],out['examples'],out['wallets'],out['bounties'])
