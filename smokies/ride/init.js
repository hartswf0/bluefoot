'use strict'
const T=THREE,$=q=>document.getElementById(q),V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),PI=Math.PI,TAU=PI*2,{sin,cos,sqrt,max,min,abs,floor,round,atan2,pow}=Math,cl=(a,l=0,h=1)=>min(h,max(l,a)),mix=(a,b,f)=>a+(b-a)*f,sm=a=>(a=cl(a),a*a*(3-2*a));
let seed=61264;function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}const R=(a,b)=>mix(a,b,rand()),pick=a=>a[floor(rand()*a.length)];
const scene=new T.Scene,cam=new T.PerspectiveCamera(56,1,.07,2100),renderer=new T.WebGLRenderer({canvas:$('stage'),antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'}),small=innerWidth<720;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
function mat(o={}){return new T.MeshLambertMaterial(o)}
function add(g,m,s=false,r=true){let b=new T.Mesh(g,m);b.castShadow=s;b.receiveShadow=r;scene.add(b);return b}
function tex(size,h=size){let a=document.createElement('canvas');a.width=size;a.height=h;let c=a.getContext('2d'),m=new T.CanvasTexture(a);m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;return [c,m]}
class Batch{
 constructor(){this.p=[];this.c=[];this.u=[];this.i=[]}
 vertex(a,c,u=0,v=0){this.p.push(a.x,a.y,a.z);this.c.push(c.r,c.g,c.b);this.u.push(u,v)}
 quad(a,b,c,d,col,u=0,v=0,U=1,V=1,col2=col){let n=this.p.length/3;this.vertex(a,col,u,v);this.vertex(b,col,U,v);this.vertex(c,col2,U,V);this.vertex(d,col2,u,V);this.i.push(n,n+1,n+2,n,n+2,n+3)}
 rod(a,b,r,s,col,k=5,cap=false){
  let f=b.clone().sub(a).normalize(),e=V(0,1,0);if(abs(f.y)>.97)e=V(1,0,0);
  let v=f.clone().cross(e).normalize(),w=f.clone().cross(v),n=this.p.length/3;
  for(let i=0;i<k;i++){let t=i*TAU/k+PI/4,o=v.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t));this.vertex(a.clone().addScaledVector(o,r),col);this.vertex(b.clone().addScaledVector(o,s),col);let j=n+i*2,l=n+(i+1)%k*2;this.i.push(j,l,l+1,j,l+1,j+1);if(i>0&&i<k-1&&cap)this.i.push(n+1,j+1,l+1,n,l,j)}
 }
 obj(m,shadow=false,recv=true){if(!this.p.length)return;let g=new T.BufferGeometry();for(let [name,a,n] of [['position',this.p,3],['color',this.c,3],['uv',this.u,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,n));g.setIndex(this.i);g.computeVertexNormals();return add(g,m,shadow,recv)}
}
const vmat=mat({vertexColors:true,side:T.DoubleSide});
const sun=new T.DirectionalLight(0xffe0a1,2.79),ambient=new T.HemisphereLight(0xd3e5ff,0xffcaab,1.37);
scene.add(ambient,sun,sun.target);sun.castShadow=true;
const sh=sun.shadow;sh.mapSize.setScalar(small?1024:1536);Object.assign(sh.camera,{top:61,bottom:-61,left:-61,right:61,near:1,far:285});sh.camera.updateProjectionMatrix();sh.bias=-.00018;sh.normalBias=.035;sh.radius=1.6;
scene.fog=new T.FogExp2(0xdddccc,.0051);
let sunvec=V(.53,.84,-.38).normalize(),lastShadow,sky;
function makeSky(){
 sky=add(new T.SphereGeometry(1840,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{light:{value:sunvec},zen:{value:C(0x608fba)},edge:{value:C(0xfbeacc)}},vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 dir;uniform vec3 light,zen,edge;
 void main(){vec3 p=normalize(dir);float d=max(0.,dot(p,light));float h=pow(clamp(p.y*1.65,0.,1.),.62);vec3 c=mix(edge,zen,h)+vec3(.82,.59,.32)*pow(d,10.)+vec3(.96,.76,.56)*pow(d,110.)+vec3(1.)*smoothstep(.99984,.9999,d);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}),false,false);sky.renderOrder=-1
}
async function dem(name){
 let [x,z,step,h,w,s]=D[name],bin=atob(s),b=new Uint8Array(bin.length);for(let i=0;i<b.length;i++)b[i]=bin.charCodeAt(i);
 let a=new Int16Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 for(let j=0;j<h;j++)for(let i=1;i<w;i++)a[j*w+i]+=a[j*w+i-1];
 return {a,x,z,w,h,step,get:(u,v)=>{u=cl((u-x)/step,0,w-1.0001);v=cl((v-z)/step,0,h-1.0001);let i=floor(u),j=floor(v),n=j*w+i;return .02*mix(mix(a[n],a[n+1],u-i),mix(a[n+w],a[n+w+1],u-i),v-j)}}
}
let near,far,ground;const Y=(x,z)=>ground.get(x,z)
function pathAt(d,offset=0,dy=0,arr=D.track){
 if(!GAP&&arr===D.track){
  if(typeof linkedSpan!=='undefined'&&linkedSpan&&d>west-2&&d<east+1){
   if(d<west)return pathAt(west-2,offset,dy).lerp(linkedSpan.at(west,offset,dy),(d-west+2)/2)
   if(d>east)return linkedSpan.at(east,offset,dy).lerp(pathAt(east+1,offset,dy),d-east)
   return linkedSpan.at(d,offset,dy)
  }
  let n=d>23892?11946+(d-23892)/1.902:d/2,j=cl(floor(n),0,arr.length-2),f=n-j
  let a=arr[j],b=arr[j+1],l=arr[max(0,j-1)],r=arr[min(j+2,arr.length-1)],ang=atan2(r[0]-l[0],r[2]-l[2])
  return V(mix(a[0],b[0],f)+offset*cos(ang),dy+mix(a[1],b[1],f),mix(a[2],b[2],f)-offset*sin(ang))
 }
 let n=cl(arr===D.track?d-19100:d,1,arr.length-2.001),j=floor(n),f=n-j,a=arr[j],b=arr[j+1],l=arr[j-1],r=arr[j+2],ang=atan2(r[0]-l[0],r[2]-l[2]);return V(mix(a[0],b[0],f)+offset*cos(ang),dy+mix(a[1],b[1],f),mix(a[2],b[2],f)-offset*sin(ang))}
const P=(d,o,h)=>pathAt(d,o,h),A=(d,o,h)=>pathAt(d,o,h,D.road),W=(d,o,h)=>pathAt(d,o,h,D.flow)
function noiseTex(style){
 let [g,m]=tex(512),p=g.createImageData(512,512),b=p.data;
 for(let i=0;i<262144;i++){let x=i%512,y=i>>9,f=R(-1,1),tone={soil:173,planks:201,pave:152}[style],n=tone+(style=='soil'?42:23)*f;if(style=='planks'){n+=sin(x*2.5+sin(y*.05)*.35)*7+sin(13*x+.9*sin(y*.024))*9+(x%32<1?-138:0)+13*sin(Math.floor(x/32)*7.1)}b.set([n,n,n,255],i*4)}
 g.putImageData(p,0,0)
 if(style=='soil'||style=='pave'){
 for(let j=0;j<(style=='soil'?3200:450);j++){g.fillStyle=pick(['#31281655','#bb85452f','#652a1933','#faf0c944','#fec77766']);g.beginPath();g.ellipse(rand()*512,rand()*512,R(.2,1.3),R(1,4.9),rand()*PI,0,TAU);g.fill()}}
 return m
}
function terrain(grid,isFar){
 let {w,h,step,x,z,a}=grid,geo=new T.BufferGeometry,buf=new Float32Array(w*h*3),col=new Float32Array(w*h*3),uv=new Float32Array(w*h*2),ix=[];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let n=j*w+i,X=x+i*step,Z=z+j*step,y=a[n]*.02;buf.set([X,y-(isFar?4:0),Z],3*n);
 let slope=Math.hypot((a[n+1]||a[n])-a[n],(a[n+w]||a[n])-a[n])*.02/step;let m=.95+.13*sin(X/11+sin(Z/5))+.11*cos(Z/7)+R(-.14,.12);
 let c=isFar?C(0x355347):C(0x9d9c57).lerp(C(0x897160),sm((slope-.25)*2));c.multiplyScalar(m).toArray(col,n*3);uv.set([X/4,Z/4],2*n);
 if(i&&j&&(!isFar||X< -575||X>680||Z< -510||Z>500))ix.push(n-w-1,n-1,n,n-w-1,n,n-w)
 }
 geo.setAttribute('position',new T.BufferAttribute(buf,3));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();let m=mat({vertexColors:true,map:isFar?null:noiseTex('soil')});
 // group grid into locally culled tiles
 for(let b=0;b<h-1;b+=64)for(let l=0;l<w-1;l+=64){let I=[],u=min(l+64,w-1),v=min(b+64,h-1),g=new T.BufferGeometry;g.attributes=geo.attributes;
 for(let j=b+1;j<=v;j++)for(let i=l+1;i<=u;i++){let n=j*w+i;if(!isFar||buf[n*3]< -575||buf[n*3]>680||buf[n*3+2]< -510||buf[n*3+2]>500)I.push(n-w-1,n-1,n,n-w-1,n,n-w)}
 if(!I.length)continue;g.setIndex(I);g.boundingSphere=new T.Sphere(V(x+(l+u)*.5*step,310,z+(b+v)*.5*step),step*54+42);let part=add(g,m,false,!isFar);part.userData.isTerrain=true;part.userData.distant=isFar}
}
