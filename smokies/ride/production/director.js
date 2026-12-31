()=>{
 if(location.pathname.endsWith('clear-span.html')){
  const frame=camera
  let shot,u
  camera=q=>{
   let s=frame(q),f=track.at;if(seatView==='above')chair({mode:'off'})
   function shoot(eye,at,lens){
    cam.position.copy(eye);cam.fov=lens;cam.lookAt(at)
    sky.position.copy(eye);cam.updateProjectionMatrix()
   }
   const along=f(s+5).sub(f(s-5)).setY(0).normalize(),left=V(along.z,0,-along.x)
   function crane(d,x,y){return f(s,0,y).addScaledVector(along,d).addScaledVector(left,x)}
   if(shot==='opening'){
    shoot(crane(-27+13*u,6+5*sin(u*PI),22-14*u),crane(15,0,-.25),50)
   }else if(shot==='push'){
    shoot(crane(-4.85+1.75*u,.51-.9*u,1.22-.29*u),crane(2,-.55,.84),48)
   }else if(shot==='through'){
    shoot(crane(-.8,-.45,1.12),crane(5,-.45,.12),77)
   }else if(shot==='side'){
    shoot(crane(-2.6+4.1*u,-1.43,.69+.1*u),crane(.07,-.45,.72),65)
   }else if(shot==='leave'){
    shoot(crane(3.9+.45*u,-.17,1.2+u*.34),crane(-.6,-.45,.91),52)
   }else if(shot==='runout'){
    shoot(crane(-23,6.5-5*u,9+21*u),crane(2-16*u,0,.2),58)
   }
   return s
  }
  window.take=([kind,x,s,t])=>{
   shot=kind;u=x;roll.seek(s);roll.t=(s-20008)*.58+19
   seatView=kind==='through'?'eyes':kind==='opening'||kind==='runout'?'above':'follow'
   draw()
  }
  return
 }
 let shot,u
 window.prepare=k=>{
  shot=k;reset(({family:0,creek:5400,meadow:9656,bend:15871,enter:19814,finish:23869})[k]??19840)
  view=['opening','runout'].includes(shot)?'eyes':'chase';lastShadow=null
 }
 pointView=()=>{
  const s=me.s,drone=view==='eyes',d=drone?32:6
  const f=P(s+d).sub(P(s-d)).setY(0).normalize(),n=V(f.z,0,-f.x)
  const at=(l,o,h)=>P(s,0,h).addScaledVector(f,l).addScaledVector(n,o)
  function look(a,b,fov){return {s,from:at(...a),to:at(...b),fov}}
  switch(shot){
  case 'family':return look([-6.1+2*u,.95-1.2*u,1.21+.41*u],[3,-.35,1.13],53)
  case 'creek':return look([-4.3,-1.32+.85*u,.65+.6*u],[2,-.51,.88],54)
  case 'meadow':return look([-12+u*4,4+u*7,7+u*14],[14-17*u,1,0],52)
  case 'bend':return look([-4.4,1.17-1.3*u,1.48],[3,-.41,1.1],50)
  case 'enter':return look([-6+u*2,1.16-1.41*u,1.72],[4,0,1],49)
  case 'opening':return look([-34,11,31-11*u],[15,0,0],55)
  case 'runout':return look([-27,-7,20+14*u],[12,0,0],57)
  case 'finish':return look([-5-13*u,.36+1.6*u,1.43+u*u*12],[2,0,1],52)
  }
 }
 window.take=([kind,x,source,t])=>{
  u=x
  while(pop.time+.1<=t+.00001)pop.tick(.1)
  let dt=t-pop.time,save=[]
  for(let a of pop.all){
   save.push([a,a.s,a.dist,a.side])
   a.s+=a.dir*a.v*dt;a.dist+=a.v*dt
   if(a.pass)a.side=cl(a.side+(a.pass.back?-1:1)*dt/1.27)
  }
  if(view==='eyes')me.s=source
  pop.time+=dt;draw();pop.time-=dt
  for(let [a,s,d,side] of save){a.s=s;a.dist=d;a.side=side}
 }
}
