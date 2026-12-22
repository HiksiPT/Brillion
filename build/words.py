"""Openings to name, famous games and years -> extra text prompts and number puzzles"""
import re,chess
from names import rows
def fen_of(g):
    b=chess.Board(); last=None
    for s in re.sub(r'\d+\.+','',g).split(): last=b.parse_san(s); b.push(last)
    return b.fen(),last.uci()
CODE=lambda n:min((r for r in rows if r['name']==n),key=lambda r:len(r['pgn']),default=None)
def openings():
    out=[]
    for i,n in enumerate(l.strip() for l in open('openings.txt',encoding='utf8') if l.strip()):
        r=CODE(n); assert r,n
        fam,rest=n.split(': '); parts=rest.split(', '); f,last=fen_of(r['pgn']); FA={'Ruy Lopez':['Spanish','Spanish Opening'],"Petrov's Defense":['Petroff','Russian Defense','Russian Game'],"Queen's Gambit Declined":["Queen's Gambit",'QGD'],"King's Gambit Accepted":["King's Gambit"],"King's Gambit Declined":["King's Gambit"],"King's Indian Defense":['KID','Indian Defense']}.get(fam,[])
        short=re.sub(r' (Defense|Game)$','',fam); T={'p':['='.join([fam]+FA)]}
        al=lambda x:'='.join([x,f'{short} {x}',f'{fam} {x}']+[f'{a} {x}' for a in FA])
        if len(parts)==2: T['r']=[al(parts[0])]; T['g']=[al(parts[1])+f'={parts[0]} {parts[1]}={short} {parts[0]} {parts[1]}={fam} {parts[0]} {parts[1]}']; T['d']=[r['eco']]
        else: T['r']=[al(parts[0])]; T['g']=[r['eco']]
        strip='variation defense attack system gambit declined accepted' if 'Gambit' not in fam else 'variation defense attack system declined accepted'
        out.append(dict(id=f'open{i+1}',ty='open',cat='Name that opening',q='What opening is this? The more exact, the deeper',strip=strip.split(),t=T,fen=f,last=last))
    return out
def games(classics):
    out=[]
    for i,l in enumerate(x.rstrip('\n') for x in open('games.txt',encoding='utf8') if x.strip()):
        a=l.split('|'); T={}
        for x in a[1].split(';'): x=x.strip(); T.setdefault(x[0],[]).append(x[2:])
        f,last=fen_of(a[2]) if len(a)>2 else classics[a[0]]
        out.append(dict(id=f'game{i+1}',ty='game',cat='Famous game',q='Which game is this? Name a player, the place, the year or its nickname',strip=['game','the'],t=T,fen=f,last=last,people=1))
    return out
def years():
    return [dict(id=f'year{i+1}',ty='year',q=f"What year did {a[0]}?",n=int(a[1]),tol=[1,3,8],trap=int(a[2]) if len(a)>2 else None) for i,a in enumerate(x.strip().split('|') for x in open('years.txt',encoding='utf8') if x.strip())]
