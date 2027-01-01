// The long ride uses the R01 alignment and a streamed surface, separate from
// the high-detail LiDAR reconstruction at the Gap. All distances in metres.
const tiles=new Map(),cells=new Map(),features=new Map(),tileSize=80
const bridgeStops=[5712,7155,8648,9904,11095,11499,11815,12339,12518,13816,15370,16854,18373,20038]
const isDeck=s=>s>=19606&&s<20190||bridgeStops.some(t=>Math.abs(s-t)<(t===15370?45:15))
let barkMat,grassMat,paveMat,boardMat,leavesMat,channelMat,roadMat
const key=(x,z,h=20)=>floor(x/h)*10000+floor(z/h)
function put(m,k,a){if(!m.has(k))m.set(k,[]);m.get(k).push(a)}
function segment(a,b,width,type,i){
 const ax=a[0],az=a[2],dx=b[0]-ax,dz=b[2]-az
 let r={ax,az,dx,dz,y:a[1],dy:b[1]-a[1],den:1/max(.0001,dx*dx+dz*dz),width,type,i}
 // Include the full canopy clearance when indexing the C.2 corridor.
 const pad=width+(type===0&&spanTile(floor(ax/tileSize),floor(az/tileSize))?12:8)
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
// Break up the uniform turf with a second scale of matted thatch.
function vergeSoil(){
 const m=noiseTex('soil'),keep=seed
 const g=m.image.getContext('2d')
 for(let i=0;i<13500;i++){
  const x=rand()*512,y=rand()*512,a=rand()*PI
  g.fillStyle=pick(['#514b2d38','#56422032','#c2af653a','#e1d89836','#403b2231'])
  g.beginPath();g.ellipse(x,y,R(.36,1.7),R(1.24,6.6),a,0,TAU);g.fill()
 }
 seed=keep
 return m
}
function landscape(){
 scene.fog=new T.FogExp2(0xe4dfc6,.0089)
 for(let i=0;i<D.track.length;i++){
  let a=D.track[i],s=2*i
  if(s<19606||s>=east+45){if(s>=19320&&s<=20100)a[1]=mix(a[1],deckY[s-19320],sm(min(s-19320,20100-s)/40));else a[1]+=.19}
  if(i&&(s<=west||s>east+1))segment(D.track[i-1],a,1.82,0,isDeck(s-1))
  if(s>=west&&s<east)continue
  put(features,key(a[0],a[2],tileSize),[0,s])
 }
 spanSegments()
 for(let s of [-10,-8,-6,-4,-2,23893.902,23895.902,23897.902]){
  segment(P(s).toArray(),P(s+2).toArray(),2.5,0,false)
 }
 for(let [t,runs] of [[1,D.roads],[2,D.water]])runs.forEach((line,k)=>{
  let width=t===1?(D.lanes[k]>=4?10.5:D.lanes[k]===2?4.65:5.86):D.widths[k]/2
  for(let i=0;i<line.length-1;i++){
   let a=line[i]
   segment(a,line[i+1],width,t,k)
   put(features,key(a[0],a[2],tileSize),[t,i,k,width])
  }
 })
 let surface=map=>mat({map,vertexColors:true,side:T.DoubleSide})
 barkMat=trunkMaterial();grassMat=surface(vergeSoil());paveMat=surface(noiseTex('pave'));boardMat=surface(noiseTex('planks'));leavesMat=leafMat()
 channelMat=riverSurface()
}
function makeTile(i,j){
 seed=(((i+602)*87931)^(j*28871))>>>0
 const start=scene.children.length,x=i*80,z=j*80,tag=10000*i+j
 let terrain=new Batch,stem=new Batch,leaf=new Batch,stone=new Batch,path=new Batch,frame=new Batch,board=new Batch,asphalt=new Batch,streamBed=new Batch
 const palette=[0x34583b,0x648140,0x838a43,0x63853c,0x597243,0x526b32,0x986938,0xb68832,0xcba538,0x546932,0x435f35,0x4a6c39,0x2e5137,0x7a8036]
 let wood=C(0x635341),steel=C(0x392f2c),hand=C(0xc58549)
 const step=spanTile(i,j)?2:4,stride=80/step+1
 for(let v=0;v<=80;v+=step)for(let u=0;u<=80;u+=step){
  let X=x+u,Z=z+v,{h,w}=sample(X,Z),id=terrain.p.length/3
  if(step===2&&(u===0||u===80||v===0||v===80))h=spanGround(X,Z)
  terrain.vertex(V(X,h,Z),landTone(X,Z,w).multiplyScalar(1.05+.19*sin(X/17+sin(Z/8))+.09*cos(Z/11)+.10*sin(.64*X+.47*Z)),X/6,Z/6)
  if(v&&u)terrain.i.push(id-stride-1,id-1,id,id-stride-1,id,id-stride)
 }
 // Use the same triangle diagonal as the visible soil. A verge can
 // straddle this tile's boundary, so sample adjacent tiles as needed.
 function grade(X,Z){
  if(X<x||X>=x+80||Z<z||Z>=z+80){
   const fine=spanTile(floor(X/80),floor(Z/80)),d=fine?2:4
   const a=d*floor(X/d),b=d*floor(Z/d),u=(X-a)/d,v=(Z-b)/d
   const y=fine?spanGround:(u,v)=>sample(u,v).h
   return y(a,b)*(1-max(u,v))+y(a+d,b+d)*min(u,v)+(u>v?y(a+d,b):y(a,b+d))*abs(u-v)
  }
  let u=(X-x)/step,v=(Z-z)/step,id=3*(floor(v)*stride+floor(u))+1
  u-=floor(u);v-=floor(v)
  const pos=terrain.p
  return pos[id]*(1-max(u,v))+pos[id+3]*max(0,u-v)+pos[id+3*stride]*max(0,v-u)+pos[id+3*stride+3]*min(u,v)
 }
 for(let a=0;a<130;a++){
  let X=x+rand()*80,Z=z+rand()*80,{h,p,v,w}=sample(X,Z)
  if(p<(a<65?(spanTile(i,j)?12:7.4):2.45)||v<1.48||w<.36||rand()>grove(X,Z,a>=65)||inBuilding(X,Z))continue
  let bush=a>=65,close=p<8,hgt=bush?R(.43,1.92):R(8,23),r=hgt*R(.17,.29)
  h=grade(X,Z)
  let base=V(X,h-1.4,Z),top=V(X+R(-.6,.6),h+hgt*.77,Z+R(-.6,.6)),c=C(pick(palette)).multiplyScalar(R(.78,1.15))
  if(bush){
   top.y-=hgt*.26
   for(let k=0;k<2;k++)shrub(leaf,top,hgt*1.14,hgt*.94,c,k*1.57+rand(),.1)
   const keep=seed
   shrub(leaf,V(X,h+hgt*.24,Z),hgt*.72,hgt*.58,c.clone().multiplyScalar(.69),rand()*PI,-.37)
   if(p>4&&v>3&&w>2){
    for(let k=0;k<(small?4:8);k++){
     const a=rand()*TAU,d=R(.58,1.98)
     const q=V(X+cos(a)*d,h,Z+sin(a)*d)
     verge(leaf,q,R(.41,.79),R(.31,.67),a,C(0x677136),grade)
    }
   }
   seed=keep
  }else{
   const detail=p<15||v<7||w<6
   woodlandTree(stem,leaf,base,top,.015*hgt,r,hgt,c,wood,detail,1+4*(close?9:6))
  }
 }
 for(let [type,s,k,width] of features.get(tag)||[]){
  if(type===0){
   if(s>=23893)continue
   if(s===0||s===23892){
    const a=s===0?-11:23893.902,b=s===0?0:23900
    path.quad(P(a,-2.5),P(a,2.5),P(b,2.5),P(b,-2.5),C(0xc9c8c4),0,0,3,1)
   }
   let n=s===east?east+1:Math.min(23893.902,s+2),on=isDeck(s+1),g=on?board:path
   // Feather the regional edges into the exact C.2 deck and stripe widths.
   const tie=on?west:east,u=sm(1-abs(s-tie)/8),v=sm(1-abs(n-tie)/8)
   const b=mix(1.82,on?1.69:1.72,u),endWidth=mix(1.82,on?1.69:1.72,v)
   if(on){
    g.quad(P(s,-b),P(n,-endWidth),P(n,endWidth),P(s,b),C(0xe9c89f).lerp(C(0xdba776),(u+v)/2),s/4,0,n/4,1)
   }else{
    const tint=t=>C(0xbab9ba).lerp(C(0x676966),t)
    g.quad(P(s,-b),P(s,b),P(n,endWidth),P(n,-endWidth),tint(u),s/3,0,n/3,1,tint(v))
   }
   for(let side of [-1,1]){
    let y=b*side,yn=endWidth*side
    frame.quad(P(s,y),P(s,y,-.42),P(n,yn,-.42),P(n,yn),steel)
    if(on){
     let o=side*mix(1.75,1.595,u),next=side*mix(1.75,1.595,v)
     frame.rod(P(s,o,-.12),P(s,o,1.3-.07*u),.065,.065,steel,4)
     for(let [dy,target,rad,c] of [[1.28,1.21,.063,hand],[.25,.28,.018,steel],[.55,.56,.018,steel],[.92,.98,.018,steel]])
      frame.rod(P(s,o,mix(dy,target,u)),P(n,next,mix(dy,target,v)),rad,rad,c,4)
     if(s%6===0){
      let a=P(s,-1.52,-.33),e=a.clone();e.y=min(Y(a.x,a.z)-1.1,a.y-1.2)
      frame.rod(a,e,.22,.22,steel,6);frame.rod(P(s,-1.5,-1.55),P(s,1.7,-.22),.11,.1,steel,4)
     }
    }else{
     const e=y-.12*side*u,en=yn-.12*side*v
     frame.quad(P(s,e,.006),P(n,en,.006),P(n,en-side*mix(.0546,.04,v),.008),P(s,e-side*mix(.0546,.04,u),.008),C(0xe4d6ba))
     const keep=seed
     // Follow the rendered soil, varying density along the mown edge.
     for(let m=0;m<(small?13:18);m++){
      const d=s+R(0,n-s),o=R(2.17,5.95),a=P(d,o*side)
      const {p,v,w,h}=sample(a.x,a.z)
      if(p<.32||v<.29||w<0||inBuilding(a.x,a.z))continue
      const patch=.72+.18*sin(.61*d+o)+.11*sin(d*.26+side)
      const height=R(.23,.64)*patch*cl(.49+(o-2)*.52,.53,1.18)
      const c=C(pick([0x727738,0x676737,0x576132,0x867945,0x787d37])).multiplyScalar(patch)
      a.y=h-.027
      verge(leaf,a,height,min(p-.04,R(.22,.49)),rand()*PI,c,grade)
     }
     seed=keep
     for(let k=0;k<120;k++)rand() // retain the original eight four-blade draws
    }
   }
   if(!on&&s%6===0)frame.quad(P(s,-.024,.015),P(s,.024,.015),P(s+1.18,.024,.015),P(s+1.18,-.024,.015),C(0xf2c465))
   if(s%500===0){
    let a=P(s,-2.14,-.37),h=P(s,-2.14,1.1)
    frame.rod(a,h,.086,.086,steel,4,true);frame.rod(P(s,-2.14,.88),P(s,-2.14,1.01),.091,.091,C(0xe6ba56),4)
   }
   if(rand()<.85)for(let l=0;l<6;l++){
    let d=s+rand()*(n-s),o=R(.63,1.78)*pick([1,-1])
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
    if(D.lanes[k]!==3)continue
    strip(asphalt,-width,width,0,C(0x999897))
    for(let side of [-1,1]){
     strip(frame,side*.065,side*.19,.024,C(0xf5b13e))
     strip(frame,side*(width-.5),side*(width-.37),.026,C(0xfffdec))
     if(D.lanes[k]>=4&&s%2===0)strip(frame,side*3.51,side*3.65,.025,C(0xfffdec))
    }
   }else{
    // UV runs downstream, then bank to bank. Keep the water beneath the
    // irregular gravel toe so there is no open crack at bends.
    streamBed.quad(point(s,-width,0),point(s+1,-width,0),point(s+1,width,0),point(s,width,0),C(0xffffff),s,0,s+1,7)
    if(width>=9)shore(point,s,width,stone,leaf,stem)
   }
  }
 }
 terrain.obj(grassMat);stem.obj(barkMat,true);leaf.obj(leavesMat,true,false);stone.obj(vmat);path.obj(paveMat);frame.obj(vmat,true);board.obj(boardMat,true);asphalt.obj(paveMat);streamBed.obj(channelMat,false,false)
 buildingsTile(x,z,grade)
 return scene.children.slice(start)
}
function streamLand(t,p){
 streamSpan(p)
 leafUniform.value=t;channelMat.uniforms.flowTime.value=t
 roadLife(t,p);ridgeAt.value=me.s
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
