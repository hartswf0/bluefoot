// Current, damage and event time are a single reversible history.
// All erosion rates, durations and releases are narrative stress parameters.
const BR=20039.11,lo=19945,hi=20176,bfe=293.8272,base=287.07
const schemes={
 X:{name:'Paved bench',floor:290.869,width:3.44,weak:20039,rate:.141,limit:1.28,description:'Earlier continuous pavement over the hollow. A jam can strip the fill and leave the skin unsupported.'},
 A:{name:'Low crossing',floor:290.869,width:3.44,weak:20047,rate:.125,limit:1.53,description:'A low 12 m opening with stone aprons. Floodwater can cut behind the upstream seat and sever the approach.'},
 B:{name:'Open trestle',floor:294.60,width:3.6,weak:20038,rate:.136,limit:2.10,description:'A lifted steel deck on paired piles. Wood racks against the middle bent. Loss of support rotates the adjoining bays.'},
 C:{name:'Clear span',floor:295.45,width:4.4,weak:20058,rate:.153,limit:2.10,description:'A through truss with no middle bent. The log passes on the river side. High water can still erode the east landing and cut both ramps off.'}
}
const ease=(x,a,b)=>sm((x-a)/(b-a))
function historyFor(key,extra,wood){
 const a=schemes[key],peak=bfe+extra
 let depth=0,fracture=Infinity,states=[],contact=wood&&key!=='C'?21:Infinity
 for(let j=0;j<=1080;j++){
  let t=j*.05
  let rise=ease(t,5,26)*(1-ease(t,32,48)),level=mix(base,peak,rise)
  let surge=ease(t,5,23)*(1-ease(t,35,48)),rain=ease(t,4,15)*(1-ease(t,32,45))
  let jam=!isFinite(contact)?0:ease(t,contact,contact+7)*(1-ease(t,35,47))
  if(!Number.isFinite(jam))jam=0
  const flow=cl((level-289.4)/5.93,0,1.6)
  // Proxy loss of soil at a chosen seat. No return period or sediment calibration.
  if(j)depth+=.05*a.rate*flow*(.54+.46*surge)*(.64+.9*jam)
  if(depth>=a.limit&&!Number.isFinite(fracture))fracture=t
  states.push({depth,level,surge,rain,jam})
 }
 return t=>{
  const s=cl(t,0,54)*20,i=min(1079,floor(s)),q={}
  for(let k in states[i])q[k]=mix(states[i][k],states[i+1][k],s-i)
  return {...q,time:t,option:key,impact:isFinite(contact)?t-contact:-100,fracture:isFinite(fracture)?t-fracture:-100,broken:t>=fracture,breakAt:fracture,deck:a.floor,wood,peak}
 }
}
if(typeof module!=='undefined')module.exports={historyFor,schemes}
