from pathlib import Path
import time,sys
from playwright.sync_api import sync_playwright
Path('rushes').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':864,'height':432},has_touch=True,is_mobile=True)
 p.add_init_script('window.studio=true')
 p.goto('http://localhost:8000/smokies/20039.html')
 p.wait_for_function('window.ready',timeout=150000)
 E=p.evaluate
 t=time.time()
 import json,base64
 edits=json.load(open('edl.json'));n,parts=(map(int,sys.argv[1:3]) if len(sys.argv)==3 else (0,1));count=0
 for j,(k,begin,end,duration) in enumerate(edits):
  for i in range(int(duration*20)):
   number=count;count+=1
   if number%parts!=n:continue
   dst=Path('rushes/%04d.jpg'%number)
   if dst.exists():continue
   data=E('''([k,t])=>{if(key!==k){key=k;resetModel()}time=t;draw();return $('stage').toDataURL('image/jpeg',.95).split(',')[1]}''',[k,begin+(end-begin)*i/(duration*20)])
   dst.write_bytes(base64.b64decode(data))
   if (number//parts)%25==0:print(number,round(time.time()-t,2),flush=True)
 b.close()
