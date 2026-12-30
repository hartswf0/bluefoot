'use strict';
const $=id=>document.getElementById(id), {stops,route,river,road,height}=routeData;
const video=$('film'),play=$('play');
video.controls=false;play.hidden=false;
function start(){video.controls=true;play.hidden=true;video.play().catch(()=>{play.hidden=false})}
play.onclick=start;
video.onclick=()=>{if(!video.controls)start()};
video.addEventListener('ended',()=>{video.controls=false;play.hidden=false});
const svgNS='http://www.w3.org/2000/svg';
for(const [key,path] of Object.entries({axis:route,border:route,river,road}))$(key).setAttribute('d',path);
const full=23893.902,proY=n=>125-(n-260)*120/70;
const line='M'+height.map((v,i)=>(900*i/(height.length-1)).toFixed(1)+','+proY(v).toFixed(1)).join(' ');
$('ridge').setAttribute('d',line);$('land').setAttribute('d',line+' L900,130 0,130Z');
let sel=10;
const marks=stops.map((s,i)=>{
 $('stop').add(new Option(s.id+' · '+s.name,i));
 const c=document.createElementNS(svgNS,'circle');
 for(const [k,v] of Object.entries({cx:s.pt[0],cy:s.pt[1],r:10,tabindex:0,role:'button','aria-label':s.name}))c.setAttribute(k,v);
 c.onclick=()=>select(i);c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i)}};
 $('marks').append(c);return c
});
function select(i){
 sel=(i+stops.length)%stops.length;
 const s=stops[sel],frac=s.station/full,mi=frac*14.84065;
 $('stop').value=sel;
 $('stats').textContent=mi.toFixed(2)+' mi  /  '+s.elev.toFixed(1)+' m ground';
 $('ask').textContent=s.request;$('note').textContent=s.check;
 marks.forEach((c,k)=>{c.setAttribute('r',sel===k?15:9);c.classList.toggle('active',k===sel);c.setAttribute('aria-pressed',k===sel)});
 $('marks').append(marks[sel]);
 $('terrain').href='terrain.html?station='+s.station;
 $('atlas').href='atlas.html?mile='+mi.toFixed(5);
 $('ride').hidden=s.station<19320||s.station>20100;
 $('ride').href='ride.html?station='+s.station+'&view=eyes';
 $('pin').setAttribute('d','M'+(900*frac)+',0v130');
 $('pick').setAttribute('cx',900*frac);$('pick').setAttribute('cy',proY(s.elev));
 try{history.replaceState({stop:sel},'')}catch{}
}
$('prev').onclick=()=>select(sel-1);$('next').onclick=()=>select(sel+1);$('stop').onchange=e=>select(+e.target.value);
$('profile').onclick=e=>{const b=e.currentTarget.getBoundingClientRect(),st=full*(e.clientX-b.left-12)/(b.width-24);select(stops.reduce((a,s,i)=>Math.abs(st-s.station)<Math.abs(st-stops[a].station)?i:a,0))};
$('plan').onclick=e=>{if(e.target.tagName==='circle')return;const v=new DOMPoint(e.clientX,e.clientY).matrixTransform($('plan').getScreenCTM().inverse()),dist=s=>Math.hypot(s.pt[0]-v.x,s.pt[1]-v.y);select(stops.reduce((a,s,i)=>dist(s)<dist(stops[a])?i:a,0))};
select(history.state?.stop??10);
const buttons=[...document.querySelectorAll('[data-pack]')];
async function read(path){const r=await fetch(path);if(!r.ok)throw Error('Could not fetch '+path);return r}
buttons.forEach(button=>button.onclick=async()=>{
 const msg=$('progress');buttons.forEach(b=>b.disabled=true);
 try{
  const m=(await(await read('packages.json')).json())[button.dataset.pack];
  const data=new Uint8Array(m.bytes);let pos=0;
  msg.textContent='Preparing '+m.name+'…';
  for(const name of m.parts){
   const chunk=new Uint8Array(await(await read(name)).arrayBuffer());
   data.set(chunk,pos);pos+=chunk.length;
   msg.textContent=m.name+' · '+Math.round(pos*100/m.bytes)+'%';
  }
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
  if(pos!==m.bytes||hash!==m.sha256)throw Error('File check failed');
  const url=URL.createObjectURL(new Blob([data],{type:'application/zip'})),a=document.createElement('a');
  a.download=m.name;a.href=url;a.textContent='Save '+m.name+' ↓';
  msg.replaceChildren('Verified. ',a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(url);if(msg.contains(a))msg.textContent='Choose the package again to download another copy.'},240000);
 }catch(err){msg.textContent='Download interrupted. Retry on a stable connection or use the assembly instructions in Project files.';console.error(err)}
 finally{buttons.forEach(b=>b.disabled=false)}
});
