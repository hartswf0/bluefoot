"""Edit 'The Long Rise'. Rendered frames, points.json, sound.wav and relief.jpg live in cwd."""
import sys,json,subprocess,time
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter1d
from shots import shots,fps
W,H=1600,800
F=Path(__file__).parent/'fonts'
@lru_cache(None)
def face(size,serif):
 return ImageFont.truetype(str(F/(('fraunces/Fraunces' if serif else 'dm-mono/DMMono')+'_400Regular.ttf')),size)
gold='#ffcf76';shell='#fff5df';dark='#071e23'
def label(d,x,y,t,size,c=shell,anchor='ls',serif=False):
 font=face(size,serif)
 d.text((x+1,y+2),t,anchor=anchor,font=font,fill='#04151b',stroke_width=2,stroke_fill='#04151b')
 d.text((x,y),t,anchor=anchor,font=font,fill=c)
def circle(d,p,r,c):
 x,y=p;d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def shadow(height,top=0,edge=0):
 y,x=np.mgrid[0:H,0:W]
 field=height*(y/H)**4+top*(1-y/H)**5+edge*((x/W-.5)**2+(y/H-.5)**2)
 return Image.fromarray(np.minimum(field,236).astype(np.uint8))
black=Image.new('RGB',(W,H),'#020f14')
art=shadow(126,12,92)
upper=shadow(18,151,92)
quiet=shadow(28,0,115)
mapShade=shadow(226,169,109)
overviewShade=shadow(168,49,119)
plate=None
points=np.array(json.load(open('points.json')))
axis=points[:,[0,2]]
follow=gaussian_filter1d(axis,135,axis=0,mode='nearest')
last=23893.902
u=np.arange(len(axis))*2.;u[-1]=last
def at(s,line=axis):return np.array([np.interp(s,u,z) for z in line.T])
def mile(s):return s*14.84065/last
stops=[(0,'Maryville'),(1159,'Brown Creek'),(3494,'Maryville crossings'),(7648,'Helton Road'),(9670,'9+670'),(10240,'Heritage'),(12920,'Peery Mill'),(15988,'Walland'),(17356,'Switchbacks'),(20039,'C.2'),(21703,'River bend'),(last,'Townsend')]
chapters={3:'Out of Maryville',5:'Across the valley',7:'To Walland',9:'The narrow reach',17:'Into Townsend'}
def atlas(n,f,num,s):
 global plate
 if plate is None:
  plate=Image.open('relief.jpg').convert('RGB')
  atlas.wide=plate.resize((3500,2000),Image.Resampling.LANCZOS)
 wide=n in (1,26)
 t=f/(num-1)
 if wide:
  zoom=.061+.004*(t if n==1 else 1-t)
  center=np.array([-510,2920])
 else:
  zoom=.315;center=at(s,follow)
 ul=center-np.array([W/2,H/2])/zoom
 extent=np.r_[ul,ul+np.array([W,H])/zoom]/4+[3500,1250,3500,1250]
 im=atlas.wide.resize((W,H),Image.Resampling.BILINEAR,tuple(extent/2)) if wide else plate.resize((W,H),Image.Resampling.BILINEAR,tuple(extent))
 im.paste(black,(0,0),overviewShade if wide else mapShade)
 # Draw on a local supersampled layer for smooth bends.
 bbox=4800 if not wide else 25000
 i=max(0,int((s-bbox)/2));j=min(len(axis),int((s+bbox)/2)+2)
 start=axis[i:j:4]
 path=(start-ul)*zoom
 stroke=Image.new('RGBA',(W*2,H*2)); pen=ImageDraw.Draw(stroke)
 def ink(pixels,c,w):
  if len(pixels)>1:pen.line((pixels*2).flatten().tolist(),c,width=w*2,joint='curve')
 ink(path,dark,10 if not wide else 6);ink(path,'#f9ae47',5 if not wide else 3)
 if not wide:
  pos=(at(s)-ul)*zoom
  trail=path[u[i:j:4]<=s]
  ink(np.vstack([trail,pos]),shell,5)
 layer=stroke.reduce(2)
 im.paste(layer,(0,0),layer)
 d=ImageDraw.Draw(im)
 for q,title in stops:
  if wide and q not in [0,15988,20039,last]:continue
  a,b=(at(q)-ul)*zoom
  if a< -200 or a>W+200 or b< -60 or b>H+60:continue
  if not wide and (q==10240 or b<201 or b>623 or a<244 or a>W-296):continue
  circle(d,(a,b),9,dark);circle(d,(a,b),5,gold)
  side=-1 if q in (20039,17356,21703,last) and not wide else 1
  if wide and q==0:side=-1
  ty=b-34 if q!=last else b-26
  dx=side*20
  d.line((a,b-8,a,ty-8,a+dx*.75,ty-8),shell,2)
  label(d,a+dx,ty,title,25 if wide else 27,shell,'rs' if side<0 else 'ls',True)
 if wide:
  if n==1:
   label(d,82,434,'BLUE FOOT    /    BLOUNT COUNTY, TN',23,gold)
   label(d,76,562,'The Long Rise',112,serif=True)
   label(d,82,639,'A 14.84-mile greenway proposal',40,serif=True)
   label(d,82,719,'MARYVILLE    TO    TOWNSEND     /     CONCEPT SIMULATION',21)
  else:
   label(d,78,376,'20+039    /    THE LIMIT OF THE SPAN',23,gold)
   label(d,76,464,'Even when the bridge holds,',57,serif=True)
   label(d,76,536,'both approaches flood.',57,serif=True)
   label(d,80,608,'SCENARIO ONLY    /    SURVEY AND HYDRAULICS PENDING',21,gold)
   label(d,80,707,'TPO   ·   USGS 3DEP   ·   NAIP   ·   TDOT   ·   CENSUS   ·   MAPZEN',18)
   label(d,80,739,'USA STRUCTURES   /   ORNL + FEMA GRO   /   ADAPTED UNDER CC BY 4.0',18)
 else:
  for r,col in [(17,dark),(13,shell),(8,'#e76b25')]:circle(d,pos,r,col)
  label(d,64,72,'THE LONG RISE   /   '+str(list(chapters).index(n)+1).zfill(2),20,gold)
  label(d,61,133,chapters[n],49,serif=True)
  label(d,W-64,85,f'{mile(s):05.2f} mi',37,shell,'rs')
  label(d,W-64,122,'OF 14.84 MI',19,gold,'rs')
  r=W-66;l=r-round(500*zoom)
  d.line((l,148,l,156,r,156,r,148),shell,2)
  label(d,(l+r)/2,184,'500 m',18,shell,'ms')
  # Elevations of the playback surface, including the modified crossing.
  k=round(s);label(d,66,681,f'{k//1000}+{k%1000:03d}     {np.interp(s,u,points[:,1]):.1f} m NAVD88',22)
  label(d,W-64,681,'NORTH UP    /    MODEL PROFILE',18,gold,'rs')
  def profile(s):return (66+s/last*(W-132),760-(np.interp(s,u,points[:,1])-266)*1.12)
  if not hasattr(atlas,'curve'):atlas.curve=[profile(q) for q in u[::12]]
  d.line(atlas.curve,'#73a194',width=3)
  d.line(atlas.curve[:int(s/24)+1]+[profile(s)],shell,width=3)
  circle(d,profile(s),8,gold)
 return im
