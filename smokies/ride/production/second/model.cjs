// Use the browser's own geometry and event functions for the edit.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.resolve(__dirname,'../../..')
const from=name=>require(path.join(root,name))
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const D=from('ride/gap.json'),THREE=from('ride/three.js')
const env=vm.createContext({D,THREE,GAP:true}),init=read('ride/init.js')
for(const c of [init.split('\n')[1],init.slice(init.indexOf('function pathAt('),init.indexOf('\n',init.indexOf('const P='))),
  read('surge/model.js'),read('span/path.js'),read('span/scenario.js')])vm.runInContext(c,env)
const {makeTrack,makeScenario,P,W}=vm.runInContext('({makeTrack,makeScenario,P,W})',env)
const track=makeTrack(from('span/plan.json')),origin=P(20039.11)
const dist=b=>Math.hypot(b[0]-origin.x,b[2]-origin.z)
const k=D.flow.reduce((a,b,i)=>dist(b)<dist(D.flow[a])?i:a,0)
const flow=W(k+9).sub(W(k-9)).setY(0).normalize()
const sim=makeScenario(track,flow,3,.5,.5,true,origin)
const water=Array.from({length:1081},(_,j)=>{
 const q=sim.get(j/20)
 return [q.level,q.flooded,q.ends[2].ratio,q.ends[2].loss]
})
const Population=from('ride/population.js')
const bikes={}
for(const start of [9,5400,9656,15871,19814,23869]){
 const pop=new Population()
 pop.seek(start)
 bikes[start]=Array.from({length:51},()=>{
  const s=pop.me.s
  pop.tick(.1)
  return +s.toFixed(4)
 })
}
console.log(JSON.stringify({bikes,deck:track.centers.map(p=>p.y),stages:sim.stages,water,fail:sim.first}))
