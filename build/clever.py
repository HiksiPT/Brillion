"""Too Clever move per board: what a 1-4 ply glance likes best, when that is really a poor move."""
import json
from collections import Counter
from mine import *
def f(p):
    b=chess.Board(p['fen']); e=chess.engine.SimpleEngine.popen_uci(SF); e.configure({'Threads':1,'Hash':16}); v=Counter()
    for d in(1,2,3,4):
        e.configure({'Clear Hash':None}); r=e.analyse(b,chess.engine.Limit(depth=d),multipv=1,game=object())
        s=b.san(r[0]['pv'][0])
        if p['mv'][s][0] in 'scp': v[s]+=d
    e.quit(); return [p['fen'],v.most_common(1)[0][0] if v and v.most_common(1)[0][1]>=2 else None]
if __name__=='__main__':
    g=json.load(open('graded.json'))
    with Pool(8) as p: r=dict(p.map(f,g))
    json.dump(r,open('clever.json','w')); print(len(r),'boards, with a trap:',sum(v is not None for v in r.values()))
