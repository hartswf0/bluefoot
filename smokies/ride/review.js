// The Narrow Reach. The same station values index the source and alternative.
let flood,sites,roadAt,linework,levelRef,oldCenter,footprints
const filmLength=52,hero=19757.316
const signs=[{i:107,type:'curveL',dir:1},{i:199,type:'shield',dir:-1},{i:251,type:'speed',dir:-1},{i:328,type:'speed',dir:1},{i:409,type:'shield',dir:-1},{i:497,type:'curveR',dir:1}]
async function setupGap(){
 ;[near,far,flood,sites]=await Promise.all([dem('near'),dem('far'),get('flood'),get('parcels')]);ground=near
 oldCenter=D.track.map(([x,,z],i)=>[x,D.deck[i],z])
 D.track=oldCenter.map(v=>v.slice())
 applyVariant(19100,1)
 let ix=D.track.map(([x,_,z])=>{let k=0,b=Infinity;D.road.forEach(([X,,Z],i)=>{let r=(x-X)**2+(z-Z)**2;if(r<b){b=r;k=i}});return k})
 roadAt=s=>{let j=floor(s-19100),a=ix.slice(j-10,j+11);return a.reduce((p,b)=>p+b,0)/a.length}
 terrain(far,true);terrain(near,false)
 buildCantilever()
 let start=scene.children.length;trailArt();proposed.push(...scene.children.slice(start))
 water=stream()
 // Omit vegetation in the alternative deck envelope. Retain original terrain.
 for(let k of ['trees','thicket','brush','reeds']){
  D[k]=D[k].filter(([x,z])=>{for(let i=488;i<=865;i+=2){const p=D.track[i];if((p[0]-x)**2+(p[2]-z)**2<(k==="trees"?123:56))return false}return true})
 }
 forest();traffic=addRoad(scene,D.road.map(([x,y,z])=>({x,y,z,lanes:2,mph:45})),{signs})
 const g=new Batch
 for(let ring of sites.buildings){
  let base=ring.map(([x,z])=>V(x-5000,Y(x-5000,z-5300),z-5300)),h=max(...base.map(a=>a.y))+4
  let centre=base.slice(1).reduce((s,p)=>s.add(p),V()).multiplyScalar(1/(base.length-1));centre.y=h+1.45
  for(let j=1;j<base.length;j++){
   let a=base[j-1].clone(),b=base[j].clone();a.y-=1;b.y-=1
   let u=V(a.x,h,a.z),v=V(b.x,h,b.z)
   g.quad(a,b,v,u,C(0xd1bda4));g.quad(u,v,centre,centre,C(0x6b6460))
  }
 }
 footprints=g.obj(vmat,true)
 // Draw the actual BFE line at its reported NAVD88 height. No extrapolated flood surface.
 let level=new Batch,col=C(0xffb956)
 for(let ref of flood.bfe){
  const pts=ref.line.map(([x,z])=>V(x-5000,ref.metres,z-5300))
  for(let i=1;i<pts.length;i++)level.rod(pts[i-1],pts[i],.061,.061,col,6)
  const middle=ref===flood.bfe[1],o=P(middle?hero:ref.station),lo=o.clone(),hi=o.clone()
  lo.y=middle?variant.oldY:o.y;hi.y=max(o.y,ref.metres)
  level.rod(lo,hi,.046,.046,col,5)
  for(let y=lo.y;y<hi.y;y+=.5){let l=o.clone(),r=o.clone();l.y=r.y=y;l.z-=.22;r.z+=.22;level.rod(l,r,.033,.033,col,4)}
 }
 for(let i=600;i<711;i++){
  let p=oldCenter[i],b=oldCenter[i+1]
  level.rod(V(...p),V(...b),.092,.092,C(0xde512f),6)
 }
 levelRef=level.obj(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.95}),false,false);levelRef.renderOrder=6
 $('camera').add(new Option('River','river'));$('camera').add(new Option('US 321','road'));$('camera').add(new Option('Film','film'))
 $('extra').textContent='Site';$('info').textContent='≋';$('info').setAttribute('aria-label','Flood reference')
 $('info').onclick=()=>compare('level')
 sunvec.set(.77,.59,-.34).normalize();sun.color.set(0xffdb9a);sun.intensity=2.9;ambient.color.set(0xd1e5fd);ambient.intensity=1.56
 scene.fog.color.set(0xf5dfb8);sky.material.uniforms.edge.value.set(0xffedcc)
}
function gapDraw(q,t){
 const {s,from}=q
 for(let o of proposed)o.visible=!existing
 levelRef.visible=stress
 for(let o of scene.children)if(o.userData.isTerrain){
  let b=o.geometry.boundingSphere;o.visible=!o.userData.distant&&b.center.distanceTo(from)<b.radius+240
 }
 vegetation(t,from);traffic(t+9.35,(q.mode||view)==='road'?from:null)
}
function startFilm(hold=false){
 reset(19655);film=true;speed=1;running=!hold;dirty=true;tilt=angle=0;clock=performance.now();lastShadow=null;refPoint=null
}
function seekFilm(t){
 if(!film||pop.time>t+.0001)startFilm(true)
 let pos=Math.round(t*10)
 while(Math.round(pop.time*10)<pos)pop.tick()
}
function cut(t){
 let a,b,s=me.s,fov=47,u,mode='chase',name,title=''
 if(t<4.5){
  u=t/6;mode='road';s=19422+u*83;let k=roadAt(19422)+u*42
  a=A(k,-1.76,1.46);b=A(k+12,-1.5,1.36);name='01 / US 321';title='The Narrow Reach'
 }else if(t<7){
  u=(t-4.5)/2.5;s=pop.all.find(x=>x.id===1).s
  a=P(s+3.4,.27,.78-u*.24);b=P(s+.28,-.66,.73);name='02 / On foot';fov=41
 }else if(t<13){
  u=(t-6)/7;a=P(s-6.4+1.2*u,-.09,1.65-.6*u);b=P(s+5,.08,1.22);fov=52;name='02 / Passing left'
 }else if(t<18){
  u=(t-13)/5;s=pop.all.find(x=>x.id===3).s
  a=P(s-3.5-u*.9,.23,.84+.45*u);b=P(s,.78,.84);name='03 / Wheels';fov=37
 }else if(t<25){
  u=(t-18)/7;a=P(s-4.85,.39-u*.95,.86+.47*u);b=P(s+5,.05,1.08);name='04 / River light'
 }else if(t<33){
  u=(t-25)/8;mode='river';a=P(s-24+u*16,28-u*6,-4.3+u*9.5);b=P(s+5,0,-1.48+u*.98);name='05 / Yield';fov=49
 }else if(t<39){
  u=(t-33)/6;s=pop.all.find(x=>x.id===4).s
  a=P(s+4.2,-.19,1.17+u*.24);b=P(s+.48,-.72,.85);name='06 / Upstream';fov=40
 }else if(t<46){
  u=(t-39)/7;a=P(s-3.9-u*.65,.56,1.1+u*.42);b=P(s+7.1,.7,1.31);fov=50;name='07 / After the bend'
 }else{
  u=sm((t-46)/6);mode='sky';a=P(s-12-32*u,23+u*26,2+u*43);b=P(s+12-22*u,0,.45);fov=50;name='08 / Walland Gap';if(t>49)title='Little River, Tennessee'
 }
 return {from:a,to:b,s,fov,name,title,mode}
}
let sectionIndex=1
function compare(which,index=1){
 $('panel').close()
 sectionIndex=index
 moveTo(index===1?hero:flood.bfe[index].station);existing=which==='before';stress=which==='level';view='river'
 lastShadow=refPoint=null;dirty=true
 cue(existing?'Deck removed · same modeled terrain':stress?(index===1?'Gold · FEMA 960 ft     /     Red · earlier line':'Gold · FEMA '+flood.bfe[index].feet+' ft    /    '+(flood.bfe[index].metres-P(me.s).y).toFixed(2)+' m above path'):'Raised alternative · station 19+757')
}
function drawSite(detail){
 const a=$('siteMap'),c=a.getContext('2d'),z=detail?7.7:1.05
 const [x,,y]=oldCenter[657]
 c.fillStyle='#eae6d7';c.fillRect(0,0,960,546)
 function xy(p){return [480+(p[0]-x-5000)*z,273+(p[1]-y-5300)*z]}
 function line(points,color,w,fill=false,stroke=true){
  c.beginPath();for(let p of points)c.lineTo(...xy(p))
  if(fill){c.fillStyle=color;c.fill()}
  if(stroke){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
 }
 function groundLine(arr){return arr.map(v=>[v[0]+5000,v[2]+5300])}
 for(let area of flood.zones)if(area.zone==='AE')for(let ring of area.rings)line(ring,'#b4d7ce',0,true,false)
 line(groundLine(D.flow),'#418897',z*29)
 for(let a of sites.streets)line(a,'#56605a',detail?4:2)
 line(groundLine(D.road),'#4f5557',8*z)
 line(groundLine(D.road),'#f4eac3',2)
 for(let a of sites.buildings)line(a,'#283934',3,true)
 for(let a of sites.parcels)line(a,'#733765',detail?4:2.3)
 for(let a of flood.bfe)line(a.line,'#167bae',3)
 c.setLineDash([11,6]);line(groundLine(oldCenter),'#ad4227',4);c.setLineDash([])
 line(groundLine(D.track.slice(506,843)),'#132f25',max(11,3.6*z))
 line(groundLine(D.track.slice(506,843)),'#ffcf60',max(6,3.6*z-4))
 const mid=P(hero),[xx,yy]=xy([mid.x+5000,mid.z+5300]);c.beginPath();c.arc(xx,yy,10,0,TAU);c.fillStyle='#122c28';c.fill()
 c.fillStyle='#112d29';c.font='bold 23px system-ui'
 c.fillText('N ↑',880,42);c.fillText(detail?'10 m':'50 m',26,502)
 c.fillRect(26,512,z*(detail?10:50),5)
 function label(arr,name,at,color){
  let pts=groundLine(arr).map(xy)
  for(let i=1;i<pts.length;i++){
   let [a,b]=pts[i-1],[d,e]=pts[i]
   if((a-at)*(d-at)>0||a===d)continue
   let y=b+(e-b)*(at-a)/(d-a)
   if(y<25||y>521)continue
   c.save();c.translate(at,y);c.rotate(Math.atan((e-b)/(d-a)))
   c.font='bold 27px system-ui';c.textAlign='center';c.textBaseline='middle'
   c.lineWidth=8;c.strokeStyle=color;c.lineJoin='round'
   c.strokeText(name,0,0);c.fillStyle='#fff';c.fillText(name,0,0);c.restore();break
  }
 }
 label(D.road,'US 321',detail?300:675,'#414647')
 label(D.flow,'Little River',detail?650:302,'#276270')
}
function review(){
 show(`<small>WALLAND GAP · 19+757</small><h2>Room for the river</h2>
 <p>US 321 occupies the slope above the old bench. The alternative moves up to 7.4 m toward the bank and carries the path on steel brackets. No new parking, road widening or channel piers are shown.</p>
 <button id="before">Hide deck</button><button id="after">Show deck</button><button id="level">Flood reference</button>
 <canvas id="siteMap" width="960" height="546" aria-label="Map of the earlier and alternative paths, parcels, roads, buildings and Zone AE"></canvas>
 <button id="detail">Zoom to crossing</button><p>Gold is the 336 m alternative. Rust dashes trace the earlier line. Plum lines mark assessment boundaries. Blue lines show FEMA elevations, pale green shows Zone AE and dark outlines mark buildings. Water width is illustrative.</p>
 <h3>The elevation conflict</h3>
 <p>All ${flood.screen.samples} sampled points on the 780 m study line fall within Zone AE. FEMA line ${flood.bfe[1].id} crosses both paths near 19+757.</p>
 <div class="measures"><div>Earlier deck <b>288.60 m</b></div><div>Mapped base flood elevation <b>292.61 m</b></div><div>Alternative surface <b>293.65 m</b></div></div>
 <p>Elevations use NAVD88. The earlier surface was 4.01 m below this line. The alternative surface is 1.04 m above it at this crossing. The underside, supports and approaches remain exposed. This single comparison does not establish flood clearance or predict washout.</p>
 <h3>Both approaches remain low</h3>
 <p><a href="clear-span.html">C.2 at 20+039 · Ride the longer ramps in a wheelchair ↗</a></p>
 <p><a href="20039.html">Ride three alternatives and test a flood at 20+039 ↗</a></p>
 <p>At the other two mapped crossings the approach surface is below the local base flood elevation. Select either section to see the height difference. The gold line marks a mapped elevation, not a simulated flood.</p>
 <button id="west">19+362 · 1.20 m below</button><button id="east">20+039 · 2.96 m below</button>
 <p>The Townsend crossing falls within two station metres of the smallest mapped property margin. Check this tie-in first. Raising the deck alone leaves the access problem unresolved.</p>
 <p><a href="ride/Sections.csv" download>Download the three comparisons · CSV ↓</a></p>
 <h3>Existing development</h3>
 <p>The earlier line intersects mapped parcel boundaries. At 1 m station intervals across the new deck, the closest sampled distance to boundary linework is ${variant.newparcels.toFixed(1)} m. The nearest mapped building is ${variant.newbuildings.toFixed(1)} m away and the nearest mapped road centerline is ${variant.newstreets.toFixed(1)} m away. The checks cover the deck surface, exclude construction access and do not establish ownership.</p>
 <p>The deck, 43 saddle caps and both approaches fit inside one county assessment polygon. The closest approach to its edge is 1.7 m near 20+038. <a href="https://github.com/hartswf0/bluefoot/blob/main/smokies/ride/Fit.md">Read the independent check ↗</a></p>
 <p>Verify the right-of-way, the access parcel near 19+977, utilities and slope stability before advancing the concept. A hydraulic study must account for debris, scour, flood levels and effects on the highway fill. The road, trees and building heights are reconstructed. The deck-hidden view keeps the same adapted terrain.</p>
 <p><a href="terrain.html?station=19757.26">Original terrain ↗</a> · <a href="ride.html?station=19757.26">Full ride ↗</a> · <a href="walland.html">Earlier design ↗</a></p>
 <details><summary>Evidence and attribution</summary>
 <p><a href="https://knoxblounttrail.org/wp-content/uploads/2017/05/master_plan_sec4.pdf#page=23">Master plan, pp. 37–39</a>. <a href="https://knoxblounttrail.org/wp-content/uploads/2017/05/master_plan_app_abcd.pdf#page=11">Corridor 3 estimate</a> included $13.95 million for cantilevers in 2013, across the corridor. This is not a budget for this design.</p>
 <p><a href="${flood.source}">FEMA flood zones</a> and <a href="${flood.bfeSource}">base flood elevations</a>. Panel ${flood.panels[0].panel}, effective ${flood.panels[0].effective}. <a href="https://www.arcgis.com/home/item.html?id=10c32044f30448429f04e54c1f9c1441">Blount County assessment parcels</a> and <a href="https://www.arcgis.com/home/item.html?id=48bad49a3b3e4315ae41cd6b9f729108">road centerlines</a>. <a href="https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24">USA Structures</a> by ORNL and FEMA Geospatial Response Office, cropped and reprojected under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. <a href="Sources.json">Regional proposal and 2015 terrain sources</a>.</p></details>`)
 for(let n of ['before','after','level'])$(n).onclick=()=>compare(n)
 $('west').onclick=()=>compare('level',0);$('east').onclick=()=>compare('level',2)
 let detail=false;drawSite(false);$('detail').onclick=()=>{detail=!detail;drawSite(detail);$('detail').textContent=detail?'See the reach':'Zoom to crossing'}
}
