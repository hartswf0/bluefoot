"""Between the Banks. Render previews with 'proof', or numbered shots, then 'finish'."""
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import sys,subprocess,json
model=json.loads(subprocess.check_output(["node",str(Path(__file__).with_name("model.cjs"))]))
from shots import shots,fps
F=Path(__file__).resolve().parents[1]/'fonts'
W,H=1920,960
ink='#061719';ivory='#fff4dc';amber='#ffd084'
black=Image.new('RGB',(W,H),ink)
@lru_cache(None)
def face(size,serif=False):
 return ImageFont.truetype(str(F/(('fraunces/Fraunces' if serif else 'dm-mono/DMMono')+'_400Regular.ttf')),size)
def words(draw,x,y,text,size,serif=False,color=ivory,anchor='ls'):
 draw.text((x,y),text,font=face(size,serif),fill=color,anchor=anchor)
def mono(draw,x,y,text,size=32,anchor='ls',color=amber):
 words(draw,x,y,text,size,False,color,anchor)
@lru_cache(None)
def shade(bottom=31,top=5,corners=82):
 y,x=np.ogrid[-1:1:complex(H),-1:1:complex(W)]
 v=corners*(x*x+y*y)**1.7*.24+bottom*((1+y)*.5)**4+top*((1-y)*.5)**5
 return Image.fromarray(v.clip(0,237).astype('uint8'))
def smooth(x):
 v=max(0,min(1,x));return v*v*(3-2*v)
@lru_cache(None)
def stock(kind):
 grades={'day':[[4,27,97,179,235,255],[8,34,99,176,230,254],[12,39,97,168,216,244]],
 'map':[[4,29,98,174,236,255],[10,39,103,172,230,251],[12,45,105,169,219,238]],
 'rain':[[4,28,103,191,240,255],[9,37,109,195,241,255],[14,43,109,193,238,251]]}
 return sum([np.interp(range(256),[0,40,102,167,222,255],a).round().astype(int).tolist() for a in grades[kind]],[])
def source(n,i,test):
 file=f'{n:02}-{i:03}.jpg'
 p=Path('frames')/file
 if test and not p.exists():p=Path('view')/file
 return Image.open(p).convert('RGB')
