import csv,glob,re,json,collections,chess,chess.pgn,io,os
R=os.path.dirname(os.path.abspath(__file__))
rows=[r for f in sorted(glob.glob(R+'/eco/eco_*.tsv')) for r in csv.DictReader(open(f,encoding='utf8'),delimiter='\t')]
