"""Independent re-check of the computed puzzles in site/data.js"""
import json,chess
from collections import Counter,deque
s=open('../site/data.js',encoding='utf8').read(); Z=json.loads(s[s.index('const PUZZLES=')+14:].rstrip().rstrip(';'))
def mate1(b): return any((b.push(m),b.is_checkmate(),b.pop())[1] for m in list(b.legal_moves))
ok=Counter(); bad=[]
for z in Z:
    t=z['ty']; f=z.get('fen'); b=chess.Board(f if not f or len(f.split())>4 else f+' 0 1') if f else None; good=True
    if 'mv' in z:
        mv={u:(a,g) for u,a,g in (m.split(' ') for m in z['mv'].split(';'))}; good=set(mv)=={m.uci() for m in b.legal_moves} and all(b.san(chess.Move.from_uci(u))==v[0] for u,v in mv.items())
        for u,(a,g) in mv.items():
            x=b.copy(); x.push_uci(u)
            if t=='worst' and mate1(x)!=(g[0]=='g'): good=False
            if t=='mates' and x.is_checkmate()!=(g[0]!='n'): good=False
    if t=='count': good=z['n']==b.legal_moves.count()
    if t=='far':
        st=next(q for q,p in b.piece_map().items() if p.piece_type==2); d={st:0}; Q=deque([st])
        while Q:
            a=Q.popleft()
            for c in range(64):
                if abs(a%8-c%8)*abs(a//8-c//8)==2 and c not in d and not b.piece_at(c): d[c]=d[a]+1; Q.append(c)
        good=z['sq'].index('g')==max(d,key=d.get) and list(d.values()).count(max(d.values()))==1
    if t=='drop':
        p=chess.Piece.from_symbol(z['pc']); r={}
        for q in range(64):
            if b.piece_at(q): continue
            x=b.copy(); x.set_piece_at(q,p); r[q]=sum(1 for e,pp in x.piece_map().items() if pp.color!=p.color and q in x.attackers(p.color,e))
        m=max(r.values()); good=[q for q in r if r[q]==m]==[z['sq'].index('g')]
    if t=='mem':
        w=z['q2'].split(); pc=chess.Piece(chess.PIECE_NAMES.index(w[4].rstrip('?')),w[3]=='white'); good=list(b.pieces(pc.piece_type,pc.color))==[z['sq'].index('g')]
    ok[t]+=good; bad+=[] if good else [z['id']]
print(dict(ok),'bad',bad)
