import re
DROP={'animal':['Drunken Elephant'],'gambit':['Icelandic Gambit'],'place':['Persian Defense','Stockholm Variation'],
'gm':['Ruslan Ponomariov Jr','Igors Rausis','Dommaraju Harika'],
'engine':['Boastful','Mephisto the Automaton','Mephisto Turk','Pulsar'],
'streamer':['Epic Chess','Zug Addict','The Chess Nerd','Chess Giant','Jessica Martin','Naycir','Kamryn','Chesscube','Nikita Chess','IM Rosen','Akeem Brown','suren','Matojelic','Gingergm Junior','Mikhail Golubev','Yuri Krykun','Nikolas Theodorou','Coach Dana','Case Van Wijk','Srinath Narayanan','Matt Pullin','Chess Talk'],
'screen':['My Brilliant Career Chess','White Snows of Fergana Chess','Power of Chess'],
'variant':['Stratomic','Capture Anything','Pre-Chess','Accelerated Chess','Puzzle Rush','Bullet Chess','Armageddon','Regicide','Upside Down Chess'],
'study':['Vlastimil Trick','Steckbrief','Dvoretsky Bridge','Del Rio Position','Cozio Position','Ponziani Position','Umbrella','Barrier','Berger Position','Bristol'],
'famous':['The Game of the Century 2',"Bagirov's Hedgehog",'Pearl of Lodz','Brilliancy of Breslau','The Mannheim Handbook Game','Blackburne Shilling','Tal vs Hippopotamus',"Glucksberg's Immortal",'Immortal Overloading Game'],
'tourney':['London System Open','Rubinstein','Death Match','Puzzle Battle'],
'site':['Pawn Appetit','Chess Tactics','Pawnbreak','Mate in One','Woodpecker','Chesspresso','Chessstack','Zurichess','ListEngine','Lichess Mobile','Syzygy Tables'],
'term':['Holzhacker','Schwindel','Grandmaster Draw','Schadenfreude','Enfilade','Vorgabepartie','Stiefmütterchen','Trappola','Reciprozugzwang','Batterie','Wunderkind','Blitzkrieg'],
'piece':['Bodyguard','Nightrider Lion','Zurafa','Cannon Pawn','Checker','Wall','Princess','Chameleon Pawn'],
'book':['Kill Chess']}
out=[];cur=None
for l in open('bank.txt',encoding='utf8').read().split('\n'):
    if l.startswith('@'): cur=l[1:].split('|')[0]
    elif l[:2] in('P ','C ','S ','R ','D ','G ') and cur in DROP:
        it=[x.strip() for x in l[2:].split(';')]
        l=l[:2]+'; '.join(x for x in it if x.split('=')[0] not in DROP[cur])
    out.append(l)
t='\n'.join(out)
def sub(a,b):
    global t
    assert a in t,a
    t=t.replace(a,b)
sub('Name a grandmaster who never held a world champion title','Name a grandmaster who is not one of the 19 classical world champions')
sub('S Levon Aronian;','S Hou Yifan; Alexandra Kosteniuk; Susan Polgar; Veselin Topalov; Levon Aronian;')
sub('R Shakhriyar Mamedyarov=Shakh;','R Ju Wenjun; Tan Zhongyi; Mariya Muzychuk; Nona Gaprindashvili; Maia Chiburdanidze; Rustam Kasimdzhanov; Ruslan Ponomariov; Shakhriyar Mamedyarov=Shakh;')
sub('D Vugar Gashimov; Yuri','D Alexander Khalifman; Xie Jun; Zhu Chen; Antoaneta Stefanova; Anna Ushenina; Vugar Gashimov; Yuri')
sub('Polish Immortal;','Polish Immortal=Glücksberg Najdorf;')
sub('=W; Cutting','; Cutting')
sub('Interesting=Dubious','Interesting; Dubious')
sub('Name a chess word borrowed from another language or a German, French or Italian chess term','Name a chess word taken from another language')
sub('; My Brilliant','; My Brilliant') if 'My Brilliant' in t else 0
sub('Mayet\'s Mate=Opera','Mayet\'s Mate')
sub('Svitlana Demchenko','Svitlana Demchenko; MattyDPerrine')
open('bank.txt','w',encoding='utf8').write(t)
