// North-up UTM 17N. Use the exact displaced route already loaded for 3D.
// The map replaces WebGL drawing while active, leaving the same traffic clock.
let mapDisplay
function buildOverview(){
 const map=document.createElement('canvas'),paper=new Image()
 map.id='overview';map.hidden=true;map.setAttribute('aria-label','North-up route map. Tap the proposed line to move there.')
 $('stage').after(map)
 const paint=map.getContext('2d'),trackLine=D.track.map(([x,y,z])=>[x,z,y])
 const amber='#ffcd76',cream='#fff5de',night='#071c1d',rust='#ff9471'
 let convert,axisY,profileWidth
 const pins=[[0,'Maryville'],[9670,'9+670'],[15988,'Walland'],[18058,'18+058'],[20039,'C.2'],[last,'Townsend']]
 paper.onload=()=>dirty=true
 paper.src='ride/route.jpg'
 map.onpointerdown=e=>{
  if(!convert)return
  const x=e.clientX,y=e.clientY
  let target,dist=Infinity
  if(axisY&&abs(axisY-y)<51)target=last*cl((x-innerWidth*.5)/profileWidth+.5)
  else{
   for(let i=0;i<trackLine.length;i+=2){
    const [u,v]=convert(trackLine[i]),d=(x-u)**2+(y-v)**2
    if(d<dist){target=i*2;dist=d}
   }
   if(dist>44**2){document.body.classList.toggle('clean');dirty=true;return}
   let near=12
   for(const [s] of pins){
    const [u,v]=convert(trackLine[round(s/2)])
    const d=Math.hypot(x-u,y-v)
    if(d<near){target=s;near=d}
   }
  }
  moveTo(target)
 }
 function render(){
  const w=innerWidth,h=innerHeight,px=min(2,devicePixelRatio)
  const portrait=w<h*.86,compact=h<510,clear=document.body.classList.contains('clean')
  const y0=clear?10:compact?53:83
  const y1=h-(clear?10:compact?94:181)
  const pro=y1-y0>(portrait?365:390)
  const available=y1-y0-(pro?126:0)
  const z=max(.006,min((w-49)/15600,(available-(compact?64:36))/9230))
  if(map.width!==round(w*px)||map.height!==round(h*px)){map.width=round(w*px);map.height=round(h*px)}
  const g=paint
  g.setTransform(px,0,0,px,0,0)
  const ox=w/2+z*480,oy=y0+available*.5-z*2900
  convert=([x,y])=>[ox+x*z,oy+y*z]
  g.fillStyle=night;g.fillRect(0,0,w,h)
  if(paper.naturalWidth){
   const [x,y]=convert([-14000,-5000])
   g.drawImage(paper,x,y,28000*z,16000*z)
   const fade=g.createLinearGradient(0,y,0,y+16000*z)
   for(const [t,c] of [[0,night],[.19,'#071c1d33'],[.81,'#071c1d44'],[1,night]])fade.addColorStop(t,c)
   g.fillStyle=fade;g.fillRect(x,y,28000*z,16000*z)
   const across=g.createLinearGradient(x,0,x+28000*z,0)
   for(const [t,c] of [[0,night],[.13,'#071c1d00'],[.87,'#071c1d00'],[1,night]])across.addColorStop(t,c)
   g.fillStyle=across;g.fillRect(x,y,28000*z,16000*z)
  }
  function stroke(c,t){g.lineJoin='round';g.lineWidth=t;g.strokeStyle=c;g.stroke()}
  function textAt(msg,x,y,c,a='left',font='12px monospace'){
   g.textAlign=a;g.font=font;g.strokeStyle=night;g.lineWidth=3;g.strokeText(msg,x,y)
   g.fillStyle=c;g.fillText(msg,x,y)
  }
  function dot(x,y,c,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill();stroke(night,2)}
  let path=new Path2D
  g.beginPath()
  for(let i=0;i<trackLine.length;i+=6){
   const [x,y]=convert(trackLine[i]);g.lineTo(x,y)
   if(i*2<=me.s)path.lineTo(x,y)
  }
  const p=P(me.s),[x,y]=convert([p.x,p.z])
  path.lineTo(x,y);stroke(night,6);stroke(amber,3);g.strokeStyle=cream;g.stroke(path)
  for(const [s,title] of pins){
   const [a,b]=convert(trackLine[round(s/2)])
   const color=[18058,9670].includes(s)?rust:cream
   dot(a,b,color,5)
   if(compact&&s!==0&&s!==last&&s!==20039)continue
   const right=s>=18058||s===15988
   const yText=s===9670||!s?b-12:s===15988?b-4:s===last?b+(compact?3:15):b+3
   textAt(title,a+(right?-10:3),yText,color,right?'right':'left',s===0||s===last?'17px Georgia':'bold 12px monospace')
  }
  dot(x,y,cream,8);dot(x,y,'#f28332',4)
  if(!compact)textAt('N ↑',w-24,y0+15,cream,'right')
  axisY=0
  if(pro){
   profileWidth=min(810,w-50);const x0=(w-profileWidth)/2
   const f=s=>x0+s/last*profileWidth
   axisY=y1-54
   textAt('MODEL ELEVATION',x0,axisY-47,amber)
   textAt(p.y.toFixed(1)+' m',w-x0,axisY-47,cream,'right')
   const project=e=>axisY+31-(e-266)*1.22
   g.beginPath()
   for(let i=0;i<trackLine.length;i+=8)g.lineTo(f(2*i),project(trackLine[i][2]))
   stroke('#93b1a6',1.7)
   g.beginPath();g.moveTo(f(me.s),axisY+33);g.lineTo(f(me.s),axisY-36);stroke(amber,1.4)
   dot(f(me.s),project(p.y),cream,4.8)
   if(portrait&&available>282)textAt('Tap the route or profile to jump',w/2,axisY-94,cream,'center')
  }
 }
 mapDisplay=()=>{
  map.hidden=view!=='map'&&!(view==='flight'&&!air)
  if(!map.hidden)render()
  return !map.hidden
 }
}
