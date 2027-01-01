let leafUniform={value:0},forestPieces=[];
function leafmap(){
 seed=window.afterLEAF
 const img=window.leafatlas
 const t=new T.Texture(img)
 if(img.complete)t.needsUpdate=true
 else img.addEventListener('load',()=>{t.needsUpdate=true},{once:true})
 return t
}
// Bark striations in world space avoid a visible seam around tapered limbs.
function trunkMaterial(){
 const m=mat({vertexColors:true})
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 barkPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkPos=position;')
  s.fragmentShader='varying vec3 barkPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 b=barkPos;
   float a=dot(b.xz,vec2(64.,87.))+2.7*sin(b.y*2.1+12.*b.x);
   float r=sin(a)+.5*sin(2.63*a+sin(b.y*5.))+ .7*cos(b.z*150.-b.x*40.+3.*b.y);
   diffuseColor.rgb*=.96+.19*r*(1.-smoothstep(1.,4.,fwidth(a))); `)
 }
 return m
}
function leafMat(){
 let m=new T.MeshBasicMaterial({map:leafmap(),side:T.DoubleSide,vertexColors:true,alphaTest:.32})
 m.onBeforeCompile=s=>{
  s.uniforms.windTime=leafUniform
  s.uniforms.solar={value:sunvec}
  s.uniforms.sunAmount={get value(){return sun.intensity}}
  s.vertexShader='varying float facing;uniform float windTime;uniform vec3 solar;uniform float sunAmount;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 eye=normalize(cameraPosition-position);
   float b=sin(.28*position.x+.15*position.z+windTime*1.4);
   float tip=fract(uv.y*4.);
   transformed.x+=b*tip*(.064+.018*sin(position.y*2.+windTime*3.7));
   transformed.y+=.022*tip*cos(position.y+windTime*1.83+b);
   facing=abs(dot(normalize(normal),eye));
   float rim=max(0.,dot(-eye,solar));
   float light=.65+.43*abs(dot(normal,solar))+.18*tip;
   light*=.46+.15*sunAmount;
   vColor.rgb*=light*mix(vec3(.88,.98,1.12),vec3(1.24,1.06,.81),tip)+rim*rim*rim*vec3(.46,.29,.09);
  `)
  s.fragmentShader='varying float facing;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=smoothstep(.13,.44,facing);
   #include <alphatest_fragment>`)
 }
 return m
}
// UV rows select hardwood boughs, needle sprays and seeded grasses.
function shrub(b,p,w,h,c,az,slant=0,kind=0){
 const i=floor(rand()*4)*.25+.002,row=floor(rand()*2),j=.25*(kind||row)+.002
 const o=V(cos(az)*w,0,sin(az)*w),v=V(-sin(az)*h*sin(slant),h*cos(slant),cos(az)*h*sin(slant))
 const l=p.clone().sub(o),r=p.clone().add(o)
 const lo=c.clone().multiplyScalar(kind===3?.19:.44),hi=c.clone().multiplyScalar(kind===3?1.02:1.42)
 if(kind===3||w<(small?3.1:1.8)){
  b.quad(l.clone().sub(v),r.clone().sub(v),r.add(v),l.add(v),lo,i,j,i+.246,j+.246,hi)
  return
 }
 // A shallow convex arch keeps a broad bough from going paper-thin
 // against the sky. Four triangles share a sunlit middle vertex.
 const n=b.p.length/3
 b.vertex(l.clone().sub(v),lo,i,j)
 b.vertex(r.clone().sub(v),lo,i+.246,j)
 b.vertex(r.add(v),hi,i+.246,j+.246)
 b.vertex(l.add(v),hi,i,j+.246)
 const q=p.clone().addScaledVector(V(-sin(az),.43,cos(az)),w*.33)
 b.vertex(q,c,i+.123,j+.123)
 for(let k=0;k<4;k++)b.i.push(n+k,n+(k+1)%4,n+4)
}
// Keep the survey / tile PRNG independent of branch detail. The skipped
// draws are the old generator's per-tree budget, including the crown.
function woodlandTree(g,b,base,top,r,w,h,color,bark,detail,budget){
 const previous=seed
 const pine=rand()<.15,high=rand()<.42
 const crown=pine?C(pick([0x395b44,0x45623b,0x324e3c])):color
 const trunk=bark.clone().multiplyScalar(R(.72,1.12))
 let start=pine?.28:high?.53:R(.33,.47)
 const mid=base.clone().lerp(top,start).add(V(R(-.04,.04)*h,0,R(-.04,.04)*h))
 const foot=base.clone().lerp(mid,cl(1.89/(mid.y-base.y),.12,.84))
 const sides=detail?6:4
 g.rod(base,foot,r*1.72,r,trunk,sides)
 g.rod(foot,mid,r,r*.73,trunk,sides)
 g.rod(mid,top,r*.77,.03,trunk,sides)
 const count=detail&&!small?10:pine?8:6,phase=rand()*TAU
 // Overlapping whorls join the side sprays to a continuous leader.
 if(pine){
  for(let k=0;k<6;k++){
   const t=k/5,p=mid.clone().lerp(top,t)
   const size=w*(1.24-.94*t)
   shrub(b,p,size,h*(.17-.065*t),crown.clone().multiplyScalar(.56+.53*t),phase+k*2.4,-.14,2)
  }
 }
 for(let k=0;k<count;k++){
   const t=k/(count-1),a=phase+k*2.4+R(-.24,.24)
   const width=w*(pine?.94-.82*t:high?.78-.46*t:1-.45*t)*R(.8,1.24)
   const tip=mid.clone().lerp(top,t*.90)
   const out=V(cos(a)*width,h*(pine?R(.008,.065):R(.079,.18)),sin(a)*width)
   const joint=tip.clone().addScaledVector(out,.54)
   joint.y-=R(.12,.32)*width
   const end=tip.clone().add(out)
   const thick=r*(.39-.21*t)
   g.rod(tip,joint,thick,thick*.52,trunk,3)
   g.rod(joint,end,thick*.56,.018,trunk,3)
   let size=(pine?width*1.28+.28:w*R(.93,1.35)*(1-.21*t))
   let c=crown.clone().multiplyScalar(.68+.56*t+R(-.15,.14)+.18*cos(a+.85))
   shrub(b,end,size,size*(pine?.56:high?1.04:.89),c,a+R(.12,1.5),R(-.56,.48),pine?2:0)
   const fork=joint.clone().add(V(cos(a+1.07)*size*.66,out.y*.91,sin(a+1.07)*size*.66))
   if(detail||!pine&&k%2===0)g.rod(joint,fork,thick*.46,.012,trunk,3)
   else fork.lerp(joint,.63)
   shrub(b,fork,size*.96,size*(pine?.54:.88),c,a+R(1.71,2.68),R(-1.01,-.26),pine?2:0)
   if(detail&&k%2===0)shrub(b,joint,size*.74,size*.71,c,a,-.16,pine?2:0)
 }
 seed=previous
 for(let i=0;i<budget;i++)rand()
}
// Keep the toe of each seeding below grade, including on mild slopes.
function verge(b,p,height,width,az,c,grade){
 const dx=width*cos(az),dz=width*sin(az),u=V(dx,0,dz)
 const left=p.clone().sub(u),right=p.clone().add(u)
 if(grade){
  left.y=grade(left.x,left.z)
  right.y=grade(right.x,right.z)
  if(abs(left.y-right.y)>height*1.4)return
 }
 left.y-=.18*height+.02;right.y-=.18*height+.02
 const i=floor(rand()*4)*.25+.002
 const tip=V(sin(az)*.08*height,1.23*height,cos(az)*.08*height)
 b.quad(left,right,right.clone().add(tip),left.clone().add(tip),c.clone().multiplyScalar(.18),i,.752,i+.246,.998,c)
}
function understory(b,x,z,y,r){
 const keep=seed
 for(let i=0;i<(small?4:7);i++){
   const a=rand()*TAU,k=R(.35,1.58)*r
   const q=V(x+cos(a)*k,y,z+sin(a)*k)
   q.y=Y(q.x,q.z)
   if(abs(q.y-y)>.61)continue
   const h=R(.25,.66)
   verge(b,q,h,R(.27,.63),a,C(pick([0x7b813e,0x6b763b,0x556735,0x92863c])),Y)
 }
 seed=keep
}
function forest(){
 const foliage=leafMat(),wood=trunkMaterial(),chunks=new Map;
 function batch(x,z){
 let key=floor(x/68)*100+floor(z/68);if(!chunks.has(key))chunks.set(key,{trunk:new Batch,leaves:new Batch,stones:new Batch,x:floor(x/68)*68+34,z:floor(z/68)*68+34});return chunks.get(key)
 }
 let palette=[0x596d35,0x788f34,0x687b33,0x647836,0x99a440,0x486b40,0x577441,0x93a243,0xe89627,0xeabc42,0xbc4917,0x365c39,0x505f25,0xb5ac46];
 for(let [x,z,H,scan,close] of D.trees){
  if(!close&&abs(z-.45*x)>315)continue;
  let {trunk:g,leaves:b}=batch(x,z),y=Y(x,z),h=min(32,H),tone=pick(palette),color=C(tone).multiplyScalar(R(.81,1.28)),bark=C(pick([0x665548,0x7d725d,0x4b4439,0x463c35,0x887c69])).multiplyScalar(R(.72,1.08));
  if(close&&Math.abs(x-110)<185&&Math.abs(z-.41*x+23)<10&&y>286.5&&y<289)continue;let base=V(x,y-1.5,z),top=V(x+R(-.075,.075)*h,y+h*.85,z+R(-.075,.075)*h),r=cl(h*R(.006,.015),.06,.53),w=h*R(.164,.29)+.67;
  if(!close){
   g.rod(base,top,r,.02,bark,3);
   const previous=seed,phase=rand()*TAU
   for(let j=0;j<5;j++){
    const a=phase+j*2.4,t=j/5,u=w*(.64-.45*t)
    const p=top.clone().add(V(u*cos(a),h*(.31*t-.24),u*sin(a)))
    shrub(b,p,w*(1.45-.34*t),h*.31,color.clone().multiplyScalar(.63+.69*t),a,R(-.6,.4))
   }
   seed=previous
   for(let j=0;j<15;j++)rand()
   continue
  }
  woodlandTree(g,b,base,top,r,w,h,color,bark,true,130)
 }
 for(let [x,z] of D.brush){
  let {leaves:b}=batch(x,z),y=Y(x,z),c=C(pick([0x74892e,0x426127,0x465926,0x7a7b2e,0x545b22,0xa68335])).multiplyScalar(R(.72,1.08)),r=R(.4,1.72);
  for(let j=0;j<2;j++)shrub(b,V(x,y+.34*r,z),r*1.14,r*.94,c,j*1.57+rand(),R(-.5,.5))
  understory(b,x,z,y,r)
 }
 const ico=new T.DodecahedronGeometry(1,0).attributes.position;
 function rock(x,z,s,t,u,y,col){
  let b=batch(x,z).stones,n=b.p.length/3,a=rand()*PI;
  for(let i=0;i<ico.count;i++){
   let p=V().fromBufferAttribute(ico,i);p.multiplyScalar(.96+.13*sin(13*p.x+29*p.z+18*p.y));let o=p.x*s,v=p.z*t;
   b.vertex(V(x+o*cos(a)+v*sin(a),y+p.y*u+o*.13,z+v*cos(a)-o*sin(a)),col.clone().multiplyScalar(.74+p.y*.35));b.i.push(n+i)
  }
 }
 for(let [x,z] of D.rock){
  let r=R(.08,1.07)**2*1.05;rock(x,z,r,r*.72,r*.7,Y(x,z),C(pick([0x878779,0x787062,0x635e52,0x9b9181])))
 }
 for(let [x,z] of D.cut){
  let y=Y(x,z);for(let i=0;i<4;i++)rock(x+R(-.55,.55),z+R(-.55,.55),R(.8,1.82),R(.57,1.59),R(.41,.94),y-.55+i*.53,C(pick([0x64594c,0x878073,0x756455,0x4d4841,0x928d7f])))
 }
 // woodland understory. Denser near returns, with openings at the crossing
 for(let [x,z,h,scan] of D.thicket){
  let {trunk:g,leaves:b}=batch(x,z),y=Y(x,z),sz=h*R(.18,.31),p=V(x,y-1,z),top=V(x+R(-.11,.11)*h,y+h*.9,z+R(-.11,.11)*h),mid=p.clone().lerp(top,.5),c=C(pick([0x334929,0x475928,0x5e7134,0x808536,0x688236,0x555e22,0x364929,0x8e8130,0x6b7929,0x9b6d23])).multiplyScalar(R(.83,1.46)),wood=C(0x564d40).multiplyScalar(R(.69,1.22));
  let pine=rand()<.16,az=rand()*TAU;
  g.rod(p,top,h*.011,.023,wood,4);
  if(pine){
   c=C(pick([0x304a31,0x365038,0x324e2e]))
   const keep=seed
   for(let u=0;u<6;u++){
    const a=az+u*2.39,k=1-.083*u,q=p.clone().lerp(top,1-u*.10)
    const width=sz*(.36+.175*u),tone=c.clone().multiplyScalar(k)
    shrub(b,q,width,h*.135,tone,a,R(-.15,.16),2)
    shrub(b,q,width*.93,h*.143,tone,a+1.57,R(-.13,.15),2)
   }
   seed=keep
   for(let i=0;i<18;i++)rand()
  }
  else {
   for(let u=0;u<5;u++){
    let a=az+u*2.4,k=R(.41,.85)*sz*(1-.14*u);
    let q=mid.clone().lerp(top,.22+.18*u).add(V(k*sin(a),0,k*cos(a)));
    if(u<3)g.rod(mid,q,.055,.011,wood,3)
    const tone=c.clone().multiplyScalar(.55+u*.135)
    shrub(b,q,sz*1.07,sz*.94,tone,a+R(-.49,.49),R(-.37,.39))
    if(u>1){
     const keep=seed
     shrub(b,q,sz*.95,sz*.89,tone,a+1.57,-.26)
     seed=keep
    }
   }
  }
 }
 for(let i=0;i<480;i++){
   let d=R(19696,19868),p=P(d,R(2.4,5.7)),h=286.02+(d-19765)*.0018;
   if(Y(p.x,p.z)>h+1.1)continue;
   let k=R(.14,.92)**1.15*(.65+.35*cos(d*.42));rock(p.x,p.z,k*1.34,k*.95,k*.79,h+R(-.2,.18),C(pick([0x8c8270,0x696355,0x6f685d,0x9f9180])))
 }
 for(let [x,z,y] of D.shore){
  let r=R(.16,1.04)**1.5*(.69+.31*sin(x*.43+z*.25));
  rock(x,z,r*1.33,r,r*.76,y+R(-.21,.12),C(pick([0x625c4f,0x877767,0x928777,0x554e43])).multiplyScalar(R(.76,1.2)))
 }
 for(let [x,z,y] of D.reeds){
  let b=batch(x,z).leaves;shrub(b,V(x,y+.52,z),R(.48,1.49),R(.69,1.43),C(pick([0xb6a754,0x948334,0x68642b])),rand()*PI,.08,3)
 }
 for(let [x,z] of D.bank){
  if(rand()>.58)continue;
  let y=Y(x,z);rock(x,z,R(1,2.1),R(.85,1.87),R(.75,1.38),y-.19,C(pick([0x61564b,0x73675b,0x52534f,0x787166,0x9c9386])))
 }
 // narrow grass and seedheads. Attach each tuft to measured shoulder
 for(let k=0;k<6600;k++){
  let side=rand()>.5?-1:1,road=rand()>.67,i=R(19300,20150),pos=road?A(R(125,523),side*R(5.2,6.8),0):P(i,side*R(1.93,4.82),0);
  if(!road&&i>19605&&i<19942&&side>0)continue;
  let x=pos.x,z=pos.z,y=Y(x,z)-.07,{stones:b}=batch(x,z),h=R(.13,.55),c=C(pick([0x939d42,0x798339,0xb89c53,0x969350,0x967437]));
  for(let u=0;u<5;u++){
   let a=R(0,TAU),r=R(.04,.29),w=R(.016,.044),v=V(x+r*cos(a),y,z+r*sin(a)),o=V(cos(a)*w,0,sin(a)*w),t=V(cos(a)*h*.4,h*R(.65,1.3),sin(a)*h*.55);
   b.quad(v.clone().sub(o),v.clone().add(o),v.clone().add(t).addScaledVector(o,.14),v.clone().add(t),c.clone().multiplyScalar(.34),0,0,1,1,c)
  }
 }
 // Exposed stone follows existing bank relief.
 for(let i=0;i<540;i++){
   let s=R(138,550),o=R(8.6,20),p=A(s,-o,0),h=Y(p.x,p.z),rise=h-p.y;
   if(rise<.25)continue;
   let row=min(4,Math.ceil(rise/1.5));
   for(let j=0;j<row;j++)rock(p.x+R(-.3,.3),p.z+R(-.3,.3),R(1.15,1.74),R(.77,1.27),R(.58,1.06),h+.59*j-.36,C(pick([0x847c71,0x514b45,0x686460,0x79726b])))
 }
 for(let {trunk:g,leaves:b,stones:k,x,z} of chunks.values()){
  let list=[g.obj(wood,true),b.obj(foliage,true,false),k.obj(vmat,true)].filter(Boolean);forestPieces.push({x,z,list})
 }
}
function vegetation(time,p){
 leafUniform.value=time;
 for(let {x,z,list} of forestPieces){
  let ds=(x-p.x)**2+(z-p.z)**2;
  for(let a of list){a.visible=ds<255*255;a.castShadow=ds<131*131}
 }
}
