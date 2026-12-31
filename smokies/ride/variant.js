const get=name=>fetch('ride/'+name+'.json').then(r=>{if(!r.ok)throw Error('Missing '+name);return r.json()})
let variant
function applyVariant(origin,step){
 let pts=D.track.map(a=>a.slice())
 for(let k=0;k<=336;k+=step){
  let j=(19606+k-origin)/step,a=pts[j-1],b=pts[j+1],v=D.track[j],q=atan2(b[0]-a[0],b[2]-a[2])
  v[0]-=variant.shift[k]*cos(q);v[2]+=variant.shift[k]*sin(q);v[1]=variant.rise[k]
 }
}
