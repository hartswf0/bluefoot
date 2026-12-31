// Evaluate the alignment functions used by the viewer to generate the station register.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const T=require('../ride/three.js'),D=require('../ride/gap.json')
const env=vm.createContext({...Object.fromEntries(Object.getOwnPropertyNames(Math).map(k=>[k,Math[k]])),D,V:(...a)=>new T.Vector3(...a),cl:(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix:(a,b,t)=>a+(b-a)*t,shifts:require('./study.json')})
const run=s=>vm.runInContext(s,env)
for(let f of ['model.js','works.js'])run(fs.readFileSync(f,'utf8'))
run('offsets=shifts')
const rows=['Study_only,Grid_m,E_26917_m,N_26917_m,Surface_NAVD88_m,Grade_to_next_pct,Design_width_m']
for(let k of 'XABC'){
 let a=run('alignment("'+k+'")'),length=a.lengths.at(-1),worst=0
 for(let s=19945;s<=20176;s++){
  let p=a(s),q=a(s+1),g=(q.y-p.y)*100/Math.hypot(q.x-p.x,q.z-p.z)
  if(s<20176)worst=Math.max(worst,Math.abs(g))
  let row=[k,s,(p.x+245000).toFixed(3),(3954700-p.z).toFixed(3),p.y.toFixed(3),s===20176?'':g.toFixed(2),run('schemes.'+k+'.width')]
  assert(!row.join(',').includes('NaN'));rows.push(row.join(','))
  if(s===19945||s===20176)assert.deepEqual(p.toArray(),run('alignment("X")')(s).toArray())
 }
 console.log(k,'distance',length,'max grade %',worst)
}
fs.writeFileSync('sections.csv',rows.join('\n')+'\n')
