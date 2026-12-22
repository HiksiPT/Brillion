"""bank.txt + ECO files + graded.json -> ../site/data.js"""
import json,re,unicodedata
from collections import Counter
from names import rows
import chess
def norm(s):
    s=s.replace('ø','o').replace('ö','oe' if 0 else 'o').replace('ß','ss')
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if not unicodedata.combining(c))
    return re.sub('[^a-z0-9 ]','',s.replace('-',' '))
def key(s,strip): 
    w=[x for x in norm(s).split() if x not in strip]; return ''.join(w) or norm(s).replace(' ','')
clean=lambda s:re.sub(r' (Accepted|Declined|Refused|Invitation|Deferred|Reversed)\b.*','',s.strip())
JUNK={'Gambit Line','Double Gambit','Modern Variations','Formation',"Queen's Pawn",'Normal Variation','Open','Closed','Exchange','Advance','Symmetrical','Main Line','Fianchetto Gambit',"King's Knight Opening",'English Orangutan'}
def gambits(pref=None):
    o=set()
    for r in rows:
        if pref and not (r['pgn']+' ').startswith(pref+' '): continue
        for x in re.split('[:,]',r['name']):
            if 'ambit' in x: o.add(clean(x))
    return {x for x in o if 'ambit' in x}-JUNK
prompts=[];cur=None
for l in open('bank.txt',encoding='utf8').read().split('\n'):
    if l.startswith('@'):
        a=(l[1:].split('|')+['',''])[:5]; cur=dict(id=a[0],cat=a[1],q=a[2],strip=a[3].split(),fill=a[4],t={}); prompts.append(cur)
    elif l[:2] in('P ','C ','S ','R ','D ','G '): 
        cur['t'].setdefault(l[0].lower(),[]).extend(x.strip() for x in l[2:].split(';') if x.strip())
def dedupe(p):
    seen={}; 
    # a name listed twice keeps the later (rarer) tier for gm, else the first
    order='dgpcsr' if p['id']=='gm' else 'pcsrgd'
    for t in order:
        keep=[]
        for it in p['t'].get(t,[]):
            k=norm(it.split('=')[0]).replace(' ','')
            if k in seen: continue
            seen[k]=t; keep.append(it)
        p['t'][t]=keep
def fill(p,names):
    # names already covered (by full key, or by the stripped key when the tail word differs only)
    have=set()
    for v in p['t'].values():
        for it in v:
            for a in it.split('='): have|={norm(a).replace(' ','')}|({key(a,p['strip'])} if p['id']!='opening' else set())
    for n in sorted(names):
        if n in JUNK: continue
        if norm(n).replace(' ','') in have or (p['id']!='opening' and key(n,p['strip']) in have): continue
        p['t'].setdefault('d',[]).append(n); have.add(norm(n).replace(' ','')); have.add(key(n,p['strip'])) if p['id']!='opening' else 0
for p in prompts:
    dedupe(p); f=p.pop('fill')
    if f=='gambits': fill(p,gambits())
    elif f=='openings': fill(p,{r['name'].split(':')[0].split(',')[0] for r in rows if not re.search('Accepted|Declined',r['name'].split(':')[0])})
    elif f.startswith('fam:'):
        s=set()
        for fam in f[4:].split(','):
            for r in rows:
                if r['name'].startswith(fam+':'): s.add(clean(r['name'].split(':')[1].split(',')[0]))
        fill(p,s)
# Exactly one top answer per prompt, and at most one Too Clever, only on the prompts listed here.
GEM=dict(gambit='Nathan Gambit',opening='Creepy Crawly Formation',sicilian='Mongoose Variation',french='Mediterranean Defense',ruy='Rotary-Albany Gambit',caro='Apocalypse Attack',kidnimzo='Six Pawns Attack',animal='Lemming Defense',place='Omaha Gambit',champ='Rustam Kasimdzhanov',wchamp='Olga Rubtsova',gm='Ye Rongguang',mate='David and Goliath Mate',tactic='Plachutta',engine='Turochamp',streamer='Andras Toth',screen='Chess Fever',variant='Taikyoku Shogi',study='Kling and Horwitz Position',famous="Scachs d'amor",tourney='London 1851',site='Caissabase',rank='Novelty',end='Fivefold Repetition',term='Fingerfehler',piece='Ubi-Ubi',book='Göttingen Manuscript',nick='The Black Death',loser='Isidor Gunsberg',country='Poland',title='Grandmaster for Chess Composition',trap='Würzburger Trap',hall='Al-Adli',person='Mieses Opening',pawn='Irish Pawn Center',slang='Spite Check',city='Brissago',kit='Radio Frequency Scanner',
 pos0='Lobster Gambit',pos1='Prianishenmo Gambit',pos2='Double-Dutch Gambit',pos3='Ghulam-Kassim Gambit',pos4='Clam Gambit',pos5='Aged Gibbon Gambit')
