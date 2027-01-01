()=>{
 const old=camera
 camera=q=>{
  if(!storm||time<40.7&&snag)return old(q)
  let focus=20057,eye,target
  if(window.comparison){
   eye=track.at(20052,18,1.92)
   target=track.at(20057,0,-1.87)
   cam.fov=44
  }else if(time>=40.7){
   let u=cl((time-40.7)/.32)
   eye=track.at(20067-7*u,18+2*u,4+3*u)
   target=track.at(20053,.7,-2.45)
   cam.fov=52
  }else{
   let u=cl((time-20.5)/5.3)
   eye=track.at(20029+6*u,17,0).setY(q.level+5.56-2.46*u)
   target=track.at(20043-9*u,1.5).setY(q.level+.64)
   focus=20039
   cam.fov=56
  }
  cam.position.copy(eye);cam.lookAt(target);cam.updateProjectionMatrix();sky.position.copy(eye)
  return focus
 }
}
