// Render two connected highway reaches from the regional TDOT rows.
// Signs, traffic and cross sections are sketches. The 3-lane transition
// stays on the regional material (the detailed road atlas has 2 or 4).
let busyRoads=[],rideEye=V()
function startRoads(){
 const roadPoint=(row,k)=>({x:row[0],y:row[1]-.085,z:row[2],lanes:D.lanes[k],mph:D.mph[k]})
 for(const [parts,signs] of [
  [[0,1,2],[[179,'shield'],[906,'townsend'],[2065,'shield'],[3000,'parkway']]],
  [[4],[[61,'shield'],[221,'curveL'],[347,'curveR'],[394,'shield',-1],[612,'townsend'],[784,'curveL']]],
  [[5],[[46,'shield']]]
 ]){
  const line=parts.flatMap((k,i)=>D.roads[k].slice(+!!i).map(row=>roadPoint(row,k)))
  const tick=addRoad(scene,line,{regional:true,eye:rideEye,signs:signs.map(([i,type,dir])=>({i,type,dir}))})
  const midpoints=line.filter((p,i)=>i%28===0).map(p=>V(p.x,p.y,p.z))
  busyRoads.push({tick,midpoints})
 }
}
function roadLife(t,p){
 rideEye.copy(p)
 for(const {tick,midpoints} of busyRoads){
  tick.group.visible=midpoints.some(v=>v.distanceToSquared(p)<320*320)
  if(tick.group.visible)tick(t)
 }
}
function lightValley(s){
 const gap=sm((s-15000)/3700),sk=sky.material.uniforms
 sk.edge.value.set(0xffecc8).lerp(C(0xffdfad),gap)
 sk.zen.value.set(0x4278a1).lerp(C(0x315978),gap)
 scene.fog.color.set(0xc3c8c2).lerp(C(0xd6c7a9),gap*.45);scene.fog.density=.00635
 sunvec.set(.54,.47,-.76).normalize()
 sun.color.set(0xffdbac)
 sun.intensity=3.51
 ambient.intensity=1.38
}

// The main ride follows traffic time. Integrate actual meterage along the
// displaced chair line for the hand rims, including the two ties to C.2.
let traveler='bike',soloChair
const meterage=[0]
const wheelSide=s=>-.86+.41*sm(min(s-west+20,east+20-s)/20)
function seatLine(s){
 // Smooth the tangent estimate between the regional 2 m cross-sections.
 const a=s>=west&&s<=east?floor(s):s>east&&s<east+1?east:2*floor(s/2)
 const b=min(last,a>=west&&a<=east?a+1:a+2)
 const start=P(a,wheelSide(a))
 return start.lerp(P(b,wheelSide(b)),(s-a)/(b-a))
}
function buildRoll(){
 soloChair=makeSeat();soloChair({mode:'off'})
 let p=seatLine(0)
 for(let i=1;i<=Math.ceil(last);i++){
  let q=seatLine(min(i,last));meterage.push(meterage[i-1]+q.distanceTo(p));p=q
 }
}
function chairView(s){
 const i=cl(floor(s),0,meterage.length-2),u=(s-i)/(min(i+1,last)-i)
 const side=pop.offset(me)+.86
 const pos=d=>side===0?seatLine(d):P(d,wheelSide(d)+side)
 const p=pos(s),forward=pos(min(s+.5,last)).sub(pos(max(0,s-.5))).normalize()
 if(me.pass)forward.applyAxisAngle(V(0,1,0),(me.pass.back?-1:1)*sin(me.side*PI)*.52)
 const {eye,target}=soloChair({p:p.add(V(0,.011,0)),forward,distance:mix(meterage[i],meterage[i+1],u),time:pop.time,speed:me.v,mode:view})
 if(view==='eyes')return {s,from:eye,to:target,fov:78}
 if(view==='chase')return {s,from:P(s-3.65,wheelSide(s)*.52,1.42),to:P(s+2.66,wheelSide(s)+side*.72,.94),fov:52}
}
function equip(){
 me.kind=traveler
 if(traveler==='chair')me.speed=1.48
 else soloChair({mode:'off'})
 $('traveler').textContent=traveler==='chair'?'Use bike':'Use chair'
 $('traveler').setAttribute('aria-label',traveler==='chair'?'Switch to bicycle':'Switch to wheelchair')
}
function changeMode(){
 traveler=traveler==='bike'?'chair':'bike'
 equip()
 if(traveler==='bike')me.speed=6
 pop.seek(me.s)
 speed=1;rem=0;dirty=true;tilt=angle=0
 view=traveler==='chair'?'eyes':'chase'
 clock=performance.now()
 cue(traveler==='chair'?'Seated view · Concept grades':'Cyclist · Follow')
}
function alongRoute(s){
 if(view==='flight')$('stats').textContent='Relief ×1.65'
 const detailed=view==='sky'||view==='map'?'above':view==='chase'?'follow':'eyes'
 $('cross').href=s>=west&&s<=east?'clear-span.html?station='+s.toFixed(2)+'&view='+detailed:'clear-span.html'
 if(view!=='flight'&&traveler==='chair'&&s<last)$('stats').textContent='Chair · '+me.v.toFixed(1)+' m/s'

 const here=structureReviews.find(r=>s>=r.start-16&&s<=r.end+4)
 if(here){
  $('badge').textContent=here.distance===0?'Footprint overlap':'Check footprint'
  $('badge').style.color='#ffad83'
 }else{
  $('badge').style.color=''
  if(view==='flight')$('badge').textContent='Relief ×1.65'
  else if(traveler==='chair'){
   const i=min(floor(s),Math.ceil(last)-1),d=seatLine(min(last,i+1)).sub(seatLine(i))
   const grade=100*d.y/Math.hypot(d.x,d.z)
   if(abs(grade)>=5)$('badge').style.color='#ffad83'
   $('badge').textContent=me.pass?(me.pass.back?'Returning right':'Passing left'):(grade>0?'+':'')+grade.toFixed(2)+'% grade'
  }
 }
}
