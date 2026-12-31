// Adjacent bays rotate in response to shared support settlements. Settlement,
// displaced stone and the cut bank all follow the same replayable trace.
function makeCrossing(track){
 const f=lines.C=track.at,monitors=[19845,20021,20057,20217]
 const bays=[],bents=[],guards=[]
 const delta=(s,q)=>monitors.reduce((v,m,i)=>{
  const amount=i===0||i===3?1.52:3.64
  return v+amount*q.ends[i].drop*(1-ease(abs(s-m),.1,i===3?7:8))
 },0)
 const joints=[west,19845]
 while(joints.at(-1)<20021)joints.push(min(20021,joints.at(-1)+9))
 joints.push(20057)
 while(joints.at(-1)<20190)joints.push(min(20190,joints.at(-1)+9))
 joints.push(20199,20208,20217,east)
 buildWorks('C',{
  assemble(piece){
   for(let [j,s] of joints.entries()){
    let t=joints[j+1]
    if(t)piece(s,t,s>=20190?'pave':s===20021?'truss':'steel')
   }
  },
  mount(rg,origin,s,t){
   let d=f(t).sub(origin),len=d.length(),axis=V(d.z,0,-d.x).normalize(),pitch=Math.asin(d.y/len)
   bays.push(q=>{
    rg.quaternion.setFromAxisAngle(axis,pitch-Math.asin(cl((d.y+delta(s,q)-delta(t,q))/len,-1,1)))
    rg.position.y=origin.y-delta(s,q)
   })
  }
 })
 for(let s of joints){
  if(s>20190){
   // Continue the load path beneath the paved end. The cap and paired
   // foundation shafts become visible when a hollow opens beneath the slab.
   const slab=new Batch
   bar(slab,f(s,-1.65,-.32),f(s,1.65,-.32),.68,.35,C(0x938d80))
   for(const x of [-1.18,1.18])slab.rod(f(s,x,-4.7),f(s,x,-.42),.22,.22,C(0x939080),10,true)
   bents.push({s,obj:slab.obj(vmat,true)})
   continue
  }
  const g=new Batch,heavy=seats.includes(s),w=heavy?2.11:1.68
  bar(g,f(s,-w,-.825),f(s,w,-.825),heavy?.99:.62,.38,C(0xb8b19a))
  for(let sign of [-1,1]){
   const x=sign*(heavy?1.36:1.13),a=f(s,x,-.94),b=a.clone()
   b.y=min(bed(s,x)-3.6,a.y-1)
   g.rod(b,a,heavy?.38:.21,heavy?.38:.21,C(heavy?0x9e927d:0x733c31),12,true)
   g.rod(a,f(s,x,-1.27),heavy?.42:.26,heavy?.42:.26,C(0x453b36),12)
   bar(g,f(s,x-.28,-.59),f(s,x+.28,-.59),.46,.1,C(0x1e3436))
   if(a.y-bed(s,x)>2.4)bar(g,f(s,x,-1.16),f(s,-x,-3.23),.127,.132,C(0x773928))
  }
  bents.push({s,obj:g.obj(vmat,true)})
 }
 const block=new T.IcosahedronGeometry(1,0),m=mat({flatShading:true}),dummy=new T.Object3D
 for(let [i,s] of monitors.entries()){
  const bearing=i===1||i===2,w=bearing?3.75:3,r=bearing?5:4
  const rocks=[],layer=new Batch,weights=[]
  function patchAt(a,b,key=0){
   weights.push(sampleLoss(a,b))
   return f(a,b).setY(bed(a,b)+.032-key)
  }
  // Subdivide on exactly the same diagonals as the terrain. The outer return
  // turns down into the soil. Each vertex shares its soil displacement.
  for(let a=s-r;a<s+r;a++)for(let b=-w;b<w;b+=.25){
   const col=C(0x786954).multiplyScalar(R(.76,1.1))
   layer.quad(patchAt(a,b),patchAt(a,b+.25),patchAt(a+1,b+.25),patchAt(a+1,b),col)
   if(a===s-r||a===s+r-1){
    let u=a===s-r?a:a+1
    layer.quad(patchAt(u,b),patchAt(u,b+.25),patchAt(u,b+.25,.72),patchAt(u,b,.72),col)
   }
   if(b===-w||b===w-.25){
    let v=b===-w?b:b+.25
    layer.quad(patchAt(a,v),patchAt(a+1,v),patchAt(a+1,v,.72),patchAt(a,v,.72),col)
   }
  }
  // Variable, staggered gradation, including smaller interstitial stones.
  for(let row=0;row<2;row++){
   let stride=row?.345:.473
   for(let a=s-r+.08;a<s+r;a+=stride){
    for(let b=-w+.08+R(0,.31);b<w;b+=stride){
     let size=row?R(.096,.182):R(.225,.334)
     const limit=(bearing?4:3.2)-size*1.12-.05
     let o=cl(b+R(-.145,.145),-limit,limit),st=a+R(-.14,.14)
     if(i===3&&abs(o)<1.79+size*1.12)continue
     const point=f(st,o).setY(bed(st,o)+size*R(.06,.31))
     dummy.position.copy(point)
     dummy.rotation.set(R(0,2),R(0,5),R(0,2))
     dummy.scale.set(size,size*R(.62,.99),size*R(.82,1.11))
     dummy.updateMatrix()
     rocks.push({matrix:dummy.matrix.clone(),y:point.y,fall:sampleLoss(st,o)})
    }
   }
  }
  const rock=new T.InstancedMesh(block,m,rocks.length),filter=layer.obj(vmat)
  rock.castShadow=rock.receiveShadow=true;scene.add(rock)
  rocks.forEach((item,j)=>rock.setColorAt(j,C(pick([0x716e65,0x98928a,0x767365,0x5c615b,0xab9d89])).multiplyScalar(R(.67,1.18))))
  const pos=filter.geometry.attributes.position,basePos=pos.array.slice()
  let prev=-1
  guards.push(end=>{
   rock.visible=filter.visible=end.eff>0
   if(!rock.visible||prev===end.loss)return
   prev=end.loss
   // Mesh follows the depression, with the keyed perimeter left higher.
   for(let j=0;j<weights.length;j++)pos.setY(j,basePos[j*3+1]-weights[j]*end.loss)
   pos.needsUpdate=true
   filter.geometry.computeVertexNormals()
   rocks.forEach(({matrix,y,fall},j)=>{
    matrix.elements[13]=y-fall*end.loss
    rock.setMatrixAt(j,matrix)
   })
   rock.instanceMatrix.needsUpdate=true
  })
 }
 return q=>{
  for(let fn of bays)fn(q)
  for(let {obj,s} of bents)obj.position.y=-delta(s,q)
  guards.forEach((fn,i)=>fn(q.ends[i]))
 }
}
