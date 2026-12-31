// A cold-weather walker and tricolor shepherd. Metres, +Z forward.
// A deterministic frame is a pure function of travelled distance and time.
function makeDogwalk(scene){
 const T=THREE,PI=Math.PI,tau=2*PI,{sin,cos,sqrt,max,min}=Math,v=(...a)=>new T.Vector3(...a);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),unit=v(0,1,0);
 function group(parent,pos=[0,0,0]){let g=new T.Group;g.position.set(...pos);parent.add(g);return g}
 function batch(parent) {
  let xyz=[],ns=[],colors=[];
  function add(geo,c,at=[0,0,0],ang=[0,0,0],scale=[1,1,1]){
   const color=new T.Color(c);
   geo.scale(...scale);if(ang.isQuaternion)geo.applyQuaternion(ang);else geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...ang)));
   geo.translate(...at);
   let atts=geo.attributes,ix=geo.index;
   for(let i=0;i<(ix?ix.count:atts.position.count);i++){
    let j=ix?ix.getX(i):i;
    xyz.push(atts.position.getX(j),atts.position.getY(j),atts.position.getZ(j));ns.push(atts.normal.getX(j),atts.normal.getY(j),atts.normal.getZ(j));colors.push(color.r,color.g,color.b)
   }
   geo.dispose()
  }
  function oval(p,s,c,angle=0,n=12){add(new T.SphereGeometry(1,n,8),c,p,[angle,0,0],s)}
  function box(p,s,c,a=0){add(new T.BoxGeometry(...s),c,p,[a,0,0])}
  function rod(a,b,r,c,end=r,n=8){
   let d=v(...b).sub(v(...a)),l=d.length();if(l<.00001)return;
   add(new T.CylinderGeometry(end,r,l,n),c,v(...b).lerp(v(...a),.5).toArray(),new T.Quaternion().setFromUnitVectors(unit,d.normalize()))
  }
  function pipe(points,r,c){let curve=new T.CatmullRomCurve3(points.map(p=>v(...p)));add(new T.TubeGeometry(curve,points.length*3,r,6,false),c)}
  function ring(y,z,r,w,c,n=40){add(new T.TorusGeometry(r,w,6,n),c,[0,y,z],[0,PI/2,0])}
  function finish(){
   let g=new T.BufferGeometry;
   for(const [k,a] of [['position',xyz],['normal',ns],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
   let mesh=new T.Mesh(g,mat);mesh.castShadow=false;mesh.receiveShadow=true;parent.add(mesh);return mesh
  }
  return {add,oval,box,rod,pipe,ring,finish}
 }
 function mesh(g,fn){let b=batch(g);fn(b);b.finish();return g}
 function shape(g,fn){return mesh(group(g),fn)}
 function loft(b,rows,col){
  let xyz=[],ix=[],n=14;
  rows.forEach(([y,w,d,z=0],i)=>{for(let j=0;j<n;j++){let h=tau*j/n;xyz.push(w*cos(h),y,z+d*sin(h));if(i){let a=i*n+j,c=i*n+(j+1)%n;ix.push(a-n,a,c,c,c-n,a-n)}}});
  let o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(xyz,3));o.setIndex(ix);o.computeVertexNormals();b.add(o,col)
 }
 const root=group(scene),j=0xe49b22,honey=0xffc349,rust=0x9e4714,ink=0x262437,pant=0x40354c,skin=0xaf6646,light=0xd79163,hair=0x392321,cream=0xffeacc,bag=0x195966,teal=0x317a7b,dark=0x162936,black=0x13151b;
 const can=document.createElement('canvas');can.width=can.height=64;
 const ctx=can.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'rgba(18,10,10,1)');grad.addColorStop(.54,'rgba(18,10,10,.4)');grad.addColorStop(1,'rgba(18,10,10,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 const tex=new T.CanvasTexture(can);
 function shadow(w,l,opacity){const s=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1}));s.rotation.x=-PI/2;root.add(s);return (x,z,h=0)=>{s.position.set(x,.016,z);s.material.opacity=opacity*max(.16,1-h*7)}}
 const hub=shadow(.65,.91,.32),shade=shadow(.57,1.1,.44);hub(0,0);
 const body=shape(root,b=>{
  b.oval([0,.005,0],[.161,.126,.135],pant);
  loft(b,[[-.02,0,0],[-.018,.175,.136],[.065,.172,.134],[.183,.139,.111,.019],[.31,.155,.135,.03],[.43,.182,.112,.04],[.49,.16,.087,.041],[.514,.06,.07,.04],[.518,0,0,.04]],j);
  loft(b,[[-.014,.177,.137],[.008,.178,.14]],rust);
  b.rod([0,.45,.04],[0,.60,.053],.068,skin,.055);
  b.oval([0,.49,.03],[.136,.06,.123],rust);
  b.oval([0,.5,.025],[.146,.05,.125],honey);
  b.pipe([[0,0,.14],[0,.16,.137],[0,.304,.166],[0,.39,.157],[0,.50,.124]],.006,rust);
  b.box([0,.397,.165],[.015,.037,.006],cream);
  b.oval([0,.278,-.125],[.17,.216,.102],bag,-.05);
  b.oval([0,.204,-.193],[.142,.13,.064],teal);
  b.oval([0,.374,-.163],[.157,.087,.066],teal);
  b.box([0,.335,-.226],[.037,.11,.01],dark);
  b.box([0,.301,-.232],[.042,.035,.009],cream);
  b.oval([0,.163,-.253],[.041,.018,.005],honey);
  for(const s of [-1,1]){
   b.pipe([[s*.123,.14,-.154],[s*.142,.20,.04],[s*.119,.301,.124],[s*.112,.47,.112],[s*.105,.51,.036],[s*.115,.46,-.09],[s*.105,.385,-.16]],.019,dark);
   b.box([s*.116,.365,.13],[.038,.025,.015],bag);
   b.pipe([[s*.096,.058,.12],[s*.125,.114,.088],[s*.13,.153,.065]],.006,rust)
  }
 });
 const head=shape(body,b=>{
  b.oval([0,.001,0],[.093,.125,.102],skin);
  b.oval([0,-.038,.045],[.081,.083,.071],light);
  b.oval([0,.032,-.05],[.099,.118,.084],hair);
  for(let s of [-1,1]){
   b.oval([s*.089,-.001,-.004],[.016,.029,.018],skin);
   b.oval([s*.09,-.024,.005],[.009,.01,.009],honey);
   b.oval([s*.044,.017,.099],[.045,.028,.012],dark,-.08);
   b.rod([s*.08,.011,.096],[s*.092,.018,-.01],.004,ink);
  }
  b.rod([-.02,.02,.105],[.02,.02,.105],.005,ink);
  b.oval([0,-.008,.112],[.017,.023,.017],light,.21);
  b.pipe([[-.024,-.042,.111],[0,-.047,.114],[.022,-.042,.111]],.003,0x7b342c);
  b.oval([0,.074,-.009],[.106,.083,.126],bag,.04);
  b.oval([0,.046,.125],[.101,.012,.081],teal,.11);
  b.box([0,.085,.115],[.039,.025,.007],cream);
  b.oval([0,.035,-.15],[.033,.032,.037],honey)
 });
 const pony=shape(head,b=>{b.rod([0,0,0],[0,-.103,-.042],.031,hair,.054);b.oval([0,-.105,-.048],[.057,.117,.054],hair,.22);b.rod([0,-.164,-.063],[0,-.24,-.074],.046,hair,.016)});
 pony.position.set(0,.031,-.148);
 function fit(o,a,b){let dir=b.clone().sub(a);o.position.copy(a);o.scale.y=dir.length();o.quaternion.setFromUnitVectors(unit,dir.normalize())}
 function hinge(a,b,r,s,sign){let dir=b.clone().sub(a),len=dir.length(),l=min(len,r+s-.0001),h=(l*l+r*r-s*s)/(2*l),off=sqrt(max(0,r*r-h*h));return a.clone().lerp(b,h/l).addScaledVector(v(0,dir.z,-dir.y).normalize(),sign*off)}
 const sides=[-1,1].map(s=>({
  s,footShadow:shadow(.26,.47,.74),
  thigh:shape(root,b=>{b.rod([0,0,0],[0,1,0],.086,pant,.055);b.oval([0,.26,0],[.086,.39,.088],pant);b.oval([0,.98,0],[.056,.14,.057],ink)}),
  shin:shape(root,b=>{b.rod([0,0,0],[0,1,0],.05,ink,.034);b.oval([0,.38,-.012],[.056,.34,.05],ink);b.rod([0,.82,0],[0,1,0],.036,cream,.037);b.rod([0,.84,0],[0,.885,0],.037,teal)}),
  shoe:shape(root,b=>{b.oval([0,-.056,.047],[.054,.024,.131],cream);b.oval([0,-.068,.05],[.052,.012,.125],ink);b.oval([0,-.026,.045],[.053,.046,.123],bag,.14);b.oval([0,.001,-.011],[.052,.046,.067],teal);b.oval([0,-.023,-.064],[.042,.026,.017],rust);for(let i=0;i<3;i++)b.rod([-.029,.024-i*.009,.046+i*.019],[.029,.024-i*.009,.046+i*.019],.004,cream)}),
  top:shape(root,b=>{b.rod([0,0,0],[0,1,0],.072,j,.057);b.oval([0,.016,0],[.075,.247,.074],j);b.oval([0,.968,0],[.061,.181,.058],j)}),
  sleeve:shape(root,b=>{b.rod([0,0,0],[0,.84,0],.059,j,.046);b.rod([0,.75,0],[0,.83,0],.049,rust,.043);b.rod([0,.79,0],[0,1,0],.032,skin,.029);b.oval([0,1,0],[.037,.19,.043],light);b.oval([s*-.028,.965,.021],[.018,.094,.019],skin)})
 }));
 const coat=0x652f23,tan=0xbf6f34,fur=0xf5dcb1,white=0xfff0d1,collar=0xc53621;
 const dog=shape(root,b=>{
  b.oval([0,.004,.026],[.126,.157,.317],coat);
  b.oval([0,.014,-.221],[.126,.135,.151],coat);
  b.oval([0,.016,.216],[.144,.188,.167],tan);
  b.oval([0,.069,.251],[.162,.206,.146],fur,.48);
  b.rod([0,.127,.279],[0,.174,.307],.139,collar,.127,16);
  b.oval([0,.237,.257],[.022,.023,.024],dark);
  for(let s of [-1,1]){
   b.oval([s*.103,.031,.156],[.049,.071,.11],fur,-.47);
   b.oval([s*.09,.035,-.192],[.047,.064,.128],coat,-.1)
  }
 });
 const muzzle=shape(dog,b=>{
  b.oval([0,.001,.008],[.119,.131,.134],coat);
  b.oval([0,-.056,.112],[.075,.056,.116],white);
  b.oval([0,-.094,.128],[.061,.031,.084],black);
  b.oval([0,-.118,.161],[.031,.042,.03],0xf07f6a,-.62);
  b.oval([0,-.034,.212],[.045,.032,.026],black);
  b.oval([0,.044,.108],[.027,.09,.025],fur,.22);
  for(let s of [-1,1]){
   b.oval([s*.065,.048,.108],[.025,.014,.012],tan);
   b.oval([s*.067,.01,.118],[.014,.016,.012],black);
   b.oval([s*.063,.016,.128],[.005,.005,.004],white);
   b.oval([s*.08,-.041,.079],[.042,.045,.033],tan)
  }
 });
 muzzle.position.set(0,.208,.351);
 const ears=[-1,1].map(s=>{let ear=shape(muzzle,b=>{b.oval([0,-.048,-.015],[.036,.102,.063],0x44231c,.3)});ear.position.set(.11*s,.08,0);return ear});
 const tail=shape(dog,b=>{b.rod([0,0,0],[0,-.087,-.175],.044,coat,.061);b.oval([0,-.07,-.19],[.063,.07,.143],tan,-.04);b.oval([0,-.034,-.31],[.052,.054,.117],fur,.49);b.rod([0,-.015,-.36],[0,.051,-.444],.04,fur,.004)});
 tail.position.set(0,.071,-.31);
 const paws=[];
 for(let s of [-1,1])for(let j of [-1,1])paws.push({s,j,cast:shadow(.15,.21,.82),
  a:shape(root,b=>{b.rod([0,0,0],[0,1,0],.06,tan,.036);b.oval([0,.24,0],[.061,.51,.079],j>0?fur:coat);b.oval([0,.98,0],[.04,.15,.038],tan)}),
  b:shape(root,b=>{b.rod([0,0,0],[0,.56,0],.037,tan,.022);b.rod([0,.51,0],[0,1,0],.024,fur,.025)}),
  c:shape(root,b=>{b.rod([0,0,0],[0,1,0],.025,fur,.027)}),
  pad:shape(root,b=>b.oval([0,0,.014],[.041,.032,.059],white))
 });
 const lead=Array.from({length:10},()=>shape(root,b=>b.rod([0,0,0],[0,1,0],.007,collar,.007,6)));
 function foot(d,stride,duty,lift){
  let phase=(d/stride%1+1)%1,t=max(0,phase-duty)/(1-duty);
  return [stride*(duty*.5-phase+t*t*(3-2*t)),lift*sin(PI*t)**2,t,phase]
 }
 function update(distance,time){
  let phase=tau*distance/1.45,hip=.899-.024*cos(2*phase-.3),x=.022*sin(phase);
  body.position.set(x,hip,0);body.rotation.set(.026+.01*cos(phase*2),.113*cos(phase-.4),-.028*sin(phase));
  head.position.set(0,.64,.056);head.rotation.set(.048+.06*sin(time*1.25),-.18+.22*sin(time*.93),-.028*sin(phase));pony.rotation.set(.05+.2*cos(phase*2),0,.23*cos(phase));
  let hand;
  for(let o of sides){
   let s=o.s,[z,h,u,p]=foot(distance+(s>0?.725:0),1.45,.59,.115),a=v(.093*s+x,hip,.033*cos(tau*(p-.295))),ang=.47*sin(tau*u)*sin(PI*u);
   let b=v(.094*s,.08+h,z),k=hinge(a,b,.45,.45,1);
   fit(o.thigh,a,k);fit(o.shin,k,b);o.shoe.position.copy(b);o.shoe.rotation.x=ang;o.footShadow(b.x,z+.041,h);
   let q=cos(tau*(p+.04));a=v(s*.186+x,hip+.429,.05-.025*q);b=s>0?v(.252+x,hip-.106+.046*q*q,.09-.268*q):v(-.311+x,hip+.075+.02*q,.286-.048*q);
   k=hinge(a,b,.29,.30,-1);fit(o.top,a,k);fit(o.sleeve,k,b);if(s<0)hand=b
  }
  let dc=tau*distance/.926,dx=-.599+.038*sin(time*1.62),dz=.562+.068*sin(time*1.19);
  dog.position.set(dx,.455-.013*cos(dc*2),dz);dog.rotation.set(.031*sin(dc),.048*cos(time*1.62),.038*cos(dc));
  muzzle.rotation.set(.09+.112*cos(time*1.27)+.034*cos(dc*2),.31*sin(time*1.47)+.074*sin(dc),.053*cos(time*1.7));
  ears.forEach((o,i)=>{o.rotation.z=(i?1:-1)*(.33+.19*sin(dc*2+.42*i));o.rotation.x=.14*cos(dc*2)});
  tail.rotation.set(.38+.18*sin(dc),.52*sin(time*6.64),0);shade(dx,dz);
  for(let o of paws){
   let {s,j}=o,[z,h,u]=foot(distance+dz-.56+(s>0?.463:0)+(j>0?.405:0),.926,.535,.087);
   let a=v(dx+.094*s,dog.position.y,.216*j+dz),b=v(dx+.107*s,.032+h,z+.216*j+dz);
   let c=b.clone().add(v(0,j>0?.078:.105,j>0?-.025:-.074)),k=hinge(a,c,.215,.214,-j);
   fit(o.a,a,k);fit(o.b,k,c);fit(o.c,c,b);o.pad.position.copy(b);o.cast(b.x,b.z+.012,h)
  }
  let attach=v(0,.237,.257).applyQuaternion(dog.quaternion).add(dog.position),prev=hand;
  for(let i=0;i<lead.length;i++){let t=(i+1)/lead.length,next=hand.clone().lerp(attach,t);next.y-=.182*sin(PI*t);next.x+=.025*sin(PI*t)*sin(time*3);fit(lead[i],prev,next);prev=next}
 }
 update(0,0);return {root,update}
}
