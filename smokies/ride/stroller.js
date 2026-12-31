// Articulated walker and folding stroller. Distances are metres, +Z forward.
function makeStroller(scene){
 const T=THREE,pi=Math.PI,{sin,cos,sqrt,min,max}=Math,v=(...p)=>new T.Vector3(...p),up=v(0,1,0);
 function group(o,x=0,y=0,z=0){let g=new T.Group;g.position.set(x,y,z);o.add(g);return g}
 const root=group(scene),torso=group(root),head=group(torso,0,.63,.061),kid=group(root,0,.826,1.005);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide});
 const blue=0x245b89,lapis=0x357da9,deep=0x183c5c,jean=0x223046,hem=0x405271,cream=0xffefd1,sole=0x50372b,ochre=0xee9529,saffron=0xffb22d,shade=0xaa5022,coal=0x222832,rubber=0x1c1d23,alloy=0xabc0c5,skin=0xba7652,tan=0xd99568,lip=0x873f33,hair=0x41271f,ginger=0x643628,sage=0x417970;
 let pts=[],norm=[],rgb=[];
 function bake(g,col,p=[0,0,0],scale=[1,1,1],angle=0) {
  const c=new T.Color(col),a=g.attributes;
  g.scale(...scale);if(angle.isQuaternion)g.applyQuaternion(angle);else g.rotateX(angle);g.translate(...p);
  for(let i=0;i<(g.index?g.index.count:a.position.count);i++){
   const k=g.index?g.index.getX(i):i;
   for(let axis of ['getX','getY','getZ']){pts.push(a.position[axis](k));norm.push(a.normal[axis](k))}
   rgb.push(c.r,c.g,c.b)
  }
  g.dispose()
 }
 function end(o){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  let m=new T.Mesh(g,mat);m.receiveShadow=true;o.add(m);pts=[];norm=[];rgb=[];
 }
 function oval(p,scale,col,ang=0,n=12){bake(new T.SphereGeometry(1,n,8),col,p,scale,ang)}
 function rod(a,b,r,col,r2=r,n=9){let d=v(...b).sub(v(...a));bake(new T.CylinderGeometry(r2,r,d.length(),n),col,v(...a).lerp(v(...b),.5).toArray(),[1,1,1],new T.Quaternion().setFromUnitVectors(up,d.normalize()))}
 function pipe(p,r,col){bake(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>v(...q))),max(9,p.length*2),r,6),col)}
 function sheet(grid,col){
  let g=new T.BufferGeometry,ix=[],w=grid[0].length;
  for(let i=1;i<grid.length;i++)for(let j=1;j<w;j++){let k=i*w+j;ix.push(k-w-1,k-w,k,k-w-1,k,k-1)}
  g.setAttribute('position',new T.Float32BufferAttribute(grid.flat(2),3));g.setIndex(ix);g.computeVertexNormals();bake(g,col)
 }
 const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
 function fit(rows,col){sheet(rows.map(([y,r,h,z=0])=>series(16,t=>[r*sin(2*pi*t),y,z+h*cos(2*pi*t)])),col)}
 const ax=new T.Quaternion().setFromUnitVectors(v(0,0,1),v(1,0,0));
 function tyre(r,t,color){bake(new T.TorusGeometry(r,t,8,32),color,[0,0,0],[1,1,1],ax)}
 const shadow=document.createElement('canvas');shadow.width=shadow.height=96;
 const c=shadow.getContext('2d'),gr=c.createRadialGradient(48,48,0,48,48,48);
 gr.addColorStop(0,'rgba(15,7,2,.74)');gr.addColorStop(.45,'rgba(18,9,6,.32)');gr.addColorStop(1,'rgba(18,9,6,0)');c.fillStyle=gr;c.fillRect(0,0,96,96);
 const tex=new T.CanvasTexture(shadow),plane=new T.PlaneGeometry(1,1);
 function contact(x,z,w,h,o){
  let p=new T.Mesh(plane,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:o,polygonOffset:true,polygonOffsetUnits:-2}));p.scale.set(w,h,1);p.position.set(x,.015,z);p.rotation.x=-pi/2;root.add(p);return p
 }
 contact(0,1,.89,1.31,.62);contact(0,.05,.72,.75,.38);
 const wheels=[],legs=[];
 // Axles, chassis and scissor pivots
 for(let [r,z,offset] of [[.157,.663,.28],[.108,1.342,.243]]){
  for(let s of [-1,1]){
   const x=s*offset,o=group(root,x,r,z);
   tyre(r-.022,.022,rubber);tyre(r-.045,.009,alloy);
   for(let j=0;j<7;j++){let a=j*2*pi/7;rod([0,0,0],[0,(r-.043)*sin(a),(r-.043)*cos(a)],.009,coal,.006,6)}
   rod([-.032,0,0],[.032,0,0],.03,coal);rod([-.033,0,0],[.033,0,0],.016,ochre);end(o);
   wheels.push({o,r});contact(x,z,.14,.235,.95);
   if(z>1){rod([x-s*.035,r,z],[x-s*.035,.231,z+.015],.016,coal);rod([x-s*.035,.23,z+.012],[s*.202,.285,1.319],.019,alloy);end(root)}
  }
 }
 rod([-.269,.157,.663],[.269,.157,.663],.016,coal);
 rod([-.2,.283,1.319],[.2,.283,1.319],.016,alloy);
 oval([0,.261,.99],[.2,.093,.29],coal);
 oval([0,.328,.99],[.207,.024,.296],deep);
 oval([0,.551,1.067],[.21,.068,.176],coal);
 oval([0,.676,.911],[.21,.202,.061],coal,-.35);
 oval([0,.681,.936],[.193,.196,.054],hem,-.35);
 oval([0,.425,1.284],[.168,.023,.073],coal);
 for(let s of [-1,1]){
  let x=s*.219;
  rod([x,.157,.663],[x,.592,1.153],.016,alloy);
  rod([x,.243,1.34],[x,1.002,.499],.017,alloy);
  rod([x,.748,.779],[x,.998,.502],.019,coal);
  rod([x,.62,.896],[x,.574,1.176],.016,coal);
  rod([x,.157,.663],[x,.295,1.315],.014,coal);
  rod([x,.575,1.183],[s*.133,.424,1.286],.015,coal);
  oval([x,.487,1.046],[.034,.048,.048],coal);
  oval([x*1.13,.487,1.046],[.012,.023,.023],saffron);
  oval([s*.173,.624,1.091],[.048,.072,.15],deep);
  rod([x,.52,1.014],[s*.188,.705,.966],.017,coal);
 }
 pipe([[-.219,.967,.537],[-.21,1.008,.495],[-.159,1.015,.483],[.159,1.015,.483],[.21,1.008,.495],[.219,.967,.537]],.019,coal);
 rod([-.173,1.015,.483],[.173,1.015,.483],.021,sole);
 pipe([[-.185,.645,1.16],[-.16,.682,1.207],[0,.687,1.23],[.16,.682,1.207],[.185,.645,1.16]],.016,coal);
 // Three fabric gores around a sprung frame
 function hood(t,u){
  let a=-1.66+t*2.56,b=(u-.5)*pi,r=.331+.011*sin(3*pi*t)**2;
  return [.216*sin(b),.701+r*cos(b)*cos(a),.955+.87*r*cos(b)*sin(a)]
 }
 for(let i=0;i<3;i++)sheet(series(7,t=>series(16,u=>hood((i+t)/3,u))),[0xc67122,ochre,saffron][i]);
 for(let i=0;i<=3;i++)pipe(series(15,u=>hood(i/3,u)),i==3?.009:.004,i==3?coal:shade);
 for(let s of [-1,1])oval([s*.215,.701,.955],[.022,.037,.037],coal);
 // Seated passenger with two-point shoulder straps and lap bar
 oval([0,.678,1.037],[.108,.123,.082],sage,.24);
 for(let s of [-1,1]){
  pipe([[.057*s,.765,1.009],[.051*s,.727,1.104],[0,.647,1.12]],.012,coal);
  rod([.072*s,.727,1.054],[.109*s,.695,1.156],.034,sage,.026);
  oval([s*.11,.691,1.19],[.025,.024,.033],tan);
  rod([s*.057,.621,1.07],[s*.068,.593,1.209],.044,hem,.036);
  rod([s*.068,.593,1.209],[s*.064,.473,1.24],.036,hem,.024);
  oval([s*.064,.471,1.259],[.033,.028,.053],cream)
 }
 end(root);
 oval([0,0,.04],[.077,.088,.079],tan);
 oval([0,.045,.035],[.084,.061,.09],cream);
 oval([0,.11,.035],[.026,.025,.026],shade);
 for(let s of [-1,1])oval([s*.029,.001,.112],[.006,.006,.005],hair);
 oval([0,-.026,.114],[.012,.003,.004],lip);end(kid);
 // Walking jacket, centered about pelvis
 oval([0,.017,0],[.174,.133,.121],jean);
 fit([[-.016,.17,.122,0],[.072,.182,.13,.012],[.21,.159,.108,.02],[.32,.178,.124,.032],[.405,.19,.118,.045],[.484,.177,.087,.052],[.518,.081,.069,.056],[.518,0,0,.056]],blue);
 fit([[-.024,.17,.121],[.008,.174,.125],[.018,.176,.127]],deep);
 pipe([[0,0,.126],[0,.127,.137],[0,.222,.128],[0,.337,.156],[0,.446,.153],[0,.498,.127]],.0045,cream);
 oval([0,.436,-.061],[.15,.097,.079],lapis,.48);
 pipe([[-.114,.469,-.096],[0,.414,-.14],[.114,.469,-.096]],.006,blue);
 rod([0,.46,.048],[0,.597,.065],.058,skin);
 for(let s of [-1,1]){
  oval([s*.164,.424,.055],[.073,.071,.072],blue);
  pipe([[s*.081,.095,.123],[s*.109,.145,.108],[s*.142,.211,.07]],.006,deep)
 }
 end(torso);
 oval([0,.034,.008],[.092,.116,.101],skin);
 oval([0,.001,.06],[.076,.092,.066],tan,.15);
 oval([0,.003,.121],[.014,.023,.017],tan,.25);
 oval([0,-.067,.085],[.044,.024,.032],tan);
 oval([0,.05,-.024],[.102,.124,.108],hair);
 oval([0,.002,-.127],[.048,.047,.053],ginger);
 oval([0,-.063,-.134],[.038,.08,.041],hair,.18);
 for(let s of [-1,1]){
  oval([s*.088,.005,.004],[.016,.027,.017],tan);
  oval([s*.039,.023,.115],[.035,.022,.013],coal);
  rod([s*.064,.03,.111],[s*.097,.021,.002],.004,sole);
  oval([s*.09,-.013,.01],[.007,.009,.007],saffron)
 }
 rod([-.017,.026,.121],[.017,.026,.121],.004,coal);
 pipe([[-.024,-.031,.112],[0,-.036,.118],[.024,-.031,.112]],.003,lip);
 oval([0,.107,.001],[.109,.08,.128],cream,-.06);
 oval([0,.075,.133],[.101,.009,.065],cream,.065);
 oval([0,.182,.006],[.014,.01,.014],shade);
 end(head);
 for(let s of [-1,1]){
  const thigh=group(root),shin=group(root),shoe=group(root),arm=group(root),sleeve=group(root);
  let hand=v(s*.157,1.016,.483);
  oval(hand.toArray(),[.038,.034,.048],tan);
  for(let k=-1;k<=1;k++)oval([hand.x+k*.016,1.007,.511],[.011,.023,.012],skin,.19);
  end(root);
  oval([0,.153,0],[.086,.213,.092],jean);
  rod([0,.1,0],[0,.46,0],.086,jean,.059);
  oval([0,.46,0],[.06,.063,.062],jean);end(thigh);
  rod([0,0,0],[0,.445,0],.057,jean,.036);
  oval([0,.155,0],[.058,.163,.061],jean);
  rod([0,.36,0],[0,.401,0],.046,hem,.044);
  rod([0,.401,0],[0,.446,0],.037,cream,.034);end(shin);
  oval([0,.022,.046],[.056,.022,.128],sole);
  oval([0,.039,.047],[.057,.026,.129],cream);
  oval([0,.063,.047],[.054,.041,.123],ginger);
  oval([0,.083,.008],[.051,.047,.083],sole);
  for(let j=0;j<3;j++)rod([-.034,.107-.004*j,.055+j*.018],[.034,.107-.004*j,.055+j*.018],.004,cream);
  end(shoe);
  rod([0,0,0],[0,.315,0],.069,blue,.055);
  oval([0,.135,0],[.07,.15,.071],blue);
  oval([0,.304,0],[.057,.064,.057],blue);end(arm);
  rod([0,0,0],[0,.277,0],.055,lapis,.041);
  oval([0,.112,0],[.057,.121,.056],lapis);
  rod([0,.27,0],[0,.309,0],.042,deep,.036);end(sleeve);
  legs.push({s,hand,shoe,thigh,shin,arm,sleeve,shadow:contact(0,0,.187,.36,.83)})
 }
 function ik(a,b,l,m,pole){
  const u=b.clone().sub(a),r=u.length();u.normalize();
  let x=(r*r+l*l-m*m)/(2*r);return a.clone().addScaledVector(u,x).addScaledVector(pole.addScaledVector(u,-pole.dot(u)).normalize(),sqrt(max(0,l*l-x*x)))
 }
 function link(mesh,a,b,l){const d=b.clone().sub(a);mesh.position.copy(a);mesh.scale.y=d.length()/l;mesh.quaternion.setFromUnitVectors(up,d.normalize())}
 const ease=q=>(q=max(0,min(1,q)),q*q*(3-2*q));
 function update(distance,time){
  let stride=1.265,a=(distance/stride%1+1)%1,t=2*pi*a;
  torso.position.set(.026*sin(t-.15),.923-.021*cos(2*t-.56),.005*sin(t*2));torso.rotation.y=.062*cos(t);torso.rotation.z=.023*sin(t);
  head.rotation.y=-torso.rotation.y+.115*sin(time*.83)+.29*sin(time*.64)**7;
  head.rotation.x=.061+.012*cos(2*t)+.192*max(0,sin(time*.78))**4;
  kid.rotation.y=.28*sin(time*1.5)+.35*sin(time*.61);
  kid.rotation.x=.055*sin(time*2)+.042;
  for(let {o,r} of wheels)o.rotation.x=distance/r;
  for(let {s,shoe,hand,arm,sleeve,shin,thigh,shadow} of legs){
   let phase=(a+(s<0?.5:0))%1,swing=(phase-.611)/.389;
   let ang=-.19*(1-ease(phase/.107))+.64*ease((phase-.47)/.154)-.83*ease((phase-.65)/.32);
   const pivot=ang>0?.155:-.068;
   let z=.34-stride*phase+stride*ease(swing)+pivot*(1-cos(ang)),y=pivot*sin(ang)+.068*sin(pi*max(0,swing))**2;
   let p=shoe.position.set(s*.084,y,z);shoe.rotation.x=ang;
   shadow.position.x=p.x;shadow.position.z=z+.046;shadow.material.opacity=.81-3*y;
   let ankle=v(0,.083,0).applyQuaternion(shoe.quaternion).add(p),hip=v(s*.09,0,0).applyQuaternion(torso.quaternion).add(torso.position);
   let knee=ik(hip,ankle,.46,.445,v(s*.05,0,1));
   link(thigh,hip,knee,.46);link(shin,knee,ankle,.445);
   let shoulder=v(s*.169,.426,.054).applyQuaternion(torso.quaternion).add(torso.position),elbow=ik(shoulder,hand,.315,.309,v(.66*s,-1,-1));
   link(arm,shoulder,elbow,.315);link(sleeve,elbow,hand,.309);
  }
 }
 update(0,0);return {root,update}
}
