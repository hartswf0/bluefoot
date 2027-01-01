const query=new URLSearchParams(location.search)
let track,roll,sim,channel,banks,crossing,chair,water,audioFX
let storm=query.has('flood'),snag=query.get('jam')!=='off',time=cl(Number(query.get('t'))||0,0,54)
let running=false,enabled=false,dirty=true,last=0,shadowKey='',angle=0,tilt=0,rate=1
let seatView='eyes',floodView='film'
const pct=x=>(x*100).toFixed(2)+'%',stationLabel=s=>String(round(s)).replace(/(..)(...)/,'$1+$2')
function rebuild(){
 const side=$('protection').value,eff=Number($('strength').value)
 sim=makeScenario(track,channel,3,['west','both'].includes(side)?eff:0,['east','both'].includes(side)?eff:0,snag,P(BR))
 $('probes').replaceChildren(...sim.get(54).ends.map((e,i)=>{
  const row=document.createElement('tr'),loc=row.insertCell(),reading=row.insertCell()
  loc.textContent=stationLabel(sim.probes[i].s)+' · '+['West tie','West bearing','East bearing','East tie'][i]
  reading.textContent=pct(e.ratio)+(e.down?' · lost':'')
  return row
 }))
 $('strength').disabled=side==='none'
 $('snag').textContent=snag?'Jam on':'Jam off'
 $('snag').setAttribute('aria-pressed',snag)
 $('results').textContent='Selected case at crest • '+round(sim.get(30).flooded)+' m of the centerline submerged. '+(isFinite(sim.first)?'First support loss at '+sim.first.toFixed(2)+' s.':'No release threshold reached in 54 seconds.')
 shadowKey='';dirty=true
}
function camera(q){
 const f=track.at,t=time,view=storm?floodView:seatView,s=roll.s
 const frame=chair({p:f(s,-.45,.012),forward:f(s+.42,-.45).sub(f(s-.42,-.45)).normalize(),distance:roll.m,time:roll.t,speed:roll.v,mode:storm?'off':view})
 let eye,target,lens=49,focus=BR
 const z=(n,x,y)=>f(n,x).setY(y)
 const closeup=(n,u)=>{
  focus=n;q.cut=true
  eye=z(n+8-15*u,12+2*sin(PI*u),f(n).y+1.2-2*u)
  target=z(n,0,mix(bed(n),f(n).y,.45));lens=47
 }
 if(!storm){
  focus=s
  if(view==='eyes'){eye=frame.eye;target=frame.target;lens=78}
  if(view==='follow'){eye=f(s-3.8,.02,1.44);target=f(s+2.5,-.45,.90);lens=53}
  if(view==='above'){eye=f(s-11,8,10);target=f(s+3);lens=52}
 }else if(view==='west'||view==='east'||view==='toeW'||view==='toeE'){
  const n={west:20021,east:20057,toeW:19845,toeE:20217}[view]
  closeup(n,.22)
  if(view.startsWith('toe')){eye=f(n+(view==='toeW'?6:-6),7,4);lens=56}
 }else if(view==='river'){
  eye=z(20044,16,max(q.level+2.2,294));target=z(20057,1,max(q.level,295));focus=20057
 }else if(view==='above'){
  eye=f(BR-10,26,66);target=f(BR);lens=65
 }else if(t<6){
  let u=t/6
  eye=f(20006+22*u,24-9*u,9-10*u);target=f(20037,0,-1.8);lens=53
 }else if(t<12){
  closeup(20021,(t-6)/6)
 }else if(t<18){
  let u=(t-12)/6
  eye=z(20012+15*u,12,q.level+1.46);target=z(20036,1,q.level+1.47);lens=56
 }else if(t<25){
  let u=(t-18)/7,n=snag?20057:20039
  focus=n;eye=z(n-11+6*u,14-4*u,q.level+2.85-1.04*u);target=z(n+max(0,21-t)*2,1,q.level+.42);lens=46
 }else if(t<32){
  let u=(t-25)/7
  eye=z(20063-15*u,19+4*u,301+u*10);target=f(20042,1,-.76);lens=55
 }else if(t<42){
  closeup(20057,(t-32)/10)
 }else if(t<47){
  const n=sim.probes.find(p=>p.fail===sim.first&&isFinite(p.fail))?.s||20021
  closeup(n,.31+.35*(t-42)/5)
 }else{
  let u=ease(t,46,55)
  eye=f(20069-13*u,14+27*u,3+21*u);target=f(20047,0,-2);lens=53
 }
 cam.position.copy(eye);cam.lookAt(target);cam.rotation.reorder('YXZ')
 cam.rotation.y+=angle;cam.rotation.x=cl(cam.rotation.x+tilt,-1.52,1.52)
 cam.fov=cam.aspect>=1?lens:view==='eyes'?92:min(90,lens*1.49)
 cam.updateProjectionMatrix();sky.position.copy(eye)
 return focus
}
function draw(){
 const q=sim.get(storm?time:0)
 Object.assign(q,{cut:false,riding:!storm,time:storm?time:roll.t,offset:-8.2,wood:true,
   snagAt:snag&&storm?track.at(20057,1.6):null,mirror:storm&&!window.quick})
 const focus=camera(q),k=q.cut?.74:q.rain
 ridgeAt.value=focus; banks(q);crossing(q)
 const light=sky.material.uniforms
 light.edge.value.set(0xffe7c2).lerp(C(0x8f9a96),k);light.zen.value.set(0x35698d).lerp(C(0x26383f),k)
 sun.color.set(0xffd69d).lerp(C(0xc6ddff),k);sun.intensity=3.85-3.06*k;ambient.intensity=1.38-.19*k
 scene.fog.color.set(0xd4cbb5).lerp(C(0x899695),k);scene.fog.density=.0046+k*.007
 const id=storm?'film'+focus+':'+q.ends.map(a=>floor(a.drop*8)+floor(a.ratio*4)).join(','):floor(focus/36)
 if(id!==shadowKey){
  sun.target.position.copy(track.at(storm?focus:cl((id+.5)*36,west,east)));sun.position.copy(sun.target.position).addScaledVector(sunvec,140)
  renderer.shadowMap.needsUpdate=true;shadowKey=id
 }
 water(q);renderer.render(scene,cam)
 if(audioFX)audioFX({...q,riding:false,enabled,running})
 display(q,focus);dirty=false
}
const yPlot=y=>34-(y-291)*4.28
function display(q,focus){
 const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
 const pos=storm?time/54:(roll.s-west)/(east-west)
 if(storm){
  const losses=q.ends.map(a=>a.ratio)
  const failure=sim.probes.find(a=>a.fail===sim.first)
  let title=q.broken?(failure.s<BR?'West':'East')+(seats.includes(failure.s)?' bearing lost':' approach lost'):
   time>=48?'Supports held':q.flooded>0?'Route flooded':time<13?'Before the crest':'Water receding'
  text('line',title)
  text('tag',(q.cut?'CUTAWAY · WATER HIDDEN':'FLOOD')+'  /  '+stationLabel(focus)+'  /  +3 M SCENARIO')
  const note=q.broken?'First release '+sim.first.toFixed(2)+' s · Closed':time>=48?'Flooded earlier · Inspection required':q.flooded>0?round(q.flooded)+' m flooded · Closed':'Stage '+q.level.toFixed(2)+' m NAVD88'
  text('sub',q.cut?'Gold dashes show the original bed · '+(snag?'Jam on':'Jam off'):note+' · '+(snag?'East jam test':'Log passes'))
  const loss=i=>losses[i]>=1?'lost':min(99,round(losses[i]*100))+'%'
  text('position',time.toFixed(2)+' s  /  '+q.level.toFixed(2)+' m')
  text('stat','Loss  W '+loss(losses[0]>losses[1]?0:1)+'  E '+loss(losses[2]>losses[3]?2:3))
  $('water').setAttribute('d','M0 34 '+sim.stages.map((h,i)=>i+','+min(34,yPlot(q.level+h)).toFixed(1)).join(' ')+' 385 34Z')
  const where=(q.broken&&floodView==='film'?failure.s:focus)-west
  $('mark').setAttribute('d','M'+where+' 0v32')
  $('progress').setAttribute('d','M0 37 H'+385*pos)
  $('rail').setAttribute('d','M0 37H385')
  text('go',running?'Pause':time===54?'Replay':time===0?'Play':'Resume')
 }else{
  let s=roll.s,grade=track.slope(s)
  text('tag','C.2   /   20+039   /   LITTLE RIVER')
  text('line',s>=east?'East tie-in':s<20021?'The Long Rise':s<=20057?'The clear span':'Toward Townsend')
  text('sub',running?(roll.auto?'Assisted ride':'Manual ride')+' · '+roll.v.toFixed(1)+' m/s · '+round(track.length-roll.m)+' m left':'Wheelchair peak 4.09% · Deck maximum 4.37%')
  text('position',stationLabel(s)+'  /  '+round(roll.m)+' m')
  text('stat',(grade>0?'+':'')+pct(grade)+'  ·  '+track.at(s).y.toFixed(2)+' m')
  for(let key of ['water','rail','progress'])$(key).setAttribute('d','')
  $('mark').setAttribute('d','M'+(s-west)+' 0v38')
  text('go',s===east?'Replay':!roll.auto?'Auto':running?'Pause':roll.m?'Resume':'Ride')
 }
 const wideView=seatView==='follow'?'chase':seatView==='above'?'sky':'eyes'
 const filmAt=query.get('fromFilm')
 if(filmAt!==null&&Number.isFinite(+filmAt)){
  $('whole').href='banks.html?t='+cl(+filmAt,0,147)
  text('whole','‹ Film')
 }else $('whole').href='ride.html?mode=chair&view='+wideView+'&station='+roll.s.toFixed(2)
 $('scrub').value=pos
 $('scrub').setAttribute('aria-valuetext',storm?time.toFixed(2)+' seconds':round(roll.m)+' metres')
}
function resetView(){angle=tilt=0;dirty=true}
function mode(wet){
 storm=wet;running=false;last=0;roll.brake=roll.push=false
 document.body.classList.toggle('storm',storm)
 for(const b of ['ride','flood'])$(b).setAttribute('aria-pressed',storm===(b==='flood'))
 $('scrub').setAttribute('aria-label',storm?'Flood time':'Wheelchair distance')
 const views=storm?{film:'Film',river:'River',above:'Aerial',west:'West seat',east:'East seat',toeW:'West tie',toeE:'East tie'}:{eyes:'Seat',follow:'Follow',above:'Aerial'}
 $('view').replaceChildren(...Object.entries(views).map(([v,label])=>new Option(label,v)))
 $('view').value=wet?floodView:seatView
 resetView()
}
function resize(){
 renderer.setPixelRatio(window.studio?1:min(1.45,devicePixelRatio,1260/max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;dirty=true
}
function controls(){
 $('ride').onclick=()=>mode(false)
 $('flood').onclick=()=>{mode(true);time=0;running=true}
 $('go').onclick=()=>{
  if(storm&&time>=54)time=0
  if(!storm&&roll.s===east)roll.seek(west)
  running=(!storm&&!roll.auto)||!running;roll.auto=true
  dirty=true;last=0
 }
 $('view').onchange=e=>{if(storm)floodView=e.target.value;else seatView=e.target.value;resetView()}
 $('jump').onchange=e=>{roll.seek(+e.target.value);running=false;roll.auto=true;e.target.value='';resetView()}
 $('speed').onclick=()=>{rate=rate===1?4:rate===4?10:1;$('speed').textContent=rate+'×'}
 $('protection').onchange=$('strength').onchange=rebuild
 $('snag').onclick=()=>{snag=!snag;rebuild()}
 $('peak').onclick=()=>{time=29;mode(true)}
 $('end').onclick=()=>{time=54;mode(true)}
 $('scrub').oninput=e=>{
  running=false;dirty=true
  if(storm)time=54*Number(e.target.value)
  else{roll.seek(mix(west,east,Number(e.target.value)));roll.auto=true}
 }
 for(let action of ['push','brake']){
  const b=$(action)
  const hold=()=>{
   if(roll.s===east&&action==='push')roll.seek(west)
   if(!running)last=0
   rate=1;$('speed').textContent='1×';running=true;roll.auto=false;roll[action]=true
   b.setAttribute('aria-pressed',true)
  }
  const release=()=>{roll[action]=false;b.setAttribute('aria-pressed',false)}
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold()}
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=release
  b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold()}}
  b.onkeyup=b.onblur=release;b.oncontextmenu=e=>e.preventDefault()
 }
 let drag=null
 $('stage').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]}
 $('stage').onpointermove=e=>{if(drag){angle=drag[2]+.004*(e.clientX-drag[0]);tilt=cl(drag[3]+.004*(e.clientY-drag[1]),-.8,.8);dirty=true}}
 $('stage').onlostpointercapture=()=>{drag=null}
 $('stage').ondblclick=resetView
 $('sound').onclick=()=>{if(!audioFX)audioFX=makeSound();enabled=!enabled;$('sound').textContent=enabled?'Sound on':'Sound off';dirty=true}
 $('about').onclick=()=>{running=false;dirty=true;$('notes').showModal()}
 $('close').onclick=()=>$('notes').close()
 addEventListener('resize',resize)
 const pause=()=>{running=false;roll.push=roll.brake=false;dirty=true;last=0;if(audioFX)audioFX({enabled:false,running:false,time:0})}
 addEventListener('blur',pause)
 document.onvisibilitychange=()=>{if(document.hidden)pause()}
}
function tick(now){
 if(running&&last){
  const dt=cl((now-last)/1000,0,.18)
  if(storm){time=min(54,time+dt);if(time>=54)running=false}
  else{roll.advance(dt*rate);if(roll.s===east||!roll.auto&&!roll.push&&roll.v===0)running=false}
  dirty=true
 }
 last=now
 if(dirty)draw()
 requestAnimationFrame(tick)
}
async function start(){
 const read=async url=>{let r=await fetch(url);if(!r.ok)throw Error('Missing '+url);return r.json()}
 let rows
 ;[D,rows,patch]=await Promise.all([read('ride/gap.json'),read('span/plan.json'),read('surge/br10.json'),window.leafatlas.decode()])
 D.local=patch;[near,patch]=await Promise.all([dem('near'),dem('local')])
 resize();makeSky();await valleySky();sunvec.set(.46,.43,-.79).normalize();cam.near=.04
 track=makeTrack(rows);roll=new Roll(track)
 roll.seek(cl(Number(query.get('station'))||west,west,east))
 const hub=P(BR),dist=p=>Math.hypot(p[0]-hub.x,p[2]-hub.z)
 const a=D.flow.reduce((j,p,i)=>dist(p)<dist(D.flow[j])?i:j,0)
 channel=W(a+9).sub(W(a-9)).setY(0).normalize()
 banks=makeBanks(track);crossing=makeCrossing(track);chair=makeSeat();water=makeFlood()
 const path='M'+track.centers.map((p,i)=>i+','+yPlot(p.y).toFixed(2)).join(' ')
 $('deck').setAttribute('d',path);$('fill').setAttribute('d',path+' L385 38H0Z')
 if(['eyes','follow','above'].includes(query.get('view')))seatView=query.get('view')
 if(['film','river','above','west','east','toeW','toeE'].includes(query.get('view')))floodView=query.get('view')
 if(['0.2','0.35','0.5','0.7'].includes(query.get('effect')))$('strength').value=query.get('effect')
 rebuild();mode(storm);controls();running=query.has('play');draw()
 window.ready=true;$('loader').hidden=true
 if(!window.studio)requestAnimationFrame(tick)
}
start().catch(e=>{console.error(e.stack);$('status').textContent=e.message})
