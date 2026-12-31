const assert=require('node:assert/strict')
global.cl=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));global.sm=a=>(a=cl(a),a*a*(3-2*a))
global.mix=(a,b,x)=>a+(b-a)*x;global.min=Math.min;global.floor=Math.floor
const {historyFor,schemes}=require('./model.js')
for(let k of 'XABC')for(let l of [0,1.5,3]) {
 const f=historyFor(k,l,true),g=historyFor(k,l,false)
 let prev=0,a=f(30)
 for(let j=0;j<=1080;j++){
  let q=f(j/20);assert(q.depth>=prev&&Number.isFinite(q.level));prev=q.depth
  assert(g(j/20).depth<=q.depth&&g(j/20).jam===0)
  if(k==='C')assert(q.jam===0)
 }
 assert.deepEqual(f(30),a)
 assert(Math.abs(f(30).level-293.8272-l)<1e-6)
 assert(f(0).level===f(54).level)
 assert(f(54).depth>0)
 console.log(k,l,f(54).breakAt, f(54).depth.toFixed(2),g(54).breakAt,g(54).depth.toFixed(2))
}
