// Terrain along the extended C line. Topography is a DEM with a local study
// cut / fill and four illustrative scour hollows. Negative offset faces US 321
// in this local +Z south scene (the camera's right vector is -offset).
let sampleBed,sampleLoss
function bed(s,o=0){return sampleBed(s,o)}
function makeBanks(track){
 const raw=(x,z)=>mix(near.get(x,z),patch.get(x,z),ease(min(x-patch.x,patch.x+(patch.w-1)*patch.step-x,z-patch.z,patch.z+(patch.h-1)*patch.step-z),1,24))
 ground={get:raw}
 const ends=[19845,20021,20057,20217],head=track.at(west)
 const axis=track.at(east).sub(head).setY(0).normalize(),side=V(axis.z,0,-axis.x)
 // Preserve exact deck normals close to the trail. Ease toward parallel
 // outer profiles to keep distant terrain from folding on the bends.
 const offsets=[0],st=[]
 for(let n=.25;n<=4;n+=.25)offsets.push(n)
 for(let n=5;n<=42;n++)offsets.push(n)
 for(let n=45;n<=168;n+=3)offsets.push(n)
 offsets.unshift(...offsets.slice(1).reverse().map(v=>-v))
 for(let s=west-105;s<west;s+=3)st.push(s)
 for(let s=west;s<=east;s++)st.push(s)
 for(let s=east+3;s<=east+105;s+=3)st.push(s)
 const firstRow=st.indexOf(west),w=offsets.length,count=w*st.length,xyz=new Float32Array(count*3),rgb=new Float32Array(count*3),uv=new Float32Array(count*2)
 const fall=new Float32Array(count)
 const ix=[],zones=ends.map(()=>[]),g=new T.BufferGeometry()
 const road=D.road.map(([x,y,z])=>({x,y,z,lanes:2,mph:45}))
 // Match the existing US 321 model's roadbed to the measured terrain.
 function shoulder(p,h){
  let d=64,r=h
  for(let j=330;j<road.length-1;j++){
   const a=road[j],b=road[j+1],x=p.x-a.x,z=p.z-a.z
   if(abs(x)>12||abs(z)>12)continue
   const dx=b.x-a.x,dz=b.z-a.z,t=cl((x*dx+z*dz)/(dx*dx+dz*dz))
   const e=(x-t*dx)**2+(z-t*dz)**2
   if(e<d){r=mix(a.y,b.y,t)-.045;d=e}
  }
  return mix(r,h,ease(sqrt(d),5.5,8))
 }
 for(let i=0;i<st.length;i++){
  const s=st[i],m=track.at(s),normal=track.at(s,1).sub(m).normalize()
  const k=ends.findIndex(b=>abs(s-b)<10)
  for(let j=0;j<w;j++){
   const o=offsets[j],d=abs(o),n=i*w+j
   const p=m.clone().addScaledVector(normal.clone().lerp(side,ease(d,4,22)),o)
   let h=raw(p.x,p.z)
   if(d>6&&d<43)h=shoulder(p,h)
   // West joins an elevated link. At the east tie, the ground crosses the
   // profile, so provide a subgrade on the fill side AND cut the high side.
   if(d<3.2&&s>=west&&s<=east){
    const subgrade=m.y-.13
    const shaped=mix(min(m.y-.52,h),subgrade,ease(s,20185,20190))
    h=mix(shaped,h,ease(d,2.25,3.2))
   }
   const col=C(0x949353).lerp(C(0x96795d),cl((291-h)*.48)).multiplyScalar(R(.79,1.18)+.08*sin(.15*p.x+.31*p.z))
   xyz.set([p.x,h,p.z],3*n);col.toArray(rgb,3*n);uv.set([p.x*.25,p.z*.25],2*n)
   if(i&&j)ix.push(n-w-1,n-1,n,n-w-1,n,n-w)
   if(k>=0&&d<9){
    const f=(1-ease(abs(s-ends[k]+.17*o+.25*sin(o)),1.4,7))*(1-ease(d,2.1,8.4))
    fall[n]=f
    if(f)zones[k].push({n,f,h,col})
   }
  }
 }
 for(const [name,b,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(b,size))
 g.setIndex(ix);g.computeVertexNormals()
 const soil=add(g,mat({vertexColors:true,map:noiseTex('soil'),side:T.DoubleSide}),false,true)
 soil.name='BR10 • blended bed and reversible scour'
 // Interpolate the original triangle heights, independent of the event clock.
 const baseHeights=Float32Array.from({length:count},(_,i)=>xyz[i*3+1])
 const interpolate=(s,o,grid)=>{
  const p=track.at(s,o)
  if(s<west||s>east||abs(o)>4)return raw(p.x,p.z)
  const i=min(east-1,floor(s)),j=min(15,floor(4*o))
  const n=(i-west+firstRow)*w+(w-1)/2+j,a=s-i,b=o*4-j
  return grid[n]*(1-max(a,b))+grid[n+w]*max(0,a-b)+grid[n+1]*max(0,b-a)+grid[n+w+1]*min(a,b)
 }
 sampleBed=(s,o)=>interpolate(s,o,baseHeights)
 sampleLoss=(s,o)=>interpolate(s,o,fall)
 // Reuse the woodland survey and atlas, removing the old alignment's
 // bundled grass. Leave the close inspection views open at all four seats.
 const keys=['trees','brush','thicket','rock','cut','shore','reeds','bank'],original={}
 for(const key of keys){
  original[key]=D[key]
  const tall=key==='trees'||key==='thicket'
  D[key]=D[key].filter(([x,z])=>{
   let v=V(x-head.x,0,z-head.z),l=v.dot(axis),o=v.dot(side)
   if(l< -89||l>473||abs(o)>144)return false
   if(abs(o)>67)return true
   const estimate=round(l)
   for(let i=max(0,estimate-15);i<=min(east-west,estimate+17);i+=2){
    const p=track.centers[i],d=(x-p.x)**2+(z-p.z)**2
    if(d<(tall?100:21))return false
   }
   return !ends.some(b=>{
    const p=track.centers[b-west],u=x-p.x,t=z-p.z
    return abs(u*axis.x+t*axis.z)<(tall?28:10)&&abs(u*side.x+t*side.z)<(tall?32:11)
   })
  })
 }
 forest()
 Object.assign(D,original)
 for(const {list} of forestPieces)for(const mesh of list)if(mesh.material===vmat)mesh.visible=false
 const grass=new Batch()
 for(let j=0;j<3550;j++){
  const s=R(west,east),o=rand()<.68?R(-22,-3.5):R(3.5,8),p=track.at(s,o)
  p.y=raw(p.x,p.z)
  if(p.y<287.23||ends.some(b=>abs(s-b)<9&&abs(o)<10))continue
  const h=R(.13,.5),c=C(pick([0xb7904c,0xb7a547,0x759040,0x909746]))
  for(let u=0;u<4;u++){
   const r=R(0,TAU),e=V(.04*cos(r),0,.04*sin(r)),a=p.clone().add(V(R(-.16,.16),-.12,R(-.16,.16)))
   const b=a.clone().add(V(.16*cos(r),h+.12,.16*sin(r)))
   grass.quad(a,a.clone().add(e),b,b.clone().addScaledVector(e,-.1),c.clone().multiplyScalar(.29),0,0,1,1,c)
  }
 }
 grass.obj(vmat)
 const traffic=addRoad(scene,road,{signs:[{i:497,type:'curveR',dir:1},{i:544,type:'shield',dir:-1}]})
 // Broken gold lines preserve the original bed elevation on cutaways.
 // Keep these in world space so the erosion is legible from a moving eye.
 const traces=new Batch()
 for(const n of ends)for(const o of [2.05,-2.05]){
  for(let j=-10;j<=10;j++){
   const a=n+j*.54,b=a+.32
   traces.rod(track.at(a,o).setY(bed(a,o)),track.at(b,o).setY(bed(b,o)),.045,.045,C(0xffce62),5,true)
  }
 }
 const originalBed=traces.obj(new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,depthTest:false}),false,false)
 originalBed.renderOrder=50
 const prev=ends.map(()=>0)
 return q=>{
  originalBed.visible=!!q.cut
  let changed=false
  zones.forEach((zone,i)=>{
   const loss=q.ends[i].loss
   if(loss===prev[i])return
   changed=true;prev[i]=loss
   for(const {n,h,f,col} of zone){
    const dh=loss*f,m=cl(1.2*dh)
    xyz[n*3+1]=h-dh
    rgb[n*3]=mix(col.r,.135,m);rgb[n*3+1]=mix(col.g,.059,m);rgb[n*3+2]=mix(col.b,.026,m)
   }
  })
  if(changed){
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
   g.computeVertexNormals()
  }
  const t=q.time||0
  leafUniform.value=t*(1+(q.surge||0))
  traffic(t)
  for(const child of traffic.group.children){
   if(child.name==='Rotating axles')child.visible=q.riding||t<14
   else if(!q.riding&&t>=14&&child.isGroup)child.visible=false
  }
 }
}
