"""Computed puzzle formats from real game positions -> puzzles.json"""
import json,random,re,io,sys,time
from collections import Counter,defaultdict
from mine import *
VAL={1:1,2:3,3:3,4:5,5:9,6:0}
def mates(b):
    o=[]
    for m in b.legal_moves:
        if b.gives_check(m):
            b.push(m); k=b.is_checkmate(); b.pop()
            if k: o.append(m)
    return o
def oddity(b,m):
    p=b.piece_type_at(m.from_square); s={5:0,4:2,3:4,2:5,1:6,6:8}[p]
    if m.promotion: s=1 if m.promotion==5 else 9+m.promotion%3
    if b.is_castling(m): s=12
    if b.is_en_passant(m): s=11
    x=b.copy(); x.push(m)
    if m.to_square not in x.checkers(): s+=3      # discovered
    elif len(x.checkers())>1: s+=2
    return s+(0 if b.is_capture(m) else .5)
def scan(job):
    seed,pgns=job; rnd=random.Random(seed); out=defaultdict(list)
    for t in pgns:
        try: g=chess.pgn.read_game(io.StringIO(t))
        except Exception: continue
        b=g.board(); ps=[]
        for m in g.mainline_moves(): b.push(m); ps.append((b.copy(stack=False),m.uci()))
        for b,last in ps[12:]:
            if len(out['mates'])<12 and any(b.is_attacked_by(b.turn,s) for s in chess.SquareSet(chess.BB_KING_ATTACKS[b.king(not b.turn)])):
                k=mates(b)
                if len(k)>=4:
                    sc=sorted(((oddity(b,m),m) for m in k),key=lambda z:-z[0])
                    if sc[0][0]>=2.5 and sc[0][0]>sc[1][0]: out['mates'].append((b.fen(),last,[(m.uci(),s) for s,m in sc])); break
        if len(ps)<24: continue
        b,last=rnd.choice(ps[16:]); 
        if b.is_game_over(): continue
        # exactly one legal move that lets the opponent mate at once
        bad=[]
        for m in list(b.legal_moves):
            b.push(m)
            if mates(b): bad.append(m.uci())
            b.pop()
            if len(bad)>1: break
        if len(bad)==1 and b.legal_moves.count()>=15 and not mates(b): out['worst'].append((b.fen(),last,bad[0]))
        n=len(b.piece_map())
        if 9<=n<=17: out['mem'].append(b.fen())
        lm=b.legal_moves.count()
        if 5<=lm<=18 and n>=8: out['count'].append((b.fen(),last,lm,len(set(b.pseudo_legal_moves))))
        if 14<=n<=28:
            out['eval'].append((b.fen(),last))
            for pt in(2,5,4,3):
                for col in(True,False):
                    sc={}
                    for q in range(64):
                        if b.piece_at(q): continue
                        x=b.copy(); x.set_piece_at(q,chess.Piece(pt,col)); at=[s for s in x.attacks(q) if x.color_at(s)==(not col)]
                        sc[q]=(len(at),{x.piece_type_at(s) for s in at})
                    top=sorted((v[0] for v in sc.values()),reverse=True)
                    if top[0]>=(4 if pt in(2,5) else 3) and top[0]>top[1]:
                        out['drop'].append((b.fen(),pt,col,{q:v[0] for q,v in sc.items()},[q for q,v in sc.items() if {5,6}<=v[1] and v[0]<top[0]]))
    return dict(out)
def engine_all(job):
    kind,fen,nodes=job; b=chess.Board(fen); e=chess.engine.SimpleEngine.popen_uci(SF); e.configure({'Threads':1,'Hash':64})
    r=e.analyse(b,chess.engine.Limit(nodes=nodes),multipv=1 if kind=='eval' else b.legal_moves.count()); e.quit()
    if kind=='eval': return r[0]['score'].white().score(mate_score=10000)
    return {i['pv'][0].uci():cp(i) for i in r}
