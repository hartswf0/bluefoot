"""Capture film shots with Chromium and the public ride, in a clean output directory."""
import http.server,threading,functools,os,sys,time,base64,json
from shots import shots,fps
from pathlib import Path
from playwright.sync_api import sync_playwright
source=Path(__file__).resolve().parent
sceneName=sys.argv[1]
assert sceneName in ('road','flood','chair','air')
Path('view').mkdir(exist_ok=True)
Path('frames').mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(source.parents[3])))
threading.Thread(target=server.serve_forever,daemon=True).start()
os.environ.update(EGL_PLATFORM='surfaceless',LIBGL_ALWAYS_SOFTWARE='1',LP_NUM_THREADS=os.getenv("LPTHREAD","5"))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--disable-gpu-sandbox','--disable-dev-shm-usage'])
 w,h=(800,400) if 'test' in sys.argv else ((1600,800) if sceneName=='air' else (1280,640));p=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
 p.on('pageerror',lambda m:print('ERR',m.stack[:650],flush=True))
 p.on('console',lambda m:print(m.type,m.text[:280],flush=True) if m.type!='warning' else None)
 p.add_init_script("window.studio=true")
 p.set_default_timeout(160000)
 E=p.evaluate
 def load(route):
  t=time.time();p.goto('http://127.0.0.1:'+str(server.server_port)+'/smokies/'+route)
  p.wait_for_function("window.ready||document.getElementById('status').textContent!=='Preparing the terrain…'")
  print('init',route,time.time()-t, E("document.getElementById('status').textContent"),flush=True)
  assert E('window.ready')
 load('ride.html?view=flight' if sceneName=='air' else 'ride.html' if sceneName=='road' else 'clear-span.html')
 if sceneName=='road':
  Path('points.json').write_text(json.dumps(E("Array.from({length:11948},(_,i)=>P(Math.min(last,i*2)).toArray())")))
 E((source/('aerial.js' if sceneName=='air' else 'replay.js' if sceneName=='flood' else 'director.js')).read_text())
 for num,sceneName0,dur,t0,t1,kind in shots+[(27,"flood",1,41.02,41.02,"held"),(28,"flood",1,41.02,41.02,"pass")]:
  if sceneName0!=sceneName:continue
  if any(i.isnumeric() for i in sys.argv[2:]) and str(num) not in sys.argv[2:]:continue
  t=time.time()
  if sceneName=='flood':E("()=>{mode(true);snag="+('false' if kind=='pass' else 'true')+";rebuild()}")
  if sceneName=='road':E("()=>prepare('"+kind+"')")
  for i in ([0,dur*fps//2,dur*fps-1] if 'test' in sys.argv else range(dur*fps)):
   dest=Path('view' if 'test' in sys.argv else 'frames')/('%02d-%03d.jpg'%(num,i))
   if 'resume' in sys.argv and dest.exists() and sceneName!='road':continue
   x=i/(dur*fps)
   if num==25:x=min(.99999,x)
   if num>=27 and i:continue
   if num>=27:E("window.comparison=true")
   if sceneName=='flood':code='time='+str(t0+(t1-t0)*x)+';draw()'
   elif sceneName=='air':
    u=i/(dur*fps-1)
    code=f'flightTake({num},{t0+(t1-t0)*u},{u})'
   else:code='take('+str([kind,x,t0+(t1-t0)*x,dur*x])+')'
   data=E("()=>{"+code+";return $('stage').toDataURL('image/jpeg',.972).split(',')[1]}")
   dest.write_bytes(base64.b64decode(data))
   if i%20==0:print(num,i,round(time.time()-t,2),flush=True)
  print('done',num,round(time.time()-t,2),flush=True)
 b.close()
