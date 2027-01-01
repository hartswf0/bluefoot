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
  // Keep distance blue, with a warmer break at the low sun.
  c=mix(c,zen,.22*smoothstep(.004,.155,p.y));
  c+=vec3(.082,.042,.018)*pow(d,28.);
  vec2 xy=vec2(atan(p.z,p.x)/6.28318531+.5/768.,(chainage/120.+.5)/201.);
  vec3 profile=(texture2D(ranges,xy).rgb*255.-20.)/500.;
  float a=asin(p.y);
  float back=smoothstep(a-.0009,a+.001,profile.b);
  float mid=smoothstep(a-.001,a+.001,profile.g);
  float nearR=smoothstep(a-.0015,a+.0015,profile.r);
  c=mix(c,mix(edge,vec3(.135,.26,.38),.49),back*.85);
  c=mix(c,mix(edge,vec3(.063,.152,.254),.68),mid*.88);
  c=mix(c,mix(edge,vec3(.035,.102,.155),.85),nearR*.92);
  c+=.18*vec3(1.,.65,.23)*pow(d,18.);
  gl_FragColor=vec4(c,1.);`)
 m.needsUpdate=true
}
// The near river is a procedural material with world-space ripples. It is
// deliberately separate from the time-varying stage and jam at the crossing.
function riverSurface(){
 // Independent noise, with mipmaps so subpixel ripples fade smoothly in motion.
 const bytes=new Uint8Array(128*128*4)
 let state=1253
 for(let i=0;i<bytes.length;i++)bytes[i]=(state=(Math.imul(1664525,state)+1013904223)>>>0)>>>24
 const field=new T.DataTexture(bytes,128,128,T.RGBAFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
 field.generateMipmaps=true;field.needsUpdate=true
 return new T.ShaderMaterial({side:T.DoubleSide,lights:true,uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.lights),field:{value:field},
   flowTime:{value:0},haze:{value:scene.fog.color},sunDir:{value:sunvec}
 },vertexShader:`
   #include <common>
   #include <shadowmap_pars_vertex>
   varying vec3 pos;varying vec2 st,localXZ;
   void main(){
     pos=position;st=uv;localXZ=pos.xz-cameraPosition.xz;
     vec4 worldPosition=vec4(pos,1.);
     vec3 transformedNormal=viewMatrix[1].xyz;
     #include <shadowmap_vertex>
     gl_Position=projectionMatrix*viewMatrix*worldPosition;
   }`,fragmentShader:`
   #include <common>
   #include <packing>
   #include <shadowmap_pars_fragment>
   uniform float flowTime;uniform vec3 sunDir,haze;
   uniform sampler2D field;
   varying vec3 pos;varying vec2 st,localXZ;
   vec4 noiseAt(vec2 p){return texture2D(field,p/128.);}
   float daylight(){
     #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
       vec3 s=vDirectionalShadowCoord[0].xyz;
       float edge=max(abs(s.x-.5),abs(s.y-.5));
       if(edge<.5 && s.z<1.){
         vec2 h=.8/directionalLightShadows[0].shadowMapSize;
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
     vec3 e=cameraPosition-pos;float dist=length(e);e/=max(.01,dist);
     // Five-metre reaches, seven UV units across a bank pair. Use the
     // mapped downstream order, including where the channel turns north.
     vec2 dx=dFdx(localXZ),dy=dFdy(localXZ),ux=dFdx(st),uy=dFdy(st);
     float det=ux.x*uy.y-uy.x*ux.y;
     vec2 crossBank=(dy*ux.x-dx*uy.x)/(det<0.?min(-.000000001,det):max(.000000001,det));
     float width=mix(.8,4.57,smoothstep(1.2,3.,length(crossBank)));
     vec2 side=crossBank/max(.0001,length(crossBank)),along=vec2(-side.y,side.x);
     float t=flowTime,bank=smoothstep(.52,.97,abs(st.y-3.5)/3.5);
     vec2 p=vec2(st.x*5.-t*.87,(st.y-3.5)*width);
     vec4 bed=noiseAt(pos.xz*.194);
     vec4 swell=noiseAt(p*vec2(.36,.52));
     p+=.81*(swell.rg-.5)+.53*(bed.gb-.5);
     vec4 wave=noiseAt(p*vec2(1.45,2.2)+.15*t);
     vec4 rip=noiseAt((p+.23*(wave.rg-.5))*vec2(3.8,8.7)-.22*t);
     vec4 fine=noiseAt((p+.07*(rip.ag-.5))*vec2(11.7,19.3)+.33*t);
     vec2 g=((swell.ba-.5)*.12+(wave.rg-.5)*.23+(rip.gb-.5)*.17+(fine.rg-.5)*.127)*(.66+.88*bed.b);
     vec2 h=along*g.x+side*g.y;
     vec3 normal=normalize(vec3(h.x,1.,h.y)),r=reflect(-e,normal);
     float fresnel=.066+.81*pow(1.-clamp(dot(normal,e),0.,1.),3.6);
     // Approximate the reflected wooded banks without rendering every tile twice.
     float lateral=dot(r.xz,side);
     float reach=(3.5-sign(lateral)*(st.y-3.5))*width;
     float ray=(reach+3.5)/max(.15,abs(lateral));
     vec4 tree=noiseAt((pos.xz+reflect(-e,vec3(0.,1.,0.)).xz*min(42.,ray))*.085);
     float opening=smoothstep(-.045,.31,r.y-(2.6+tree.g*6.9)/ray);
     vec3 canopy=mix(vec3(.022,.046,.032),vec3(.183,.174,.071),tree.r*tree.a);
     vec3 sky=mix(haze,vec3(.116,.259,.353),smoothstep(.0,.88,max(0.,r.y)));
     vec3 refl=mix(canopy,sky,opening);
     float sunlit=daylight();
     vec3 clear=mix(vec3(.009,.063,.068),vec3(.032,.172,.152),bed.r);
     vec3 runoff=mix(clear,vec3(.13,.107,.054),bank*(.41+.52*bed.b));
     vec3 rgb=mix(runoff*(.59+.49*swell.a+.28*wave.r)*(.49+.51*sunlit),refl,fresnel);
     float bubbles=.29*wave.a+.24*rip.g+.24*fine.a+.23*bed.g;
     rgb=mix(rgb,vec3(.81,.85,.77),smoothstep(.747,.905,bubbles+.105*bank)*.72);
     rgb+=vec3(1.,.81,.55)*sunlit*pow(max(0.,dot(sunDir,r)),215.)*2.4;
     gl_FragColor=vec4(mix(rgb,haze,1.-exp(-dist*dist*.00005776)),1.);
     #include <colorspace_fragment>
   }`})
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
