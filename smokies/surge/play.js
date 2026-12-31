const query=new URLSearchParams(location.search)
let key=schemes[query.get('path')]?query.get('path'):'B',time=0,running=false,riding=query.has('ride'),enabled=false,wood=true,extra=3,angle=0,tilt=0,view=query.has('ride')?'rider':'film',speed=1,hideWater=false
let sim,updateWater,biker,cyclist,mixSound,dirty=true,savedShadow='',lastClock=0
const duration=()=>riding?42:54
function resetModel(){
 sim=historyFor(key,extra,wood)
 for(let k in worlds)worlds[k].group.visible=k===key
 savedShadow='';dirty=true
}
function atTime(){
 let q=sim(riding?0:time)
 q.riding=riding;q.time=time;q.offset=offsets[key]?.[94]||0
 q.enabled=enabled;q.running=running
 q.revealEnd=isFinite(q.breakAt)?max(37.6,q.breakAt+2.2):37.6
 q.cut=!riding&&(hideWater||view==='film'&&time>=25&&time<q.revealEnd)
 return q
}
function shot(q){
 let f=lines[key],t=q.time,s=riding?mix(lo,hi,time/42):BR-29+5.12*t,focus=schemes[key].weak
 let eye,target,lens=51,show=false
 function at(d,x,y){let p=f(d,x);p.y=y;return p}
 let level=q.level,deck=q.deck
 if(view==='above'){
  let p=riding?s:BR
  eye=f(p-4,17,53);target=f(p,0,0);lens=61;show=riding
 }else if(riding){
  eye=view==='follow'?f(s-5,-.53,1.63):f(s,-.56,1.53);target=f(s+9,-.42,1.24);lens=view==='follow'?51:65;show=view==='follow'
 }else if(view==='bank'){
  eye=at(focus-11,20,max(level+3.4,deck+2.3));target=at(focus,0,max(deck-1.2,level-.15))
 }else if(t<6){
  show=true;eye=f(s-6.65+.27*t,.18,1.09+.13*t);target=f(s+6,-.57,1.26);lens=48
 }else if(t<14){
  let u=ease(t,5,15)
  eye=at(BR-23+u*13,37-u*14,305-u*11);target=at(BR,1,290.7);lens=49
 }else if(t<19){
  eye=at(BR-8+(t-14)*1.2,10,level+1.17);target=at(BR+3,0,max(level+.26,291.5));lens=52
 }else if(t<25){
  let u=(t-19)/6
  eye=at(BR+7-u*4,12-2*u,level+2.8-u*.98);target=at(BR+max(0,21-t)*2,1,level+.25);lens=46
 }else if(t<q.revealEnd){
  let u=cl((t-25)/12.6)
  eye=at(focus+8-u*15,12.6+3*sin(u*PI),deck+2.2-u*1.1);target=at(focus,0,deck-(key==='B'||key==='C'?2.6:1.18));lens=46
 }else if(t<45){
  let u=ease(t,37,46)
  eye=at(focus-12+9*u,16-u*5,max(deck+.6,level+1.85));target=at(focus,0,max(deck-1,level+.14));lens=47
 }else{
  let u=ease(t,45,55)
  eye=f(focus-6-14*u,10+27*u,4+34*u);target=f(focus,0,-.74);lens=50
 }
 if(show){
  const p=f(s,-.6,.012),d=f(s+.5,-.6).sub(f(s-.5,-.6)),r=cl(s-lo,0,hi-lo-.001),j=floor(r)
  biker(p.x,p.y,p.z,atan2(d.x,d.z),d.y/Math.hypot(d.x,d.z),mix(f.lengths[j],f.lengths[j+1],r-j),t)
 }
 cyclist.visible=show
 cam.position.copy(eye);cam.lookAt(target);cam.rotation.reorder('YXZ');cam.rotation.y+=angle;cam.rotation.x=cl(cam.rotation.x+tilt,-1.56,1.56)
 cam.fov=cam.aspect<1?min(88,lens*1.42):lens;cam.updateProjectionMatrix()
 sky.position.copy(eye);return s
}
function draw(){
 let q=atTime(),s=shot(q),k=q.rain*(q.cut?.48:1)
 erosion(key,q.depth);worlds[key].update(q)
 leafUniform.value=q.time*(1+q.surge)
 let lights=sky.material.uniforms
 lights.edge.value.set(0xffe0a3).lerp(C(0x8f9a96),k);lights.zen.value.set(0x497188).lerp(C(0x26383f),k)
 sun.color.set(0xffd198).lerp(C(0xc6ddff),k);sun.intensity=3.15-2.43*k;ambient.intensity=1.68-.39*k
 scene.fog.color.copy(lights.edge.value);scene.fog.density=.006+k*.009
 roadTraffic(q.time);if(!riding&&q.time>=14)for(let item of roadTraffic.group.children)if(item.isGroup||item.name==='Rotating axles')item.visible=false
 const lightOrigin=lines[key](riding?s:BR)
 let shkey=key+':'+(riding?floor(s/29):floor(q.depth*2)+':'+floor(cl(q.fracture,0,2)*3))
 if(shkey!==savedShadow){
  sun.target.position.copy(lightOrigin);sun.position.copy(lightOrigin).addScaledVector(sunvec,140)
  renderer.shadowMap.needsUpdate=true;savedShadow=shkey
 }
 updateWater({...q,mirror:!window.quick})
 renderer.render(scene,cam)
 if(mixSound)mixSound(q)
 if(typeof hud==='function')hud(q,s)
 dirty=false
}
function size(){
 renderer.setPixelRatio(window.studio?1:min(1.42,devicePixelRatio,1200/max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;dirty=true
}
async function start(){
 const read=async url=>{let r=await fetch(url);if(!r.ok)throw Error('Missing '+url);return r.json()}
 ;[D,offsets,patch]=await Promise.all([read('ride/gap.json'),read('surge/study.json'),read('surge/br10.json'),window.leafatlas.decode()])
 D.local=patch;[near,patch]=await Promise.all([dem('near'),dem('local')])
 ground=patch;size();makeSky();sunvec.set(.65,.56,-.52).normalize()
 for(let k in schemes){lines[k]=alignment(k);worlds[k]=buildWorks(k)}
 makeSite();garden()
 roadTraffic=addRoad(scene,D.road.map(([x,y,z])=>({x,y,z,lanes:2,mph:45})),{signs:[{i:497,type:'curveR',dir:1},{i:544,type:'shield',dir:-1}]})
 cyclist=new T.Group;scene.add(cyclist);biker=addBike(cyclist);updateWater=makeFlood()
 resetModel();draw();window.ready=true;$('loader').hidden=true
 if(!window.studio&&typeof controls==='function')controls()
}
start().catch(e=>{console.error(e.stack);$('status').textContent=e.message})
