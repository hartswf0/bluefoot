// Angular heights of three real ridge bands relative to a 3 m observer
// sampled every 120 station metres. Sky only, no edits to the ground model.
const ridgeLoad=new T.TextureLoader().loadAsync('ride/horizon.png')
let ridgeAt
async function valleySky(){
 const tex=await ridgeLoad
 tex.flipY=false;tex.wrapS=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const m=sky.material
 ridgeAt=m.uniforms.chainage={value:0};m.uniforms.ranges={value:tex}
 m.fragmentShader='uniform sampler2D ranges; uniform float chainage;\n'+m.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
  vec2 xy=vec2(atan(p.z,p.x)/6.28318531+.5/768.,(chainage/120.+.5)/201.);
  vec3 profile=(texture2D(ranges,xy).rgb*255.-20.)/500.;
  float a=asin(p.y);
  float back=smoothstep(a-.0009,a+.001,profile.b);
  float mid=smoothstep(a-.001,a+.001,profile.g);
  float nearR=smoothstep(a-.0015,a+.0015,profile.r);
  c=mix(c,mix(edge,vec3(.14,.24,.32),.36),back*.85);
  c=mix(c,mix(edge,vec3(.075,.17,.25),.56),mid*.88);
  c=mix(c,mix(edge,vec3(.045,.12,.15),.77),nearR*.92);
  c+=.18*vec3(1.,.65,.23)*pow(d,18.);
  gl_FragColor=vec4(c,1.);`)
 m.needsUpdate=true
}
// The near river is a procedural material with world-space ripples. It is
// deliberately separate from the time-varying stage and jam at the crossing.
function riverSurface(){
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{flowTime:{value:0},haze:{value:scene.fog.color},sunDir:{value:sunvec}},vertexShader:`
 varying vec3 pos;varying vec2 st;
 void main(){pos=position;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:`
 uniform float flowTime;uniform vec3 sunDir,haze;
 varying vec3 pos;varying vec2 st;
 float hash(vec2 q){vec3 z=fract(q.xyx*vec3(.1031,.1030,.0973));z+=dot(z,z.yzx+33.33);return fract((z.x+z.y)*z.z);}
 float N(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 e=cameraPosition-pos;float dist=length(e);e/=dist;
 float t=flowTime;
 vec2 p=vec2(st.x*5.+t*.87,st.y*4.5);
 float bank=smoothstep(.25,.50,abs(st.y/7.-.5));
 float swell=N(p*.4);p+=.69*swell;
 vec2 rip=vec2(N(p*vec2(2.,7.)-.08*t),N(p*vec2(2.6,4.)+.18*t))-.5;
 float glint=N(p*vec2(7.,37.)+.21*t);
 float atten=1.-smoothstep(.03,.63,length(fwidth(p)));
 vec3 r=reflect(-e,normalize(vec3(.24*rip.x*atten,1.,.21*rip.y*atten)));
 float rim=1.-clamp(e.y,0.,1.);
 vec3 runoff=mix(vec3(.012,.092,.093),vec3(.23,.164,.077),bank*swell*.76);
 vec3 shine=mix(vec3(.036,.068,.045),vec3(.33,.47,.48),smoothstep(.045,.38,r.y+(.5-N(pos.xz*.13))*.25));
 vec3 rgb=mix(runoff*(.72+.62*swell),shine,.15+.68*pow(rim,3.));
 rgb+=vec3(.79,.77,.64)*(smoothstep(.82,1.08,glint+.24*rip.x)*.45*atten+pow(max(0.,dot(sunDir,r)),180.));
 gl_FragColor=vec4(mix(rgb,haze,1.-exp(-dist*dist*.000044)),1.);
 #include <colorspace_fragment>
 }`})
 return m
}
let landCover
async function loadCover(){
 const image=new Image()
 image.src='ride/cover.jpg'
 await image.decode()
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
 const data=ctx.getImageData(0,0,c.width,c.height).data
 landCover=(x,z)=>4*(cl(floor((z+2400)/8),0,c.height-1)*c.width+cl(floor((x+8800)/8),0,c.width-1))
 landCover.data=data
}
function landTone(x,z,w){
 const i=landCover(x,z),a=landCover.data
 const c=C(0xb2ae68).lerp(C(0x616e38),a[i]/240).lerp(C(0xa49a88),a[i+2]/255)
 return c.lerp(C(0x8f7c62),cl((3-w)/3))
}
function grove(x,z,bush){
 const i=landCover(x,z),a=landCover.data
 if(!a[i]&&!a[i+1]&&!a[i+2])return .56
 return cl(.025+pow(a[i]/160,1.5)*(bush?.92:1.15)+.045*(a[i+1]/255)-a[i+2]*.001)
}
function shore(point,s,width,rocks,leaves,stems){
 const saved=seed
 for(const side of [-1,1]){
  seed=(((s+8351)*73123)^((side+9)*8271))>>>0
  function edge(i,d,h){
   const wave=sin(i*.27+side*4)+.48*sin(i*1.21)+.3*cos(i*2.6+side)
   return point(i,(width-1.24+.83*wave+d)*side,h)
  }
  const a=edge(s,0,.13),b=edge(s+1,0,.13)
  const tone=C(0x867458).multiplyScalar(R(.68,1.1))
  rocks.quad(edge(s,-1.13,-.47),edge(s+1,-1.13,-.47),b,a,C(0x473b2b),0,0,1,1,tone)
  const bank=i=>{let p=edge(i,3.42,0);p.y=max(p.y+.36,sample(p.x,p.z).h+.15);return p}
  rocks.quad(a,b,bank(s+1),bank(s),tone,0,0,1,1,C(0x6d683c))
  const thick=sin(s*.19+side*16)>-.28
  for(let j=0;j<(thick?8:3);j++){
   let p=a.clone().lerp(b,rand()).lerp(edge(s,R(-4,1),.01),.45)
   let r=R(.13,.69)
   rocks.rod(p.clone().add(V(0,-.51,0)),p.clone().add(V(.17*r,r*.46,0)),r*1.5,r*.68,C(pick([0x5c5144,0x72695d,0x8b806d,0xa5967b])),5,true)
   if(!thick||j>3)continue
   let o=rand(),q=edge(s,1.3,0).lerp(edge(s+1,1.3,0),o)
   const test=sample(q.x,q.z)
   if(test.v<2||test.p<3.6)continue
   let h=R(.6,3.1),c=C(pick([0x62612c,0x7d812c,0x475929,0x435321]))
   q.y=max(q.y,test.h)
   let top=q.clone().add(V(.25,h*.62,0))
   stems.rod(q.clone().add(V(0,-.16,0)),top,.08,.03,C(0x6b513a),4)
   for(let k=0;k<3;k++)shrub(leaves,top,h*1.23,h*1.26,c,k*1.1+.45,.29*cos(k))
  }
 }
 seed=saved
}
