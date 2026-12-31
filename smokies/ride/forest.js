let leafUniform={value:0},forestPieces=[];
function leafmap(){
 if(window.leafatlas){seed=window.afterLEAF;return new T.CanvasTexture(window.leafatlas)}let [g,t]=tex(1024);
 function unit(x,y,r,k){
 g.save();g.beginPath();g.rect(x,y,512,512);g.clip();g.translate(x+256,y+256);
 function sprig(x,y,a,l,th,n,v){
  let q=x+l*cos(a),p=y+l*sin(a);
  if(n>0){
   g.beginPath();g.moveTo(x,y);g.lineWidth=th;g.lineTo(q,p);g.strokeStyle='rgba(95,76,46,.94)';g.stroke();
   let m=n==3?5:3;
   for(let i=0;i<m;i++){let turn=(i-m*.5+.5)*R(.63,1.13)+R(-.24,.24);
    sprig(mix(x,q,R(.64,1)),mix(y,p,R(.65,1)),a+turn,l*R(.59,.9),th*.64,n-1,v+R(-.08,.08))}
  }else{
   let s=R(.66,1.06),brightness=v*(1.1-y/490);
   for(let i=0;i<16;i++){
    let u=R(0,TAU),w=R(3,31)*s,h=cl((brightness*R(.65,1.18))*240,56,255)|0;
    g.fillStyle='rgb('+h+','+h+','+floor(.86*h)+')';
    g.beginPath();g.ellipse(q+w*cos(u),p+w*sin(u),R(1.7,4.6)*s,R(4,10.5)*s,a+u,0,TAU);g.fill()
   }
  }
 }
 for(let i=0;i<6;i++)sprig(R(-17,17),R(-14,30),i*TAU/6+R(-.37,.37),R(53,98),4,3,.79);
 g.restore()
 }
 for(let i=0;i<4;i++)unit((i%2)*512,(i>>1)*512,1,i)
 t.anisotropy=1;return t
}
function leafMat(){
 let m=new T.MeshBasicMaterial({map:leafmap(),side:T.DoubleSide,vertexColors:true,alphaTest:.43});
 m.onBeforeCompile=s=>{s.uniforms.windTime=leafUniform;
 s.vertexShader='varying float facing;uniform float windTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float b=sin(.28*position.x+.15*position.z+windTime*1.4);
 transformed.x+=b*(.045+.02*sin(position.y*2.+windTime*3.7));
 transformed.y+=.022*cos(position.y+windTime*1.83+b);
 facing=abs(dot(normalize(normal), normalize(cameraPosition-position)));
 `);
 s.fragmentShader='varying float facing;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=smoothstep(.082,.30,facing);
 #include <alphatest_fragment>`)}
 return m
}
function shrub(b,p,w,h,c,az,slant=0){
 let i=rand()<.5?.001:.501,j=rand()<.5?.001:.501,o=V(cos(az)*w,0,sin(az)*w),v=V(-sin(az)*h*sin(slant),h*cos(slant),cos(az)*h*sin(slant));
 let l=p.clone().sub(o),r=p.clone().add(o);
 b.quad(l.clone().sub(v),r.clone().sub(v),r.add(v),l.add(v),c.clone().multiplyScalar(.46),i,j,i+.498,j+.498,c.clone().multiplyScalar(1.22))
}
function forest(){
 const foliage=leafMat(),wood=mat({vertexColors:true}),chunks=new Map;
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
   for(let j=0;j<3;j++)shrub(b,top.clone().add(V(w*R(-.42,.42),-h*.09,w*R(-.42,.42))),w*1.72,h*.49,color,PI*j/3+rand()*.4,j==2?1.07:.18);
   continue
  }
  let mid=base.clone().lerp(top,.47).add(V(R(-.4,.4),0,R(-.4,.4)));
  g.rod(base,mid,r*1.18,r*.78,bark,6);g.rod(mid,top,r*.82,r*.14,bark,5);
  let phase=rand()*TAU;
  for(let i=0;i<9;i++){
   let u=i/9,a=phase+i*2.4,Rr=w*R(.63,1.1)*sqrt(1-u*.85),tip=mid.clone().lerp(top,.02+.88*u),out=V(cos(a)*Rr,h*R(.084,.165),sin(a)*Rr),joint=tip.clone().addScaledVector(out,.57);joint.y-=R(0,.065)*h;
   g.rod(tip,joint,r*R(.28,.5),r*.19,bark,4);
   let end=tip.add(out);g.rod(joint,end,r*.21,.028,bark,4);
   let co=color.clone().multiplyScalar(.57+u*.53+R(-.07,.15)+.15*cos(a+.5)),sz=R(.66,1.12)*w;
   shrub(b,end,sz,sz*.93,co,a+R(0,2.1),R(-.72,.71));shrub(b,end,sz*.96,sz*.93,co,a+1.63,R(-1.25,-.3));
   if(i%2==0){let branch=joint.clone().add(V(cos(a+1.15)*sz*.66,h*.069,sin(a+1.15)*sz*.66));g.rod(joint,branch,r*.15,.018,bark,3);shrub(b,branch,sz*.81,sz*.87,co,a-.26,-.55)}
  }
 }
 for(let [x,z] of D.brush){
  let {leaves:b}=batch(x,z),y=Y(x,z),c=C(pick([0x74892e,0x426127,0x465926,0x7a7b2e,0x545b22,0xa68335])).multiplyScalar(R(.72,1.08)),r=R(.4,1.72);
  for(let j=0;j<2;j++)shrub(b,V(x,y+.34*r,z),r*1.1,r*.82,c,j*1.57+rand(),R(-.5,.5))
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
  if(pine){c=C(pick([0x304a31,0x365038,0x324e2e]));for(let u=0;u<6;u++){let a=az+u*2.39,k=.6+.4*(1-u/6),q=top.clone().add(V(.15*cos(a),-u*h*.095,.15*sin(a)));shrub(b,q,sz*(.32+.19*u),h*.2,c.clone().multiplyScalar(k),a,R(-.6,.6))}}
  else {
   for(let u=0;u<5;u++){
    let a=az+u*2.4,k=R(.41,.85)*sz;
    let q=mid.clone().lerp(top,.22+.18*u).add(V(k*sin(a),0,k*cos(a)));
    if(u<3)g.rod(mid,q,.055,.011,wood,3)
    shrub(b,q,sz*1.06,sz*1.17,c.clone().multiplyScalar(.55+u*.135),a+R(-.49,.49),R(-.86,.84))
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
  let b=batch(x,z).leaves;shrub(b,V(x,y+.52,z),R(.48,1.49),R(.69,1.43),C(pick([0xb6a754,0x948334,0x68642b])),rand()*PI,.21)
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
