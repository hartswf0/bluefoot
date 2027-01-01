// Active chair in the same world scale as the full route. Local +Z is forward.
// p marks the midpoint between caster and rear axle. Distances are wheel travel.
function makeSeat(){
 const chair=makeChair(scene,2),root=chair.root
 const jacket=root.getObjectByName('jacket'),face=root.getObjectByName('face')
 const uppers=root.children.filter(m=>m.name==='upper')
 const sleeves=root.children.filter(m=>m.name==='lower'),palms=root.children.filter(m=>m.name.startsWith('hand'))
 const direction=V()
 // Hide the rear pouch and backrest that would occlude the rider's lap.
 const frameMesh=root.getObjectByName('frame'),full=frameMesh.geometry
 const front=full.clone(),pos=full.attributes.position,ix=full.index.array,keep=[]
 const rear=i=>pos.getZ(i)<-.09&&pos.getY(i)>.435
 for(let i=0;i<ix.length;i+=3){
  if(rear(ix[i])||rear(ix[i+1])||rear(ix[i+2]))continue
  keep.push(ix[i],ix[i+1],ix[i+2])
 }
 front.setIndex(keep)
 const lap=new T.Mesh(new T.SphereGeometry(1,24,12),new T.MeshStandardMaterial({color:0xbd6119}))
 lap.scale.set(.21,.105,.41);lap.position.set(0,.55,-.345);root.add(lap)
 const zip=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:16},(_,i)=>{
  const a=.118*i
  return V(0,.55+.106*Math.sin(a),-.345+.411*Math.cos(a))
 })),18,.005,6),new T.MeshStandardMaterial({color:0x572834}))
 root.add(zip)
 const mid=.100,up=V(0,1,0),X=V(),Y=V(),frame=new T.Matrix4()
 const eye=V(),target=V()
 function seat({p,forward,distance,time,speed,mode}){
  root.visible=mode!=='off'
  if(!root.visible)return
  const eyes=mode==='eyes'
  face.visible=!eyes;jacket.visible=!eyes
  for(const arm of uppers)arm.visible=!eyes
  frameMesh.geometry=eyes?front:full;lap.visible=zip.visible=eyes
  X.crossVectors(up,forward).normalize()
  Y.crossVectors(forward,X).normalize()
  root.quaternion.setFromRotationMatrix(frame.makeBasis(X,Y,forward))
  root.position.copy(p).addScaledVector(forward,-mid)
  chair.update(distance,time)
  // In the forward view, crop the sleeves to enter at the lower corners,
  // preserving the exact hand-rim contact. update() restores the full IK.
  if(eyes)for(let i=0;i<2;i++){
   const point=palms[i].position,sleeve=sleeves[i]
   direction.set(-Math.sign(point.x)*.29,-.23,.94).normalize()
   sleeve.position.copy(point).addScaledVector(direction,-.32)
   sleeve.quaternion.setFromUnitVectors(up,direction)
  }
  // Preserve a steady horizon while the arms recover. A small fore-aft
  // transfer is coupled to the torso's push rather than a free-running bob.
  const pitch=jacket.rotation.x
  eye.copy(root.position).addScaledVector(Y,1.135-.021*pitch).addScaledVector(forward,-.626+.08*pitch)
  target.copy(eye).addScaledVector(forward,6).addScaledVector(Y,-1.74)
  return {eye,target}
 }
 return seat
}
