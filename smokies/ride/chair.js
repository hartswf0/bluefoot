// Active rigid chair, metres, forward +Z. Geometry batches shared between travelers.
// Positive travel rolls the wheels forward. Stopping also stops the propulsion cycle.
function makeChair(scene,variant=0) {
 const T=THREE,{sin,cos,sqrt,PI,max,min}=Math,V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
 const root=new T.Group();scene.add(root);
 const data=makeChair.assets||(makeChair.assets={geo:{},mat:new T.MeshStandardMaterial({vertexColors:true,roughness:.72})});
 const tire=0x1c212b,steel=0xb2c9cc,ink=0x1b3041,black=0x161d29,brass=0xeda633,amber=0xd47411,canvas=0x263c50;
 const pants=0x334560,fold=0x233449,white=0xfff1d7,plum=0x61293b,teal=0x236d75;
 const style=(variant|0)&3;
 const [red,berry,skin,cheek,hair,lip,hat,band,scarf]=[
  [0xc13d3d,0x902844,0x8e4d32,0xb76848,0x2d2024,0x582323,0x177c7c,teal,brass],
  [0x167676,0x145468,0x683929,0x884838,0x281a1f,0x4e2020,0xdf682f,0xb54821,white],
  [0xd68a20,0xb05921,0xd79161,0xeea978,0x6b3527,0x923f33,0x412d41,0x291a21,plum],
  [0x765397,0x573769,0xbf7b58,0xe7a781,0x51423f,0x793e34,0x3986b4,0x22588b,0xd47632]
 ][style];
 const axle=-.082,R=.308,rim=.271,front=.282,r=.069;
 let positions=[],normals=[],colors=[],indices=[];
 function bake(g,color,p,scale,rotation){
  if(scale)g.scale(...scale);
  if(rotation?.isQuaternion)g.applyQuaternion(rotation);else if(rotation)g.rotateX(rotation);
  g.translate(...p);
  let p0=positions.length/3,c=new T.Color(color),a=g.attributes;
  positions.push(...a.position.array);normals.push(...a.normal.array);
  for(let i=0;i<a.position.count;i++)colors.push(c.r,c.g,c.b);
  for(let i of g.index.array)indices.push(p0+i);
  g.dispose()
 }
 function part(parent,name,fn,x=0,y=0,z=0){
  const key=name==="frame"||name==="caster"||name.startsWith("drive")?name:name+style;
  let g=data.geo[key];
  if(!g){
   fn();g=new T.BufferGeometry();
   for(let [k,t] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(k,new T.Float32BufferAttribute(t,3));
   g.setIndex(indices);positions=[];normals=[];colors=[];indices=[];data.geo[key]=g;
  }
  let mesh=new T.Mesh(g,data.mat);mesh.name=name;mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 function oval(p,size,c,a=0,n=10){bake(new T.SphereGeometry(1,n,7),c,p,size,a)}
 function box(p,size,c,a=0){bake(new T.BoxGeometry(...size),c,p,null,a)}
 function rod(a,b,w,c,w2=w,n=7){
  const u=V(...b).sub(V(...a));
  bake(new T.CylinderGeometry(w2,w,u.length(),n,1,true),c,V(...a).lerp(V(...b),.5).toArray(),null,new T.Quaternion().setFromUnitVectors(up,u.normalize()))
 }
 function pipe(pts,w,c){bake(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),pts.length*2,w,6),c,[0,0,0])}
 const axis=new T.Quaternion().setFromAxisAngle(up,PI/2);
 function ring(x,rad,w,c,n=36){bake(new T.TorusGeometry(rad,w,6,n),c,[x,0,0],null,axis)}
 // Fitted garment with work seams.
 function coat(rows,c){
  const g=new T.BufferGeometry(),v=[],ix=[],n=16;
  rows.forEach(([y,w,d,z],i)=>{
   for(let j=0;j<n;j++){
    v.push(w*sin(j*2*PI/n),y,z+d*cos(j*2*PI/n));
    if(i){let a=i*n+j,b=i*n+(j+1)%n;ix.push(a-n,b-n,b,a-n,b,a)}
   }
  });
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();bake(g,c,[0,0,0]);
 }
 const sides=[-1,1],wheels=[],arms=[];
 // One translucent batch for the seat penumbra and four tire footprints.
 if(!data.contact){
  const p=[],c=[],ix=[],n=16;
  function shade(x,z,w,h,alpha){
   const k=p.length/3;
   p.push(x,.011,z);c.push(.014,.008,.007,alpha);
   for(let j=0;j<n;j++){
    const a=2*PI*j/n;
    p.push(x+w*sin(a),.011,z+h*cos(a));c.push(.014,.008,.007,0);
    ix.push(k,k+1+j,k+1+(j+1)%n)
   }
  }
  shade(0,.036,.51,.64,.56);
  shade(-.14,.19,.59,.64,.19);
  for(let s of sides){shade(.252*s,axle,.101,.208,.96);shade(.194*s,front,.08,.124,.91)}
  data.contact=new T.BufferGeometry();
  data.contact.setAttribute('position',new T.Float32BufferAttribute(p,3));
  data.contact.setAttribute('color',new T.Float32BufferAttribute(c,4));data.contact.setIndex(ix);
  data.shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1})
 }
 root.add(new T.Mesh(data.contact,data.shade));
 // Tubular frame, axle bearings, footplate, lap cushion and calf strap.
 part(root,'frame',()=>{
  rod([-.25,R,axle],[.25,R,axle],.021,ink);
  box([0,.398,.047],[.38,.069,.405],black);
  box([0,.438,.05],[.38,.033,.409],canvas);
  box([0,.604,-.165],[.368,.38,.043],ink,-.105);
  box([0,.63,-.144],[.33,.3,.041],canvas,-.105);
  box([0,.093,.366],[.278,.021,.157],ink);
  box([0,.247,.247],[.287,.066,.013],black,-.05);
  // Rear zip pouch with a reflective tab.
  oval([0,.595,-.213],[.16,.147,.074],canvas);
  pipe([[-.12,.648,-.244],[0,.672,-.277],[.12,.648,-.244]],.005,black);
  box([0,.572,-.286],[.098,.017,.003],white);
  box([-.085,.636,-.263],[.012,.043,.01],brass,.14);
  for(let s of sides){
   let x=.194*s;
   pipe([[x,.797,-.184],[x,.409,-.143],[x,.366,-.123],[x,.365,.237],[x,.334,.311],[s*.141,.125,.331],[s*.127,.088,.36]],.016,brass);
   rod([x,.36,-.076],[x,R,axle],.024,steel);
   rod([x,R,axle],[x,.222,.311],.013,amber);
   rod([x,.285,.324],[x,.184,.326],.022,ink);
   rod([x,.733,-.178],[x,.797,-.184],.02,ink);
   oval([x,.797,-.184],[.02,.018,.02],black);
   box([x,.454,.016],[.011,.146,.298],ink);
   rod([x,.52,-.13],[x,.52,.164],.007,steel);
   for(let j of sides){
    let u=x+j*.024;
    rod([u,.172,.328],[u,r,front],.012,steel);
    rod([x,.176,.328],[u,.172,.328],.012,ink);
   }
   let h=.087*s,k=.085*s;
   oval([h,.531,.149],[.094,.094,.224],pants,-.042);
   rod([h,.53,.104],[k,.538,.343],.094,pants,.077);
   oval([k,.538,.343],[.077,.079,.082],pants);
   rod([k,.526,.347],[h,.17,.317],.068,pants,.048);
   oval([h,.376,.321],[.067,.112,.069],pants,.07);
   rod([h,.255,.324],[h,.216,.32],.058,fold,.055);
   rod([h,.216,.32],[h,.174,.316],.044,white,.04);
   oval([h,.121,.386],[.065,.021,.137],white);
   oval([h,.143,.39],[.062,.037,.128],teal,-.094);
   oval([h,.167,.334],[.058,.05,.075],teal);
   for(let j=0;j<3;j++)rod([h-.032,.205-j*.009,.373+j*.018],[h+.032,.205-j*.009,.373+j*.018],.004,white);
   pipe([[h+s*.058,.152,.348],[h+s*.063,.154,.369],[h+s*.058,.17,.411]],.005,white);
  }
 });
 for(let s of sides){
  const wheel=part(root,'drive'+s,()=>{
   ring(0,R-.016,.016,tire);ring(0,.281,.007,steel);ring(.051*s,rim,.0095,steel);
   rod([-.031,0,0],[.031,0,0],.032,ink);
   oval([s*.026,0,0],[.018,.029,.029],steel);
   oval([s*.04,0,0],[.008,.015,.015],amber);
   for(let j=0;j<18;j++){
    let a=j*PI/9,y=cos(a),z=sin(a);
    rod([j%2?.018:-.018,.024*cos(a+.24),.024*sin(a+.24)],[0,.28*y,.28*z],.0022,steel,.0022,4);
    if(j%3===0)rod([0,.281*y,.281*z],[s*.051,rim*y,rim*z],.0043,ink);
    if(j%9===0)rod([0,.199*y,.199*z],[0,.253*y,.253*z],.01,brass);
   }
  },s*.252,R,axle);
  const caster=part(root,'caster',()=>{
   ring(0,r-.014,.014,tire,20);rod([-.014,0,0],[.014,0,0],.043,ink);
   oval([0,0,0],[.019,.043,.043],amber);
   oval([0,0,0],[.028,.018,.018],steel);
  },s*.194,r,front);
  wheels.push(wheel,caster)
 }
 const body=part(root,'jacket',()=>{
  coat([[-.034,.153,.119,-.008],[.038,.179,.126,.011],[.179,.151,.124,.003],[.302,.174,.122,.018],[.376,.193,.11,.025],[.425,.164,.09,.017],[.459,.074,.056,.012],[.46,.001,.001,.012]],red);
  coat([[-.024,.164,.125,.004],[.004,.176,.128,.008]],berry);
  oval([0,.358,-.094],[.149,.087,.05],berry,.25);
  pipe([[-.124,.392,-.114],[0,.336,-.146],[.124,.392,-.114]],.005,white);
  pipe([[0,.027,.142],[0,.188,.128],[0,.297,.143],[0,.386,.137],[0,.437,.107]],.004,plum);
  for(let s of sides){
   oval([s*.16,.364,.025],[.072,.069,.071],red);
   pipe([[s*.086,.106,.112],[s*.119,.161,.088],[s*.135,.201,.068]],.006,berry)
  }
  rod([0,.414,.024],[0,.524,.042],.063,skin,.051);
  oval([0,.444,.021],[.128,.044,.107],plum);
  oval([0,.452,.016],[.133,.042,.11],scarf);
 },0,.535,-.011);
 const head=part(body,'face',()=>{
  oval([0,0,0],[.094,.124,.105],skin);
  oval([0,-.026,.047],[.079,.084,.069],cheek);
  oval([0,-.015,.109],[.016,.021,.018],cheek);
  oval([0,.014,-.043],[.102,.107,.082],hair);
  for(let s of sides){
   oval([s*.092,-.012,0],[.014,.024,.016],cheek);
   if(style%2===0)oval([s*.093,-.034,.006],[.007,.009,.008],brass);
   oval([s*.04,.011,.104],[.037,.022,.013],black,-.15);
   rod([s*.068,.012,.104],[s*.094,.01,0],.004,ink)
  }
  rod([-.018,.014,.111],[.018,.014,.111],.004,black);
  pipe([[-.024,-.046,.109],[0,-.052,.109],[.024,-.046,.109]],.0035,lip);
  if(style===2){
   oval([0,.006,-.127],[.068,.062,.065],hair);
   oval([0,.088,0],[.11,.087,.12],hat);
   oval([0,.057,.123],[.098,.01,.06],hat,.14);
  }else{
   oval([0,.096,-.029],[.109,.099,.119],hat,-.36);
   if(style===1)oval([0,.18,-.062],[.041,.04,.041],band);
   if(style===3)oval([0,-.077,.023],[.071,.052,.07],hair);
  }
  oval([0,.062,-.01],[.113,.042,.121],band,.135);
  box([.021,.059,.103],[.027,.022,.008],white,.135);
 },0,.577,.05);
 for(let s of sides){
  let arm=part(root,'upper',()=>{
   rod([0,0,0],[0,.293,0],.065,red,.048);
   oval([0,.094,0],[.068,.132,.069],red);
   rod([0,.183,0],[0,.202,0],.06,white,.057);
   oval([0,.289,0],[.051,.056,.052],berry);
  });
  let sleeve=part(root,'lower',()=>{
   rod([0,0,0],[0,.268,0],.05,berry,.033);
   oval([0,.099,0],[.053,.129,.054],berry);
   rod([0,.235,0],[0,.263,0],.039,plum,.036);
   rod([0,.263,0],[0,.322,0],.031,skin,.029);
  });
  let palm=part(root,'hand'+s,()=>{
   oval([s*.012,.008,0],[.03,.039,.056],black);
   oval([-s*.011,.012,.029],[.018,.018,.035],skin);
   oval([s*.014,-.004,.04],[.023,.021,.026],cheek);
   box([s*.041,.009,-.002],[.005,.017,.018],white)
  });
  arms.push({arm,sleeve,palm,s});
 }
 function segment(o,a,b){o.position.copy(a);o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())}
 function update(distance,time){
  for(let i=0;i<4;i++)wheels[i].rotation.x=distance/(i%2?r:R);
  // During contact, palm and rim rotate through identical angles.
  const start=-.73,end=.88,stride=1.43,drive=(end-start)*R/stride;
  let p=((distance/stride)%1+1)%1,t=max(0,(p-drive)/(1-drive)),lift=sin(PI*t)**2;
  let a=p<=drive?start+p*stride/R:end+(start-end)*t*t*(3-2*t)+(1-drive)*stride/R*t*(1-t)*(1-2*t);
  body.rotation.x=.112-.111*cos(2*PI*(p-.047));
  head.rotation.x=.04-.83*body.rotation.x;
  head.rotation.y=.124*sin(time*.71)+.27*sin(time*.43)**7;
  for(const {arm,sleeve,palm,s} of arms){
   let B=palm.position.set(s*(.303+.036*lift),R+rim*cos(a)-.084*lift,axle+rim*sin(a));
   palm.rotation.x=a;
   let A=V(s*.169,.366,.025).applyQuaternion(body.quaternion).add(body.position);
   let u=B.clone().sub(A),L=u.length();u.normalize();
   let pole=V(s*.32,-.53,-1);pole.addScaledVector(u,-pole.dot(u)).normalize();
   let k=(L*L+.293**2-.322**2)/(2*L);
   let E=A.clone().addScaledVector(u,k).addScaledVector(pole,sqrt(max(0,.293**2-k*k)));
   segment(arm,A,E);segment(sleeve,E,B);
  }
 }
 update(0,0);return {root,update}
}
