import json,re,sys
from mine import *
def grade(p):
    b=chess.Board(p['fen']); e=chess.engine.SimpleEngine.popen_uci(SF); e.configure({'Threads':1,'Hash':128})
    n=b.legal_moves.count(); top=e.analyse(b,chess.engine.Limit(nodes=2500000),multipv=min(4,n))
    allr=e.analyse(b,chess.engine.Limit(nodes=2500000),multipv=n); e.quit()
    best=cp(top[0]); W=wp(best); s={}
    for i in allr+top: s[i['pv'][0]]=cp(i)   # deeper search wins
    s[top[0]['pv'][0]]=best; mv={}
    for m,c in s.items():
        loss=W-wp(c)
        t='g' if loss<=1.5 or c>9900 else 'd' if loss<=6 else 'r' if loss<=14 else 's' if loss<=28 else 'c' if b.is_capture(m) or b.gives_check(m) else 'p'
        mv[b.san(m)]=t+str(max(-9999,min(9999,c)))
    x=b.copy(); line=[]
    for m in top[0]['pv'][:6]: line.append(x.san(m)); x.push(m)
    p.update(mv=mv,line=line,cp=best,bestsan=line[0]); return p
if __name__=='__main__':
    ps=[]
    for l in open('classics.txt',encoding='utf8'):
        t,note,want,g=l.rstrip('\n').split('|')
        if g.startswith('FEN'): b=chess.Board(g[4:]); last=None
        else:
            b=chess.Board(); last=None
            for s in re.sub(r'\d+\.+','',g).split(): last=b.parse_san(s); b.push(last)
        b.parse_san(want)
        ps.append(dict(fen=b.fen(),title=t,note=note,want=want,last=last and last.uci()))
    seen=set()
    for m in json.load(open('mined.json')):
        k=m['fen'].split()[0]
        if k in seen: continue
        seen.add(k); ps.append(dict(fen=m['fen'],mined=m['best'],sac=m['sac']))
    with Pool(8) as p: r=p.map(grade,ps,chunksize=1)
    json.dump(r,open('graded.json','w'))
    from collections import Counter
    for q in r:
        c=Counter(v[0] for v in q['mv'].values())
        if 'want' in q: print(q['title'][:32],'| want',q['want'],q['mv'].get(q['want']),'| best',q['bestsan'],q['cp'],dict(c))
    M=[q for q in r if 'mined' in q]
    print(len(M),'mined; same best',sum(q['mined']==q['bestsan'] for q in M),'g<=2',sum(Counter(v[0] for v in q['mv'].values())['g']<=2 for q in M), 'mate',sum(q['cp']>9900 for q in M))
