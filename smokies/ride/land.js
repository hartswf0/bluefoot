// The long ride uses the R01 alignment and a streamed surface, separate from
// the high-detail LiDAR reconstruction at the Gap. All distances in metres.
const tiles=new Map(),cells=new Map(),features=new Map(),tileSize=80
const bridgeStops=[5712,7155,8648,9904,11095,11499,11815,12339,12518,13816,15370,16854,18373,20038]
const isDeck=s=>s>=19606&&s<19942||bridgeStops.some(t=>Math.abs(s-t)<(t===15370?45:15))
let barkMat,grassMat,paveMat,boardMat,leavesMat,channelMat,roadMat
const key=(x,z,h=20)=>floor(x/h)*10000+floor(z/h)
function put(m,k,a){if(!m.has(k))m.set(k,[]);m.get(k).push(a)}
function segment(a,b,width,type,i){
 const ax=a[0],az=a[2],dx=b[0]-ax,dz=b[2]-az
 let r={ax,az,dx,dz,y:a[1],dy:b[1]-a[1],den:1/max(.0001,dx*dx+dz*dz),width,type,i}
 const pad=width+8
 for(let j=floor((min(ax,b[0])-pad)/20);j<=floor((max(ax,b[0])+pad)/20);j++)
 for(let k=floor((min(az,b[2])-pad)/20);k<=floor((max(az,b[2])+pad)/20);k++)put(cells,j*10000+k,r)
}
function sample(x,z){
 let h=Y(x,z),p=100,v=100,w=100,l,r,q,deck=false
 for(let a of cells.get(key(x,z))||[]){
  let dx=x-a.ax,dz=z-a.az,u=cl((dx*a.dx+dz*a.dz)*a.den)
  let dist=sqrt((dx-u*a.dx)**2+(dz-u*a.dz)**2)-a.width,b=a.y+a.dy*u
  if(a.type===0&&dist<p){p=dist;l=b;deck=a.i}
  if(a.type===1&&dist<v){v=dist;r=b}
  if(a.type===2&&dist<w){w=dist;q=b}
 }
 if(v<6)h=mix(r-.17,h,sm((v-2.6)/3.4))
 if(w<5&&v>2)h=mix(min(q-.52,h),h,sm((w+1)/6))
 if(p<6)h=deck?min(h,l-.5+max(0,p-2)*2):mix(l-.14,h,sm((p-2.85)/3.15))
 return {p,v,w,h}
}
function landscape(){
 scene.fog=new T.FogExp2(0xe4dfc6,.0089)
 for(let i=0;i<D.track.length;i++){
  let a=D.track[i],s=2*i
  if(s<19606||s>19942){if(s>=19320&&s<=20100)a[1]=mix(a[1],deckY[s-19320],sm(min(s-19320,20100-s)/40));else a[1]+=.19}
  if(i)segment(D.track[i-1],a,1.82,0,isDeck(s-1))
  put(features,key(a[0],a[2],tileSize),[0,s])
 }
 for(let s of [-10,-8,-6,-4,-2,23893.902,23895.902,23897.902]){
  segment(P(s).toArray(),P(s+2).toArray(),2.5,0,false)
 }
 for(let [t,runs] of [[1,D.roads],[2,D.water]])runs.forEach((line,k)=>{
  let width=t===1?D.lanes[k]*1.78+.52:D.widths[k]/2
  for(let i=0;i<line.length-1;i++){
   let a=line[i]
   segment(a,line[i+1],width,t,k)
   put(features,key(a[0],a[2],tileSize),[t,i,k,width])
  }
 })
 let surface=map=>mat({map,vertexColors:true,side:T.DoubleSide})
 barkMat=mat({vertexColors:true});grassMat=surface(noiseTex('soil'));paveMat=surface(noiseTex('pave'));boardMat=surface(noiseTex('planks'));leavesMat=leafMat()
 channelMat=mat({color:0x498888,map:noiseTex('pave'),side:T.DoubleSide})
}
function makeTile(i,j){
 seed=(((i+602)*87931)^(j*28871))>>>0
 const start=scene.children.length,x=i*80,z=j*80,tag=10000*i+j
 let terrain=new Batch,stem=new Batch,leaf=new Batch,stone=new Batch,path=new Batch,frame=new Batch,board=new Batch,asphalt=new Batch,streamBed=new Batch
 const palette=[0x485f32,0x8b9335,0x777e2f,0x63853c,0x698736,0x526b32,0xbca347,0xcc711c,0xecad34,0xb14416,0x395637]
 let wood=C(0x635341),steel=C(0x392f2c),hand=C(0xc58549)
 for(let v=0;v<=80;v+=4)for(let u=0;u<=80;u+=4){
  let X=x+u,Z=z+v,{h,w}=sample(X,Z),id=terrain.p.length/3
  terrain.vertex(V(X,h,Z),C(w<2?0x908675:0x96a352).multiplyScalar(.94+.16*sin(X/17+sin(Z/8))+.1*cos(Z/11)),X/6,Z/6)
  if(v&&u)terrain.i.push(id-22,id-1,id,id-22,id,id-21)
 }
 for(let a=0;a<118;a++){
  let X=x+rand()*80,Z=z+rand()*80,{h,p,v,w}=sample(X,Z)
  if(p<(a<65?5.45:2.3)||v<1.32||w<.35)continue
  let bush=a>=65,close=p<8,hgt=bush?R(.65,2.2):R(7,22),r=hgt*R(.17,.29)
  let base=V(X,h-1.4,Z),top=V(X+R(-.6,.6),h+hgt*.77,Z+R(-.6,.6)),c=C(pick(palette)).multiplyScalar(R(.78,1.15))
  if(bush){
   for(let k=0;k<2;k++)shrub(leaf,top,hgt*1.14,hgt*.85,c,k*1.57+rand(),.1)
  }else{
   let mid=base.clone().lerp(top,.55)
   stem.rod(base,mid,.020*hgt,.012*hgt,wood,5);stem.rod(mid,top,.013*hgt,.04,wood,4)
   let num=close?8:4
   for(let k=0;k<num;k++){
    let t=k/num,az=a+k*2.39,sz=r*(1.3-t*.55)
    let end=mid.clone().lerp(top,.32+.91*t).add(V(sin(az)*sz*.72,0,cos(az)*sz*.72))
    stem.rod(mid,end,.084,.017,wood,3)
    let tone=c.clone().multiplyScalar(.62+.64*t)
    shrub(leaf,end,sz*1.4,sz*1.43,tone,az,.41*sin(az))
    shrub(leaf,end,sz*1.24,sz*1.25,tone,az+1.57,-.6)
   }
  }
 }
 for(let [type,s,k,width] of features.get(tag)||[]){
  if(type===0){
   if(s>=23893)continue
   if(s===0||s===23892){
    const a=s===0?-11:23893.902,b=s===0?0:23900
    path.quad(P(a,-2.5),P(a,2.5),P(b,2.5),P(b,-2.5),C(0xc9c8c4),0,0,3,1)
   }
   let n=Math.min(23893.902,s+2),on=isDeck(s+1),g=on?board:path,b=1.82
   let stoneColor=on?C(0xe9c89f):C(0xbab9ba)
   g.quad(P(s,-b),P(s,b),P(n,b),P(n,-b),stoneColor,s/(on?2.24:3),0,n/(on?2.24:3),1)
   for(let side of [-1,1]){
    let y=b*side
    frame.quad(P(s,y),P(s,y,-.42),P(n,y,-.42),P(n,y),steel)
    if(on){
     let o=side*1.75
     frame.rod(P(s,o,-.12),P(s,o,1.3),.065,.065,steel,4)
     for(let [dy,rad,c] of [[1.28,.063,hand],[.25,.018,steel],[.55,.018,steel],[.92,.018,steel]])frame.rod(P(s,o,dy),P(n,o,dy),rad,rad,c,4)
     if(s%6===0){
      let a=P(s,-1.52,-.33),e=a.clone();e.y=min(Y(a.x,a.z)-1.1,a.y-1.2)
      frame.rod(a,e,.22,.22,steel,6);frame.rod(P(s,-1.5,-1.55),P(s,1.7,-.22),.11,.1,steel,4)
     }
    }else{
     frame.quad(P(s,y),P(n,y),P(n,y*.97,.008),P(s,y*.97,.008),C(0xe4d6ba))
     for(let m=0;m<8;m++){
      let d=s+R(0,2),o=side*R(1.9,3.82),a=P(d,o,-.16),color=C(pick([0xa9a744,0x92933a,0x89912d,0xb9924c]))
      for(let l=0;l<4;l++){
       let tip=a.clone().add(V(R(-.14,.14),R(.21,.63),R(-.14,.14)))
       stone.quad(a,a.clone().add(V(.055,0,.03)),tip,tip,color.clone().multiplyScalar(.4),0,0,1,1,color)
      }
     }
    }
   }
   if(!on&&s%6===0)frame.quad(P(s,-.024,.015),P(s,.024,.015),P(s+1.18,.024,.015),P(s+1.18,-.024,.015),C(0xf2c465))
   if(s%500===0){
    let a=P(s,-2.14,-.37),h=P(s,-2.14,1.1)
    frame.rod(a,h,.086,.086,steel,4,true);frame.rod(P(s,-2.14,.88),P(s,-2.14,1.01),.091,.091,C(0xe6ba56),4)
   }
   if(rand()<.85)for(let l=0;l<6;l++){
    let d=s+rand()*2,o=R(.63,1.78)*pick([1,-1])
    frame.quad(P(d,o,.015),P(d+.042,o+.02,.015),P(d+.065,o-.02,.014),P(d+.02,o-.036,.013),C(pick([0x9d4d16,0xa98835,0xc18d32])))
   }
  }else{
   let line=(type===1?D.roads:D.water)[k]
   function point(ix,o,h){
    let a=line[ix],l=line[Math.max(0,ix-1)],r=line[Math.min(line.length-1,ix+1)],az=atan2(r[0]-l[0],r[2]-l[2])
    return V(a[0]+cos(az)*o,a[1]+h,a[2]-sin(az)*o)
   }
   function strip(b,l,r,h,col){b.quad(point(s,l,h),point(s,r,h),point(s+1,r,h),point(s+1,l,h),col,s,0,s+1,type===2?7:3)}
   if(type===1){
    strip(asphalt,-width,width,0,C(0x999897))
    for(let side of [-1,1]){
     strip(frame,side*.065,side*.19,.024,C(0xf5b13e))
     strip(frame,side*(width-.5),side*(width-.37),.026,C(0xfffdec))
     if(D.lanes[k]>=4&&s%2===0)strip(frame,side*3.51,side*3.65,.025,C(0xfffdec))
    }
   }else strip(streamBed,-width,width,0,C(0xffffff))
  }
 }
 terrain.obj(grassMat);stem.obj(barkMat,true);leaf.obj(leavesMat,true,false);stone.obj(vmat);path.obj(paveMat);frame.obj(vmat,true);board.obj(boardMat,true);asphalt.obj(paveMat);streamBed.obj(channelMat,false,false)
 return scene.children.slice(start)
}
function streamLand(t,p){
 leafUniform.value=t;channelMat.map.offset.x=t*.4
 const u=floor(p.x/80),v=floor(p.z/80)
 let keep=new Set
 for(let i=u-3;i<=u+3;i++)for(let j=v-3;j<=v+3;j++){
  if(Math.hypot(i+.5-p.x/80,j+.5-p.z/80)>3.45)continue
  const tag=i*10000+j;keep.add(tag)
  if(!tiles.has(tag))tiles.set(tag,makeTile(i,j))
 }
 for(const [id,list] of tiles)if(!keep.has(id)){
  for(let mesh of list){scene.remove(mesh);mesh.geometry.dispose()}
  tiles.delete(id)
 }
}
