// A station is a chainage on the source route. Motion uses true 3D arc length
// on the seated wheel line. The deck edges share these one-metre cross sections.
const west=19840,east=20225,seats=[20021,20057],summit=297.72
function makeTrack(rows){
 let centers=rows.map(([,x,y,z])=>V(x,y,z)),end=centers.length-1
 const normals=centers.map((p,i)=>{
  let d=centers[min(end,i+1)].clone().sub(centers[max(0,i-1)])
  return V(d.z,0,-d.x).normalize()
 })
 function at(s,o=0,h=0){
  let i=cl(floor(s-west),0,end-1),t=s-west-i
  let p=centers[i].clone().lerp(centers[i+1],t)
  if(o)p.addScaledVector(normals[i].clone().lerp(normals[i+1],t),o)
  p.y+=h
  return p
 }
 let points=centers.map((_,i)=>at(i+west,-.45)),metres=[0],grade=[],maxSlope=0,maxWheel=0
 for(let j=0;j<end;j++){
  let d=points[j+1].clone().sub(points[j])
  metres.push(metres[j]+d.length())
  grade.push(d.y/Math.hypot(d.x,d.z));maxWheel=max(maxWheel,abs(grade[j]))
  let c=centers[j+1].clone().sub(centers[j]);maxSlope=max(maxSlope,abs(c.y)/Math.hypot(c.x,c.z))
 }
 const distance=s=>{let i=cl(floor(s-west),0,end-1);return mix(metres[i],metres[i+1],s-west-i)}
 function station(m){
  let i=0,k=end
  while(k-i>1){let mid=(k+i)>>1;if(metres[mid]>m)k=mid;else i=mid}
  return west+i+cl((m-metres[i])/(metres[k]-metres[i]))
 }
 return {at,station,distance,centers,maxSlope,maxWheel,grade,slope:s=>grade[cl(floor(s-west),0,end-1)],length:metres[end]}
}
// Relative motion only, not clinical effort. A hill hold prevents rolling back.
class Roll{
 constructor(track){this.path=track;this.t=0;this.v=0;this.m=0;this.carry=0;this.auto=true;this.push=false;this.brake=false}
 get s(){return this.path.station(this.m)}
 seek(s){this.m=this.path.distance(s);this.v=0;this.carry=0;this.push=this.brake=false}
 advance(dt){
  this.carry+=dt
  const h=1/60
  while(this.carry>=h-1e-9){
   this.carry-=h
   const grade=this.path.slope(this.s)
   const drive=this.brake?-2.4:this.push?1.31:this.auto?cl(1.8*(1.48-this.v)+.17+6*grade,-.85,1.12):0
   const accel=drive-.12-.043*this.v*this.v-9.81*grade/sqrt(1+grade*grade)
   const s=cl(this.v+accel*h,0,2.48)
   this.m=min(this.path.length,this.m+(this.v+s)*h*.5)
   this.t+=h;this.v=this.m===this.path.length?0:s
  }
 }
}
if(typeof module!=='undefined')module.exports={makeTrack,Roll}
