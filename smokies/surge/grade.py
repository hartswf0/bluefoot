"""Encode the mobile trailer and master from chronological 20 fps captures."""
from pathlib import Path
import subprocess as sp,time,sys
fonts=Path('../ride/production/fonts')
ff=['ffmpeg','-v','error','-threads','3','-filter_threads','3','-y']
mono=fonts/'dm-mono/DMMono_400Regular.ttf';serif=fonts/'fraunces/Fraunces_400Regular.ttf'
cuts=[
 ('LITTLE RIVER    /    TENNESSEE','The High Water Line',0,4),
 ('A    /    LOW CROSSING','Leave the hollow open',4,7.5),
 ('B    /    OPEN TRESTLE','Lift the path on piles',7.5,11),
 ('C    /    CLEAR SPAN','Move the supports back',11,15),
 ('STRESS TEST    /    HYPOTHETICAL','3 m above the FEMA reference',15,18.5),
 ('B    /    DEBRIS','The timber catches',18.5,23.5),
 ('ORIGINAL    /    WATER HIDDEN','Fill washes out',23.5,26.5),
 ('A    /    WATER HIDDEN','The approach breaks',26.5,29.5),
 ('B    /    WATER HIDDEN','Two bays drop',29.5,32.5),
 ('C    /    WATER HIDDEN','The east seat gives way',32.5,35.5),
 ('C    /    RECESSION','The crossing is cut',35.5,38.5),
 ('WALLAND GAP    /    BR10','20+039',38.5,44.5)]
def txt(msg,font,sz,x,y,t0,t1,tint):
 alpha=f"max(0,min(1,min((t-{t0})/.35,({t1}-t)/.25)))"
 return f",drawtext=fontfile={font}:text='{msg}':fontsize={sz}:fontcolor=0x{tint}:x={x}:y={y}:shadowx=1:shadowy=2:shadowcolor=black@0.72:alpha='{alpha}':enable='between(t,{t0},{t1})'"
style="format=gbrp,curves=master='0/.01 .23/.19 .58/.61 .86/.89 1/.98',colorbalance=rs=-.021:gs=.008:bs=.018:rh=.044:gh=.01:bh=-.02,format=yuv444p,eq=saturation=1.13,vignette=PI/5.2,drawbox=x=0:y=0:w=iw:h=ih:color=0x051b18@0.42:t=fill:enable='gte(t,38.5)'"
for i,(l,title,a,b) in enumerate(cuts):
 if i==11:
  style+=txt(l,mono,14,'(w-tw)/2',118,39,44,'ffd17a')+txt(title,serif,68,'(w-tw)/2',161,39.26,44,'fff4db')+txt('Concept failures   /   No site forecast',mono,15,'(w-tw)/2',271,39.77,43.8,'fff4db')
 else:
  style+=txt(l,mono,15,35,326,a+.04,b,'ffd88a')+txt(title,serif,34 if i==0 else 28,33,356,a+.14,b,'fff9ed')
style+=",fade=in:st=0:d=0.4,fade=out:st=43.65:d=0.85,format=yuv420p"
if 'sample' in sys.argv:
 for i in [28,135,315,404]:
  sp.run(ff+['-i','rushes/%04d.jpg'%i,'-vf','setpts=PTS+'+str(i/20)+'/TB,'+style,'-frames:v','1','-q:v','2',f'd{i}.jpg'],check=True)
 quit()
if any(not Path('rushes/%04d.jpg'%k).exists() for k in range(890)):raise SystemExit('Capture all 890 frames first')
time.sleep(1)
sp.run(ff+['-framerate','20','-i','rushes/%04d.jpg','-i','surge.wav','-vf',style,'-c:v','libx264','-crf','19','-preset','fast','-threads','5','-c:a','aac','-b:a','192k','-af','alimiter=limit=0.94:level=false','-movflags','faststart','The-High-Water-Line.mp4'],check=True)
sp.run(ff+['-i','The-High-Water-Line.mp4','-c:v','libx264','-b:v','1210k','-maxrate','1450k','-bufsize','1800k','-threads','5','-preset','fast','-c:a','aac','-b:a','112k','-movflags','faststart','websurge.mp4'],check=True)
