let waterTime={value:0},mirrorTarget,mirrorCam,mirrorVP=new T.Matrix4,reflecting=true,refPoint,refDir;
function stream(){
 const g=new Batch;
 for(let i=2;i<D.flow.length-4;i++){
 for(let j=-29;j<29;j+=2){
 let a=W(i,j,.075),b=W(i,j+2,.075),c=W(i+1,j+2,.075),d=W(i+1,j,.075);
 if([a,b,c,d].every(p=>Y(p.x,p.z)>p.y+1.6))continue;
 let p=g.p.length/3;g.quad(a,b,c,d,C(0xffffff),2*i,j,2*i+2,j+2);[a,b,c,d].forEach((q,k)=>{g.c[(p+k)*3]=cl(q.y-Y(q.x,q.z),0,2);g.c[(p+k)*3+1]=q.y})
 }}
 mirrorTarget=new T.WebGLRenderTarget(small?240:440,small?160:250,{minFilter:T.LinearFilter});mirrorCam=new T.PerspectiveCamera;
 let m=new T.ShaderMaterial({uniforms:{time:waterTime,mir:{value:mirrorTarget.texture},VP:{value:mirrorVP},sun:{value:sunvec},has:{value:0}},vertexColors:true,side:T.DoubleSide,vertexShader:`
 varying vec3 w;varying vec2 st;varying float depth;varying vec4 refl;uniform mat4 VP;
 void main(){w=position;st=uv;depth=color.r;refl=VP*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 w;varying vec2 st;varying float depth;varying vec4 refl;uniform float time,has;uniform sampler2D mir;uniform vec3 sun;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 f=fract(p),b=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);}
 void main(){
 vec3 eye=cameraPosition-w;float d=length(eye);eye=normalize(eye);
 vec2 a=st*vec2(2.2,4.6)+vec2(time*1.7,0.);
 float l=noise(a)+.35*noise(a*3.67+time*.65)+.19*noise(a*.22);
 float k=noise(st*vec2(5.,2.9)+vec2(time*2.5,time*.41))+.38*noise(a*1.8-time*.25);
 vec3 N=normalize(vec3((l-.75)*.24,1.,(k-.69)*.19));
 float fres=.1+.88*pow(1.-clamp(dot(eye,N),0.,1.),3.);
 vec2 q=refl.xy/refl.w*.5+.5; q+=N.xz*vec2(.41,.9)*(.32+.43*min(1.,12./d));
 float fac=smoothstep(.0,.08,min(min(q.x,1.-q.x),min(q.y,1.-q.y)))*has;
 vec3 r=reflect(-eye,N);
 vec3 sh=mix(vec3(.083,.124,.056),vec3(.68,.78,.81),smoothstep(.07,.32,r.y+.11*(l-.5)));
 vec3 reflection=mix(sh,texture2D(mir,clamp(q,0.,1.)).rgb,fac);
 vec3 bed=mix(vec3(.173,.196,.121),vec3(.016,.118,.116),smoothstep(.0,1.24,depth))*(.78+.22*noise(st*2.));
 vec3 co=mix(bed,reflection,.23+.72*fres);
 co+=vec3(1.,.85,.56)*pow(max(0.,dot(sun,r)),330.)*.51;
 co+=vec3(.60,.68,.63)*smoothstep(1.5,1.96,l+k*.86)*(1.-smoothstep(.16,.79,depth));
 co=mix(co,vec3(.68,.75,.7),smoothstep(48.,320.,d));gl_FragColor=vec4(co,1.);
 #include <colorspace_fragment>
 }`})
 return g.obj(m,false,false)
}
function reflection(t,station,mode){
 waterTime.value=t;
 if(mode==='road'||mode==='sky'||!reflecting||mode=='highway'||mode=='aerial'){water.material.uniforms.has.value=0;refPoint=null;return}
 let h=286.16+cl((station-19800)*.0017,-1,.72),p=cam.position.clone(),dir=cam.getWorldDirection(V());
 if(refPoint&&p.distanceTo(refPoint)<(small?3.8:1.4)&&refDir.dot(dir)>.986)return
 refPoint=p.clone();refDir=dir.clone();
 mirrorCam.aspect=cam.aspect;mirrorCam.fov=cam.fov+12;mirrorCam.near=.2;mirrorCam.far=370;mirrorCam.updateProjectionMatrix();
 p.y=2*h-p.y;dir.y*=-1;mirrorCam.position.copy(p);mirrorCam.up.set(0,-1,0);mirrorCam.lookAt(p.add(dir));mirrorCam.updateMatrixWorld();
 let plane=new T.Plane(V(0,1,0),-h+.15).applyMatrix4(mirrorCam.matrixWorldInverse),c=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant),e=mirrorCam.projectionMatrix.elements;
 let q=new T.Vector4(Math.sign(c.x)/e[0],Math.sign(c.y)/e[5],-1,(1+e[10])/e[14]);c.multiplyScalar(2/c.dot(q));e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w;
 mirrorVP.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
 water.visible=false;
 let inactive=[];for(let item of scene.children){if(item.visible&&item.isMesh&&item.geometry.boundingSphere&&item.geometry.boundingSphere.center.distanceTo(cam.position)>item.geometry.boundingSphere.radius+122){item.visible=false;inactive.push(item)}}
 sky.scale.setScalar(.14);renderer.setRenderTarget(mirrorTarget);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);sky.scale.setScalar(1);for(let o of inactive)o.visible=true;water.visible=true;water.material.uniforms.has.value=1
}