captions={
 2:('Maryville','0+000    /    WEST END'),
 4:('Along US 321','5+400    /    EASTBOUND'),
 6:('The line crosses a building footprint','9+670    /    FIELD CHECK REQUIRED'),
 8:('Walland','15+871    /    THE VALLEY CLOSES'),
 10:('Little River','19+814    /    APPROACH TO C.2'),
 11:('The west approach','19+840    /    REVISED CROSSING BEGINS'),
 12:('A longer, gentler climb','C.2 ONLY    /    4.09% MAX ON THE CHAIR LINE'),
 16:('The east approach','20+225    /    BACK TO THE REGIONAL LINE'),
 18:('Townsend','14.84 MI    /    EAST END'),
 19:('After evacuation','20+039    /    EXTREME FLOOD SCENARIO'),
 20:('Three metres above base flood','CREST SCENARIO    /    50% LOSS REDUCTION ASSUMED'),
 21:('The log catches','EAST SEAT    /    DEBRIS JAM'),
 22:('Water cuts off the span','285 M OF THE ROUTE UNDER WATER'),
 23:('Scour undermines the east seat','CUTAWAY    /    DASHES MARK THE ORIGINAL BED'),
 24:('After the drop','EAST SEAT LOST    /    WATER RECEDING'),
 25:('What if the log passes?','REPLAY    /    SAME FLOOD AND PROTECTION')}
lut=[]
for a in ([2,39,108,203,255],[5,45,111,200,251],[10,51,110,188,239]):
 lut.extend(np.interp(range(256),[0,48,108,192,255],a).astype(int).tolist())
def frame(row,f,preview=False):
 n,scene,d,a,b,mode=row
 num=d*fps
 if scene=='map':im=atlas(n,f,num,a+(b-a)*f/(num-1))
 else:
  filename=f'{n:02d}-{f:03d}.jpg'
  p=Path('frames',filename)
  if preview and not p.exists():p=Path('view',filename)
  im=Image.open(p).convert('RGB').point(lut).resize((W,H),Image.Resampling.LANCZOS)
  im.paste(black,(0,0),upper if n in (6,23) else art if n in captions else quiet)
  if n in captions:
   headline,tag=captions[n]
   if n==25 and f>=48:headline,tag='The span holds','FLOODED AT CREST    /    STILL CLOSED'
   ink=Image.new('RGBA',(W,209))
   pen=ImageDraw.Draw(ink)
   label(pen,67,99,headline,48,serif=True)
   label(pen,70,148,tag,24,gold)
   opacity=min(1,(f+1)/7,(num-f)/6)
   im.paste(ink,(0,0 if n in (6,23) else H-209),ink.getchannel('A').point(lambda v:v*opacity))
 if n==1 and f<12:im=Image.blend(black,im,f/12)
 if n==26 and f>num-20:im=Image.blend(black,im,(num-f-1)/19)
 return im
if __name__=='__main__':
 if 'proof' in sys.argv:
  for row in shots:
   n=row[0]
   for i,f in enumerate((0,row[2]*fps//2,row[2]*fps-1)):
    try:frame(row,f,True).save(f'view/c{n:02d}{i}.jpg',quality=92)
    except FileNotFoundError as e:print(e)
 else:
  out=sys.argv[1]
  cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-s',f'{W}x{H}','-pix_fmt','rgb24','-r',str(fps),'-i','-','-i','sound.wav','-c:v','libx264','-threads','4','-filter_threads','2','-crf','16','-preset','fast','-vf','scale=out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',out]
  with subprocess.Popen(cmd,stdin=subprocess.PIPE) as ff:
   for row in shots:
    print(row[0],time.strftime('%H-%M-%S'),flush=True)
    if row[1]!='map':
     waitfor=Path('frames',f'{row[0]:02d}-{row[2]*fps-1:03d}.jpg')
     for _ in range(300):
      if waitfor.exists():break
      time.sleep(1)
    for f in range(row[2]*fps):ff.stdin.write(frame(row,f).tobytes())
   ff.stdin.close()
   if ff.wait():raise RuntimeError('encode failed')
