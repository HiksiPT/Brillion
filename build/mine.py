"""Find positions from real games where the best move is a sound sacrifice."""
import json,io,random,sys,math,os
import chess,chess.pgn,chess.engine
from multiprocessing import Pool
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
# Set STOCKFISH to your engine and GAMES to a file with one {"pgn": "..."} per line
SF=os.environ.get('STOCKFISH',R+'/nathan-gambit/tools/sf/stockfish/stockfish-windows-x86-64-universal.exe')
GAMES=os.environ.get('GAMES',R+'/nathan-gambit/data/games.jsonl')
V={1:1,2:3,3:3,4:5,5:9,6:99}
def see(b,sq):
    """best material gain for side to move capturing on sq"""
    t=b.piece_at(sq)
    if not t: return 0
    ms=[m for m in b.generate_legal_captures(chess.BB_ALL,chess.BB_SQUARES[sq])]
    if not ms: return 0
    m=min(ms,key=lambda m:V[b.piece_type_at(m.from_square)])
    b.push(m); g=V[t.piece_type]-see(b,sq); b.pop()
    return max(0,g)
def sac(b,m):
    """net material offered by m (after opponent's best single exchange)"""
    p=b.piece_type_at(m.from_square)
    got=V[b.piece_type_at(m.to_square)] if b.piece_at(m.to_square) else 0
    if p in(1,6): return 0
    b.push(m); loss=see(b,m.to_square); b.pop()
    return loss-got
def wp(cp): return 50+50*(2/(1+math.exp(-0.00368208*max(-1500,min(1500,cp))))-1)
def cp(i): return i['score'].relative.score(mate_score=10000)
def work(pgns):
    e=chess.engine.SimpleEngine.popen_uci(SF); e.configure({'Threads':1,'Hash':32}); out=[]
    for t in pgns:
        try: g=chess.pgn.read_game(io.StringIO(t))
        except Exception: continue
        b=g.board()
        for m in g.mainline_moves():
            b.push(m)
            if b.ply()<8 or b.ply()>70 or b.is_game_over(): continue
            if len(b.piece_map())<9: continue
            c=[x for x in b.legal_moves if sac(b,x)>=2 and (b.is_capture(x) or b.gives_check(x))]
            if not c: continue
            if len(c) and random.random()>.6: continue
            r=e.analyse(b,chess.engine.Limit(nodes=12000),multipv=2)
            if len(r)<2: continue
            a,z=cp(r[0]),cp(r[1]); bm=r[0]['pv'][0]
            if sac(b,bm)>=2 and a>=120 and wp(a)-wp(z)>=9 and z<450:
                out.append(dict(fen=b.fen(),best=b.san(bm),cp=a,cp2=z,sac=sac(b,bm)))
    e.quit(); return out
if __name__=='__main__':
    P=[json.loads(l)['pgn'] for l in open(GAMES,encoding='utf8')]
    random.seed(1); random.shuffle(P); P=P[:int(sys.argv[1])]
    ch=[P[i:i+25] for i in range(0,len(P),25)]; res=[]
    with Pool(max(2,os.cpu_count()-2)) as p:
        for i,r in enumerate(p.imap_unordered(work,ch)):
            res+=r; print(i,len(ch),len(res),flush=True)
            json.dump(res,open(R+'/brillion/build/mined.json','w'))
