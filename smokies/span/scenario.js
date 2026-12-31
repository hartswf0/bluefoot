// Preserve the 54 s BR10 event and original C's loss law. Exposure here is
// evaluated at each protected end. No measured armor performance is implied.
function makeScenario(track,flow,extra,westEffect,eastEffect,snag,origin=track.at(20039.11)){
 const prior=historyFor('C',extra,true)
 const stages=track.centers.map(p=>p.clone().sub(origin).dot(flow)*.00425)
 const distances=track.centers.slice(1).map((p,i)=>Math.hypot(p.x-track.centers[i].x,p.z-track.centers[i].z))
 const probes=[19845,20021,20057,20217].map((s,i)=>({
   s,dz:stages[s-west],effect:i<2?westEffect:eastEffect,
   losses:[0],fail:Infinity
 }))
 const threshold=schemes.C.limit
 for(let j=1;j<=1080;j++){
  const q=prior(j*.05),log=snag?ease(q.time,21,28)*(1-ease(q.time,35,47)):0
  for(let [i,a] of probes.entries()){
   const exposure=cl((q.level+a.dz-289.4)/5.93,0,1.6)
   const factor=.64+.9*(i===2?log:0)
   const loss=a.losses[j-1]+.05*schemes.C.rate*exposure*(.54+.46*q.surge)*factor*(1-a.effect)
   if(loss>=threshold&&!isFinite(a.fail))a.fail=q.time
   a.losses.push(loss)
  }
 }
 const first=min(...probes.map(a=>a.fail))
 const peak=prior(30).level
 const margins=track.centers.map((p,j)=>p.y-peak-stages[j])
 function get(t){
  const q=prior(t),u=cl(t,0,54)*20,j=min(floor(u),1079)
  const ends=probes.map(a=>{
   const loss=mix(a.losses[j],a.losses[j+1],u-j),age=t-a.fail
   return {loss,ratio:loss/threshold,down:t>=a.fail,drop:ease(age,0,1.65),eff:a.effect}
  })
  const depths=margins.map(v=>q.level-peak-v)
  // Interpolate water intersections with the intact profile within each segment.
  let flooded=0,floodedStations=0
  for(let i=0;i<depths.length-1;i++){
   let a=depths[i],b=depths[i+1]
   const wet=min(a,b)>0?1:max(a,b)>0?max(a,b)/abs(a-b):0
   flooded+=distances[i]*wet;floodedStations+=wet
  }
  return {...q,ends,first,flooded,floodedStations,deck:summit,broken:t>=first,
   jam:snag?ease(t,21,28)*(1-ease(t,35,47)):0,
   fracture:isFinite(first)?t-first:-100,impact:snag?t-21:-100}
 }
 return {get,probes,first,margins,stages,peak}
}
if(typeof module!=='undefined')module.exports=makeScenario
