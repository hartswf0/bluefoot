// USA Structures • ORNL and FEMA Geospatial Response Office • CC BY 4.0.
// See production/buildings.md for source, changes and limits. Terrain-relative
// extrusions, roof shapes, colors and openings are illustrative.
// Closed envelopes cast from the far side, avoiding shadow acne on roofs.
const buildingMaterial=vmat.clone();buildingMaterial.shadowSide=T.BackSide
const structureReviews=[],buildingBlocks=new Map(),buildingBounds=new Map()
async function setupBuildings(){
 const {buildings,review}=await get('buildings')
 structureReviews.length=0;buildingBlocks.clear();buildingBounds.clear()
 const register=(ring,id,flag)=>{
  const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1])
  const x=min(...X),z=min(...Z),xx=max(...X),zz=max(...Z)
  put(buildingBlocks,key((x+xx)/2,(z+zz)/2,80),{ring,id,flag})
  const box=[x-2.8,z-2.8,xx+2.8,zz+2.8]
  for(let a=floor(box[0]/20);a<=floor(box[2]/20);a++)
   for(let b=floor(box[1]/20);b<=floor(box[3]/20);b++)put(buildingBounds,a*10000+b,box)
 }
 buildings.forEach((ring,id)=>register(ring,id,false))
 review.forEach(([start,end,distance,ring],id)=>{
  structureReviews.push({start,end,distance})
  register(ring,id,true)
 })
}
function inBuilding(x,z){
 const boxes=buildingBounds.get(key(x,z))
 return !!boxes&&boxes.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d)
}
function buildingsTile(x,z){
 const list=buildingBlocks.get(key(x,z,80))
 if(!list)return
 const walls=new Batch,markers=new Batch
 const wallColors=[0x9d5c43,0xe4dbbf,0xcebf99,0xa5afa5,0xaf8063,0xcfc7ae,0x866e5a,0x8d5745]
 const roofs=[0x555354,0x605a51,0x3c514d,0x695144,0x6b7371,0x7a5546]
 const trim=C(0xe5ddc9),shadow=C(0x4e473c),foundation=C(0x807971)
 for(const {ring,id,flag} of list){
  const pts=ring.map(([x,z])=>V(x,0,z)),N=pts.length
  const edges=pts.map((p,i)=>pts[(i+1)%N].clone().sub(p))
  if(flag){
   // A screen warning only. Trace the actual outline with a lower
   // illuminated edge. Keep raised pennants outside the ride envelope.
   const orange=C(0xff5022),white=C(0xffe7bb)
   const groundpoint=p=>{const a=sample(p.x,p.z);return p.setY(a.h+(a.p<.45?.22:.115))}
   pts.forEach((p,i)=>{
    const e=edges[i],n=Math.ceil(e.length()/1.3)
    let a=groundpoint(p.clone())
    for(let j=1;j<=n;j++){
     let b=groundpoint(p.clone().addScaledVector(e,j/n))
     markers.rod(a,b,.075,.075,orange,4)
     if(j%3===1&&sample(a.x,a.z).p>.65){
      const tip=a.clone().add(V(0,1.17,0))
      markers.rod(a.clone().add(V(0,-.65,0)),tip,.025,.025,white,4)
      const end=tip.clone().addScaledVector(e,.52/e.length())
      markers.quad(tip,end,end.clone().add(V(0,-.19,0)),tip.clone().add(V(0,-.27,0)),orange)
      markers.quad(tip,tip.clone().add(V(0,-.19,0)),tip.clone().add(V(.05,-.23,.23)),tip.clone().add(V(.05,0,.23)),orange)
     }
     a=b
    }
   })
   continue
  }
  const lengths=edges.map(v=>v.length()),longest=lengths.indexOf(max(...lengths))
  const basis=edges[longest].clone().normalize(),axis=V(basis.z,0,-basis.x)
  const proj=pts.map(p=>p.dot(axis)),across=max(...proj)-min(...proj),mid=(max(...proj)+min(...proj))/2
  const area=abs(pts.reduce((a,p,i)=>a+p.x*edges[i].z-p.z*edges[i].x,0)/2)
  const flat=area>415||across>21||across<2||area<.59*across*lengths[longest]
  const levels=flat?1:(area>110&&id%5===2?2:1)
  const height=flat?5.1+id%3:levels*3.06+.26
  const hues=C(wallColors[(id*17+3)%wallColors.length]),roof=C(roofs[(id*7+1)%roofs.length])
  const hs=pts.flatMap((p,i)=>{
   const n=Math.ceil(lengths[i]/4)
   return Array.from({length:n},(_,j)=>sample(p.x+edges[i].x*j/n,p.z+edges[i].z*j/n).h)
  })
  const floorY=max(...hs)+.11,low=min(...hs)-2.6,eave=floorY+height
  const roofRise=flat?0:min(3.05,across*(.145+.016*(id%5)))
  const dist=p=>p.dot(axis)-mid
  const top=p=>p.clone().setY(eave+roofRise*max(0,1-2*abs(dist(p))/across))
  // Split the tessellated roof along its ridge. Original non-rectangular
  // footprints survive without filling concave recesses.
  const faces=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(p.x,p.z)),[])
  const side=(a,b)=>a.clone().lerp(b,dist(a)/(dist(a)-dist(b)))
  for(const tri of faces)for(const sign of (flat?[0]:[-1,1])){
   const slice=[]
   for(let i=0;i<3;i++){
    const a=pts[tri[i]],b=pts[tri[(i+1)%3]],da=sign*dist(a),db=sign*dist(b)
    if(da>=0)slice.push(top(a))
    if(da*db<0)slice.push(top(side(a,b)))
   }
   for(let i=2;i<slice.length;i++){
    const offset=walls.p.length/3
    for(let p of [slice[0],slice[i],slice[i-1]])walls.vertex(p,roof)
    walls.i.push(offset,offset+1,offset+2)
   }
  }
  pts.forEach((a,i)=>{
   const b=pts[(i+1)%N],L=lengths[i],e=edges[i].clone().normalize()
   const out=V(e.z,0,-e.x)
   const loc=(u,y,r=0)=>a.clone().addScaledVector(e,u).addScaledVector(out,r).setY(y)
   const panel=(x0,x1,y0,y1,r,col)=>walls.quad(loc(x0,y0,r),loc(x0,y1,r),loc(x1,y1,r),loc(x1,y0,r),col)
   panel(0,L,low,floorY,0,foundation)
   panel(0,L,floorY,eave,0,hues)
   const cap=(p,q)=>{
    const u=top(p),v=top(q)
    if(!flat&&max(u.y,v.y)>eave+.0001)walls.quad(p.clone().setY(eave),u,v,q.clone().setY(eave),hues)
    const w=u.clone().addScaledVector(out,.18),t=v.clone().addScaledVector(out,.18)
    walls.quad(u,v,t,w,roof)
    walls.quad(w,t,t.clone().add(V(0,-.21,0)),w.clone().add(V(0,-.21,0)),shadow)
   }
   if(!flat&&dist(a)*dist(b)<0){const r=side(a,b);cap(a,r);cap(r,b)}
   else cap(a,b)
   const bays=min(11,floor(L/(flat?5.1:3.35)))
   for(let level=0;level<levels;level++)for(let j=0;j<bays;j++){
    const x=(j+.5)*L/bays,door=level===0&&i===longest&&j===floor(bays/2)
    const r=door?.51:flat?1.06:.62,y0=floorY+level*3.06+(door?0:.83),y1=y0+(door?2.26:1.34)
    panel(x-r-.09,x+r+.09,y0-.065,y1+.09,.024,trim)
    panel(x-r,x+r,y0,y1,.046,door?shadow:C((id+j)%4?0x314348:0x887058))
    if(!door)panel(x-r,x+r,y0+.71,y0+.77,.062,trim)
   }
  })
 }
 walls.obj(buildingMaterial,true)
 markers.obj(vmat,false)
}
