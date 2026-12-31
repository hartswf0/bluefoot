// Walland Gap • illustrative bank-supported alternative. All sizes in metres.
// For visual review only. Terrain, stage, spans and member sizes are conceptual.
// Uses the R03 station frame. Negative lateral offsets point up the bank.
const proposed=[];
function buildCantilever(){
 const start=19606,end=19942;
 const deck=new Batch,pave=new Batch,edge=new Batch,guards=new Batch;
 const truss=new Batch,anchors=new Batch,joints=new Batch;
 const weather=C(0x74402d),oxide=C(0x965236),shade=C(0x452f28),iron=C(0x382f2b);
 const cap=C(0xc17a43),oak=C(0x9e5f34),bronze=C(0xc08953),bolt=C(0xbdb5a4);
 const wire=C(0x766e62),stone=C(0x95887a),coal=C(0x2a2926),chalk=C(0xd5ccb7);
 const axis=V(0,1,0);
 // Rectangular section swept between two points. Width runs crosswise to the run.
 function bar(batch,a,b,w,h,color){
  const dir=b.clone().sub(a).normalize(),cross=dir.clone().cross(Math.abs(dir.y)>.995?V(0,0,1):axis).normalize();
  const normal=cross.clone().cross(dir).normalize();
  cross.multiplyScalar(w/2);normal.multiplyScalar(h/2);
  const ends=p=>[p.clone().sub(cross).sub(normal),p.clone().add(cross).sub(normal),p.clone().add(cross).add(normal),p.clone().sub(cross).add(normal)];
  let l=ends(a),r=ends(b);
  for(let j=0;j<4;j++){let t=(j+1)%4;batch.quad(l[j],l[t],r[t],r[j],color)}
  batch.quad(l[3],l[2],l[1],l[0],color);batch.quad(...r,color)
 }
 function attach(batch,name,m=vmat){
  const mesh=batch.obj(m,true);
  if(mesh){mesh.name=name;mesh.userData.proposed=true;proposed.push(mesh)}
 }
 // The paved approaches and the bridge meet at the same centerline and levels.
 // Sixteen boards per repeat, seven per metre, registering with trailArt().
 for(let d=19104;d<20294;d++){
  const on=d>=start&&d<end,g=on?deck:pave,b=on?1.76:1.72;
  const c=on?C(0xf3d6b2).multiplyScalar(R(.9,1.05)):C(0xc7c4bd),u=on?7/16:1/3;
  g.quad(P(d,-b),P(d+1,-b),P(d+1,b),P(d,b),c,d*u,0,(d+1)*u,1);
  for(const s of [-1,1]){
   const side=b*s,a=P(d,side),e=P(d+1,side);
   edge.quad(a,e,P(d+1,side,on?-.145:-.33),P(d,side,on?-.145:-.33),on?oak:C(0x60554a));
   if(on){
    edge.quad(P(d,side,-.145),P(d+1,side,-.145),P(d+1,side,-.335),P(d,side,-.335),weather);
    edge.quad(P(d,side,-.296),P(d+1,side,-.296),P(d+1,side+s*.028,-.296),P(d,side+s*.028,-.296),oxide);
    edge.quad(P(d,side+s*.028,-.296),P(d+1,side+s*.028,-.296),P(d+1,side+s*.028,-.332),P(d,side+s*.028,-.332),shade);
   }else edge.quad(a,e,P(d+1,s*1.66,.006),P(d,s*1.66,.006),C(0xb6aca0))
  }
  if(on)edge.quad(P(d,-b,-.145),P(d,b,-.145),P(d+1,b,-.145),P(d+1,-b,-.145),shade)
 }
 // Continuous stringers sit on the transverse truss heads.
 for(let d=start;d<end;d+=2){
  for(let x of [-1.47,-.49,.49,1.47]){
   bar(truss,P(d,x,-.247),P(d+2,x,-.247),.095,.208,shade);
   if(Math.abs(x)>1)bar(truss,P(d,x,-.34),P(d+2,x,-.34),.175,.034,weather)
  }
  for(let s of [-1,1]){
   const x=s*1.66;
   bar(guards,P(d,x,1.298),P(d+2,x,1.298),.128,.077,cap);
   bar(guards,P(d,x,1.235),P(d+2,x,1.235),.075,.053,iron);
   bar(guards,P(d,x,.082),P(d+2,x,.082),.063,.084,weather);
   for(let y of [.28,.465,.65,.835,1.02])guards.rod(P(d,x,y),P(d+2,x,y),.009,.009,wire,4)
  }
 }
 // Surface plates, collar, hardware and alternating low marker reflectors.
 for(let d=start;d<=end;d+=2){
  const main=(d-start)%8===0;
  for(let s of [-1,1]){
   const x=1.66*s;
   guards.rod(P(d,x,-.222),P(d,x,1.268),main?.086:.065,main?.086:.065,iron,4,true);
   bar(joints,P(d,x-.088,.016),P(d,x+.088,.016),.19,.035,shade);
   guards.rod(P(d,x,1.168),P(d,x,1.216),.079,.079,main?bronze:weather,4);
   if(main){
    bar(joints,P(d,x+s*.092,-.295),P(d,x+s*.092,-.021),.215,.038,oxide);
    for(let y of [-.234,-.089]){
     joints.rod(P(d,x+s*.083,y),P(d,x+s*.129,y),.026,.026,bolt,6,true)
    }
    joints.rod(P(d,x,.53),P(d,x,.585),.09,.09,chalk,4)
   }
  }
 }
 // Sample the model (not survey control) for a dry landward anchor. Positive
 // deck offsets and the water channel never receive vertical support columns.
 function addBent(d){
  const origin=P(d,0),e=P(d,1).sub(origin).normalize(),f=e.clone().cross(axis).normalize();
  const point=(x,h,z=0)=>origin.clone().addScaledVector(e,x).addScaledVector(axis,h).addScaledVector(f,z);
  let zWater=origin.y-2.25,nearest=Infinity;
  if(typeof D!=='undefined'&&D.flow)for(let [x,y,z] of D.flow){
   const q=(origin.x-x)**2+(origin.z-z)**2;
   if(q<nearest){zWater=y+.075;nearest=q}
  }
  let setback=2.6,lowest=Infinity;
  for(;setback<=10;setback+=.2){
   lowest=Infinity;
   for(let dx of [.5,0,-.85,-1.7])for(let z of [-.55,0,.55]){
    let p=point(-setback+dx,0,z);
    lowest=Math.min(lowest,Y(p.x,p.z))
   }
   if(lowest>zWater+.49)break
  }
  const bank=-setback,heel=bank-1.22,tip=1.57;
  const land=point(bank,0),bed=Y(land.x,land.z)-origin.y;
  const top=-.457,base=Math.min(-.82,Math.max(-1.93,bed+.29)),bottom=Math.min(base-.65,lowest-origin.y-.66);
  // A broad saddle and a shorter inward tail anchor. Faces extend into terrain.
  bar(anchors,point(heel-.38,(bottom+base)/2),point(bank+.41,(bottom+base)/2),.97,base-bottom,stone);
  bar(anchors,point(heel-.41,base-.024),point(bank+.44,base-.024),1.03,.116,C(0xb1a190));
  for(let x of [bank,heel]){
   bar(anchors,point(x-.27,base+.049),point(x+.27,base+.049),.72,.052,shade);
   for(let s of [-1,1])joints.rod(point(x,base+.074,s*.286),point(x,base+.128,s*.286),.035,.034,bolt,6,true)
  }
  // Horizontal box head, paired knee braces and gussets. The outer tip is
  // carried entirely back to the bank. No in-channel pier is added.
  bar(truss,point(heel-.2,top),point(tip+.17,top),.39,.218,weather);
  bar(truss,point(heel-.21,top-.097),point(tip+.19,top-.097),.48,.043,oxide);
  for(let s of [-1,1]){
   const z=s*.154,pt=(x,h)=>point(x,h,z);
   const root=pt(bank,base+.075),endNode=pt(tip,top-.025);
   bar(truss,root,endNode,.126,.157,oxide);
   bar(truss,pt(heel,base+.074),pt(bank,top),.11,.137,weather);
   for(let x of [heel,bank])bar(truss,pt(x,base+.06),pt(x,top),.173,.156,shade);
   if(base< -1.09){
    const mid=root.clone().lerp(endNode,.44),upper=pt(bank+(tip-bank)*.44,top);
    bar(truss,pt(bank,top),mid,.087,.096,weather);
    bar(truss,mid,upper,.098,.107,shade);
   }
   for(let x of [bank,tip]){
    let y=x===bank?base+.151:top-.053;
    bar(joints,point(x-.177,y,.243*s),point(x+.177,y,.243*s),.048,.214,weather);
    for(let dx of [-.096,.096])joints.rod(point(x+dx,y,.26*s),point(x+dx,y,.294*s),.024,.024,bolt,6,true)
   }
  }
  bar(joints,point(tip+.177,top,-.226),point(tip+.177,top,.226),.038,.244,shade);
  for(let dz of [-.14,.14])joints.rod(point(tip+.185,top,dz),point(tip+.221,top,dz),.029,.029,bronze,6,true)
 }
 for(let d=start;d<=end;d+=8)addBent(d);
 attach(deck,'River | boards',mat({map:noiseTex('planks'),side:T.DoubleSide,vertexColors:true}));
 attach(pave,'Approaches | pavement',mat({map:noiseTex('pave'),side:T.DoubleSide,vertexColors:true}));
 attach(edge,'Approaches and deck | fascia');attach(guards,'Rail | oak and steel');
 attach(truss,'Steel | cantilever frames and stringers');attach(anchors,'Bank | rock saddles');
 attach(joints,'Hardware | gussets, bolts and markers');
 return proposed
}
