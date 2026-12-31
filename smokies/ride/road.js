// US 321 / Little River. Local metres: y up, +x east, +z south.
// Road reference rows go toward Townsend. Lane widths, furniture and vehicles
// are interpretive, with the geometry and traffic independent of frame rate.
function addRoad(scene,road,config={}){
 const T=THREE, V=T.Vector3, v=(...a)=>new V(...a),PI=Math.PI,CO=c=>new T.Color(c),min=Math.min,max=Math.max,clip=(x,a,b)=>min(b,max(a,x));
 const N=road.length;if(N<2)return ()=>{};
 let seed=0x602321;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const group=new T.Group;group.name='US 321 · Lamar Alexander Parkway';scene.add(group);
 const mats=(o={})=>new T.MeshLambertMaterial({side:T.DoubleSide,...o});
 const wall=road.map((p,i)=>{
  let lo=road[max(0,i-2)],hi=road[min(N-1,i+2)],d=v(hi.x-lo.x,0,hi.z-lo.z).normalize(),q=0,k=0;
  for(let j=-13;j<=13;j++){let m=road[clip(i+j,0,N-1)],w=14-Math.abs(j);q+=clip(((+m.lanes||2)-2)*.5,0,1)*w;k+=w}
  q/=k;
  return {p:v(p.x,p.y,p.z),d,n:v(-d.z,0,d.x),q,w:4.65+5.85*q,s:0}
 });
 for(let i=1;i<N;i++)wall[i].s=wall[i-1].s+wall[i].p.distanceTo(wall[i-1].p);
 let length=wall[N-1].s;
 function coord(s){
   let a=0,b=N-1;while(b>a+1){let j=(a+b)>>1;if(wall[j].s<=s)a=j;else b=j}
   let p=wall[a],q=wall[b],t=clip((s-p.s)/max(.000001,q.s-p.s),0,1);
   return {p:p.p.clone().lerp(q.p,t),d:p.d.clone().lerp(q.d,t).normalize(),n:p.n.clone().lerp(q.n,t).normalize(),q:p.q+(q.q-p.q)*t,w:p.w+(q.w-p.w)*t,s}
 }
 const on=(r,x,h,o=0)=>r.p.clone().addScaledVector(r.n,x).addScaledVector(r.d,o).addScaledVector(up,h);
 const up=v(0,1,0);
 function batch(){
  let p=[],c=[],uv=[],idx=[];
  function face(a,b,d,e,col=0xffffff,U=[0,0,1,0,1,1,0,1]){
    let j=p.length/3,g=CO(col);for(let x of [a,b,d,e]){p.push(x.x,x.y,x.z);c.push(g.r,g.g,g.b)}
    idx.push(j,j+1,j+2,j,j+2,j+3);uv.push(...U)
  }
  function box(point,x,y,z,w,h,l,color){
    let a=[];for(let j=0;j<8;j++)a.push(point(x+(j&1?w:-w)/2,y+(j&2?h:-h)/2,z+(j&4?l:-l)/2));
    for(let [i,j,k,m] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])face(a[i],a[j],a[k],a[m],color)
  }
  function emit(parent,material,shadow=true,name=''){
   if(!p.length)return null;
   let g=new T.BufferGeometry;for(let [k,a,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
   g.setIndex(idx);g.computeVertexNormals();material.vertexColors=true;let ob=new T.Mesh(g,material);ob.name=name;ob.castShadow=shadow;ob.receiveShadow=true;parent.add(ob);return ob
  }
  return {face,box,emit};
 }
 function canvas(w,h){let q=document.createElement('canvas');q.width=w;q.height=h;return q.getContext('2d')}
 function texture(ctx){let tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex}
 // A repeat is two nominal stripe periods. One mirrored atlas half per direction.
 const texCache={};
 function paving(dual){
  if(texCache[+dual])return texCache[+dual];
  let w=dual?10.5:4.65,W=dual?768:384,H=1536,K=W/w,L=H/24,g=canvas(W,H),pix=g.createImageData(W,H),A=pix.data;
  let base=dual?84:97,lanes=dual?[3.875,7.425]:[1.775];
  for(let i=0;i<W;i++){
    let x=i/K,margin=w-x,shade=base+4*Math.sin(6*x)+3*rand();if(!dual&&margin<.47)shade+=15;
    for(let lane of lanes)shade-=8*Math.exp(-Math.pow((Math.abs(x-lane)-.77)/.27,2));
    if(margin<.65)shade+=6-8*rand();
    for(let j=0;j<H;j++){
      let p=(j*W+i)*4,n=shade+(rand()+rand()-1)*35+3*Math.sin(j*PI/192+x*3)+2*Math.sin(j*PI/96+x);
      let r=n+.8,b=n+2.5,t=n+1.5;
      if(!dual&&margin<.48+.09*Math.sin(j*PI/64)+rand()*.1){let m=(rand()+rand()-.98)*51;r=126+m;t=114+m;b=93+m*.87}
      else if(dual&&x<1.95){let m=rand()*36+3*Math.sin(j*PI/384)+13*Math.cos(x*3);r=88+m;t=96+m;b=53+m*.6}
      else if(margin<rand()*.16){t+=8;b-=9;r+=14}
      else if(margin<.46&&rand()<.007){r+=64;t+=41;b+=11}
      A[p]=r;A[p+1]=t;A[p+2]=b;A[p+3]=255
    }
  }g.putImageData(pix,0,0);
  if(dual)for(let j=0;j<H;j+=H/80){g.fillStyle='rgba(21,23,20,.38)';g.fillRect(9.35*K,j,.33*K,8);g.fillStyle='#aba99b77';g.fillRect(9.35*K,j+8,.33*K,1)}
  function line(x,w,col,skip){
    for(let j=0;j<H;j++)if(!skip||(j%(H/2))<(H/8)){
      g.fillStyle=col;g.globalAlpha=.76+.22*rand();g.fillRect((x-w/2)*K+rand(),j,w*K-rand(),1)
    }
    g.globalAlpha=1;
  }
  line(dual?2.13:.116,.125,'#ffd043');line(dual?9.2:3.55,.135,'#f1efe1');if(dual)line(5.65,.125,'#f4f1e5',true);
  for(let j=0;j<36;j++){
    let x=(dual?2.3+rand()*7.8:rand()*4.5)*K,y=rand()*H;
    let dx=rand()-.5,dy=rand()*1.4-.7;
    g.beginPath();g.moveTo(x,y);
    for(let k=0;k<18+rand()*14;k++){x+=dx*7+rand()*10-5;y+=dy*7+rand()*10-5;g.lineTo(x,y)}
    g.strokeStyle=j%4?'#29292888':'#14141185';g.lineWidth=j%4?.65:2.5;g.stroke()
  }
  for(let j=0;j<5000;j++){
    g.fillStyle=j%2?'#c8bfac42':'#22221b50';g.fillRect(rand()*W,rand()*H,rand()*2+.8,rand()*3+.7)
  }
  let tex=texture(g);tex.wrapT=T.RepeatWrapping;
  return texCache[+dual]=mats({map:tex})
 }
 const lanes=[batch(),batch()],iron=batch();
 for(let i=0;i<N-1;i++){
   let a=wall[i],b=wall[i+1],dual=+(a.q>.5),surface=lanes[dual];
   for(let sign of [1,-1]){
      let point=(r,w)=>on(r,w*r.w*sign,.09);
      surface.face(point(a,0),point(a,1),point(b,1),point(b,0),0xffffff,[0,a.s/24+sign*.173,1,a.s/24+sign*.173,1,b.s/24+sign*.173,0,b.s/24+sign*.173]);
      iron.face(point(a,1),on(a,a.w*sign,-.28),on(b,b.w*sign,-.28),point(b,1),0x534f44)
   }
 }
 for(let i=0;i<2;i++)if(wall.some(p=>+(p.q>.5)==i))lanes[i].emit(group,paving(!!i),false,'US 321 · wearing course');
 // Rolled-steel corrugation, galvanized posts, edge reflectors and end ramps.
 if(config.rail!==false){
 let sign=config.railSide===1?1:-1;
 for(let start=0;start<length;start+=182){
   let end=min(start+159,length);if(end-start<9)continue;
   let profile=[[.04,.34],[-.037,.38],[-.045,.435],[.04,.505],[-.043,.595],[-.044,.65],[.04,.70],[.071,.70]];
   const level=s=>clip(min(s-start,end-s)/3,0,1),rpos=(r,u,h)=>on(r,sign*(r.w+.23+u),.085+h*level(r.s));
   for(let j=0;start+j*2<end;j++){
    let a=coord(start+j*2),b=coord(min(end,start+j*2+2)); if(a.q>.65||config.regional&&sample(a.p.x,a.p.z).p<7)continue;
    for(let k=1;k<profile.length;k++){
      let l=profile[k-1],h=profile[k];
      iron.face(rpos(a,...l),rpos(a,...h),rpos(b,...h),rpos(b,...l),[0,0x8f9592,0xa0a5a0,0xb7bab0,0x82867f,0xa1a499,0xc4c3b6,0xe1dfcc][k])
    }
    if(j%2==0&&level(a.s)>.92){
     let anchor=(x,y,z)=>on(a,sign*(a.w+.23)+x,y,z);
     iron.box(anchor,sign*.139,.214,0,.128,.997,.173,0x736b57);
     iron.box(anchor,sign*.066,.592,0,.124,.128,.122,0x777e77);
     iron.box(anchor,sign*.027,.592,0,.029,.044,.044,0xc1c4bf);
     if(j%10==4){iron.box(anchor,0,.812,0,.034,.19,.075,0x888d86);iron.box(anchor,0,.858,0,.044,.087,.082,0xfff6ce)}
    }
   }
 }
 }
 const panels=batch(),atlas=canvas(1024,1024),seen={};let count=0;
 function board(type,mph,dir){
   const id=type+(type==='shield'?dir:'')+(type==='speed'?mph:'');if(seen[id])return seen[id];
   let normal=type==='speed',guide=type==='townsend'||type==='parkway',shield=type==='shield',ch=type.startsWith('chev');
   let a=count++,gx=(a%4)*256,gy=Math.floor(a/4)*256;
   let w=guide?3.24:shield?.87:ch?.62:normal?.76:.9,h=guide?1.07:shield?.864:ch?.8:normal?.95:.90;
   let g=atlas;g.save();g.translate(gx+3,gy+3);g.scale(250/w,250/h);
   function rect(x,y,b,d,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,b,d,r);g.fill()}
   function label(s,x,y,sy,col,maxw=w*.88){g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='bold '+(sy*1000)+'px Arial';g.save();g.scale(.001,.001);g.fillText(s,x*1000,y*1000,maxw*1000);g.restore()}
   const blk='#111411', whit='#fffef0',yellow='#ffca19';
   if(guide){
     rect(0,0,w,h,.09,whit);rect(.025,.025,w-.05,h-.05,.073,type==='parkway'?'#6d422c':'#006642');
     label(type==='townsend'?'Townsend':'Foothills Parkway',w*.43,h*.53,.34,whit,w*.77);
     g.lineWidth=.052;g.lineCap='square';g.strokeStyle=whit;let x=w*.90;
     g.beginPath();g.moveTo(x,.74);g.lineTo(x,.345);g.moveTo(x-.145,.475);g.lineTo(x,.321);g.lineTo(x+.145,.475);g.stroke()
   }else if(shield){
     g.translate(0,-.336);
     rect(0,.336,w,.864,.055,blk);g.beginPath();g.moveTo(.435,.379);g.bezierCurveTo(.31,.46,.19,.46,.13,.406);g.lineTo(.044,.531);
     g.bezierCurveTo(.196,.682,-.05,.949,.244,1.054);g.quadraticCurveTo(.394,1.084,.435,1.164);
     g.quadraticCurveTo(.476,1.084,.626,1.054);g.bezierCurveTo(.92,.949,.674,.682,.826,.531);g.lineTo(.74,.406);g.bezierCurveTo(.68,.46,.56,.46,.435,.379);g.fillStyle=whit;g.fill();
     label('321',.435,.795,.349,blk,.618)
   }else if(normal){
     rect(0,0,w,h,.05,whit);rect(.018,.018,w-.036,h-.036,.041,blk);rect(.036,.036,w-.072,h-.072,.032,whit);
     label('SPEED',w/2,.175,.152,blk);label('LIMIT',w/2,.345,.154,blk);label(''+mph,w/2,.677,.45,blk)
   }else{
     rect(0,0,w,h,.036,yellow);
     if(ch){
       if(type.endsWith('L')){g.translate(w,0);g.scale(-1,1)}
       g.beginPath();g.moveTo(.054,.05);g.lineTo(.32,.05);g.lineTo(.577,.4);g.lineTo(.32,.75);g.lineTo(.054,.75);g.lineTo(.302,.4);g.closePath();g.fillStyle=blk;g.fill()
     }else{
      rect(.015,.015,w-.03,h-.03,.024,blk);rect(.035,.035,w-.07,h-.07,.016,yellow);
      g.translate(.45,.45);g.rotate(PI/4);
      if(type==='curveL')g.scale(-1,1);
      g.lineWidth=.092;g.strokeStyle=blk;g.beginPath();g.moveTo(-.15,.334);g.lineTo(-.15,.12);g.quadraticCurveTo(-.15,-.075,.09,-.175);g.stroke();
      g.beginPath();g.moveTo(-.1,-.24);g.lineTo(.272,-.273);g.lineTo(.072,-.003);g.lineTo(.063,-.143);g.fillStyle=blk;g.fill()
     }
   }
   g.restore();
   let u=(gx+3)/1024,f=1-(gy+253)/1024;return seen[id]={w,h,guide,rot:type.startsWith('curve')?PI/4:0,uv:[u,f,u+250/1024,f,u+250/1024,f+250/1024,u,f+250/1024]}
 }
 function signAt(r,type,dir,mph){
   const {w,h,guide,rot,uv}=board(type,mph,dir),sy=guide?2.49:1.99;
   let pivot=(type==='chevR'?-1:1)*dir*(r.w+(guide?1.84:1.18)),anchor=(x,y,z)=>on(r,pivot+x*dir,y,-dir*z);
   for(let xx of guide?[-.97,.97]:[0])iron.box(anchor,xx,(sy-.47)/2,-.061,.064,sy+1.11,.064,0x808988);
   function corner(x,y){return anchor(x*Math.cos(rot)-y*Math.sin(rot),sy+x*Math.sin(rot)+y*Math.cos(rot),0)}
   let pts=[corner(-w/2,-h/2),corner(w/2,-h/2),corner(w/2,h/2),corner(-w/2,h/2)];
   panels.face(...pts,0xffffff,uv);
   let backs=pts.map(a=>a.clone().addScaledVector(r.d,.018*dir));
   iron.face(...backs,0x9fa29c);
   for(let i=0;i<4;i++)iron.face(pts[i],backs[i],backs[(i+1)%4],pts[(i+1)%4],0x898e85)
 }
 for(let s of config.signs||[]){
   let i=clip(Math.round(s.i),0,N-1),dir=s.dir||1;
   signAt(wall[i],s.type,dir,road[i].mph||45);
   if(s.type==='curveL'||s.type==='curveR')for(let k of [34,56]){
      let t=wall[i].s+k*dir;
      if(t<length&&t>0)signAt(coord(t),s.type==='curveL'?'chevL':'chevR',dir)
   }
 }
 panels.emit(group,mats({map:texture(atlas),alphaTest:.3} ),true,'Retroreflective faces');
 iron.emit(group,mats(),true,'Posts · W beam · sign backs');
 // Cars are modeled around two axles, with forward on local +z and y=0 at
 // tire contact. Wheel azimuth follows distance, not playback cadence.
 let moving=[],turn=new T.Matrix4,transform=new T.Matrix4,rot=new T.Matrix4;
 let tire=batch(),R=.35;
 const spokes=20;
 for(let j=0;j<spokes;j++){
   let a=j*PI*2/spokes,b=(j+1)*PI*2/spokes;
   for(let side of [-1,1]){
     let point=([x,r],f)=>v(x*side,r*Math.cos(f),r*Math.sin(f));
     let rim=[[0,.35],[.096,.35],[.119,.329],[.119,.243],[.114,.229],[.127,.215],[.127,.181],[.109,.18],[.109,.085],[.142,.076],[.142,0]],
       swatch=[0x181a1b,0x242427,0x16181c,0x24262a,0x8b928d,0xb7bfc1,0x545a63,0x2a2b30,0x868e93,0xa3acac];
     for(let k=0;k<rim.length-1;k++)tire.face(point(rim[k],a),point(rim[k],b),point(rim[k+1],b),point(rim[k+1],a),swatch[k]);
     if(j%4===0)tire.face(point([.129,.055],a-.21),point([.129,.055],a+.21),point([.13,.206],a+.105),point([.13,.206],a-.085),0xbbc2c4)
   }
 }
 let wTmp=tire.emit(new T.Group(),mats(),false),shadow=canvas(128,256);
 shadow.save();shadow.scale(1,2);let grad=shadow.createRadialGradient(64,64,2,64,64,63);
 for(let [k,alpha] of [[0,.88],[.54,.79],[.74,.35],[1,0]])grad.addColorStop(k,'rgba(9,9,7,'+alpha+')');
 shadow.fillStyle=grad;shadow.fillRect(0,0,128,128);shadow.restore();
 let sm=new T.MeshBasicMaterial({map:texture(shadow),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 let shGeo=new T.PlaneGeometry(3.16,6.9);shGeo.rotateX(-PI/2);
 function vehicle(type,color){
   let car=new T.Group;group.add(car);let shell=batch(),suv=type===1,truck=type===2,truckish=type!==0;
   let f=suv?2.35:truck?2.64:2.31,b=truck?-2.75:-2.29,w=truck?.982:.911;
   let shoulder=truck?1.14:suv?1.06:.931,top=truck?1.885:suv?1.724:1.442,axles=truck?[1.68,-1.63]:[1.425,-1.375];
   let frost=0x617381,dark=0x151b21,chrome=0x98a2a6,paint=CO(color),hi=paint.clone().lerp(CO(0xf2eee0),.18),shade=paint.clone().multiplyScalar(.57);
   const box=(...a)=>shell.box(v,...a),panel=(...a)=>shell.face(...a);
   // Chamfered rocker panel, door skins, front and rear fascia.
   function contour(h,z0,z1,x,c){return [[-x+c,z1],[x-c,z1],[x,z1-c],[x,z0+c],[x-c,z0],[-x+c,z0],[-x,z0+c],[-x,z1-c]].map(([xx,zz])=>v(xx,h,zz))}
   function join(a,b,col){for(let i=0;i<8;i++)panel(a[i],a[(i+1)%8],b[(i+1)%8],b[i],Array.isArray(col)?col[i]:col);return b}
   let lo=contour(.17,b+.14,f-.14,w-.10,.15);
   lo=join(lo,contour(.277,b,f,w,.19),dark);
   lo=join(lo,contour(.335,b,f,w,.19),truckish?dark:shade);
   lo=join(lo,contour(.45,b+.015,f-.01,w-.002,.16),paint);
   lo=join(lo,contour(shoulder-.15,b+.025,f-.07,w,.157),paint);
   lo=join(lo,contour(shoulder-.068,b+.03,f-.10,w-.026,.181),hi);
   lo=join(lo,contour(shoulder,b+.108,f-.18,w-.089,.151),paint);
   panel(lo[0],lo[1],lo[4],lo[5],paint);panel(lo[1],lo[2],lo[3],lo[4],paint);panel(lo[5],lo[6],lo[7],lo[0],paint);
   if(truck){
     box(0,shoulder+.011,-1.902,1.61,.026,1.36,0x313335);
     for(let d of [-1,1])box(.835*d,shoulder+.02,-1.902,.054,.044,1.36,dark)
   }
   let tail=truck?-1.206:suv?-2.106:-1.805,rear=truck?-1.13:suv?-1.89:-1.06;
   let wind=truck?1.238:1.19,forward=truck?.694:suv?.516:.376;
   let sill=contour(shoulder,tail,wind,w-.084,.114);
   let crown=contour(top-.08,rear,forward,w-.232,.102);
   join(sill,crown,[frost,paint,0x33444a,paint,0x455561,paint,0x33444a,paint]);
   for(let side of [-1,1]){
    // Inset panel gaps, rocker trim, windshield mask.
    const gap=paint.clone().multiplyScalar(.19);
    box(side*(w+.003),.397,-.026,.018,.041,1.99,truckish?dark:chrome);
    for(let dz of [-.207,.953,-.957])box(side*(w+.003),(.42+shoulder-.15)*.5,dz,.013,shoulder-.57,.009,gap);
    let ws=(x,t)=>v(side*x,shoulder+(top-.08-shoulder)*t+.003,wind+(forward-wind)*t+.007);
    panel(ws(0,.004),ws(w-.196,.004),ws(w-.2,.1),ws(0,.1),0x2b3034);
    panel(ws(0,.894),ws(w-.326,.894),ws(w-.336,.985),ws(0,.985),0x465459);
    let rw=(x,t)=>v(side*x,shoulder+(top-.08-shoulder)*t+.003,tail+(rear-tail)*t-.007);
    panel(rw(0,.005),rw(w-.196,.005),rw(w-.214,.17),rw(0,.17),0x202c31);
    panel(rw(0,.88),rw(w-.336,.88),rw(w-.342,.982),rw(0,.982),0x4e595d);
    if(truckish)box(side*(w+.03),.255,-.041,.148,.064,2.09,0x383b3c);
    // Gloss strip, center pillar, mirrors and door handles.
    let a=side*(w-.08),q=side*(w-.226);
    panel(v(a,shoulder,-.284),v(a,shoulder,-.173),v(q,top-.08,-.173),v(q,top-.08,-.284),dark);
    panel(v(a,shoulder,tail+.105),v(a,shoulder,wind-.105),v(a-side*.003,shoulder+.022,wind-.127),v(a-side*.003,shoulder+.022,tail+.124),chrome);
    box((w+.016)*side,shoulder+.057,.887,.3,.056,.079,dark);box((w+.116)*side,shoulder+.108,.903,.193,.136,.137,paint);
    box((w+.116)*side,shoulder+.11,.831,.158,.102,.024,0x75868a);
    for(let z of [-.086,truck?-.826:-1.036])box(side*(w-.012),shoulder-.108,z,.04,.044,.178,chrome);
    for(let z of axles){
      let px=side*(w+.004);
      function arc(t,r,dx=0){return v(px+side*dx,R+r*Math.sin(t),z+r*Math.cos(t))}
      for(let k=0;k<13;k++){
        let u1=PI*(k/13*1.25-.125),u2=PI*((k+1)/13*1.25-.125);
        panel(arc(u1,.08),arc(u2,.08),arc(u2,.37),arc(u1,.37),0x101416);
        panel(arc(u1,.37),arc(u2,.37),arc(u2,.409,.018),arc(u1,.409,.018),truckish?0x262a2d:shade)
      }
    }
    if(suv)box(side*.595,top+.032,-.679,.048,.061,2.06,chrome)
   }
   let roof=join(crown,contour(top,rear+.064,forward-.076,w-.292,.12),paint);
   panel(roof[0],roof[1],roof[4],roof[5],hi);panel(roof[1],roof[2],roof[3],roof[4],paint);panel(roof[5],roof[6],roof[7],roof[0],paint);
   // Vents, bumpers, lights and license recesses.
   let ventH=truck?.421:suv?.348:.271;
   let gl=truck?.699:suv?.63:.576;
   box(0,gl,f-.025,.934,ventH+.034,.078,truckish?chrome:dark);
   box(0,gl,f+.008,.886,ventH,.05,dark);box(0,.344,f+.009,1.25,.11,.048,0x1a1c1f);
   for(let j=1;j<=4;j++)box(0,gl-ventH*.5+ventH*j/5,f+.038,.866,.016,.025,0x657071);
   if(truckish)box(0,.447,f+.019,1.479,.062,.038,chrome);
   box(0,gl,f+.064,.107,.076,.024,chrome);
   box(0,.574,b+.011,.441,.235,.07,dark);box(0,.558,b-.032,.305,.153,.023,0xced6cc);
   box(0,.304,b-.015,1.42,.051,.038,chrome);
   box(0,.734,b+.006,.647,.018,.042,chrome);
   box(0,.813,b+.013,.076,.053,.042,chrome);
   if(truck)box(0,.955,b+.028,.288,.079,.082,dark);
   if(!truck)box(0,shoulder+.008,b+.176,1.381,.044,.117,hi);
   box(0,top-.044,rear+.009,.297,.035,.057,0xbd201a);
   for(let side of [-1,1]){
    let lampY=truck?.807:suv?.769:.692;
    box(.604*side,lampY,f-.046,.314,.161,.094,0x606467);
    box(.604*side,lampY,f+.007,.287,.13,.028,0xe1e3cf);
    box(side*.678,.356,f+.028,.152,.062,.022,0x525658);
    box(side*.678,.356,f+.045,.091,.023,.016,0xe5dec7);
    box(.60*side,lampY+.042,f+.023,.284,.022,.029,0xfffbdb);
    box(.742*side,lampY,f+.008,.046,.116,.049,0xe69638);
    box(.641*side,.665,b+.021,.28,truckish?.259:.165,.107,0xb3190e);
    box(.605*side,.651,b-.038,.18,.012,.022,0x830e0b);
    box(.61*side,.38,b-.017,.148,.032,.036,0x9c1918);
    box(.665*side,.693,b-.038,.19,.028,.022,0xff5633);
    box(.519*side,.635,b-.041,.055,.071,.016,0xe6dfc7)
   }
   shell.emit(car,new T.MeshPhongMaterial({side:T.DoubleSide,specular:0x514d41,shininess:40}),!!config.dynamicShadows,'Local traffic');
   let sh=new T.Mesh(shGeo,sm);sh.position.y=.028;car.add(sh);
   return {car,axles,width:w-.066}
 }
 let colors=[0xf1ebe0,0xa13122,0x284252,0x55615d,0x99a5aa,0xcecabe,0x23272c,0x4a566d];
 if(config.traffic!==false&&length>22){
  for(let dir of [1,-1]){
   let total=max(1,min(12,Math.ceil(length/(dir===1?172:211))));
   for(let i=0;i<total;i++){
     let id=(i*3+(dir===1?0:1))%colors.length;
     let phase=((i+(dir===1?.316:.835)+.16*rand())/total)*length;
     moving.push({...vehicle([2,0,1,0,1,2,0,1][id],colors[id]),dir,phase,speed:dir===1?16.7:17.85})
   }
  }
 }
 let wheel=new T.InstancedMesh(wTmp.geometry,wTmp.material,moving.length*4);wheel.castShadow=!!config.dynamicShadows;wheel.receiveShadow=true;wheel.frustumCulled=false;wheel.name='Rotating axles';group.add(wheel);
 function tick(t=0,camera=null){
   let count=0;
   for(let {car,axles,width,dir,speed,phase} of moving){
    let distance=phase+dir*speed*t,s=(distance%length+length)%length;
    if(config.regional&&config.eye.distanceToSquared(coord(s).p)>245*245){car.visible=false;continue}
    if(s<3||s>length-3){car.visible=false;continue}
    car.visible=true;
    let native=(m)=>{let r=coord(m);return on(r,dir*(1.775+5.65*r.q),.092)};
    let a=native(s+dir*axles[0]),b=native(s+dir*axles[1]),f=a.clone().sub(b).normalize();
    let l=up.clone().cross(f).normalize(),n=f.clone().cross(l);
    car.position.copy(a).lerp(b,axles[0]/(axles[0]-axles[1]));
    // Driver view reserves the camera's eastbound lane. A lens moving
    // independently of cruise speed would otherwise cross the same body.
    if(config.regional&&sample(car.position.x,car.position.z).p<1.6){car.visible=false;continue}
    if(camera&&dir===1){car.visible=false;continue}
    car.quaternion.setFromRotationMatrix(turn.makeBasis(l,n,f));car.updateMatrix();
    rot.makeRotationX((dir*distance)/R);
    for(let z of axles)for(let side of [-1,1]){transform.makeTranslation(side*width,R,z).multiply(rot).premultiply(car.matrix);wheel.setMatrixAt(count++,transform)}
   }
   wheel.count=count;wheel.instanceMatrix.needsUpdate=true
 }
 tick(0);tick.group=group;tick.lengthMetres=length;tick.positions=()=>moving.filter(o=>o.car.visible).map(o=>o.car.position);return tick;
}
