"""Replays every legal move and engine line in the JS board and compares with python-chess."""
import json,re,subprocess,chess
js=r'''
const fs=require('fs');const d=process.argv[2];const stub=new Proxy(function(){},{get:(t,k)=>k==Symbol.toPrimitive?()=>0:stub,apply:()=>stub,set:()=>true});
global.document={createElement:()=>({getContext:()=>stub})};global.matchMedia=()=>({matches:false});
const {Board,BOARDS}=new Function(fs.readFileSync(d+'/data.js')+fs.readFileSync(d+'/art.js')+';return{Board,BOARDS}')();
const B=new Board({getContext:()=>stub}),out=[];const key=()=>Object.entries(B.sq).map(([a,b])=>a+b).sort().join(' ');
for(const b of BOARDS){const o=[];for(const m of b.mv.split(';')){B.set(b.fen);const u=m.split(' ')[0];B.push(u);o.push([u,key()])}B.set(b.fen);for(const l of b.line)B.push(l.split(' ')[0]);out.push({fen:b.fen,o,line:b.line.map(l=>l.split(' ')[0]),end:key()})}
fs.writeFileSync('jsout.json',JSON.stringify(out))'''
open('linetest.js','w').write(js); subprocess.run(['node','linetest.js','../site'],check=True)
key=lambda b:' '.join(sorted(chess.square_name(s)+p.symbol() for s,p in b.piece_map().items()))
n=bad=0
for r in json.load(open('jsout.json')):
    for u,k in r['o']:
        b=chess.Board(r['fen']+' 0 1'); b.push_uci(u); n+=1; bad+=key(b)!=k
    b=chess.Board(r['fen']+' 0 1'); [b.push_uci(u) for u in r['line']]; n+=1; bad+=key(b)!=r['end']
print(n,'positions compared, mismatches',bad)
