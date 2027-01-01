"""Build the film-to-simulation time map from the same edit and movement code."""
from shots import shots
from pathlib import Path
import subprocess,json
D=Path(__file__).resolve().parent
world=json.loads(subprocess.check_output(['node',str(D/'model.cjs')]))
t=0
items=[]
for n,k,d,a,b,mode in shots:
 if k=='road' and mode not in ['opening','runout']:
  start={'family':9,'creek':5400,'meadow':9656,'bend':15871,'enter':19814,'finish':23869}[mode]
  a=world['bikes'][str(start)]
 items.append([t,d,k,a,b,mode])
 print(n,t,mode)
 t+=d
(D.parents[1]/'cuts.js').write_text('const takes='+json.dumps(items,separators=(',',':'))+'\n')