N=chess.square_name
def sqs(f): return ''.join(f(q) for q in range(64))
def main():
    t0=time.time(); random.seed(77); G=[json.loads(l)['pgn'] for l in open(GAMES,encoding='utf8')]
    # opening frequencies
    freq=defaultdict(Counter); path={}
    for g in G:
        body=re.sub(r'\{[^}]*\}|\d+\.+|\$\d+','',g.split('\n\n',1)[-1]).split(); b=chess.Board(); line=[]
        for s in body[:7]:
            if s in('1-0','0-1','1/2-1/2','*'): break
            k=b.epd()
            try: m=b.parse_san(s)
            except Exception: break
            freq[k][m.uci()]+=1; path.setdefault(k,Counter())[' '.join(line)]+=1; line.append(s); b.push(m)
    roots=sorted((k for k in freq if sum(freq[k].values())>=150),key=lambda k:-sum(freq[k].values()))[:34]
    print('roots',len(roots),round(time.time()-t0)); random.shuffle(G); P=[(i,G[i*70:i*70+70]) for i in range(150)]
    raw=defaultdict(list)
    with Pool(9) as pool:
        for o in pool.imap(scan,P,chunksize=1):
            for k,v in o.items(): raw[k]+=v
        print({k:len(v) for k,v in raw.items()},round(time.time()-t0))
        W=raw['worst'][:75]; E=raw['eval'][:150]
        wr=pool.map_async(engine_all,[('all',w[0],250000) for w in W],chunksize=1); od=pool.map_async(engine_all,[('all',k+' 0 1',1500000) for k in roots],chunksize=1); er=pool.map_async(engine_all,[('eval',e[0],400000) for e in E],chunksize=2)
        wr,od,er=wr.get(),od.get(),er.get()
    print('engine',round(time.time()-t0)); Z=[]; some=lambda s,p=.5:random.Random(s).random()<p
    side=lambda b:'White' if b.turn else 'Black'
    for (fen,last,bad),ev in list(zip(W,wr)):
        b=chess.Board(fen); best=max(ev.values()); 
        if best<-250: continue
        lo=sorted((v,u) for u,v in ev.items() if u!=bad); trap=None
        hang=[u for v,u in lo if b.piece_type_at(chess.parse_square(u[:2]))==5 and v>-9000 and best-v>=500 and sac(b,chess.Move.from_uci(u))>=8]
        if hang and some(fen,.6): trap=hang[0]
        mv=[f"{u} {b.san(chess.Move.from_uci(u))} {'g' if u==bad else 'c' if u==trap else 'd' if v<-9000 else 'r' if best-v>=600 else 's' if best-v>=250 else 'p'}{v if u!=bad else -9999}" for u,v in ev.items()]
        Z.append(dict(ty='worst',fen=fen,last=last,mv=';'.join(mv)))
    for k,ev in zip(roots,od):
        b=chess.Board(k+' 0 1'); c=freq[k]; n=sum(c.values()); best=max(ev.values()); ok={u:v for u,v in ev.items() if best-v<=45}; share=lambda u:c[u]/n
        rare=sorted(ok,key=lambda u:(c[u],-ok[u])); 
        if len(ok)<4 or share(rare[0])>.02: continue
        g=rare[0]; bad=sorted((u for u in ev if best-ev[u]>=90),key=lambda u:-c[u]); trap=bad[0] if bad and share(bad[0])>=.04 and some(k,.7) else None
        T=lambda u:'g' if u==g else 'c' if u==trap else 'p' if u not in ok else 'p' if share(u)>.2 else 's' if share(u)>.08 else 'r' if share(u)>.02 else 'd'
        Z.append(dict(ty='odd',fen=k,last=None,line=path[k].most_common(1)[0][0],n=n,mv=';'.join(f"{u} {b.san(chess.Move.from_uci(u))} {T(u)}{v}" for u,v in ev.items()),pc=' '.join(f"{u}:{c[u]}" for u in c)))
    for fen,last,k in raw['mates'][:36]:
        b=chess.Board(fen); sc=dict(k); top=k[0][0]
        f=lambda u:'n' if u not in sc else 'g' if u==top else 'p' if sc[u]<1 else 's' if sc[u]<2 else 'r' if sc[u]<3.5 else 'd'
        Z.append(dict(ty='mates',fen=fen,last=last,q=f"{side(b)} has {len(k)} different checkmates in one. Play an unusual one",mv=';'.join(f"{m.uci()} {b.san(m)} {f(m.uci())}0" for m in b.legal_moves)))
    by=defaultdict(list)
    for d in raw['drop']: by[d[1]].append(d)
    NM={2:'knight',3:'bishop',4:'rook',5:'queen'}
    for pt,l in by.items():
        for fen,_,col,sc,royal in l[::max(1,len(l)//12)][:12]:
            mx=max(sc.values()); trap=royal[0] if len(royal)>=1 and some(fen+str(pt),.6) else None
            Z.append(dict(ty='drop',fen=fen,last=None,pc=chess.Piece(pt,col).symbol(),q=f"Drop a {'white' if col else 'black'} {NM[pt]} where it attacks the most {'black' if col else 'white'} pieces",sq=sqs(lambda q:'-' if q not in sc else 'g' if sc[q]==mx else 'c' if q==trap else 'pdrs'[mx-sc[q]] if 0<mx-sc[q]<4 and sc[q] else 'p'),cnt=sqs(lambda q:str(sc.get(q,0)))))
    r=random.Random(5); n=0
    while n<36:
        b=chess.Board(None); st=r.randrange(64); b.set_piece_at(st,chess.Piece(2,True))
        for q in r.sample([q for q in range(64) if q!=st and 0<q//8<7],r.randint(7,16)): b.set_piece_at(q,chess.Piece(1,True))
        d={st:0}; fr=[st]
        while fr:
            fr=[(d.setdefault(y,d[x]+1),y)[1] for x in fr for y in chess.SquareSet(chess.BB_KNIGHT_ATTACKS[x]) if y not in d and not b.piece_at(y)]
        free=[q for q in range(64) if not b.piece_at(q)]
        if any(q not in d for q in free): continue
        mx=max(d.values())
        if mx<5 or list(d.values()).count(mx)!=1: continue
        far=max(free,key=lambda q:(chess.square_file(q)-chess.square_file(st))**2+(chess.square_rank(q)-chess.square_rank(st))**2); trap=far if d[far]<mx-1 and r.random()<.7 else None
        Z.append(dict(ty='far',fen=b.fen(),last=None,q='Which square takes the knight the most moves to reach? It can’t land on pawns',sq=sqs(lambda q:'-' if b.piece_at(q) else 'g' if d[q]==mx else 'c' if q==trap else 'pdrs'[mx-d[q]] if mx-d[q]<4 else 'p'),cnt=sqs(lambda q:str(d.get(q,0))))); n+=1
    PN={1:'pawn',2:'knight',3:'bishop',4:'rook',5:'queen',6:'king'}
    for fen in raw['mem'][:36]:
        b=chess.Board(fen); u=[q for q,p in b.piece_map().items() if len(b.pieces(p.piece_type,p.color))==1]; q0=r.choice(u); p=b.piece_at(q0); D=lambda q:chess.square_distance(q,q0); mi=chess.square_mirror(q0)^63^0
        mir=chess.square(7-chess.square_file(q0),chess.square_rank(q0)); trap=mir if D(mir)>=2 and r.random()<.45 else None
        Z.append(dict(ty='mem',fen=fen,last=None,q=f"Memorise the board. You’ll be asked for one piece",q2=f"Where was the {'white' if p.color else 'black'} {PN[p.piece_type]}?",sq=sqs(lambda q:'g' if q==q0 else 'c' if q==trap else 'gdrs'[D(q)] if D(q)<4 else 'p')))
    cs=raw['count']; r.shuffle(cs); cs.sort(key=lambda c:c[3]==c[2])
    pick=cs[:18]+[c for c in cs if c[3]==c[2]][:18]
    for fen,last,lm,ps in pick: 
        b=chess.Board(fen); Z.append(dict(ty='count',fen=fen,last=last,q=f"How many legal moves does {side(b)} have?",n=lm,tol=[1,3,6],trap=ps if ps!=lm and r.random()<.6 else None,note=f"{side(b)} is in check." if b.is_check() else ''))
    ev=[]
    for (fen,last),c in zip(E,er):
        if abs(c)>780: continue
        b=chess.Board(fen); m=sum(VAL[p.piece_type]*(1 if p.color else -1) for p in b.piece_map().values()); v=round(c/50)/2; ev.append((abs(m-v),fen,last,v,m,b))
    ev.sort(key=lambda e:-e[0]); 
    for df,fen,last,v,m,b in ev[:22]+r.sample(ev[22:],min(18,len(ev)-22)): Z.append(dict(ty='eval',fen=fen,last=last,q=f"Set the eval bar. {side(b)} to move",n=v,tol=[.5,1.5,3],trap=m if df>=2.5 and abs(m)<=8 and r.random()<.7 else None))
    c=Counter()
    for z in Z: c[z['ty']]+=1; z['id']=z['ty']+str(c[z['ty']])
    json.dump(Z,open('puzzles.json','w')); print(c,round(time.time()-t0))
    print({t:sum(1 for z in Z if z['ty']==t and (z.get('trap') is not None or 'c' in z.get('sq','') or re.search(r' c-?\d+(;|$)',z.get('mv','')))) for t in c})
if __name__=='__main__': main()
