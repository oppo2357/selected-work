from study import *
a,b=[group(period(m),1) for m in ['11','12']]
shared=a.keys()&b.keys()
def contrast(keys):
 return [summary([r for k in sorted(keys&g.keys()) for r in g[k]])[:2] for g in [a,b]]
out={'cutoffUTC':'2026-12-19T00:00:00Z','indexed':sum(1 for _ in rows('claims')),'missing':dict(miss),'monthly':[summary([r for r in data if int(r[0][5:7])==m]) for m in range(1,13)],'all':contrast(a.keys()|b.keys()),'shared':contrast(shared),'excludingLargest':contrast(shared-{(8453,1531)}),'other':contrast(a.keys()^b.keys()),'byBounty':{f'{k[0]}/{k[1]}':contrast({k}) for k in sorted(shared)},'equalWeight':[sum(summary(g[k])[1]/len(g[k]) for k in shared)/len(shared) for g in [a,b]]}
for i,g in enumerate((a,b)):
 for j in (0,1):assert out['all'][i][j]==out['shared'][i][j]+out['other'][i][j]
assert sum(m[0] for m in out['monthly'])==len(data)
Path('results.json').write_text(json.dumps(out,indent=2))
print(out['all'],out['shared'],out['excludingLargest'])