@lru_cache(None)
def panel(test):
 art=black.copy()
 for j,(case,outcome) in enumerate([('LOG CAUGHT','East end drops'),('LOG PASSED','Span still standing')]):
  shot=source(27+j,0,test).point(stock('day')).resize((954,477),1)
  art.paste(shot,(966*j,171))
  d=ImageDraw.Draw(art)
  mono(d,57+966*j,66,case,42)
  words(d,55+966*j,135,outcome,58,True)
 mono(d,W//2,727,'BOTH RUNS   /   285 M UNDER WATER AT CREST',43,'ms')
 words(d,W//2,834,'A standing span can still be cut off.',76,True,anchor='ms')
 mono(d,W//2,912,'C.2    ·    LITTLE RIVER    /    CONCEPT SCENARIO',26,'ms',ivory)
 return art
chapters={3:'Maryville',5:'The open valley',7:'Toward Walland',9:'Walland Gap',17:'Toward Townsend'}
cards={
 2:('Maryville','00+000    /    PROPOSED GREENWAY'),
 6:('A building footprint overlaps the trail.','09+670   /   CHECK IN THE FIELD'),
 11:('Little River','MILE 12.45   /   C.2 CROSSING STUDY'),
 12:('4.09% at the steepest point','CHAIR LINE   /   THIS 385 M ONLY'),
 18:('Townsend','14.84 MI    /    END OF THE PROPOSAL'),
 19:('Greenway evacuated','BACK AT MILE 12.45   /   FLOOD SCENARIO'),
 20:('Three metres above base flood','CREST TEST   /   50% LESS SCOUR ASSUMED'),
 21:('The log catches.','EAST SUPPORT   /   DEBRIS JAM'),

 23:('Scour beneath the east support','CUTAWAY    /    DASHES MARK THE ORIGINAL BED'),
 25:('What if the log passes?','REPLAY    /    SAME FLOOD AND PROTECTION')}
def frame(row,i,test=False):
 n,scene,d,a,b,mode=row
 sec=i/fps;u=i/(d*fps-1)
 if n==26:
  return Image.blend(black,panel(test),smooth(sec*3)*smooth((d-sec)*1.41))
 raw=source(n,i,test)
 # A short, symmetric shutter around the current frame. Never cross a cut.
 if not test and 0<i<d*fps-1 and n in (3,5,7,9,11,16,17,20,21,22,25):
  raw=Image.blend(raw,Image.blend(source(n,i-1,False),source(n,i+1,False),.5),.19)
 art=raw.point(stock('map' if scene=='air' else 'rain' if n>=20 and n!=23 else 'day')).resize((W,H),1)
 mask=shade()
 if n==1:mask=shade(225,14,95)
 if n in chapters:mask=shade(214,22,92)
 if n in cards or n==24:mask=shade(17,229,75) if n==6 else shade(232,3,83)
 if n==22:mask=shade(54,229,78)
 if n==23:
  mask=shade(111,231,88)
  art=Image.blend(art.convert('L').convert('RGB'),art,.59)
  art=art.point([round(c*i+off) for c,off in [(.76,1),(.91,9),(.98,21)] for i in range(256)])
 art.paste(black,(0,0),mask)
 dra=ImageDraw.Draw(art)
 if n==1:
  text=art.copy();g=ImageDraw.Draw(text)
  off=round(18*(1-smooth(sec/1.8)))
  mono(g,94,611+off,'BLUE FOOT     /     BLOUNT COUNTY, TENNESSEE',33)
  words(g,82,767+off,'Between the Banks',145,True)
  words(g,96,854+off,'A proposed 14.84-mile greenway from Maryville to Townsend',39)
  return Image.blend(black,Image.blend(art,text,smooth((sec-.42)*1.4)*smooth((d-sec)*2)),smooth(sec*1.5))
 if n in chapters:
  s=a+(b-a)*u
  words(dra,83,803,chapters[n],69,True)
  mono(dra,1833,802,f'{s*14.84065/23893.902:.1f} MI',49,'rs')
  dra.rectangle((89,841,1831,847),'#eba342')
  x=round(89+1742*s/23893.902)
  dra.rectangle((89,841,x,847),ivory);dra.ellipse((x-10,834,x+10,854),ivory)
  mono(dra,88,904,'MARYVILLE',27,color=ivory)
  mono(dra,960,904,'RELIEF ×1.65',35,'ms')
  mono(dra,1833,904,'TOWNSEND',27,'rs',ivory)
 if n in (22,23):
  t=a+(b-a)*i/(d*fps)
  height,wet,ratio,depth=[float(np.interp(t*20,range(1081),v)) for v in zip(*model['water'])]
  if n==22:
   # Longitudinal station plot, frame locked to the stage function.
   mono(dra,89,96,'20+039   /   C.2 FLOOD SCENARIO',42)
   words(dra,85,180,'Both approaches go under.',72,True)
   art.paste(black.crop((0,690,W,H)),(0,690),Image.new('L',(W,270),192))
   X=np.linspace(90,1830,386)
   Y=lambda y:round(876-(y-291)*21)
   deck=[(round(x),Y(y)) for x,y in zip(X,model['deck'])]
   water=[(round(x),Y(height+dz)) for x,dz in zip(X,model['stages'])]
   dra.polygon(water+[(1830,876),(90,876)],'#347e90')
   dra.line(water,'#80deee',5)
   dra.line(deck,'#0c2828',13);dra.line(deck,ivory,8)
   mono(dra,88,929,'WEST',38)
   mono(dra,1833,929,'EAST',38,'rs')
   mono(dra,960,929,f'{round(wet)} M SUBMERGED',40,'ms',ivory)
  else:
   mono(dra,86,89,'CUTAWAY   /   WATER HIDDEN',44)
   words(dra,83,174,'Scour under the east support' if t<model['fail'] else 'The east support gives way.',68,True)
   mono(dra,1834,87,f'{t:05.2f} S' if t<model['fail'] else '36.15 S   /   RELEASE',40,'rs',ivory)
   # Both dashed guides in this view are the pre-scour bed.
   dra.rounded_rectangle((71,838,787,916),12,ink)
   for x in range(106,225,49):dra.line((x,878,x+26,878),amber,6)
   mono(dra,254,890,'ORIGINAL BED',40,color=ivory)
   dra.rounded_rectangle((1088,838,1849,916),12,ink)
   mono(dra,1810,890,f'{min(100,int(ratio*100))}% OF LOSS LIMIT',40,'rs',amber if ratio<1 else '#ff9370')
 elif n in cards or n==24:
  title,line=cards.get(n,('The east end drops.','20+057   /   WATER RECEDING'))
  alpha=smooth((sec-.04)*2.8)*smooth((d-sec)*3.9)
  if n==21:alpha*=smooth((sec-2.54)*3)
  front=art.copy();g=ImageDraw.Draw(front)
  y=87 if n in (6,23) else 783
  mono(g,90,y,line,43)
  words(g,85,y+87,title,68,True)
  art=Image.blend(art,front,alpha) if alpha<1 else front
 if n==18:art=Image.blend(black,art,smooth((d-sec)*1.85))
 if n==19:art=Image.blend(black,art,smooth(sec*2))
 return art
def encode(row):
 n,scene,d,a,b,mode=row
 dest=f'edit/{n:02}.mp4'
 ff=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s',f'{W}x{H}','-pix_fmt','rgb24','-r',str(fps),'-i','-','-filter_threads','1','-vf','scale=out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','fast','-crf','16','-threads','4','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',dest],stdin=subprocess.PIPE)
 for i in range(d*fps):ff.stdin.write(frame(row,i).tobytes())
 ff.stdin.close()
 if ff.wait():raise RuntimeError(n)
 print('encoded',n,flush=True)
def main():
 Path('edit').mkdir(exist_ok=True)
 args=sys.argv[1:]
 if 'finish' in args:
  Path('cut.txt').write_text(''.join(f"file 'edit/{n:02}.mp4'\n" for n,*_ in shots))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i','cut.txt','-i','sound.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','Between-the-Banks.mp4'],check=True)
  return
 for row in shots:
  n,_,d,*_=row
  if any(x.isdigit() for x in args) and str(n) not in args:continue
  if 'proof' in args:
   for j,i in enumerate([0,d*fps//2,d*fps-1]):frame(row,i,True).save(f'view/c{n:02}{j}.jpg',quality=93)
  else:encode(row)
if __name__=='__main__':main()
