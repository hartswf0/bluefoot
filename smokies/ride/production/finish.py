from pathlib import Path
Path("encode").mkdir(exist_ok=True)
import subprocess as sp,time,sys
ff=['ffmpeg','-loglevel','error','-threads','2','-filter_threads','2','-y']
edits=[0,4.5,7,13,18,25,33,39,46,52]
grade="format=gbrp,curves=master='0/.012 .2/.175 .43/.45 .71/.764 1/.99',colorbalance=rs=-.023:gs=.008:bs=.023:rh=.034:gh=.012:bh=-.012,format=yuv444p,eq=saturation=1.085,vignette=PI/5.8"
def text(label,font,sz,x,y,t0,t1,tint='fff9e8'):
 alpha=f"max(0,min(1,min((t-{t0})/.69,({t1}-t)/.58)))"
 return f",drawtext=fontfile=fonts/{font}_400Regular.ttf:text='{label}':fontsize={sz}:fontcolor=0x{tint}:x={x}:y={y}:shadowx=1:shadowy=2:shadowcolor=black@0.6:alpha='{alpha}'"
mono='dm-mono/DMMono';body='fraunces/Fraunces'
def style(a):
 v=grade
 if a==0:
  v+=text("Walland Gap",body,40,46,362,.26,4.45)+text("TENNESSEE    /    US 321",mono,16,48,422,.55,4.45,'ffdf99')+',fade=in:st=0:d=.35'.replace('=.35','=0.35')
 if a==46:
  v+=",drawbox=x=0:y=0:w=iw:h=ih:color=0x061815@0.32:t=fill"
  v+=text('The Narrow Reach',body,71,'(w-tw)/2',181,.41,5.87)
  v+=text('MARYVILLE TO TOWNSEND    /    GREENWAY CONCEPT',mono,16,'(w-tw)/2',281,.8,5.8,'ffe7b9')+',fade=out:st=5.25:d=0.75'
 return v+',format=yuv420p'
for k in [642,667,338,827,45]:
 if Path('frames/%04d.jpg'%k).exists():
  sp.run(ff+['-i','frames/%04d.jpg'%k,'-vf',grade,'-frames:v','1','-q:v','2',f'encode/cover{k}.jpg'],check=True)
if 'test' in sys.argv:quit()
todo=list(enumerate(zip(edits,edits[1:])))
while todo:
 for i,(a,b) in list(todo):
  n=int(a*24);N=int(b*24)
  dest=Path('encode/%02d.mp4'%i)
  if not dest.exists():
   if any(not Path('frames/%04d.jpg'%k).exists() for k in range(n,N)):continue
   time.sleep(.3)
   sp.run(ff+['-framerate','24','-start_number',str(n),'-i','frames/%04d.jpg','-frames:v',str(N-n),'-vf',style(a),'-c:v','libx264','-threads','3','-preset','fast','-crf','20','-maxrate','9300k','-bufsize','18M','-g','72','-video_track_timescale','24000','encode/temp.mp4'],check=True)
   Path('encode/temp.mp4').rename(dest)
  print(i,dest.stat().st_size,flush=True)
  todo.remove((i,(a,b)))
 if todo:time.sleep(3)
Path('encode/list.txt').write_text(''.join("file '%02d.mp4'\n"%i for i in range(len(edits)-1)))
sp.run(ff+['-f','concat','-i','encode/list.txt','-i','narrow.wav','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','faststart','-metadata','title=The Narrow Reach | Walland Gap','The-Narrow-Reach.mp4'],check=True)
sp.run(ff+['-i','The-Narrow-Reach.mp4','-vf','scale=800:394:flags=lanczos','-c:v','libx264','-threads','5','-preset','fast','-b:v','1080k','-maxrate','1450k','-bufsize','1800k','-g','120','-c:a','aac','-b:a','96k','-movflags','faststart','encode/narrow.mp4'],check=True)
