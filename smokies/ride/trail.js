function trailArt(){
 let litter=new Batch,joins=new Batch,co=C(0x484432)
 for(let d=19301;d<20160;d+=.14){
  let o=(rand()>.5?1:-1)*R(.28,1.62);
  if(rand()<.37&&abs(o)<1.19)continue
  let p=P(d,o,.018),a=R(0,PI),q=V(sin(a),0,cos(a)),l=V(cos(a),0,-sin(a)),sz=R(.024,.078),c=C(pick([0xc68c34,0x9a5d28,0xecbb4e,0x9d4119,0xcc6122,0xd0a656,0xe59941]));
  q.multiplyScalar(sz);l.multiplyScalar(.64*sz);let e=p.clone().sub(q),b=p.clone().add(q);litter.quad(e,p.clone().sub(l),b,p.clone().add(l),c)
 }
 for(let i=0;i<336;i++){
  let d=19606+i;
  for(let j=0;j<7;j++){
   let s=d+j/7;let a=P(s,-1.74,.004),b=P(s,1.74,.004);
   joins.quad(a,b,P(s+.008,1.74,.004),P(s+.008,-1.74,.004),co)
  }
 }
 litter.obj(vmat);joins.obj(vmat);
 // Conceptual greenway trail markers. Station in projected km.
 for(let [d,title,small] of [[19370,'WALLAND GAP','TOWNSEND   ↑'],[19602,'LITTLE RIVER','WALLAND GAP'],[19964,'TOWNSEND','GREENWAY   ↑']]){
  let p=P(d,-2.16),b=P(d+1,-2.16),h=Y(p.x,p.z),az=atan2(b.x-p.x,b.z-p.z);
  let g=new Batch,dx=V(cos(az),0,-sin(az)),dy=V(0,1,0);p.y=max(h,p.y)
  let y=p.y
  function loc(x,z){return p.clone().addScaledVector(dx,x).addScaledVector(dy,z)}
  for(let sign of [-1,1])g.rod(loc(.28*sign,h-y-.69),loc(.28*sign,1.91),.071,.071,C(0x5f402d),4,true);
  let a=loc(0,1.34),[ctx,tx]=tex(512,768);
  ctx.fillStyle='#17403b';ctx.fillRect(0,0,512,768);ctx.strokeStyle='#dac685';ctx.lineWidth=6;ctx.strokeRect(15,15,482,738);ctx.beginPath();ctx.moveTo(70,245);ctx.lineTo(176,135);ctx.lineTo(217,176);ctx.lineTo(310,65);ctx.lineTo(438,245);ctx.stroke();ctx.fillStyle='#fff3cf';ctx.textAlign='center';ctx.font='bold 53px Arial';ctx.fillText(title,256,346,438);ctx.font='32px Arial';ctx.fillText(small,256,415);ctx.fillStyle='#dbb36e';ctx.fillRect(82,480,348,4);ctx.font='bold 90px Georgia';ctx.fillText((d/1000).toFixed(1),256,611);ctx.font='bold 28px Arial';ctx.fillText('KM    /    FROM MARYVILLE',256,685,434);
  let obj=add(new T.BoxGeometry(.73,1.095,.112),[mat({color:0x61462a}),mat({color:0x61462a}),mat({color:0x61462a}),mat({color:0x61462a}),mat({map:tx}),mat({color:0x584536})],true);obj.position.copy(a);obj.rotation.y=az+PI;g.obj(vmat,true)
 }
}

let riderShadows=[]
function addContact(g){

 let extra=[];
 let uniforms={L:{value:sunvec},O:{value:V()},N:{value:V()}};
 let m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,depthFunc:T.LessDepth,vertexShader:`
 uniform vec3 L,O,N;
 void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;w-=L*max(0.,dot(w-O,N)/dot(N,L));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:'void main(){gl_FragColor=vec4(.12,.075,.062,.37);}'});
 g.traverse(o=>{if(!o.isMesh||o.material.transparent)return;
 let q=new T.Mesh(o.geometry,m);q.matrixAutoUpdate=false;q.frustumCulled=false;q.renderOrder=2;scene.add(q);extra.push(q);q.matrix=o.matrixWorld});
 riderShadows.push(uniforms);return extra
}
function castRider(i,p,a,b,d){let u=riderShadows[i];u.O.value.copy(p);u.O.value.y+=.005;let f=b.clone().sub(a);u.N.value.set(-f.y*f.x,1,-f.y*f.z).normalize()}

function attachRider(i){
 let g=new T.Group;scene.add(g);let ride=addBike(g,i);addContact(g);ride.group=g;return ride
}
let visitors;
function addVisitors(){visitors=[makeDogwalk(scene),makeStroller(scene)];for(let o of visitors)o.casts=addContact(o.root)}
function showVisitors(v,station,live){
 let ds=walkersAt(v);
 for(let i=0;i<2;i++){
  let o=visitors[i],speed=i?1.15:1.35,s=ds[i],off=i?.77:.46;
  let visible=cam.position.distanceTo(P(s,off,1))<165;
  o.root.visible=visible;for(let a of o.casts)a.visible=visible;
  if(!visible)continue;
  let p=P(s,off,.009),a=P(s+.5,off),b=P(s-.5,off);
  o.update(v*speed,v);o.root.position.copy(p);o.root.rotation.set(-Math.atan(b.y-a.y),atan2(b.x-a.x,b.z-a.z),0,'YXZ');
  castRider(i+2,p,a,b,s)
 }
}
