"""Offline capture. Start the repository server at port 8000 first."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import time,sys
Path('frames').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1024,height=504),has_touch=True,is_mobile=True)
 p.add_init_script('window.studio=true')
 p.goto('http://localhost:8000/smokies/gap.html')
 p.wait_for_function('window.ready',timeout=120000)
 E=p.evaluate
 t=time.time()
 import base64
 from pathlib import Path
 lo,hi=map(int,sys.argv[1:3]) if len(sys.argv)>2 else (0,52)
 E('''()=>{
  window.recordFrame=(i)=>{
   let v=i/24
   while(pop.time+.1<v+.000001)pop.tick()
   let dt=v-pop.time
   let save=[]
   for(let a of pop.all)if(Math.abs(a.s-me.s)<330){save.push([a,a.s,a.dist,a.side]);a.s+=a.v*dt*a.dir;a.dist+=a.v*dt;if(a.pass)a.side=cl(a.side+(a.pass.back?-1:1)*dt/1.27)}
   pop.time+=dt;draw();pop.time-=dt;
   for(let [a,s,d,u] of save){a.s=s;a.dist=d;a.side=u}
   return $('stage').toDataURL('image/jpeg',.963).split(',')[1]
  }
 }''')
 for i in range(lo*24,hi*24):
  f=Path('frames/%04d.jpg'%i)
  if f.exists():continue
  data=E('v=>recordFrame(v)',i)
  f.write_bytes(base64.b64decode(data))
  if i%24==0:print('Captured',i,round(time.time()-t,2),flush=True)
 b.close()
