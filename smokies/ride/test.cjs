const Population=require('./population.js')
const p=new Population(),me=p.me
me.speed=me.v=Number(process.argv[2]||6)
let low=100,bad=0,worst,first,stuck=0,passing=0,yielding=0,near=new Set,prev=0
for(let i=0;i<90000;i++){
 p.tick()
 if(i<600&&me.mode!==prev)console.log('First minute',i/10,me.mode,Math.round(me.s),me.v)
 prev=me.mode
 for(let k=0;k<p.all.length;k++){
  const a=p.all[k];if(a.s<0||a.s>p.length)continue
  if(Math.abs(a.s-me.s)<8)near.add(a.kind)
  if(!Number.isFinite(a.v)||a.v<.01)stuck++
  if(a.mode==='pass')passing++
  if(a.mode==='yield')yielding++
  for(let j=k+1;j<p.all.length;j++){
   const b=p.all[j],s=Math.abs(b.s-a.s);if(s>6)break
   const y=Math.abs(p.offset(a)-p.offset(b))
   const m=Math.hypot(s/2.55,y/1.01)
   if(m<low){low=m;worst=[i/10,...[a,b].map(x=>[x.id,x.mode,x.kind,x.s,x.dir,x.v,x.side,x.pass?.group.map(q=>q.id)])]}
   if(s<2.45&&y<.96){bad++;if(!first)first=[i,a.id,b.id,s,y]}
  }
 }
 if(me.s>=p.length)break
}
console.log({time:p.time,s:me.s,actors:p.all.length,stuck,passing,yielding,near,counts:p.counts,low,bad,worst,first})
if(stuck||bad||me.s!==p.length||!me ||near.size<4||!p.counts.passes||!p.counts.yields)process.exitCode=1
