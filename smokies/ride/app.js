'use strict'
let pop,me,running=false,speed=1,view='chase',film=false,angle=0,tilt=0,dirty=true,traffic,water,existing=false,stress=false
const first=GAP?19320:0,last=GAP?20100:23893.902,units=14.84065/23893.902
let locks=new Map(),pool=[],lastStation=0,clock=0,rem=0
const labels={bike:'Cyclist',chair:'Wheelchair',stroller:'Stroller',dog:'Dog walk'}
const sections=GAP?[[19320,'Walland Gap'],[19435,'US 321'],[19606,'The crossing'],[19757.26,'Flood reference'],[19815.88,'BR09'],[19868,'The bank'],[19977,'River access'],[20038,'BR10']]:[[0,'Maryville'],...routeData.stops.map(s=>[s.station,s.name]),[9670,'Footprint overlap'],[18058,'Grade review'],[19606,'Little River deck'],[19840,'C.2 · West ramp'],[20008,'C.2 · Truss'],[20151,'C.2 · East ramp'],[20225,'C.2 · Tie-in'],[19757.26,'Flood reference']].sort((a,b)=>a[0]-b[0])
const query=new URLSearchParams(location.search)
const fmt=x=>(x*units).toFixed(2)+' mi'
const station=x=>floor(Math.round(x)/1000)+'+'+String(Math.round(x)%1000).padStart(3,'0')
function reset(s){
 pop=new Population();me=pop.me
 if(GAP){
  // Set up a local outing at the Gap, then step the same traffic model used on the full route.
  for(let a of pop.all)if(a.s>19000&&a.s<20400)a.s+=70000
  pop.all=pop.all.filter(a=>a.s<60000)
  for(let a of pop.all.slice(0,7))a.s+=19655
  pop.order()
 }
 if(!GAP)equip()
 pop.seek(s);rem=0;existing=stress=false
}
function makeActor(kind,i){
 let g=new T.Group;scene.add(g)
 const count=riderShadows.length,model=kind==='bike'?addBike(g,i%2):kind==='chair'?makeChair(g,i):kind==='dog'?makeDogwalk(g):makeStroller(g)
 const shade=addContact(g)
 return {kind,g,model,shade,count}
}
function displayActors(focus,now,hide){
 let seen=pop.all.filter(a=>abs(a.s-focus)<105&&a.s>=first&&a.s<=last&&!((hide||(!GAP&&traveler==="chair"))&&a===me)&&!existing)
 seen.sort((a,b)=>abs(a.s-focus)-abs(b.s-focus))
 seen=seen.slice(0,10)
 for(let [a,b] of locks)if(!seen.includes(a)||a.kind!==b.kind){
  b.g.visible=false;for(let q of b.shade)q.visible=false
  locks.delete(a);pool.push(b)
 }
 for(let a of seen){
  let actor=locks.get(a)
  if(!actor){
   let i=pool.findIndex(v=>v.kind===a.kind)
   actor=i<0?makeActor(a.kind,a.id):pool.splice(i,1)[0]
   locks.set(a,actor)
  }
  let {g,shade,model,count}=actor
  g.visible=true
  for(let q of shade)q.visible=abs(a.s-focus)<32
  const s=a.s,o=pop.offset(a),p=P(s,o,.011),b=P(s+.5*a.dir,o),l=P(s-.5*a.dir,o)
  let turn=a.pass&&a.side>0&&a.side<1?(a.pass.back?-1:1)*sin(a.side*PI)*.19:0
  let dir=atan2(b.x-l.x,b.z-l.z)+turn
  if(a.kind==='bike')model(p.x,p.y,p.z,dir,b.y-l.y,a.dist,now+a.phase)
  else{
   model.update(a.dist,now+a.phase)
   model.root.position.copy(p);model.root.rotation.set(-Math.atan(b.y-l.y),dir,0,'YXZ')
  }
  castRider(count,p,l,b,s)
 }
}
function pointView(){
 const s=me.s,o=pop.offset(me),span=cam.aspect<1?1.22:1
 if(!GAP&&traveler==="chair"){const seat=chairView(s);if(seat)return seat}
 let from=P(s-5.7*span,o*.71,1.63),to=P(s+5.8,o*.65,1.06),fov=53
 if(view==='eyes'){from=P(s,o,1.56);to=P(s+10,o*.64,1.16);fov=65}
 if(view==='sky'){from=P(s-18,10,28);to=P(s+7,0,0);fov=54}
 if(view==='front'){from=P(s+6.1*span,o*.67,1.42);to=P(s-1,o*.75,1.06);fov=48}
 if(view==='river'){const lift=1-sm(cl((s-19630)/66));from=P(s-11,20+3*lift,4.5+14*lift);to=P(s,0,-1.45);fov=46}
 // At the two low approaches the river camera is behind dense trees.
 if(GAP&&stress&&sectionIndex!==1){
  const rise=flood.bfe[sectionIndex].metres-P(s).y
  from=P(s-7.6,1.21,2.5);to=P(s+.1,0,rise*.5);fov=45
 }
 if(GAP&&view==='road'){let i=roadAt(s);from=A(i,-1.8,1.6);to=A(i+10,-1.8,1.3);fov=56}
 if(view!=='eyes'&&!GAP)from.y=max(from.y,sample(from.x,from.z).h+.65)
 return {s,from,to,fov}
}
function draw(){
 if(!GAP&&view==='flight'&&!air)ensureAir()
 if(!GAP&&mapDisplay()){hud({s:me.s});audioUpdate(me.s);return}
 if(!GAP&&view==='flight'&&air){air(me.s,angle,tilt);hud({s:me.s});audioUpdate(me.s);return}
 const now=Math.round((pop.time+((running&&!window.studio)?rem:0))*100000)/100000,q=film?cut(now):pointView(),{s,from,to,fov}=q
 if(GAP)gapDraw(q,now)
 else {streamLand(now,from);lightValley(s)}
 cam.position.copy(from);cam.fov=cam.aspect<1?min(86,fov*1.29):fov;cam.updateProjectionMatrix()
 cam.lookAt(to);cam.rotation.reorder('YXZ');cam.rotation.y+=angle;cam.rotation.x+=tilt;sky.position.copy(from)
 if(!lastShadow||from.distanceTo(lastShadow)>20){
  lastShadow=from.clone();sun.target.position.copy(from);sun.position.copy(from).addScaledVector(sunvec,136);renderer.shadowMap.needsUpdate=true
 }
 displayActors(s,now,!film&&view==='eyes')
 if(GAP)reflection(now,s,q.mode||view)
 renderer.render(scene,cam);audioUpdate(s);hud(q)
}
function hud(q){
 let s=q.s,i=sections.findLastIndex(e=>e[0]<=s+.01)
 $('place').value=Math.max(0,i)
 $('miles').textContent=film?timeText(pop.time):fmt(s)
 $('progress').max=film?filmLength:last;$('progress').min=film?0:first;$('progress').value=film?pop.time:s
 $('end').textContent=film?timeText(filmLength):fmt(last)
 $('go').textContent=running?'Pause':(film?pop.time>=filmLength-.001:s>=last)?'Replay':film?'Play':'Ride'
 $('speed').textContent=speed+'×'
 $('camera').value=film?'film':view
 $('badge').textContent=film?q.name:stress?(sectionIndex===1?'Raised deck':'Low approach'):existing?'Deck hidden':({pass:'Passing left',merge:'Returning right',yield:'Yielding'})[me.mode]||Math.round(me.v*2.23694)+' mph'
 $('track').textContent=station(s)+' · '+P(s).y.toFixed(1)+' m · CONCEPT'
 $('stats').textContent=GAP?(stress?'BFE · '+flood.bfe[sectionIndex].feet+' FT NAVD88':'Zone AE · study only'):me===pop.me&&s>=last?'Townsend · Arrived':pop.counts.passes+' passed · '+pop.counts.yields+' yields'
 if(!GAP)alongRoute(s)
 $('filmTitle').textContent=q.title||''
}
function timeText(t){return floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')}
let cueTimer
function cue(t){$('cue').textContent=t;$('cue').classList.add('show');clearTimeout(cueTimer);cueTimer=setTimeout(()=>$('cue').classList.remove('show'),3000)}
function moveTo(s){
 film=false;running=false;existing=stress=false;angle=tilt=0
 pop.seek(cl(s,first,last));rem=0;lastShadow=null;dirty=true
 if(view==='river'&&(s<19600||s>19920))view='chase'
}
function toggle(){
 if(!running&&film&&pop.time>=filmLength-.001)startFilm()
 else if(!running&&!film&&me.s>=last){reset(first);running=true}
 else running=!running
 if(running){stress=existing=false;if(GAP)lastShadow=null}
 clock=performance.now();dirty=true
}
function adjustSize(){
 let w=innerWidth,h=innerHeight
 renderer.setPixelRatio(window.studio?1:min(devicePixelRatio,1.55,(GAP?1080:1180)/max(w,h)));renderer.setSize(w,h,false)
 cam.aspect=w/h;dirty=true
}
function advance(delta){
 // Fixed 1/10 s decisions. Interpolate positions for the display in tick().
 rem+=delta
 while(rem>=.0999999){pop.tick(.1);rem-=.1}
}
function tick(ms){
 if(running){
  let dt=cl((ms-clock)*.001,0,.35)*speed
  advance(dt)
  if((film&&pop.time>=filmLength-.001)||(!film&&me.s>=last)){
   running=false;document.body.classList.remove('clean')
   if(!film){me.s=last;cue(GAP?'End of the Gap study':'Townsend · End of the proposal')}
  }
  dirty=true
 }
 clock=ms
 if(dirty){
  dirty=false
  let tmp=[]
  if(running)for(let a of pop.all){
   if(abs(a.s-me.s)>350)continue
   tmp.push([a,a.s,a.dist,a.side]);a.s+=a.v*rem*a.dir;a.dist+=a.v*rem
   if(a.pass)a.side=cl(a.side+(a.pass.back?-1:1)*rem/1.27)
  }
  draw()
  for(let [a,s,d,u] of tmp){a.s=s;a.dist=d;a.side=u}
 }
 requestAnimationFrame(tick)
}
let ac,sfx,noise,pan
function sound(){
 if(!ac){
  ac=new AudioContext();let b=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),v=b.getChannelData(0)
  for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
  sfx=[340,2200,90].map(f=>{let src=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain();src.buffer=b;src.loop=true;lp.frequency.value=f;g.gain.value=0;src.connect(lp).connect(g).connect(ac.destination);src.start();return g})
 }
 noise=!noise
 if(noise){ac.resume();if(!running&&!stress&&!existing)toggle()}else ac.suspend()
 $('sound').classList.toggle('on',noise);$('sound').setAttribute('aria-label',noise?'Sound on':'Sound off')
 $('waves').setAttribute('d',noise?'M16 8Q21 12 16 16 M19 5Q26 12 19 19':'m16 9 6 6m-6 0 6-6');dirty=true
}
let prior=''
function audioUpdate(s){
 if(!noise)return
 let t=ac.currentTime,river=GAP?cl(1-abs(19770-s)/330):cl(1-abs(19800-s)/1800)
 let auto=GAP?min(1,8/min(...traffic.positions().map(p=>p.distanceTo(cam.position)))):0
 let vol=[.06+.21*river,.007*me.v*(.82+.18*cos(s*3)),.09+auto*.63]
 sfx.forEach((g,i)=>g.gain.setTargetAtTime(running?vol[i]:0,t,.09))
 if(running&&prior!=='pass'&&me.mode==='pass'){
  for(let f of [1430,1441,3290]){
   let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.026,t);g.gain.exponentialRampToValueAtTime(.0001,t+.77);o.connect(g).connect(ac.destination);o.start();o.stop(t+.8)
  }
 }
 prior=me.mode
}
function show(html){running=false;dirty=true;$('content').innerHTML=html;$('panel').showModal();$('panel').scrollTop=0}
function find(){
 show('<h2>On the path</h2><p>Jump to a traveler or follow a cyclist just as they pass or slow down.</p>'+Object.keys(labels).map(k=>'<button data-kind="'+k+'">'+labels[k]+'</button>').join('')+'<button data-meet="pass">See a pass</button><button data-meet="yield">See a yield</button><h3>Your pace</h3><p>Choose a cruising speed. Your rider still slows for people and waits for a clear gap.</p>'+[4.3,6,7.6].map((s,i)=>'<button data-v="'+s+'" class="'+(me.speed===s?'on':'')+'">'+['Easy','Tour','Fast'][i]+'</button>').join('')+'<p><a href="gap.html">Watch the Walland Gap film ↗</a></p><p><a href="clear-span.html">Wheelchair ride on C.2 at 20+039 ↗</a></p><p><a href="20039.html?path=B&amp;ride=1">Ride the three BR10 crossings ↗</a></p>')
 if(me.kind==='chair'){$('content').querySelector('h3').nextElementSibling.textContent='Assisted chair · 1.48 m/s cruise, up to 2.46 m/s passing. Choose a pass or yield to switch to a cyclist.'}
 for(let el of document.querySelectorAll('[data-kind]'))el.onclick=()=>{
  let a=pop.all.filter(a=>a!==me&&a.kind===el.dataset.kind&&a.s>20&&a.s<last-12)
   .sort((a,b)=>((a.s-me.s-25+last)%last)-((b.s-me.s-25+last)%last))[0]
  if(a){$('panel').close();moveTo(a.s-(a.dir===1?14:22));view='chase';toggle();cue(labels[a.kind]+(a.dir===1?' ahead':' approaching'))}
 }
 for(let el of document.querySelectorAll('[data-meet]'))el.onclick=()=>{
  // Join a real decision at its onset, with the surrounding world intact.
  const mode=el.dataset.meet
  let rider,old=new Set(pop.all.filter(a=>a.mode===mode))
  for(let tick=0;tick<900&&!rider;tick++){
   pop.tick()
   rider=pop.all.find(a=>a.dir===1&&a.kind==='bike'&&a.s>12&&a.s<last-100&&a.mode===mode&&!old.has(a))
   for(let a of old)if(a.mode!==mode)old.delete(a)
  }
  $('panel').close();dirty=true;rem=0
  if(!rider){cue('No encounter nearby. Try again.');return}
  me=pop.me=rider;if(!GAP){traveler='bike';equip()}
  pop.counts={passes:0,yields:mode==='yield'?1:0}
  angle=tilt=0;view='chase';lastShadow=null;speed=1
  toggle();cue(mode==='pass'?'Clear ahead · passing left':'Slowing for traffic')
 }
 for(let el of document.querySelectorAll('[data-v]'))if(me.kind==='chair')el.hidden=true;else el.onclick=()=>{me.speed=+el.dataset.v;$('panel').close();if(!running)toggle()}
}
function controls(){
 const stage=$('stage')
 sections.forEach(([s,n],i)=>$('place').add(new Option(n,i)))
 $('place').onchange=e=>{moveTo(sections[+e.target.value][0]);cue('Ride from '+sections[+e.target.value][1])}
 $('progress').oninput=e=>{let s=+e.target.value;if(film){running=false;seekFilm(s);dirty=true}else moveTo(s)}
 $('go').onclick=toggle;$('sound').onclick=sound
 $('speed').onclick=()=>{speed=({1:2,2:4,4:8,8:16,16:32,32:1})[speed];dirty=true}
 $('camera').onchange=e=>{
  if(e.target.value==='film'){startFilm();return}
  if(['flight','map'].includes(view)&&!['map','flight'].includes(e.target.value)&&speed>4)speed=1
  view=e.target.value;film=false;lastShadow=null;existing=stress=false;tilt=angle=0;dirty=true
  if(view==='river'&&(me.s<19620||me.s>19925))moveTo(19725)
 }
 if(!GAP)$('traveler').onclick=changeMode
 if(!GAP)$('info').onclick=()=>show('<h2>The Shared Path</h2><p>Ride the 14.84-mile Maryville to Townsend proposal. Switch between bicycle and wheelchair at any point. The grade beside the location follows the seated line in one-metre station intervals. Only the 385 m C.2 study targets grades under 5%. The full ride assumes automatic propulsion and does not establish accessible passage. Drag the view to look around. Tap the scene to hide controls or double-tap to face forward. The speed button accelerates the whole world up to 32×. Choose Flyover for an aerial view with relief exaggerated 1.65×. The exaggeration only affects the aerial picture. Leaving a fast map or flight restores normal speed. Find lets you choose who to meet and how fast to ride.</p><p>The '+pop.all.length+' travelers follow simulated rules. The rider waits for oncoming traffic to clear, passes on the left and rejoins the right. The population is illustrative. Road crossings and grades are unresolved.</p><p>Orange outlines flag 12 structures close to the line. The route intersects a mapped building at 9+670. No detour or demolition is assumed. Choose Map in the camera menu. Tap the route or elevation profile to jump. Orange labels mark the overlap and a steep modeled descent near 18+058. It may reflect interpolation or survey differences. Confirm both in the field.</p><p>The regional proposal is smoothed for playback, with C.2 inserted from 19+840 to 20+225. USGS historical terrain is adapted at the route and extended outside the data. TDOT and Census linework locates the highway and waterways. Surroundings and structures are conceptual. No public access, accessibility, safety or construction feasibility is established.</p><p>USGS 3DEP, USDA NAIP, Mapzen terrain tiles, TDOT and Census. Adapted USA Structures footprints by ORNL and the FEMA Geospatial Response Office, CC BY 4.0. Roofs and facades are illustrative. <a href="https://github.com/hartswf0/bluefoot/blob/main/smokies/ride/production/buildings.md">Source and conflict register ↗</a></p><a href="gap.html">Study the Walland Gap constraint ↗</a> · <a href="terrain.html?station='+me.s.toFixed(1)+'">Inspect the original ground ↗</a>')
 $('extra').onclick=GAP?()=>review():find
 $('close').onclick=()=>$('panel').close()
 let look=null,dragged=false
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);look=[e.clientX,e.clientY,angle,tilt];dragged=false}
 stage.onpointermove=e=>{if(look){let x=e.clientX-look[0],y=e.clientY-look[1];if(Math.hypot(x,y)>5){dragged=true;angle=look[2]-x*.005;tilt=cl(look[3]+y*.004,-.77,.8);dirty=true}}}
 stage.onpointerup=()=>{if(look&&!dragged)document.body.classList.toggle('clean');look=null};stage.onpointercancel=()=>look=null
 stage.ondblclick=()=>{angle=tilt=0;document.body.classList.remove('clean');dirty=true}
 window.addEventListener('resize',adjustSize)
 document.onvisibilitychange=()=>{if(document.hidden&&running){running=false;dirty=true;audioUpdate(me.s)}}
 onkeydown=e=>{if($('panel').open)return;if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}if(e.code==='Escape'){document.body.classList.remove('clean');angle=tilt=0;dirty=true}}
}
async function main(){
 await Promise.all([dataLoad,window.leafatlas.decode(),get('variant').then(x=>variant=x)])
 adjustSize();makeSky()
 if(GAP)await setupGap()
 else {ground=await dem('dem');applyVariant(0,2);await Promise.all([linkSpan(),valleySky(),loadCover()]);landscape();await setupBuildings();startRoads();buildRoll();buildOverview()
  if(query.get('mode')==='chair'){traveler='chair';view='eyes'}
 }
 reset(cl(parseFloat(query.get('station'))||(GAP?19655:0),first,last))
 if((!GAP?['flight','map','front','sky','chase','eyes']:['front','sky','chase','eyes']).includes(query.get('view')))view=query.get('view')
 if(!GAP&&view==='flight')await ensureAir()
 controls()
 if(!GAP&&query.has('fromFilm')&&Number.isFinite(+query.get('fromFilm'))){
  const link=document.querySelector('.brand a')
  link.textContent='‹ BACK TO FILM';link.href='banks.html?t='+cl(+query.get('fromFilm'),0,147)
 }
 if(GAP&&!query.has('station'))startFilm(true);if(GAP&&query.has('site')){compare("level");review()}
 draw();$('loader').hidden=true;window.ready=true
 if(!GAP&&[1,2,4,8,16,32].includes(+query.get('speed')))speed=+query.get('speed')
 if(!GAP&&query.has('play')&&!window.studio)toggle()
 if(!window.studio)requestAnimationFrame(tick)
}
main().catch(e=>{console.error(e.stack);$('status').textContent=e.message})
