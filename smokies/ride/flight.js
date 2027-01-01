// Regional reconnaissance. A separate perspective camera shares the ride's
// position and clock. Vertical emphasis is confined to this view.
let air,loadingAir
function ensureAir(){
 if(!loadingAir)loadingAir=makeAir().then(a=>{air=a;dirty=true}).catch(e=>{
  view='map';loadingAir=null;dirty=true;cue('Flight unavailable · Map');console.error(e)
 })
 return loadingAir
}
async function makeAir(){
 const [tex,bytes]=await Promise.all([new T.TextureLoader().loadAsync('ride/flight.jpg'),
  fetch('ride/flight.bin').then(r=>r.arrayBuffer())])
 const data=new Uint16Array(bytes),size=1281*801
 if(data.length!==size+561*561)throw Error('Elevation grid incomplete')
 tex.anisotropy=4
 const world=new T.Scene,eye=new T.PerspectiveCamera(48,2,2,52000)
 world.background=C(0xffebc4)
 const dome=new T.Mesh(new T.SphereGeometry(41000,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;
 void main(){
 vec3 d=normalize(v);
 float k=max(0.,d.y),t=1.-exp(-pow(5.6*k,1.2));
 vec3 c=mix(vec3(1.,.915,.77),vec3(.24,.46,.66),t);
 float a=distance(d,normalize(vec3(.713,.096,.699)));
 c+=vec3(.29,.15,.036)*exp(-3.7*a)*min(1.,k*22.);
 c+=vec3(1.,.79,.48)*(.25*exp(-38.*a)+1.-smoothstep(.009,.011,a));
 gl_FragColor=vec4(c,1.);
 }`}))
 dome.renderOrder=-5;world.add(dome)
 const scale=1.65
 function height(x,z){
  let a=cl((x+16000)/25,0,1279.999),b=cl((z+6000)/25,0,799.999),i=floor(a),j=floor(b),k=j*1281+i
  return .25*scale*mix(mix(data[k],data[k+1],a-i),mix(data[k+1281],data[k+1282],a-i),b-j)
 }
 const shader=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{photo:{value:tex}},
 vertexShader:`varying vec3 land;void main(){land=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 uniform sampler2D photo;
 varying vec3 land;
 void main(){
 vec3 v=land-cameraPosition; float d=length(v);
 vec2 st=(land.xz+vec2(16000.,6000.))/vec2(32000.,20000.);
 vec3 N=normalize(cross(dFdx(land),dFdy(land))); if(N.y<0.)N*=-1.;
 vec3 tint=vec3(.15,.244,.215)+vec3(.134,.119,.105)*dot(N,normalize(vec3(1.,.35,-.4)));
 vec3 albedo=texture2D(photo,vec2(st.x,1.-st.y)).rgb;
 float valid=smoothstep(.0,.06,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
 vec3 c=mix(tint,albedo,valid);
 float f=smoothstep(300.,12800.,d);
 float high=smoothstep(700.,2250.,land.y);
 float sunrise=pow(max(0.,dot(normalize(v),normalize(vec3(.89,.054,.45)))),4.);
 vec3 mist=mix(vec3(.47,.625,.706),vec3(1.,.79,.58),sunrise);
 c=mix(c,mist,(.045+.78*f)*(1.-high*.33));
 c+=vec3(.27,.142,.063)*sunrise*smoothstep(1000.,12200.,d);
 c=mix(c,vec3(1.,.915,.77),smoothstep(10300.,23400.,d));
 gl_FragColor=vec4(c,1.);
 }`})
 // Indexed patches let the frustum cull the back of the valley.
 function grid(x0,z0,n,m,step,stride,offset){
  const breadth=80
  for(let z=0;z<m;z+=breadth)for(let x=0;x<n;x+=breadth){
   const g=new T.BufferGeometry(),p=[],f=[],w=breadth/stride+1
   for(let b=0;b<=breadth;b+=stride)for(let a=0;a<=breadth;a+=stride){
    let X=x0+(x+a)*step,Z=z0+(z+b)*step
    const i=p.length/3
    let y=.25*scale*data[offset+(z+b)*(n+1)+x+a]
    if(offset)y-=min(540,30+min(510,max(0,min(16000-abs(X),10000-abs(Z-4000)))))
    p.push(X,y,Z)
    if(a&&b)f.push(i-w-1,i-1,i,i-w-1,i,i-w)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f)
   world.add(new T.Mesh(g,shader))
  }
 }
 grid(-16000,-6000,1280,800,25,2,0)
 grid(-28000,-24000,560,560,100,2,size)
 // Screen-space stroke at the true horizontal positions. The centerline is an
 // overlay, with the same precedence over intervening terrain as in a GIS.
 const track=[],neighbor=[],style=[],index=[]
 const route=[]
 for(let s=0;s<last;s+=8)route.push(s)
 route.push(last)
 const path=s=>{const p=P(s);return p.setY(height(p.x,p.z)+9)}
 for(let s of route){
  const a=path(s),b=path(s+1).sub(path(s-1)).normalize().add(a)
  let i=track.length/3
  for(let o of [-1,1]){
   track.push(...a.toArray());neighbor.push(...b.toArray());style.push(s,o)
  }
  if(i)index.push(i-2,i-1,i,i-1,i+1,i)
 }
 const line=new T.BufferGeometry()
 line.setAttribute('position',new T.Float32BufferAttribute(track,3))
 line.setAttribute('nextPoint',new T.Float32BufferAttribute(neighbor,3))
 line.setAttribute('lineStyle',new T.Float32BufferAttribute(style,2))
 line.setIndex(index)
 const stroke=new T.ShaderMaterial({uniforms:{s:{value:0},aspect:{value:1},width:{value:.011},alpha:{value:1}},transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
 vertexShader:`attribute vec3 nextPoint;attribute vec2 lineStyle;
 uniform float aspect,width;varying vec2 at; varying float dist;
 void main(){
 vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(nextPoint,1.);
 vec2 dir=normalize((b.xy*a.w-a.xy*b.w)*vec2(aspect,1.));
 dist=a.w;
 a.xy+=vec2(-dir.y/aspect,dir.x)*lineStyle.y*width*max(0.,a.w);
 at=lineStyle;
 gl_Position=a;
 }`,
 fragmentShader:`varying vec2 at;varying float dist;uniform float s,alpha;
 void main(){
 float b=abs(at.y);
 vec3 color=mix(vec3(1.,.96,.81),vec3(1.,.58,.115),smoothstep(s-3.,s+3.,at.x));
 color=mix(color,vec3(.131,.124,.08),smoothstep(.42,.73,b));
 gl_FragColor=vec4(color,alpha*(1.-smoothstep(.69,1.,b))*(1.-smoothstep(3800.,12200.,dist))*(1.-smoothstep(.0,.74,b)*.32));
 }`})
 const trace=new T.Mesh(line,stroke);trace.renderOrder=2;world.add(trace)
 let [brush,dot]=texCanvas()
 function texCanvas(){
  let c=document.createElement('canvas');c.width=c.height=128
  return [c.getContext('2d'),new T.CanvasTexture(c)]
 }
 for(let [r,t] of [[57,'#0b1b2090'],[47,'#fff8d9'],[32,'#db521a']]){
  brush.fillStyle=t;brush.beginPath();brush.arc(64,64,r,0,TAU);brush.fill()
 }
 dot.colorSpace=T.SRGBColorSpace
 const pin=new T.Sprite(new T.SpriteMaterial({map:dot,depthTest:false,depthWrite:false}));pin.renderOrder=3;world.add(pin)
 const lead=s=>{
  const p=V();let sum=0
  for(let i=-18;i<=18;i++){
   const t=i/18,k=(1-t*t)**2
   p.addScaledVector(path(cl(s+i*52,0,last)),k);sum+=k
  }
  return p.divideScalar(sum)
 }
 return function fly(s,yaw=0,pitch=0,distance=1,opening=0){
  eye.aspect=cam.aspect;eye.fov=cam.aspect<1?67:46
  const p=path(s),a=lead(s),direction=lead(s+1500).sub(lead(s-1500)).setY(0).normalize()
  let az=atan2(direction.x,direction.z)+yaw
  const depth=1250*distance,high=depth*cl(.73+pitch,.51,1.66)
  const forward=V(sin(az),0,cos(az))
  const hub=a.clone().lerp(p,.14)
  const watch=hub.clone().addScaledVector(forward,210*distance)
  eye.position.copy(hub).addScaledVector(forward,-depth);eye.position.y=high+a.y
  if(opening){
   eye.position.set(-5100+3200*opening,2530-1230*opening,-2550+1200*opening)
   watch.set(5510,1640-420*opening,4800-760*opening)
   eye.fov=39
  }
  pin.position.copy(p);pin.scale.setScalar(eye.position.distanceTo(p)*(cam.aspect<1?.038:.036))
  pin.visible=!opening
  eye.lookAt(watch);eye.updateProjectionMatrix()
  const U=stroke.uniforms
  U.s.value=s;U.aspect.value=eye.aspect;U.width.value=eye.aspect<1?.009:.013
  U.alpha.value=opening?0:1
  dome.position.copy(eye.position);renderer.render(world,eye)
 }
}
