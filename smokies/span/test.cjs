// node span/test.cjs • local browser scripts, no renderer or network
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm')
const root=path.resolve(__dirname,fs.existsSync(path.join(__dirname,'../ride/gap.json'))?'..':'../bluefoot/smokies')
const D=require(path.join(root,'ride/gap.json')), THREE=require(path.join(root,'ride/three.js'))
const read=(name,base=__dirname)=>fs.readFileSync(path.join(base,name),'utf8')
// Use the same shared lexical bindings as the browser, including GAP pathAt().
const init=read('ride/init.js',root)
const env=vm.createContext({D,THREE,GAP:true})
for(const code of [init.split('\n')[1],init.slice(init.indexOf('function pathAt('),init.indexOf('\n',init.indexOf('const P='))),
                   read('surge/model.js',root),read('path.js'),read('scenario.js')]) vm.runInContext(code,env)
const {makeTrack,Roll,makeScenario,historyFor,P,W}=vm.runInContext('({makeTrack,Roll,makeScenario,historyFor,P,W})',env)
const rows=require('./plan.json'),track=makeTrack(rows)
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,a+' vs '+b)
assert.equal(rows.length,386)
for(const [i,[s]] of rows.entries()){
 assert.equal(s,19840+i)
 near(track.station(track.distance(s)),s)
 if(s>=20021&&s<=20057)near(track.at(s).y,297.72)
 if(s===20225)break
 for(const o of [-2.2,-.45,0,2.2]){
  const d=track.at(s+1,o).sub(track.at(s,o))
  assert(Math.abs(d.y)/Math.hypot(d.x,d.z)<.045,'grade at '+s)
 }
}
near(track.length,385.6153,.0001)
near(track.maxWheel,.0408688,1e-6)
near(track.maxSlope,.0401927,1e-6)
function ride(hz){
 const r=new Roll(track)
 let prior=0
 for(let i=0;i<330*hz&&r.s<20225;i++){
  r.advance(1/hz)
  assert(r.m>=prior&&r.v>=0&&r.v<=2.48)
  prior=r.m
 }
 near(r.s,20225)
 near(r.v,0)
 return r.t
}
const elapsed=ride(60)
for(const hz of [24,30,120])near(ride(hz),elapsed,.05)
const manual=new Roll(track)
manual.seek(19930)
manual.auto=false
manual.push=true
manual.advance(2)
assert(manual.s>19930)
manual.push=false
manual.brake=true
manual.advance(2)
near(manual.v,0)
const stopped=manual.m
manual.brake=false
manual.advance(1)
near(manual.m,stopped)
console.log('Seated metres, seconds, max grade (%)',track.length,elapsed,100*track.maxWheel)
// Same channel tangent, station origin and water plane as surge/river.js.
const origin=P(20039.11)
const dist=b=>Math.hypot(b[0]-origin.x,b[2]-origin.z)
const k=D.flow.reduce((a,b,i)=>dist(b)<dist(D.flow[a])?i:a,0)
const flow=W(k+9).sub(W(k-9)).setY(0).normalize()
const event=(w,e,jam,extra=3)=>makeScenario(track,flow,extra,w,e,jam,origin)
for(const jam of [false,true]){
 const bare=event(0,0,jam),half=event(.5,.5,jam)
 const west=event(.5,0,jam),east=event(0,.5,jam)
 const losses=bare.get(54).ends
 const limits=losses.map(a=>1-1/a.ratio)
 for(const [i,a] of losses.entries()){
  near(half.get(54).ends[i].loss,a.loss*.5)
  near(west.get(54).ends[i].loss,a.loss*(i<2?.5:1))
  near(east.get(54).ends[i].loss,a.loss*(i>=2?.5:1))
 }
 const threshold=Math.max(...limits)
 for(const delta of [-.00001,.00001]){
  const x=threshold+delta
  assert.equal(event(x,x,jam).get(54).broken,delta<0)
 }
 console.log(jam?'Jam':'Pass','thresholds (%) W toe / W seat / E seat / E toe',limits.map(x=>(x*100).toFixed(3)))
 console.log('First support loss (s) bare / half / west only / east only',...[bare,half,west,east].map(x=>x.first))
 assert(bare.get(54).broken)
 assert(west.get(54).broken&&east.get(54).broken)
 assert.equal(half.get(54).broken,jam)
 const peak=half.get(30)
 near(peak.jam,+jam)
 assert(peak.flooded>0&&peak.flooded<385)
 assert(half.margins.slice(181,218).every(v=>v>0))
 near(peak.floodedStations,284.3951,.001)
 console.log('Peak flooded horizontal metres, min truss margin (m)',peak.flooded,Math.min(...half.margins.slice(181,218)))
 const after=half.get(54)
 assert.equal(after.flooded,0)
 assert.deepEqual(half.get(30),peak)
}
for(const extra of [0,1.5,3]){
 const sim=event(.5,.5,false,extra),source=historyFor('C',extra,true)
 for(let j=0;j<=1080;j++){
  const t=j*.05,q=sim.get(t)
  near(q.level,source(t).level)
  assert.equal(q.broken,q.ends.some(a=>a.down))
  assert(q.ends.every(a=>Number.isFinite(a.loss)&&a.loss>=0))
 }
}
console.log('PASS • numerical scenario regression only')
