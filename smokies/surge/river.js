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
 const uni={VP,axisFlow:new T.Vector2(tangent.x,tangent.z),fogTone:scene.fog.color,mirrorTex:target.texture,lit:sunvec,field:noise,base:287,storm:0,clock:0,distanceRun:0,trunk:new T.Vector4(400,500,1,0),boulder:0,eddy:new T.Vector2(0,2),mirrorOn:0,rainfall:0}
 const uniforms=Object.fromEntries(Object.keys(uni).map(k=>[k,{value:uni[k]}]))
 // Advect the same long waves past both the logs and the water mesh.
 // Their gradients rotate with the river so glints follow the moving crests.
 const wet=new T.ShaderMaterial({lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},side:T.DoubleSide,vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   varying vec3 point; varying vec2 at,slopeUV; varying float depth,lift;
   uniform float base,storm,clock,distanceRun;
   void main(){
     at=uv; point=position;
     float x=at.x+distanceRun,y=at.y;
     float bend=y*1.1+clock*.52;
     float roll=.64*x-.36*y+.55*clock;
     float bendLong=.18*x+.37*y-.14*clock;
     float warp=.77*sin(roll)+1.17*sin(bendLong);
     x+=warp;
     vec3 a=vec3(x*1.59+.84*y+.68*sin(bend),x*2.42-1.32*y-clock*1.41,x*.81+.43*y+clock*.42);
     vec3 w=vec3(.49,.225,.58);
     lift=dot(sin(a),w);
     float amp=.019+.135*storm;
     slopeUV=-amp*vec2(dot(w*cos(a),vec3(1.59,2.42,.81)),dot(w*cos(a),vec3(.84+.748*cos(bend),-1.32,.43)));
     slopeUV+=slopeUV.x*(.77*cos(roll)*vec2(.64,-.36)+1.17*cos(bendLong)*vec2(.18,.37));
     point.y=base+at.x*.00425+lift*amp;
     depth=point.y-position.y;
     vec4 worldPosition=vec4(point,1.);
     vec3 transformedNormal=viewMatrix[1].xyz;
     #include <shadowmap_vertex>
     gl_Position=projectionMatrix*viewMatrix*worldPosition;
   }`,fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   varying vec3 point; varying vec2 at,slopeUV; varying float depth,lift;
   uniform sampler2D field,mirrorTex; uniform mat4 VP;
   uniform float clock,distanceRun,storm,boulder,mirrorOn,rainfall;
   uniform vec2 eddy,axisFlow; uniform vec3 lit,fogTone; uniform vec4 trunk;
   vec4 noiseAt(vec2 p){return texture2D(field,p/128.);}
   float daylight(){
     #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
       vec3 s=vDirectionalShadowCoord[0].xyz;
       float edge=max(abs(s.x-.5),abs(s.y-.5));
       if(edge<.5 && s.z<1.){
         vec2 h=.82/directionalLightShadows[0].shadowMapSize;
         float a=texture2DCompare(directionalShadowMap[0],s.xy+h,s.z-.00026)
                +texture2DCompare(directionalShadowMap[0],s.xy-h,s.z-.00026)
                +texture2DCompare(directionalShadowMap[0],s.xy+vec2(h.x,-h.y),s.z-.00026)
                +texture2DCompare(directionalShadowMap[0],s.xy+vec2(-h.x,h.y),s.z-.00026);
         return mix(.25*a,1.,smoothstep(.43,.50,edge));
       }
     #endif
     return 1.;
   }
   void main(){
     vec3 E=cameraPosition-point;
     float d=length(E); E/=max(.001,d);
     float sunlit=daylight();
     float flank=1.-smoothstep(0.,.86,depth);
     vec2 v=at-eddy;
     float downstream=-v.x-.17*v.y;
     float lateral=v.y+.55*sin(v.x*.74+clock*2.3);
     float width=1.4+.145*max(0.,downstream);
     float wake=exp(-abs(downstream)*.092-abs(lateral)/width)
               *smoothstep(-3.,.15,downstream)*boulder;
     vec2 xy=vec2(at.x+distanceRun,at.y);
     vec4 broad=noiseAt(xy*vec2(.26,.42)+vec2(-clock*.045,0.));
     vec2 st=xy+vec2(.94,.74)*(broad.rg-.5)+vec2(0.,.28*sin(at.x*.59+clock));
     st.y+=wake*sin(st.x*1.26+clock)*.65;
     vec4 line=noiseAt(st*vec2(1.23,2.94)+vec2(-clock*.23,clock*.17));
     vec2 curls=st+vec2(.24,.18)*(line.rg-.5);
     vec4 fine=noiseAt(curls*vec2(4.2,11.8)+clock*.34);
     vec4 grain=noiseAt(curls*vec2(19.,29.)-clock*.44);
     vec4 threads=noiseAt((curls+.053*(fine.rg-.5))*vec2(2.1,18.7)-clock*.25);
     vec2 grad=slopeUV+((line.rg-.5)*.32+(fine.ba-.5)*.24+(grain.rg-.5)*.18+(threads.gb-.5)*.14)
              *(.34+.72*storm+.55*wake+.19*flank);
     // Short-lived rings form at separate, fixed rain impact sites. Suppress
     // unresolved ripples before they shimmer in long or grazing views.
     float scatter=0.;
     if(rainfall>.01 && d<16.){
       vec2 cell=at*4.6+.085*(line.rg-.5);
       vec4 drop=texture2D(field,(floor(cell)+.5)/128.,-8.);
       float age=fract(clock*(2.42+drop.b)+drop.a);
       vec2 diff=fract(cell)-.5-(drop.rg-.5)*.38;
       float radius=length(diff);
       float phase=radius-(.23+.09*drop.g)*age;
       float weight=rainfall*(1.-age)*(1.-smoothstep(3.,12.,d))*smoothstep(.18,.81,drop.r)*(.26+.82*grain.g);
       scatter=weight*(1.-smoothstep(.008,.057,abs(phase)));
       grad+=diff/max(radius,.002)*scatter*.125;
     }
     vec2 horizontal=axisFlow*grad.x+vec2(axisFlow.y,-axisFlow.x)*grad.y;
     vec3 normal=normalize(vec3(horizontal.x,1.,horizontal.y));
     float ndv=clamp(dot(normal,E),0.,1.);
     float fresnel=.064+.82*pow(1.-ndv,3.05);
     vec3 r=reflect(-E,normal);
     vec4 clip=VP*vec4(point,1.);
     vec2 distortion=(mat3(viewMatrix)*vec3(horizontal.x,0.,horizontal.y)).xz;
     vec2 uv=clip.xy/max(.001,clip.w)*.5+.5+distortion*vec2(.105,.186);
     float border=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
     vec3 sky=mix(vec3(.033,.061,.044),mix(vec3(.53,.66,.73),vec3(.29,.35,.36),rainfall),smoothstep(.012,.42,r.y));
     vec3 refl=mix(sky,texture2D(mirrorTex,uv).rgb,smoothstep(.005,.10,border)*mirrorOn*.88);
     vec3 river=mix(vec3(.145,.149,.077),vec3(.011,.089,.084),smoothstep(.05,1.4,depth));
     vec3 silt=mix(vec3(.231,.145,.073),vec3(.051,.042,.036),broad.a);
     vec3 shade=mix(river,silt,smoothstep(.055,.84,storm));
     float ambient=.66+.34*sunlit;
     vec3 rgb=mix(shade*ambient*(.67+line.b*.28+broad.g*.26+lift*.21),refl,fresnel);
     vec2 branch=at-trunk.xy;
     float reach=clamp(dot(branch,trunk.zw),0.,8.2);
     float rim=length(branch-trunk.zw*reach);
     float contact=1.-smoothstep(.04,.53,rim+.11*(broad.r-.5));
     float disturbed=1.-smoothstep(.17,1.27,rim+.54*(line.r-.5));
     rgb*=1.-.58*contact;
     #ifdef C2_SECTION
       vec2 seatDir=vec2(.9025,.4306);
       vec2 rel=point.xz-vec2(340.57,126.28);
       float under=(1.-smoothstep(1.5,3.9,abs(dot(rel,vec2(-seatDir.y,seatDir.x))))) *
                   (1.-smoothstep(16.,21.,abs(dot(rel,seatDir))));
       rgb*=1.-.39*under*smoothstep(290.,297.,point.y);
     #endif
     // Whitecaps collect on breaking crests and feather into thin streaks.
     // A porous edge keeps the wake legible even at full obstruction.
     float breaker=smoothstep(.03,1.04,lift+1.27*(broad.b-.5)+.45*(line.g-.5));
     breaker=mix(breaker,broad.b*broad.g,smoothstep(18.,76.,d));
     float aeration=storm*(.121+.134*breaker+.14*flank)+.09*flank+.32*min(1.,wake)+.243*disturbed;
     float froth=.25*line.a+.22*fine.g+.20*broad.r+.17*grain.b+.16*threads.a;
     float foam=smoothstep(.734,.969,froth+aeration);
     float flecks=smoothstep(.66,.89,.53*grain.b+.32*threads.a+.15*fine.g);
     foam=max(foam,flecks*(.09+.44*storm+.4*disturbed));
     float lace=smoothstep(.034,.32,fine.g+grain.b*.47-.36);
     vec3 white=mix(vec3(.61,.55,.42),vec3(.87,.88,.81),.66*fine.r+.34*grain.g);
     rgb=mix(rgb,white*ambient,foam*(.43+.49*lace)*(1.-.68*contact));
     float sheen=pow(max(0.,dot(lit,r)),255.);
     rgb+=vec3(1.,.86,.57)*sheen*(1.85-rainfall*1.62)*sunlit;
     rgb+=vec3(.21,.25,.26)*(.7*rainfall*smoothstep(.88,1.,grain.a)+scatter*.32);
     rgb=mix(rgb,fogTone,1.-exp(-pow(d*(.0052+.007*rainfall),2.)));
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
 // The bark texture travels with each spinning log. Use a separate glancing
 // highlight on wet wood, so overlapping branches keep their silhouettes.
 const wood=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,specular:0x645346,shininess:26})
 wood.onBeforeCompile=shader=>{
  shader.uniforms.barkNoise=uniforms.field
  shader.vertexShader='varying vec3 stemPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   stemPoint=position;`)
  shader.fragmentShader='uniform sampler2D barkNoise; varying vec3 stemPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 grainUV=vec2(stemPoint.x+.28*stemPoint.z,stemPoint.y+.74*stemPoint.z);
   vec4 coarse=texture2D(barkNoise,grainUV*vec2(.018,.155));
   vec4 groove=texture2D(barkNoise,(grainUV+.01*coarse.rg)*vec2(.086,.63));
   diffuseColor.rgb*=.47+.82*coarse.g+.6*groove.a;
   diffuseColor.rgb+=vec3(.18,.118,.069)*smoothstep(.63,.89,.64*groove.r+.36*coarse.g);`)
 }

 function stem(length,radius,hero=false){
  const batch=new Batch(),bark=C(hero?0x68412a:0x513524).multiplyScalar(between(.74,1.16)),inner=C(0xb98354)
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
  // Jagged torn ends, without consuming any of the pose random sequence.
  for(const u of [0,1]){
   const dir=u?1:-1,r=scale(u),joint=center(u),end=joint.clone().add(V(dir*r*.24,0,0))
   rod(joint,end,r,r*.81,bark,8)
   for(let j=0;j<(hero?10:5);j++){
    const a=j*2.4+length,radial=V(0,cos(a),sin(a))
    const p=end.clone().addScaledVector(radial,r*(.43+.24*cos(3.7*a)))
    const tip=p.clone().add(V(dir*r*(.65+.51*sin(7*a)),0,0)).addScaledVector(radial,r*.17)
    rod(p,tip,r*.23,r*.035,j%3?inner:bark,4)
   }
  }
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
  const log=batch.obj(wood,false,false)
  log.userData.length=length
  return log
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
  if(!log.visible)return
  const t=uniforms.clock.value,l=log.userData.length
  function lift(x,y){
   x+=uniforms.distanceRun.value
   x+=.77*sin(.64*x-.36*y+.55*t)+1.17*sin(.18*x+.37*y-.14*t)
   return (.019+.135*uniforms.storm.value)*(
    .49*sin(x*1.59+.84*y+.68*sin(y*1.1+t*.52))+.225*sin(x*2.42-1.32*y-t*1.41)+.58*sin(x*.81+.43*y+t*.42))
  }
  // Average over the trunk length, with less response for the heavy root wad.
  const dx=cos(angle)*l,dz=sin(angle)*l
  const bow=lift(x,z),mid=lift(x+.5*dx,z+.5*dz),stern=lift(x+dx,z+dz)
  log.position.copy(loc(x,z,y+x*slope+bow*.59+mid*.24))
  log.rotation.set(roll,yaw+angle,tip+cl(.59*(stern-bow)/l,-.12,.12),'YXZ')
 }
 // The spray is a sequence of short ballistic arcs based at the strike,
 // with a denser burst when the root ball first touches the structure.
 const count=small?350:720
 const splash=new T.BufferGeometry(),drops=new Float32Array(count*3)
 const profile=Array.from({length:count},()=>[rnd(),between(-1.7,1.7),between(1.7,5.6),between(.48,1.5),between(.1,1.4)])
 splash.setAttribute('position',new T.BufferAttribute(drops,3))
 const mist=new T.Points(splash,new T.PointsMaterial({color:0xf1f1dc,size:.082,opacity:.62,transparent:true,depthWrite:false}))
 mist.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   diffuseColor.a*=1.-smoothstep(.06,.49,length(gl_PointCoord-.5));`)
 }
 scene.add(mist);mist.frustumCulled=false
 function spray(t,power,x,z,y){
  mist.visible=power>.01
  if(!mist.visible)return
  mist.material.opacity=.65*cl(power)
  for(let j=0;j<count;j++){
   const [u,v,a,b,c]=profile[j],life=a*.205*power,dt=(u+t/(a*.205))%1*life
   const pos=loc(x-.13+v*c-2.8*dt,z+.3+c+v*dt,y+x*slope+dt*(a*power-4.905*dt))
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
  const bob=.032*sin(t*3.95)+.009*cos(t*8.2)
  pivot(lead,x,z,level+.075+bob+strike*.24,heading,.12*sin(t*2.15)+strike*.43,.022*cos(t*2.2))
  for(let i=0;i<bundle.length;i++){
   const b=bundle[i],free=max(0,b.delay-age)*3.5
   const xx=X+free+b.along-wash*(32+i),zz=Z+b.side+.24*free+.008*free*free+12*wash
   const groundAt=loc(xx,zz)
   b.log.visible=showWood&&!riding&&!high&&free<56&&level+xx*slope>Y(groundAt.x,groundAt.z)-.12&&surge>.16
   pivot(b.log,xx,zz,level+bob*.44+.031+jam*(i%3)*.112,b.angle+.33*jam+.075*sin(t+i),.16*cos(i+t*2),.037*sin(i+t))
  }
  for(let i=0;i<drift.length;i++){
   const b=drift[i],xx=((b.x-flow+285)%190)-95,zz=b.z+sin(.49*t+i)*1.88
   b.log.visible=showWood&&!riding&&surge>.12&&abs(xx)<93
   pivot(b.log,xx,zz,level+.023+sin(t*3+i)*.022,b.angle+t*b.spin,.28*sin(i+t*1.63),.034*cos(i+t))
  }
  uniforms.boulder.value=jam+.88*power;uni.eddy.set(X,Z+1)
  spray(t,power,X,Z,level)
  linesRain.visible=false
  reflected(level,mirror)
  linesRain.position.copy(cam.position);linesRain.visible=rain>.005&&!riding
 }
}
