// C.2 in the full regional ride. Both scenes use NAD83 / UTM 17N metres
// and NAVD88 elevations. X points east, +Z south. Shift the local origin
// (245000,3954700) to regional (240000,3960000), with no Y translation.
let linkedSpan,spanGroup
const spanDX=5000,spanDZ=5300
const spanData=Promise.all(['span/plan.json','surge/br10.json'].map(async url=>{
 const r=await fetch(url)
 if(!r.ok)throw Error('Missing '+url)
 return r.json()
}))
async function linkSpan(){
 const [plan,grid]=await spanData
 linkedSpan=makeTrack(plan.map(([s,x,y,z])=>[s,x+spanDX,y,z+spanDZ]))
 // The C.2 register takes precedence over the older two-metre deck.
 for(let s=west;s<=east;s+=2)D.track[s/2]=linkedSpan.at(s).toArray()
 // The regional playback grade sits about 0.8 m above the last C.2
 // section. Ease back to it in the next 45 m outside the study area.
 const tie=linkedSpan.at(east)
 for(let s=east+1;s<east+45;s+=2){
  const point=D.track[s/2],d=s-east
  point[1]=mix(tie.y+.01*d,point[1]+.19,sm((d-1)/44))
 }
 // Restore the same local 3DEP samples as the stand-alone study, blended
 // to the regional raster near the border of the finer grid.
 D.spanGrid=grid
 const local=await dem('spanGrid'),regional=ground
 ground={...regional,get(x,z){
  const u=x-spanDX,v=z-spanDZ
  const rim=min(u-local.x,local.x+(local.w-1)*local.step-u,v-local.z,local.z+(local.h-1)*local.step-v)
  const low=regional.get(x,z)
  return rim>1?mix(low,local.get(u,v),sm((rim-1)/23)):low
 }}
}
// Do not create long-ride pavement on top of C.2. Use one-metre samples
// for the ground corridor as well as the bridge and all moving travelers.
function spanSegments(){
 for(let s=west;s<=east;s++)segment(P(s).toArray(),P(s+1).toArray(),1.82,0,isDeck(s+.5))
 const a=P(east)
 put(features,key(a.x,a.z,tileSize),[0,east])
}
// Refine only the tiles touching the crossing. Boundary midpoints are
// interpolated at coarse edges so adjoining terrain cannot open a crack.
function spanTile(i,j){
 return i>=64&&i<=69&&j>=66&&j<=69
}
function spanGround(x,z){
 if((x===5120||x===5600)&&z%4)return .5*(sample(x,z-2).h+sample(x,z+2).h)
 if((z===5280||z===5600)&&x%4)return .5*(sample(x-2,z).h+sample(x+2,z).h)
 return sample(x,z).h
}
// The contact level under each stone and footing uses exactly the two
// triangles rendered by the regional ground mesh, even across tile seams.
function bed(s,o){
 const p=P(s,o),x=floor(p.x/2)*2,z=floor(p.z/2)*2,u=(p.x-x)/2,v=(p.z-z)/2
 return spanGround(x,z)*(1-max(u,v))+spanGround(x+2,z)*max(0,u-v)+
        spanGround(x,z+2)*max(0,v-u)+spanGround(x+2,z+2)*min(u,v)
}
// A dry snapshot of the same crossing. The detailed flood player provides
// time-varying displacement and local erosion for each bearing.
function sampleLoss(){return 0}
function streamSpan(p){
 const nearby=p.x>4870&&p.x<5790&&p.z>5060&&p.z<5800
 if(nearby&&!spanGroup){
  const index=scene.children.length,previous=seed
  seed=61421
  const pose=makeCrossing(linkedSpan)
  pose({ends:Array.from({length:4},()=>({eff:.5,loss:0,drop:0}))})
  spanGroup=new T.Group()
  spanGroup.name='20+039 / C.2'
  spanGroup.add(...scene.children.slice(index))
  scene.add(spanGroup)
  seed=previous
 }
 if(spanGroup)spanGroup.visible=nearby
}
