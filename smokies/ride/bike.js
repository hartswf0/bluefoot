// Touring pair • dimensions in metres • +Z forward, +Y up
function addBike(scene,option=0) {
 const T=THREE, PI=Math.PI, tau=2*PI, sin=Math.sin,cos=Math.cos,v=(...a)=>new T.Vector3(...a),
  jersey=option?0x177e84:0xd55532, accent=option?0xffb635:0xffde9c, frame=option?0xcc522d:0x2f7b76,
  shell=option?0xffdf9e:0xffffed,skin=option?0x985638:0xc68961,warm=option?0xb77550:0xe9ab7e,
  navy=0x192239, charcoal=0x242625, iron=0x545a5a, alloy=0xb5b8ab, grip=0x2b2421, rubber=0x17191d, sand=0xb38457,bag=0x45362d;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76}),unit=v(0,1,0);
 function group(parent,pos=[0,0,0]){let g=new T.Group;g.position.set(...pos);parent.add(g);return g}
 const root=group(scene),sway=group(root),body=group(sway,[0,1.015,-.245]), head=group(body,[0,.551,.315]);
 // A broad penumbra and two tight tyre contacts share a single draw.
 {
  const map=document.createElement('canvas');map.width=128;map.height=256;
  const ctx=map.getContext('2d');
  function shade(z,r1,r2,alpha){
   ctx.save();ctx.translate(64,128+z*128);ctx.scale(r1*128,r2*128);
   let g=ctx.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(12,8,5,'+alpha+')');g.addColorStop(.52,'rgba(12,8,5,'+alpha*.41+')');g.addColorStop(1,'rgba(12,8,5,0)');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  shade(0,.36,.92,.31);
  for(let z of [-.535,.535]){shade(z,.15,.34,.36);shade(z,.053,.162,.73)}
  const mesh=new T.Mesh(new T.PlaneGeometry(1,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1}));
  mesh.rotation.x=-PI/2;mesh.position.y=.018;root.add(mesh)
 }
 // Bake attached parts into a single locally oriented mesh per moving assembly.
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
 const rad=.346, bb=.282,cz=-.062,cr=.167,wheels=[];
 for(let z of [-.535,.535]){
  let hub=group(sway,[0,rad,z]);wheels.push(hub);
  let {rod,ring,box,finish}=batch(hub);
  ring(0,0,.324,.022,rubber,48);ring(0,0,.313,.019,sand,48);ring(0,0,.301,.014,iron,48);
  for(let i=0;i<24;i++){let a=i*tau/24;rod([(i%2?1:-1)*.034,0,0],[0,.301*cos(a),.301*sin(a)],.00145,iron,.00145,4)}
  rod([-.062,0,0],[.062,0,0],.022,alloy);rod([.037,0,0],[.041,0,0],.074,iron,.074,20);
  box([0,.249,0],[.011,.045,.016],0xefb34c);finish()
 }
 let kit=batch(sway);
 {let {rod,box,pipe,oval,finish}=kit;
  let B=[0,bb,cz],S=[0,.772,-.184],H=[0,.793,.378],D=[0,.627,.43];
  rod(B,S,.019,frame);rod(S,H,.021,frame);rod(B,D,.025,frame);rod(D,H,.025,frame);
  rod(S,[0,.927,-.237],.014,iron);rod(H,[0,.96,.34],.016,iron);rod([0,.951,.34],[0,.972,.464],.017,charcoal);
  rod([-.245,.972,.464],[.245,.972,.464],.013,iron);
  for(let s of [-1,1]){
   let front=[s*.052,rad,.535],back=[s*.062,rad,-.535];
   rod(back,B,.012,frame,.015);rod(back,S,.011,frame);rod(front,D,.011,frame,.018);
   rod([s*.151,.972,.464],[s*.246,.972,.464],.021,grip);rod([s*.185,.966,.471],[s*.24,.945,.512],.007,iron);
   pipe([[s*.149,.969,.469],[s*.072,.87,.55],[s*.018,.766,.483],D],.0031,charcoal);
   rod(back,[s*.079,.728,-.617],.0055,iron);rod(back,[s*.079,.728,-.382],.0055,iron);
   rod([s*.079,.728,-.382],[s*.026,.801,-.203],.006,iron);
   rod([s*.064,.914,-.262],[s*.01,.911,-.111],.005,iron);
  }
  box([0,.728,-.512],[.172,.022,.311],charcoal);
  // Canvas roll, two retaining straps, red tail light.
  rod([-.145,.828,-.528],[.145,.828,-.528],.093,bag,.093,12);
  for(let s of [-1,1]){rod([s*.144,.828,-.528],[s*.15,.828,-.528],.084,grip,.084,12);rod([s*.149,.828,-.528],[s*.152,.828,-.528],.073,bag,.073,12);
   box([s*.078,.746,-.613],[.02,.042,.02],grip);box([s*.078,.746,-.445],[.02,.042,.02],grip)}
  for(let s of [-1,1]){rod([s*.068,.828,-.528],[s*.088,.828,-.528],.096,grip,.096,12);box([s*.078,.854,-.62],[.021,.026,.01],alloy)}
  box([0,.728,-.68],[.08,.044,.027],charcoal);box([0,.728,-.698],[.066,.029,.014],0xf93621);
  oval([0,.925,-.249],[.092,.023,.109],grip);oval([0,.928,-.15],[.041,.019,.094],grip);
  rod([-.082,bb,cz],[.082,bb,cz],.025,charcoal);rod([-.067,bb,cz],[-.058,bb,cz],.087,iron,.087,24);
  rod([-.059,rad,-.535],[-.046,rad,-.535],.053,iron,.053,20);
  rod([-.064,bb+.087,cz],[-.057,rad+.052,-.535],.004,iron);
  rod([-.064,bb-.087,cz],[-.057,rad-.052,-.535],.004,iron);
  rod([-.058,.33,-.535],[-.058,.238,-.461],.011,iron);
  rod([0,.398,-.042],[0,.49,-.064],.036,shell,.035,12);rod([0,.49,-.064],[0,.536,-.075],.0352,jersey,.035,12);rod([0,.536,-.075],[0,.58,-.086],.035,shell,.034,12);
  rod([0,.58,-.086],[0,.596,-.09],.034,navy);rod([0,.596,-.09],[0,.614,-.094],.014,navy);
  rod([0,.781,.298],[0,.786,.346],.0215,accent);
  finish()
 }
 {
  let {oval,rod,box,pipe,finish}=batch(body);
  oval([0,.014,0],[.15,.111,.143],navy,.58);
  // Elliptical tailored jersey loft. The rear seam meets the bib.
  let a=[],idx=[],n=18,sections=[[.041,.024,.142,.120],[.106,.068,.143,.126],[.184,.126,.137,.119],[.30,.201,.159,.126],[.386,.248,.177,.122],[.447,.276,.16,.097],[.477,.29,.083,.065]];
  for(let i=0;i<sections.length;i++){
    let [y,z,w,r]=sections[i];for(let j=0;j<n;j++){
     let theta=tau*j/n,h=r*sin(theta);a.push(w*cos(theta),y-h*.54,z+h*.84);
     if(i){let b=i*n+j,p=i*n+(j+1)%n;idx.push(b-n,b,p,p,p-n,b-n)}
    }
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();kit=batch(body);kit.add(g,jersey);kit.finish();
  oval([0,.437,.259],[.179,.058,.102],jersey,.46);rod([0,.452,.28],[0,.491,.301],.078,accent,.064);
  rod([0,.458,.286],[0,.566,.34],.063,skin,.065);
  for(let i of [-1,0,1]){
   box([.076*i,.211,-.005],[.073,.108,.033],jersey,.555);
   box([.076*i,.25,.0],[.073,.021,.02],accent,.555);
  }
  oval([0,.159,-.039],[.103,.007,.010],accent,.55);
  // Reflected stripe and a diagonal fold across the chest.
  pipe([[-.113,.407,.343],[-.048,.381,.36],[.045,.347,.368],[.129,.295,.306]],.005,accent);
  for(let s of [-1,1])oval([s*.168,.4,.265],[.062,.075,.067],jersey,.38);
  finish()
 }
 {
  let {oval,rod,box,pipe,finish}=batch(head);
  oval([0,.034,.032],[.094,.127,.111],skin,.04,16);oval([0,-.024,.076],[.072,.069,.071],warm,.15);oval([0,.005,.144],[.018,.026,.021],skin,.3);
  pipe([[-.032,-.031,.137],[-.012,-.035,.145],[.01,-.035,.145],[.033,-.032,.137]],.003,0x703d31);
  oval([0,-.06,.103],[.042,.032,.037],warm,.23);
  oval([0,.056,-.009],[.098,.103,.095],grip);
  for(let s of [-1,1]){
   oval([s*.09,.005,.006],[.018,.031,.019],warm);
   pipe([[s*.074,.085,-.047],[s*.099,-.015,-.015],[s*.066,-.061,.076],[s*.04,-.075,.099]],.006,navy);
   pipe([[s*.092,.064,.084],[s*.098,.0,.043],[s*.067,-.061,.076]],.005,navy);
   oval([s*.048,.03,.128],[.054,.032,.019],0x133243);
   rod([s*.077,.044,.126],[s*.097,.026,.004],.006,navy)
  }
  rod([-.07,.038,.146],[.07,.038,.146],.005,navy);
  oval([0,.117,.003],[.113,.078,.153],shell,.075,18);
  oval([0,.083,.136],[.095,.011,.059],shell,.1);
  for(let s of [-1,1])for(let i=0;i<2;i++){
   let x=s*(.025+.042*i);oval([x,.153-.014*i,.001],[.012,.042-.006*i,.137-i*.012],charcoal,.075);
   oval([x,.094-.004*i,-.118+.016*i],[.015,.012,.033],navy,.24)
  }
  if(option)pipe([[0,.049,-.078],[0,.005,-.141],[0,-.065,-.164],[0,-.101,-.195]],.03,grip);
  finish()
 }
 const links=[];
 for(let s of [-1,1]){
  let crank=group(sway,[0,bb,cz]), shoe=group(sway),thigh=group(sway),shin=group(sway),arm=group(sway),wrist=group(sway);
  {let {rod,box,finish}=batch(crank);rod([s*.08,0,0],[s*.089,cr,0],.017,charcoal,.013);rod([s*.086,cr,0],[s*.153,cr,0],.01,iron);finish()}
  {let {oval,box,finish}=batch(shoe);box([0,0,0],[.096,.018,.079],iron);oval([0,.025,-.055],[.054,.023,.144],rubber);oval([0,.047,-.059],[.053,.04,.141],shell);oval([0,.07,-.093],[.047,.044,.074],shell);box([0,.066,-.188],[.042,.013,.011],accent);finish()}
  // Segment-local +Y points to distal end.
  {let {rod,oval,finish}=batch(thigh);
   rod([0,0,0],[0,.302,0],.083,navy,.071,12);oval([0,.125,0],[.09,.166,.093],navy);
   rod([0,.301,0],[0,.319,0],.073,accent,.071,12);rod([0,.318,0],[0,.45,0],.068,skin,.049);
   oval([0,.45,0],[.051,.058,.052],skin);finish()}
  {let {rod,oval,finish}=batch(shin);
   rod([0,0,0],[0,.43,0],.046,skin,.031);oval([0,.145,0],[.054,.145,.057],skin);
   rod([0,.274,0],[0,.438,0],.043,shell,.033);rod([0,.282,0],[0,.296,0],.044,jersey,.044);finish()}
  {let {rod,oval,finish}=batch(arm);rod([0,0,0],[0,.179,0],.061,jersey,.052);rod([0,.165,0],[0,.188,0],.054,accent,.053);rod([0,.18,0],[0,.322,0],.049,warm,.034);oval([0,.322,0],[.035,.037,.037],warm);finish()}
  {let {rod,oval,finish}=batch(wrist);rod([0,0,0],[0,.3,0],.036,warm,.025);oval([0,.081,0],[.04,.089,.04],warm);rod([0,.263,0],[0,.30,0],.031,navy);finish()}
  {let {oval,finish}=batch(sway);oval([s*.211,.983,.466],[.043,.038,.049],navy);oval([s*.21,.96,.49],[.035,.021,.024],skin);finish()}
  links.push({s,crank,shoe,thigh,shin,arm,wrist})
 }
 function segment(g,a,b,l){
   g.position.copy(a);let d=b.clone().sub(a);g.scale.y=d.length()/l;g.quaternion.setFromUnitVectors(unit,d.normalize());
 }
 function ik(a,b,l,m,ref){
   let d=b.clone().sub(a),r=d.length();d.normalize();let x=(l*l-m*m+r*r)/(2*r);
   return a.clone().addScaledVector(d,x).addScaledVector(ref.addScaledVector(d,-ref.dot(d)).normalize(),Math.sqrt(Math.max(0,l*l-x*x)))
 }
 return function(x,y,z,heading,slope,distance,time){
  let a=distance*tau/5.87+option*2.06,lean=.022*sin(a-.22);
  root.position.set(x,y,z);root.rotation.set(-Math.atan(slope),heading,0,'YXZ');
  sway.rotation.z=lean;body.position.set(lean*.45,1.015+.003*sin(a*2),-.245);body.rotation.z=-lean*1.45;
  head.rotation.y=.068*sin(time*.93+option)+.025*sin(a*.66);head.rotation.x=.11+.023*cos(a*2);
  for(let w of wheels)w.rotation.x=distance/rad+(wheels[0]===w ? .7 : 1.87)+option*.35;
  for(let {s,crank,shoe,thigh,shin,arm,wrist} of links){
   let t=a+(s<0?PI:0);crank.rotation.x=t;
   let p=shoe.position.set(s*.118,bb+cr*cos(t),cz+cr*sin(t));shoe.rotation.x=.115+.19*sin(t-.65);
   let ankle=v(0,.098,-.097).applyQuaternion(shoe.quaternion).add(p),hip=v(s*.094,.002,.009).applyQuaternion(body.quaternion).add(body.position);
   let knee=ik(hip,ankle,.45,.43,v(s*.033,0,1));segment(thigh,hip,knee,.45);segment(shin,knee,ankle,.43);
   let hand=v(s*.211,.989,.463),shoulder=v(s*.167,.396,.267).applyQuaternion(body.quaternion).add(body.position),elbow=ik(shoulder,hand,.322,.30,v(s*.57,-1,-1));
   segment(arm,shoulder,elbow,.322);segment(wrist,elbow,hand,.30);
  }
 }
}
