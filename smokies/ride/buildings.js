// USA Structures • ORNL and FEMA Geospatial Response Office • CC BY 4.0.
// See production/buildings.md for source, changes and limits. Terrain-relative
// extrusions, roof shapes, colors and openings are illustrative.
// Closed envelopes cast from the far side, avoiding shadow acne on roofs.
const buildingMaterial=vmat.clone();buildingMaterial.shadowSide=T.BackSide
const structureReviews=[],buildingBlocks=new Map(),buildingBounds=new Map()
// One repeating atlas for all the buildings, even on a dense town tile.
// The first two strips wrap horizontally across the walls. The lower
// panels contain complete framed openings so mullions mip cleanly at speed.
function facadeAtlas(){
 const [g,map]=tex(1024)
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 fill(0,0,1024,1024,'#fff')
 fill(0,0,1024,352,'#ddd5c8')
 for(let j=0;j<71;j++)for(let i=-1;i<64;i++){
  let k=(i+64)%64,v=round(223+14*sin(86*j+32*k)+11*sin(14*k-97*j))
  fill(16*i+(j%2)*8,j*5,15.3,4.35,'rgb('+v+','+v+','+v+')')
 }
 for(let i=0;i<1024;i+=16){
  fill(i,352,16,352,'#e5e6e3')
  fill(i,352,2,352,'#acafad')
  fill(i+2,352,1.5,352,'#fff')
 }
 // Staining at grade and shade under the projecting roofline.
 for(let y of [0,352]){
  const tone=g.createLinearGradient(0,y+8,0,y+344)
  for(const [p,c] of [[0,'#221a1b95'],[.085,'#23191812'],[.46,'#221a1b00'],[.88,'#25181009'],[1,'#33251f60']])tone.addColorStop(p,c)
  fill(0,y,1024,352,tone)
 }
 function sash(x,y,w,h,n,m,frame){
  fill(x,y,w,h,frame)
  let sky=g.createLinearGradient(0,y,0,y+h)
  sky.addColorStop(0,'#213039');sky.addColorStop(.44,'#627881')
  sky.addColorStop(.56,'#34454a');sky.addColorStop(1,'#18252b')
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const a=x+8+(w-12)*i/n,b=y+8+(h-12)*j/m,r=(w-12)/n-4,t=(h-12)/m-4
   fill(a,b,r,t,sky)
   if((i+3*j)%7===1)fill(a,b,r,t,'#c2b89644')
   fill(a,b,r,4,'#1b20236c')
  }
 }
 sash(8,720,160,288,2,3,'#ede9d6')
 sash(184,720,288,288,5,4,'#958e7e')
 fill(488,720,144,288,'#d9d1b7');fill(494,726,132,282,'#28433e')
 sash(504,744,112,133,2,2,'#193530');fill(604,888,10,6,'#efd187')
 fill(505,907,110,81,'#395451')
 fill(648,720,272,288,'#514a40')
 for(let j=0;j<22;j++)fill(656,728+j*12.7,256,11.5,'#b9b6a9')
 sash(665,811,238,36,4,1,'#878579')
 map.anisotropy=1
 return map
}
// Default UVs sample a white patch for untextured trim and rails.
class BuildingBatch extends Batch{
 vertex(p,c,u=.95,v=.15){super.vertex(p,c,u,v)}
 quad(a,b,c,d,col){super.quad(a,b,c,d,col,.95,.15,.95,.15)}
 surface(a,b,c,d,col,u,v,w,h){
  const n=this.p.length/3,t=1-v/1024,l=u/1024,r=(u+w)/1024
  this.vertex(a,col,l,t-h/1024);this.vertex(b,col,l,t)
  this.vertex(c,col,r,t);this.vertex(d,col,r,t-h/1024)
  this.i.push(n,n+1,n+2,n,n+2,n+3)
 }
}
async function setupBuildings(){
 if(!buildingMaterial.map)buildingMaterial.map=facadeAtlas()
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
function buildingsTile(x,z,grade=(x,z)=>sample(x,z).h){
 const list=buildingBlocks.get(key(x,z,80))
 if(!list)return
 const walls=new BuildingBatch,markers=new Batch,planting=new Batch
 const wallColors=[0x879b9c,0xe4dbbf,0xd7c69e,0xa5afa5,0xb87c5d,0xd1c8ac,0x866e5a,0x8d5745]
 const roofs=[0x555354,0x605a51,0x3c514d,0x695144,0x6b7371,0x7a5546]
 const trim=C(0xe5ddc9),shadow=C(0x4e473c),foundation=C(0x807971)
 for(const {ring,id,flag} of list){
  const pts=ring.map(([x,z])=>V(x,0,z)),N=pts.length
  const edges=pts.map((p,i)=>pts[(i+1)%N].clone().sub(p))
  if(flag){
   // A screen warning only. Trace the actual outline with a lower
   // illuminated edge. Keep raised pennants outside the ride envelope.
   const orange=C(0xff5022),white=C(0xffe7bb)
   const groundpoint=p=>{const a=sample(p.x,p.z);return p.setY(max(grade(p.x,p.z)+.123,a.h+(a.p<.45?.22:.07)))}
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
  const workshop=lengths[longest]>3.5*across&&lengths[longest]>25
  const flat=area>415||across>21||across<2||area<.59*across*lengths[longest]
  const levels=flat||workshop?1:(area>110&&id%5===2?2:1)
  const height=flat?5.1+id%3:workshop?3.9:levels*3.06+.26
  const brick=flat?id%3!==0:!workshop&&id%3===1
  const hues=brick?C([0xb46044,0xab5642,0xbb7659,0x945345][id%4]):C(wallColors[(id*17+3)%wallColors.length])
  const roof=C(roofs[(id*7+1)%roofs.length]),metal=C([0x335450,0x525c62,0x834535][id%3])
  // The source rings are sorted by clearance from the riding line.
  const close=id<250
  const hs=pts.flatMap((p,i)=>{
   const n=Math.ceil(lengths[i]/4)
   return Array.from({length:n},(_,j)=>sample(p.x+edges[i].x*j/n,p.z+edges[i].z*j/n).h)
  })
  const floorY=max(...hs)+.11,low=min(...hs)-2.6,eave=floorY+height
  const roofRise=flat?0:min(3.05,across*(workshop?.12:.19+.018*(id%5)))
  const dist=p=>p.dot(axis)-mid
  const top=p=>p.clone().setY(eave+roofRise*max(0,1-2*abs(dist(p))/across))
  // Split the tessellated roof along its ridge. Original non-rectangular
  // footprints survive without filling concave recesses.
  const faces=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(p.x,p.z)),[])
  const side=(a,b)=>a.clone().lerp(b,dist(a)/(dist(a)-dist(b)))
  // Project continuous seams across all roof triangles, even at the ridge.
  const finish=roof.clone().multiplyScalar(1.16)
  const seam=p=>(p.dot(basis)-pts[0].dot(basis))/(flat?92:35)
  for(const tri of faces)for(const sign of (flat?[0]:[-1,1])){
   const slice=[]
   for(let i=0;i<3;i++){
    const a=pts[tri[i]],b=pts[tri[(i+1)%3]],da=sign*dist(a),db=sign*dist(b)
    if(da>=0)slice.push(top(a))
    if(da*db<0)slice.push(top(side(a,b)))
   }
   for(let i=2;i<slice.length;i++){
    const offset=walls.p.length/3
    for(let p of [slice[0],slice[i],slice[i-1]])walls.vertex(p,finish,seam(p),.48+.22*dist(p)/across)
    walls.i.push(offset,offset+1,offset+2)
   }
  }
  if(flat&&close&&area>300){
   // Locate a short stack on a large interior roof triangle.
   let best=0,at
   for(const [i,j,k] of faces){
    const A=pts[i],B=pts[j],D=pts[k]
    const size=abs((B.x-A.x)*(D.z-A.z)-(B.z-A.z)*(D.x-A.x))
    if(size>best){best=size;at=A.clone().add(B).add(D).multiplyScalar(1/3)}
   }
   if(at){
    const tip=eave+1.3+id%4*.45+(brick&&area>900?2.2:0)
    walls.rod(at.clone().setY(eave),at.clone().setY(tip),.36,.29,brick?hues:foundation,8)
    walls.rod(at.clone().setY(tip-.16),at.setY(tip),.37,.37,shadow,8,true)
   }
  }
  // A raised glazed monitor on broad rectangular mill roofs. Keep the
  // inset well inside the mapped perimeter, clear of the stack.
  if(close&&flat&&brick&&N===4&&area>700&&across>15&&area>.97*across*lengths[longest]){
   const center=pts.reduce((a,b)=>a.add(b),V()).multiplyScalar(.25)
   const length=lengths[longest]*.35,width=min(across*.105,3.2)
   const point=(u,v,h)=>center.clone().addScaledVector(basis,u).addScaledVector(axis,v).setY(eave+h)
   const count=Math.ceil(length*.47),step=2*length/count
   for(const k of [-1,1]){
    const at=(x,y,z=0)=>point(x,k*(width+z),y)
    walls.quad(at(-length,0),at(length,0),at(length,1.95),at(-length,1.95),metal)
    walls.quad(at(-length,1.91,.16),at(length,1.91,.16),point(length,0,2.62),point(-length,0,2.62),roof)
    for(let j=0;j<count;j++){
     const l=-length+j*step+.1,r=l+step-.2
     walls.surface(at(l,.34,.05),at(l,1.75,.05),at(r,1.75,.05),at(r,.34,.05),trim,184,720,288,288)
    }
    const end=(v,h)=>point(k*length,v,h)
    walls.quad(end(-width,0),end(width,0),end(width,1.95),end(-width,1.95),metal)
    walls.quad(end(-width,1.95),end(0,2.62),end(width,1.95),end(0,1.95),metal)
   }
  }
  pts.forEach((a,i)=>{
   const b=pts[(i+1)%N],L=lengths[i],e=edges[i].clone().normalize()
   const out=V(e.z,0,-e.x)
   const loc=(u,y,r=0)=>a.clone().addScaledVector(e,u).addScaledVector(out,r).setY(y)
   const panel=(x0,x1,y0,y1,r,col)=>walls.quad(loc(x0,y0,r),loc(x0,y1,r),loc(x1,y1,r),loc(x1,y0,r),col)
   const face=(x0,x1,y0,y1,r,col,u,v,w,h)=>walls.surface(
    loc(x0,y0,r),loc(x0,y1,r),loc(x1,y1,r),loc(x1,y0,r),col,u,v,w,h)
   face(0,L,low,floorY,0,foundation,0,10,L*35,260)
   face(0,L,floorY,eave,0,hues,0,brick?8:360,L*56,336)
   const grade=(u,d=.45)=>{
    const p=loc(u,0,d)
    return sample(p.x,p.z).h
   }
   // Shallow pads, door aprons and treads stay within a metre of the ring.
   const slab=(l,h,y,d,col,start=0)=>{
    walls.quad(loc(l,y,start),loc(h,y,start),loc(h,y,d),loc(l,y,d),col)
    panel(l,h,low,y,d,foundation)
    for(const u of [l,h])walls.quad(loc(u,y,start),loc(u,y,d),loc(u,low,d),loc(u,low,start),foundation)
   }
   if(L>1){
    panel(0,L,floorY-.09,floorY+.21,.025,foundation)
    if(flat){
     panel(0,L,eave-.6,eave-.21,.045,brick?hues:metal)
     panel(0,L,eave-.68,eave-.57,.077,brick?trim:shadow)
    }
   }
   const cap=(p,q)=>{
    const u=top(p),v=top(q)
    if(!flat&&max(u.y,v.y)>eave+.0001)walls.quad(p.clone().setY(eave),u,v,q.clone().setY(eave),hues)
    const w=u.clone().addScaledVector(out,.18),t=v.clone().addScaledVector(out,.18)
    walls.quad(u,v,t,w,roof)
    walls.quad(w,t,t.clone().add(V(0,-.21,0)),w.clone().add(V(0,-.21,0)),shadow)
   }
   if(!flat&&dist(a)*dist(b)<0){
    const r=side(a,b),u=a.distanceTo(r)
    cap(a,r);cap(r,b)
    if(close&&roofRise>1.1&&min(u,L-u)>2.2){
     const y=eave+.33*roofRise
     panel(u-.42,u+.42,y-.04,y+.5,.038,trim)
     panel(u-.36,u+.36,y,y+.46,.068,shadow)
     for(let k=1;k<=3;k++)panel(u-.36,u+.36,y+.105*k,y+.105*k+.045,.095,foundation)
    }
   }
   else cap(a,b)
   const bays=min(13,floor(L/(flat?5.1:workshop?4.3:3.35)))
   const width=L/max(1,bays),front=i===longest||L>22,works=flat||workshop
   if(close&&L>6){
    // Rain leaders and simple corner boards follow the roof, including gables.
    const u=.25,r=top(loc(u,0)).y
    walls.rod(loc(u,grade(u)-.4,.16),loc(u,r-.13,.16),.065,.065,metal,5)
    if(!brick&&!flat)panel(L-.17,L,floorY,eave,.055,trim)
   }
   if(close&&flat&&bays){
    for(let j=0;j<=bays;j++){
     const u=cl(j*width,.2,L-.2)
     panel(u-.19,u+.19,floorY,eave-.6,.11,hues)
     panel(u-.19,u+.19,eave-.82,eave-.62,.13,trim)
    }
   }
   for(let level=0;level<levels;level++)for(let j=0;j<bays;j++){
    const x=(j+.5)*width,door=level===0&&front&&j===floor(bays/2)
    const loading=works&&!door&&L>12&&(workshop||(j+id+i)%5<2)
    const r=door?.55:loading?1.64:flat?min(width*.36,2.15):.67
    const ground=close&&level===0?grade(x):floorY
    const threshold=loading?min(floorY,ground+(flat?.94:.14)):max(ground+.12,min(floorY,ground+.8))
    const y0=(door||loading)?threshold:floorY+level*3.06+(flat?1.16:.81)
    const y1=y0+(door?2.35:loading?3.12:flat?min(height-2.5,3.26):1.55)
    const atlas=door?[488,144]:loading?[648,272]:flat?[184,288]:[8,160]
    const tint=C((id+j+level)%6===1?0xe0cdaf:0xffffff)
    face(x-r,x+r,y0,y1,.058,tint,atlas[0],720,atlas[1],288)
    if(close&&!loading){
     panel(x-r-.1,x+r+.1,y1,y1+.14,.094,brick?trim:metal)
     if(!door)panel(x-r-.07,x+r+.07,y0-.085,y0+.01,.11,trim)
    }
    if(close&&loading){
     slab(x-r-.15,x+r+.15,y0,.85,C(0xa4a196))
     panel(x-r-.15,x+r+.15,y0-.13,y0,.875,C(0x625d54))
     if(flat||(j+i)%4===0){
      for(const k of [-1,1]){
       const u=x+k*(r+.25),y=grade(u)
       walls.rod(loc(u,y-.33,.59),loc(u,y+.87,.59),.082,.082,C(0xc59233),5,true)
      }
     }
    }
    if(close&&level===0&&!door&&!loading&&(id+i+j)%4!==1){
     // Existing leaf atlas. A local sequence avoids advancing the terrain RNG.
     const col=C([0x708342,0x456144,0x526436,0x6c7432][(id+i)%4])
     for(let k=0;k<4;k++){
      const u=x+(k-1.5)*.54,r=.69+.23*sin(15*j+71*k+id)
      const y=grade(u)+r*.48,f=((id+j+k)%4)*.25+.002,v=((i+j+k)%2)*.25+.002
      const d=.45+.09*sin(k*7),s=(k%2?1:-1)*.34
      planting.quad(loc(u-r,y-r,d-s),loc(u+r,y-r,d+s),loc(u+r,y+r,d+s),loc(u-r,y+r,d-s),col.clone().multiplyScalar(.48),f,v,f+.246,v+.246,col)
     }
    }
    if(close&&door){
     const l=x-.99,h=x+.99,t=y1+.37
     walls.quad(loc(l,t),loc(h,t),loc(h,t-.26,.88),loc(l,t-.26,.88),metal)
     panel(l,h,t-.4,t-.26,.88,metal)
     for(const u of [l,h])walls.rod(loc(u,t-.92),loc(u,t-.32,.79),.032,.032,shadow,4)
     // Recessed foundations on sloping terrain need a short stoop.
     const drop=max(.1,y0-grade(x,.75))
     if(drop>.45)for(const u of [l,h]){
      for(const d of [.12,.84]){
       const y=y0-(d-.12)*drop/.72
       walls.rod(loc(u,y-.22,d),loc(u,y+.84,d),.037,.037,metal,4)
      }
      walls.rod(loc(u,y0+.84,.12),loc(u,y0+.84-drop,.84),.046,.046,metal,4)
     }
     const steps=cl(Math.ceil(drop/.19),1,6)
     for(let k=0;k<steps;k++){
      slab(l,h,y0-drop*k/steps,.9*(k+1)/steps,C(0xa89d8f),.9*k/steps)
     }
    }
   }
  })
 }
 walls.obj(buildingMaterial,true)
 markers.obj(vmat,false)
 planting.obj(leavesMat,false,false)
}