CLEV=dict(gambit='Halloween Gambit',opening='Bongcloud Attack',sicilian='Accelerated Dragon',ruy='Marshall Attack',animal='Orangutan',champ='Mikhail Tal',gm='Judit Polgar',mate="Fool's Mate",tactic='Zwischenzug',engine='AlphaZero',screen='Searching for Bobby Fischer',variant='Atomic Chess',study='Philidor Position',famous='Game of the Century',term='Zwischenzug',book='My System',trap='Légal Trap',hall='Aron Nimzowitsch',person='Najdorf Variation',pawn='Pawn Chain',slang='Botez Gambit',kit='Scoresheet',pos0='Danish Gambit')
def single(p):
    t=p['t']; pick={}
    for tier,want in(('g',GEM[p['id']]),('c',CLEV.get(p['id']))):
        if not want: continue
        hit=[(k,x) for k,v in t.items() for x in v if x.split('=')[0]==want]
        assert len(hit)==1,(p['id'],want,hit); pick[tier]=hit[0][1]; t[hit[0][0]].remove(hit[0][1])
    t['d']=t.pop('g',[])+t.get('d',[]); t['s']=t.pop('c',[])+t.get('s',[])
    for k,v in pick.items(): t[k]=[v]
for p in prompts: single(p)
prompts[1]['t']['d'].append('Nathan Gambit')
G=prompts[0]
POS=[('1. e4 e5',"King's pawns are out",['Fried Liver','Traxler Counterattack','Nathan Gambit']),('1. d4 d5',"Queen's pawns are out",[]),('1. e4 c5',"It's a Sicilian",[]),('1. e4 e5 2. f4',"It's a King's Gambit",[]),('1. e4 e5 2. Nf3 Nc6',"Knights are out",['Fried Liver','Traxler Counterattack','Nathan Gambit']),('1. d4 Nf6',"It's an Indian Defense",[]),('1. e4 e6',"It's a French",[])]
for i,(pg,lead,extra) in enumerate(POS[:6]):
    names=gambits(pg); ks={key(n,G['strip']) for n in names}|{key(e,G['strip']) for e in extra}
    t={}
    for tt,v in G['t'].items():
        t[tt]=[it for it in v if any(key(a,G['strip']) in ks for a in it.split('='))]
    b=chess.Board(); [b.push_san(s) for s in re.sub(r'\d+\.','',pg).split()]
    if i==3: t['p']=[x for x in t.get('p',[]) if not x.startswith("King's Gambit")]
    # the main gambit list is dominated by fame; at least one name must be common here
    single(P:=dict(id='pos%d'%i,t=t))
    prompts.append(dict(id='pos%d'%i,cat='On the board',q=f"{lead}. Name a gambit that can start from here",strip=G['strip'],t=t,fen=b.fen()))
boards=[]; clever=json.load(open('clever.json'))
for q in json.load(open('graded.json')):
    c=Counter(v[0] for v in q['mv'].values())
    if q.get('title')=='The Nathan Gambit' or ('mined' in q and (c['g']>2 or q['mined']!=q['bestsan'])): continue
    b=chess.Board(q['fen']); mv=[]
    best=q['line'][0]; near=sorted((v for k,v in q['mv'].items() if k!=best),key=lambda v:-int(v[1:]))
    off='mined' in q and near[0][0]=='g'   # two moves equally good: keep the slot, never deal it
    for s,v in q['mv'].items():
        t='g' if s==best else 'c' if s==clever[q['fen']] else {'g':'d','c':'p'}.get(v[0],v[0]); v=t+v[1:]
        mv.append(f"{b.parse_san(s).uci()} {s} {v}")
    x=b.copy(); line=[]
    for s in q['line']: m=x.parse_san(s); line.append(m.uci()+' '+s); x.push(m)
    d=dict(fen=' '.join(q['fen'].split()[:4]),mv=';'.join(mv),line=line)
    if off: d['off']=1
    if 'title' in q: d.update(title=q['title'],note=q['note'],last=q['last'])
    assert len(mv)==b.legal_moves.count()
    boards.append(d)
boards.sort(key=lambda d:'title' not in d)
import words
cl={q['title']:(q['fen'],q['last']) for q in json.load(open('graded.json')) if 'title' in q}
extra=words.openings()+words.games(cl); prompts+=extra
puz=json.load(open('puzzles.json'))+words.years()
out=[]
for p in prompts:
    e=dict(id=p['id'],cat=p['cat'],q=p['q'],strip=' '.join(p['strip']),t={k:'; '.join(v) for k,v in p['t'].items() if v})
    for k in('fen','ty','last','people'):
        if p.get(k): e[k]=p[k]
    out.append(e); print(p['id'],{k:len(v) for k,v in p['t'].items()})
js=lambda a:'[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in a)+'\n]'
open('../site/data.js','w',encoding='utf8').write('// Generated by build/compile.py\nconst PROMPTS='+js(out)+';\nconst BOARDS='+js(boards)+';\nconst PUZZLES='+js([{k:v for k,v in z.items() if v is not None and v!=''} for z in puz])+';\n')
print(len(prompts),'prompts',len(puz),'puzzles',sum('title' in b for b in boards))
