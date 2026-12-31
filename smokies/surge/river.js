// Little River. Reversible stage surface and debris choreography, not a flow solver.
// Distances are in scene metres. Water rises through the terrain. Nearby flow
// follows a tangent of the mapped channel with a weak illustrative slope.
function makeFlood(){
 const station=20039.11,hub=P(station),here=V(hub.x,0,hub.z)
 const anchor=D.flow.reduce((a,b,i)=>Math.hypot(b[0]-hub.x,b[2]-hub.z)<Math.hypot(D.flow[a][0]-hub.x,D.flow[a][2]-hub.z)?i:a,0)
 const tangent=W(anchor+9).sub(W(anchor-9)).setY(0).normalize()
 const out=V(tangent.z,0,-tangent.x),yaw=-atan2(tangent.z,tangent.x)
 const slope=.00425,loc=(x,z,y=0)=>V(hub.x+x*tangent.x+z*out.x,y,hub.z+x*tangent.z+z*out.z)
 let rng=1253
 const rnd=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296),between=(a,b)=>mix(a,b,rnd())
 const target=new T.WebGLRenderTarget(small?240:448,small?176:264),mirror=new T.PerspectiveCamera,VP=new T.Matrix4()
 const N=128,buf=new Uint8Array(N*N*4)
 for(let i=0;i<buf.length;i++)buf[i]=floor(rnd()*256)
 const noise=new T.DataTexture(buf,N,N,T.RGBAFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter
 noise.generateMipmaps=true;noise.needsUpdate=true
 const uni={VP,mirrorTex:target.texture,lit:sunvec,field:noise,base:287,storm:0,clock:0,distanceRun:0,trunk:new T.Vector4(400,500,1,0),boulder:0,eddy:new T.Vector2(0,2),mirrorOn:0,rainfall:0}
 const uniforms=Object.fromEntries(Object.keys(uni).map(k=>[k,{value:uni[k]}]))
 const wet=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
   varying vec3 point;varying vec2 at;varying float depth;
   uniform float base,storm,clock,distanceRun;
   void main(){
     at=uv;point=position;
     float x=at.x+distanceRun;
     float wave=sin(1.7*x+at.y*1.4+.5*sin(at.y*2.))*.47+
       sin(3.1*x-at.y*1.8-clock*1.7)*.25+sin(x*.82+at.y*.94)*.50;
     point.y=base+at.x*.00425+wave*(.019+.135*storm);
     depth=point.y-position.y;
     gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,fragmentShader:`
   varying vec3 point;varying vec2 at;varying float depth;
   uniform sampler2D field,mirrorTex; uniform mat4 VP;
   uniform float clock,distanceRun,storm,boulder,mirrorOn,rainfall;
   uniform vec2 eddy;uniform vec3 lit;uniform vec4 trunk;
   vec4 noiseAt(vec2 p){return texture2D(field,p/128.);}
   void main(){
     vec3 E=cameraPosition-point;
     float d=length(E);E/=max(.001,d);
     vec2 v=at-eddy;
     float lengthwise=v.x+.26*v.y;
     float lateral=v.y+.25*sin(.8*v.x);
     float wake=exp(-abs(lengthwise)*.074-abs(lateral)*.28)
               *(1.-smoothstep(-.6,4.,lengthwise))*boulder;
     vec2 xy=vec2(at.x+distanceRun,at.y);
     vec4 broad=noiseAt(xy*vec2(.25,.35));
     vec2 st=xy+vec2(.62,.55)*(broad.rg-.5)+vec2(0.,.35*sin(at.x*.59+clock));
     st.y+=wake*sin(st.x*1.26+clock)*.65;
     vec4 line=noiseAt(st*vec2(.90,3.)+vec2(0.,clock*.17));
     vec4 fine=noiseAt(st*vec2(4.2,12.7)+clock*.34);
     vec4 grain=noiseAt(st*vec2(18.,28.)-clock*.44);
     vec2 grad=(broad.gb-.5)*.32+(line.rg-.5)*.35+(fine.ba-.5)*.27+(grain.rg-.5)*.2;
     vec3 normal=normalize(vec3(grad.x*(.38+storm+wake),1.,grad.y*(.43+storm+wake)));
     float fresnel=.065+.77*pow(1.-clamp(dot(normal,E),0.,1.),3.);
     vec3 r=reflect(-E,normal);
     vec4 clip=VP*vec4(point,1.);
     vec2 uv=clip.xy/max(.001,clip.w)*.5+.5+grad*.105;
     float border=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
     vec3 sky=mix(vec3(.058,.086,.064),vec3(.67,.75,.77),smoothstep(-.08,.36,r.y+grad.x*.25));
     vec3 refl=mix(sky,texture2D(mirrorTex,uv).rgb,smoothstep(.005,.10,border)*mirrorOn);
     vec3 river=mix(vec3(.14,.165,.109),vec3(.013,.103,.114),smoothstep(.05,1.4,depth));
     vec3 silt=mix(vec3(.291,.202,.126),vec3(.115,.092,.071),broad.a);
     vec3 shade=mix(river,silt,smoothstep(.06,.86,storm));
     vec3 rgb=mix(shade*(.6+line.b*.29+broad.g*.37),refl,fresnel);
     float flank=1.-smoothstep(0.,.72,depth);
     vec2 branch=at-trunk.xy;
     float reach=clamp(dot(branch,trunk.zw),0.,8.2);
     float rim=length(branch-trunk.zw*reach);
     float contact=1.-smoothstep(.025,.52,rim+.11*(broad.r-.5));
     float disturbed=1.-smoothstep(.18,1.27,rim+.54*(line.r-.5));
     float turbulence=storm*(.25+.38*flank)+flank*.09+wake*.64+disturbed*.36;
     rgb*=1.-.53*contact;
     // A diffuse occlusion band follows the BR10 truss when viewed in flood.
     #ifdef C2_SECTION
       vec2 seatDir=vec2(.9025,.4306);
       vec2 rel=point.xz-vec2(340.57,126.28);
       float under=(1.-smoothstep(1.5,3.9,abs(dot(rel,vec2(-seatDir.y,seatDir.x))))) *
                   (1.-smoothstep(16.,21.,abs(dot(rel,seatDir))));
       rgb*=1.-.42*under*smoothstep(290.,297.,point.y);
     #endif
     float froth=.42*line.a+.26*fine.g+.23*broad.r+.19*grain.b;
     float foam=smoothstep(.99,1.125,froth+turbulence);
     rgb=mix(rgb,vec3(.87,.84,.74)*(.68+.32*fine.r),foam*.94*(1.-.69*contact));
     float sheen=pow(max(0.,dot(lit,r)),220.);
     rgb+=vec3(1.,.86,.57)*sheen*(1.8-rainfall*1.44);
     rgb+=vec3(.33,.37,.38)*rainfall*smoothstep(.89,1.,grain.a);
     rgb=mix(rgb,vec3(.47,.54,.56),smoothstep(49.,235.,d)*.92);
     gl_FragColor=vec4(rgb,1.);
     #include <colorspace_fragment>
   }`})
 if(typeof valleySky==='function')wet.defines={C2_SECTION:1}
 const g=new T.BufferGeometry,lines=[],attrib=[],st=[]
 // Concentrate crest geometry at the impact site and ease off in the distance.
 function axis(lower,upper,focus){
  const a=[]
  for(let v=lower;v<=upper;v+=mix(small?.72:.55,2.9,sm((abs(v)-focus)/48)))a.push(v)
  return a
 }
 const xs=axis(-246,245,42),zs=axis(-95,115,28),nx=xs.length-1,nz=zs.length-1
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=xs[i],z=zs[j],p=loc(x,z),k=attrib.length/3
  attrib.push(p.x,Y(p.x,p.z),p.z);st.push(x,z)
  if(i&&j)lines.push(k-nz-2,k-1,k,k-nz-2,k,k-nz-1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(attrib,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(lines)
 const sheet=add(g,wet);sheet.frustumCulled=false
 function reflected(level,enable){
  const cp=cam.position
  uniforms.mirrorOn.value=0
  if(!enable||cp.y<level+.15||cp.y>level+27)return
  const eye=cp.clone(),look=cam.getWorldDirection(V())
  eye.y=2*level-eye.y;look.y*=-1
  mirror.position.copy(eye);mirror.up.set(0,-1,0);mirror.lookAt(eye.add(look))
  mirror.aspect=cam.aspect;mirror.fov=cam.fov+14;mirror.near=.16;mirror.far=410
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
  const plane=new T.Plane(V(0,1,0),-level+.22).applyMatrix4(mirror.matrixWorldInverse)
  const c=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),e=mirror.projectionMatrix.elements
  let q=new T.Vector4(Math.sign(c.x)/e[0],Math.sign(c.y)/e[5],-1,(1+e[10])/e[14])
  c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w
  VP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  const save=renderer.getRenderTarget(),scale=sky?.scale.x,update=renderer.shadowMap.needsUpdate
  sheet.visible=false;renderer.shadowMap.needsUpdate=false
  if(sky)sky.scale.setScalar(.18)
  renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(save)
  if(sky)sky.scale.setScalar(scale)
  sheet.visible=true;renderer.shadowMap.needsUpdate=update;uniforms.mirrorOn.value=1
 }
 // Branch forks grow along the taper of each trunk. The root wad sits
 // at the downstream end, which is the point of contact with the bank.
 const wood=mat({vertexColors:true,side:T.DoubleSide,flatShading:true})
 function stem(length,radius,hero=false){
  const batch=new Batch(),bark=C(hero?0x623c24:0x422b1f).multiplyScalar(between(.74,1.16)),inner=C(0xd19a61)
  const rod=(a,b,r1,r2,c,facets=6)=>batch.rod(a,b,r1,r2,c,facets,true)
  const center=u=>V(length*u,.64*radius*sin(4*u),radius*(1.1*sin(5*u)-u))
  const scale=u=>radius*(1-.74*u)
  const parts=hero?10:4
  for(let k=0;k<parts;k++){
   const u=k/parts,v=(k+1)/parts
   rod(center(u),center(v),scale(u),scale(v),bark.clone().multiplyScalar(between(.84,1.16)),hero?10:6)
   for(let j=0;j<(hero?9:2);j++){
    const a=between(0,TAU),d=V(0,cos(a),sin(a))
    rod(center(u).addScaledVector(d,scale(u)*.91),center(v).addScaledVector(d,scale(v)*.91),
        radius*.078,radius*.051,j%5?bark.clone().multiplyScalar(.54):inner,4)
   }
  }
  rod(center(1),center(1).add(V(.045,0,0)),scale(1),scale(1),inner)
  rod(center(0),V(-.08,0,0),radius,radius*.84,inner)
  const branch=(p,dir,len,width,remaining)=>{
   let a=p.clone().addScaledVector(dir,len*.45)
   let bend=dir.clone().add(V(between(-.45,.45),between(-.4,.47),between(-.36,.36))).normalize()
   let b=a.clone().addScaledVector(bend,len*.55)
   rod(p,a,width,width*.73,bark);rod(a,b,width*.73,width*(remaining?.36:.16),bark)
   if(remaining){
    let twig=V(between(.2,1),between(-.35,1),between(-1,1)).normalize()
    branch(a,twig,len*.51,width*.51,remaining-1)
    branch(b,bend,len*.42,width*.43,remaining-1)
   }else rod(b,b.clone().addScaledVector(bend,.037),width*.16,width*.13,inner,4)
  }
  for(let j=0;j<(hero?14:4);j++){
   let a=TAU*j/(hero?14:4)
   branch(V(.1,0,0),V(between(-.68,.08),sin(a),cos(a)).normalize(),radius*between(1.65,3.45),radius*between(.16,.41),hero?1:0)
  }
  for(let k=0;k<(hero?9:3);k++){
   let u=between(.35,.94),a=between(-.16,PI+.16)
   branch(center(u),V(between(.1,.8),sin(a),cos(a)).normalize(),between(.08,.215)*length,scale(u)*between(.36,.67),hero?2:1)
  }
  return batch.obj(wood,false,false)
 }
 const lead=stem(8.2,.31,true)
 // On both low alternatives a snag is the assumed collector at high
 // stage. When the pavement is deep underwater it cannot catch a
 // floating tree by itself. Its location and height are illustrative.
 const snag=(()=>{
  const b=new Batch(),p=P(station-.8,2.50),wet=C(0x412a19),scar=C(0x956f44)
  const at=(u,h,v)=>V(p.x+u*tangent.x+v*out.x,h,p.z+u*tangent.z+v*out.z)
  const root=at(0,Y(p.x,p.z)-.6,.09),fork=at(.13,294.31,-.05)
  b.rod(root,fork,.307,.213,wet,8,true)
  b.rod(fork,at(-.39,296.38,.14),.21,.13,wet,7,true)
  b.rod(at(-.39,296.38,.14),at(-.48,296.98,.25),.127,.033,scar,5,true)
  b.rod(fork,at(.85,295.98,.55),.14,.061,wet,6,true)
  b.rod(at(.85,295.98,.55),at(1.02,296.36,.55),.058,.015,scar,5,true)
  b.rod(at(-.23,295.74,.1),at(-.91,296.16,.44),.07,.02,wet,5,true)
  for(let i=0;i<7;i++){
   const a=i*2.4
   b.rod(root.clone().add(V(0,1.35,0)),at(.62*cos(a),root.y,.62*sin(a)),.13,.07,wet,5)
  }
  return b.obj(wood,true)
 })()
 const bundle=Array.from({length:12},(_,i)=>({
  log:stem(between(1.65,5.7),between(.069,.20)),side:between(.36,3.2),along:between(-2,1.3),angle:between(-.73,.76),delay:1.1+i*.48
 }))
 const drift=Array.from({length:27},(_,i)=>({
  log:stem(between(.8,4.6),between(.046,.17)),x:between(-91,94),z:between(25,60),angle:between(-1,1),spin:between(-.32,.32)
 }))
 function pivot(log,x,z,y,angle,roll,tip){
  log.position.copy(loc(x,z,y+x*slope))
  log.rotation.set(roll,yaw+angle,tip,'YXZ')
 }
 // The spray is a sequence of short ballistic arcs based at the strike,
 // with a denser burst when the root ball first touches the structure.
 const count=small?350:720
 const splash=new T.BufferGeometry(),drops=new Float32Array(count*3)
 const profile=Array.from({length:count},()=>[rnd(),between(-1.7,1.7),between(1.7,5.6),between(.48,1.5),between(.1,1.4)])
 splash.setAttribute('position',new T.BufferAttribute(drops,3))
 const mist=new T.Points(splash,new T.PointsMaterial({color:0xf1f1dc,size:.045,opacity:.62,transparent:true,depthWrite:false}))
 scene.add(mist);mist.frustumCulled=false
 function spray(t,power,x,z,y){
  mist.visible=power>.01
  if(!mist.visible)return
  mist.material.opacity=.65*cl(power)
  for(let j=0;j<count;j++){
   const [u,v,a,b,c]=profile[j],life=a*.205*power,dt=(u+t/(a*.205))%1*life
   const pos=loc(x-.13+v*c-2.8*dt,z+.3+c+v*dt,y+dt*(a*power-4.905*dt))
   pos.toArray(drops,j*3)
  }
  splash.attributes.position.needsUpdate=true
 }
 const rainGeo=new T.BufferGeometry(),rainfall=[]
 for(let j=0;j<(small?1900:4600);j++){
  const x=between(-21,21),y=between(-16,16),z=between(-21,21)
  rainfall.push(x,y,z,x-.11,y-.5,z+.03)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(rainfall,3))
 const rainMat=new T.ShaderMaterial({depthWrite:false,transparent:true,uniforms,vertexShader:`
   uniform float clock,rainfall;
   varying float alpha;
   void main(){
     vec3 drift=vec3(-3.41,-15.,1.01)*clock;
     vec3 end=vec3(-.11,-.5,.03)*mod(float(gl_VertexID),2.);
     vec3 p=mod(position-end+drift+vec3(21.,16.,21.),vec3(42.,32.,42.))-vec3(21.,16.,21.)+end;
     alpha=(1.-smoothstep(10.,17.,length(p)))*rainfall*.32*smoothstep(1.,4.,length(p));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`
   varying float alpha;
   void main(){gl_FragColor=vec4(.784,.88,.94,alpha);}`})
 const linesRain=new T.LineSegments(rainGeo,rainMat)
 linesRain.frustumCulled=false;scene.add(linesRain)
 return function updateFlood({time,level,surge=0,jam=0,option='X',deck=290.87,offset=0,rain=0,impact=-100,riding=false,mirror=true,travel,cut=false,wood:showWood=true,snagAt=null}){
  sheet.visible=!cut
  snag.visible=!cut&&showWood&&(option==='X'||option==='A')
  if(cut||!showWood){
   lead.visible=mist.visible=linesRain.visible=false
   for(let a of [...drift,...bundle])a.log.visible=false
   if(cut)return
   jam=0
  }
  const t=time,flow=travel??(t*(riding?.68:3.5)),high=!snagAt&&(option==='C'||impact<-90)
  uniforms.clock.value=t;uniforms.base.value=level;uniforms.distanceRun.value=flow
  uniforms.storm.value=surge;uniforms.rainfall.value=rain
  const edge=offset+(option==='C'?2.2:1.8)
  const rel=(snagAt?snagAt.clone():P(station,edge)).sub(here).setY(0),X=rel.dot(tangent),Z=rel.dot(out)
  const age=high?t-23:impact,driftIn=max(0,-age)
  const reach=high?-age*3.5:driftIn*3.5
  // At the top stage even the high span has little room below its
  // girders. Keep the C trunk in the riverward corridor, not through steel.
  const shore=Z+(high?2+min(53,.012*reach*reach):min(46,.11*reach+.018*reach*reach))
  const strike=age<=0||high?0:Math.exp(-age*3)*sin(age*13)
  const jammed=!high&&age>0
  const wash=jammed?sm((.52-jam)/.52)*sm((age-10)/2):0
  const x=X+reach-.38*strike-38*wash,z=shore+12*wash
  const body=level+x*slope
  const heading=high?.02:.31+.83*sm((age+.85)/3)+.16*strike
  const atLog=loc(x,z),groundY=Y(atLog.x,atLog.z)
  lead.visible=showWood&&!riding&&abs(reach)<83&&body>groundY-.12&&surge>.065
  uni.trunk.set(lead.visible?x:500,z,cos(heading),sin(heading))
  const power=showWood&&jammed?cl(.54*jam+1.1*Math.exp(-age*1.82)):0
  const bob=.09*sin(t*3.95)+.036*cos(t*8.2)
  pivot(lead,x,z,level+.075+bob+strike*.24,heading,.12*sin(t*2.15)+strike*.43,.022*cos(t*2.2))
  for(let i=0;i<bundle.length;i++){
   const b=bundle[i],free=max(0,b.delay-age)*3.5
   const xx=X+free+b.along-wash*(32+i),zz=Z+b.side+.24*free+.008*free*free+12*wash
   const groundAt=loc(xx,zz)
   b.log.visible=showWood&&!riding&&!high&&free<56&&level+xx*slope>Y(groundAt.x,groundAt.z)-.12&&surge>.16
   pivot(b.log,xx,zz,level+bob*.44+.057+jam*(i%3)*.143,b.angle+.33*jam+.075*sin(t+i),.16*cos(i+t*2),.08*sin(i+t))
  }
  for(let i=0;i<drift.length;i++){
   const b=drift[i],xx=((b.x-flow+285)%190)-95,zz=b.z+sin(.49*t+i)*1.88
   b.log.visible=showWood&&!riding&&surge>.12&&abs(xx)<93
   pivot(b.log,xx,zz,level+.048+sin(t*3+i)*.088,b.angle+t*b.spin,.28*sin(i+t*1.63),.034*cos(i+t))
  }
  uniforms.boulder.value=jam+.55*power;uni.eddy.set(X,Z+1)
  spray(t,power,X,Z,level)
  linesRain.visible=false
  reflected(level,mirror)
  linesRain.position.copy(cam.position);linesRain.visible=rain>.005&&!riding
 }
}
