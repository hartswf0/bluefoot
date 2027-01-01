'use strict'
const el=id=>document.getElementById(id),v=el('picture'),mode=el('mode'),join=el('join')
const chapters=[...document.querySelectorAll('nav a')]
const stops=chapters.map(a=>Number(new URL(a.href).searchParams.get('t')))
const read=t=>Math.max(0,Math.min(146.98,Number(t)||0))
let requested=read(new URL(location.href).searchParams.get('t')),lastType='',lastTake=-1
const station=n=>Math.round(n).toString().padStart(5,'0').replace(/(.{3})$/,'+$1')
const interpolate=(start,end,u)=>{
 if(!Array.isArray(start))return start+u*(end-start)
 const j=Math.min(start.length-2,Math.floor(u*10))
 return start[j]+(start[j+1]-start[j])*(u*10-j)
}
const groups={
 route:[['flight','Flyover'],['bike','Cycle'],['chair','Wheelchair'],['map','Route map']],
 span:[['seat','Wheelchair'],['above','From above'],['bike','Cycle'],['flight','Flyover']],
 storm:[['jam','Log jams'],['pass','Log passes']]
}
function update(t=v.currentTime){
 t=read(t)
 const i=takes.findLastIndex(a=>t>=a[0]),[start,d,scene,a,b,kind]=takes[i]
 const end=scene==='compare',wet=scene==='flood'||end,local=scene==='chair'||kind==='opening'||kind==='runout'
 const group=wet?'storm':local?'span':'route'
 const u=Math.min(1,(t-start)/(scene==='air'?d-1/24:d))
 const x=end?41.02:interpolate(a,b,Array.isArray(a)?t-start:u)
 if(lastType!==group){
  mode.replaceChildren(...groups[group].map(([key,title])=>new Option(title,key)))
  lastType=group
 }
 if(lastTake!==i){
  if(kind==='pass')mode.value='pass'
  if(i===25&&lastTake!==24)mode.value='jam'
  if(wet&&lastTake>=24&&i<24)mode.value='jam'
  const n=stops.findLastIndex(s=>t>=s)
  chapters.forEach((link,j)=>{if(j===n)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current')})
  el('where').textContent=wet?end?'Compare the two outcomes':kind==='pass'?'Without a jam':i===22?'Below the water':'Little River in flood':
   local?'The C.2 crossing':i===5?'A mapped building conflict':i>=16?'Into Townsend':i>=8?'Walland Gap':i>=6?'Toward Walland':i>=4?'The open valley':i===0?'Maryville to Townsend':'Maryville'
  el('sample').textContent=wet?'Choose what the log does, then open the simulation at this flood time.':local?
   'Take the chair across the span or inspect both banks from above.':
   i===0?'Play the film or pick a chapter. Pause anywhere to explore the same place in 3D.':i===5?'The orange outline marks the footprint. The alignment still needs field review.':'Choose a view to continue from this point on the proposed greenway.'
  lastTake=i
 }
 el('read').textContent=t===0?'14.84 MILES   /   CONCEPT FILM':wet?'20+039   /   '+x.toFixed(2)+' s in flood test':station(x)+'   /   '+(x*14.84065/23893.902).toFixed(2)+' mi'
 const m=mode.value
 let to
 if(wet)to='clear-span.html?flood&t='+x.toFixed(3)+(m==='pass'?'&jam=off':'')+(end?'&view=river':'')
 else if(m==='seat'||m==='above')to='clear-span.html?station='+x.toFixed(2)+'&view='+(m==='seat'?'eyes':'above')
 else to='ride.html?station='+x.toFixed(2)+({chair:'&mode=chair',bike:'&view=chase',flight:'&view=flight&speed=32',map:'&view=map'})[m]
 join.href=to+'&fromFilm='+t.toFixed(3)
 join.textContent=wet?'Open flood →':m==='map'?'Open map →':m==='flight'?'Fly from here →':m==='above'?'See crossing →':'Ride from here →'
}
join.onclick=()=>{
 v.pause();const t=v.readyState?v.currentTime:requested;update(t)
 history.replaceState(null,'','?t='+t.toFixed(3))
}
mode.onchange=()=>update(v.readyState?v.currentTime:requested)
function seek(t){
 requested=t
 if(v.readyState&&v.currentTime!==t)v.currentTime=t
 update(t)
}
chapters.forEach((link,i)=>link.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault();seek(stops[i]);v.play().catch(()=>{})
})
const cover=el('cover')
cover.hidden=requested>0;v.controls=cover.hidden
cover.onclick=()=>{v.play().catch(()=>{cover.hidden=true;v.controls=true})}
v.onplay=()=>{cover.hidden=true;v.controls=true}
v.ontimeupdate=()=>{if(v.readyState&&!v.seeking)update()}
v.onloadedmetadata=()=>{if(requested>0)seek(requested)}
v.onseeked=()=>update()
update(requested)

// Multiplexed fMP4. Apple uses native HLS. On Chromium append only the
// current and next eight-second segments. A chapter jump preempts lookahead.
const mime='video/mp4; codecs="avc1.640028, mp4a.40.2"'
let stopped=false
function fallback(){
 if(stopped)return
 stopped=true
 const resume=!v.paused
 if(v.readyState)requested=v.currentTime
 v.src='banks.mp4'
 el('quality').textContent='02:27  /  Small'
 if(resume)v.play().catch(()=>{})
}
async function fetchOK(name){
 const res=await fetch('banks/'+name)
 if(!res.ok)throw Error(name)
 return res
}
async function stream(){
 const src=new MediaSource()
 const open=new Promise(resolve=>src.onsourceopen=resolve)
 v.src=URL.createObjectURL(src)
 const [manifest,init]=await Promise.all([fetchOK('film.m3u8').then(r=>r.text()),fetchOK('init.mp4').then(r=>r.arrayBuffer()),open])
 const parts=manifest.split(/\r?\n/).filter(x=>/^frame\d+\.m4s$/.test(x))
 if(!parts.length)throw Error('No segments')
 const duration=Array.from(manifest.matchAll(/#EXTINF:([\d.]+)/g)).reduce((n,m)=>n+Number(m[1]),0)
 const buf=src.addSourceBuffer(mime)
 const append=data=>new Promise((resolve,reject)=>{
  buf.onupdateend=resolve;buf.onerror=reject;buf.appendBuffer(data)
 })
 // Remove the two-frame B-picture lead-in in this HLS encode.
 buf.timestampOffset=-.08299
 src.duration=duration
 await append(init)
 const loaded=new Set()
 let busy=false
 async function next(){
  if(stopped||busy||src.readyState==='closed')return
  busy=true
  try{
   while(!stopped){
    const i=Math.min(parts.length-1,Math.floor((v.readyState?v.currentTime:requested)/8))
    const want=[i,i+1]
    if(i>0&&v.currentTime-i*8<.14)want.unshift(i-1)
    const j=want.find(j=>j<parts.length&&!loaded.has(j))
    if(j===undefined){
     // A jump to the last chapter need not fetch skipped chapters.
     // A later append after seeking reopens an ended source buffer.
     if(loaded.has(parts.length-1)&&src.readyState==='open')src.endOfStream()
     break
    }
    await append(await (await fetchOK(parts[j])).arrayBuffer())
    loaded.add(j)
   }
  }catch(e){console.warn("MediaSource",e.message,v.error?.message);fallback()}finally{busy=false}
 }
 for(const e of ['timeupdate','seeking','waiting','play'])v.addEventListener(e,next)
 await next()
}
el('quality').textContent='02:27  /  HD'
v.onerror=()=>{console.warn("media",v.error?.message);fallback()}
if(navigator.connection?.saveData)fallback()
else if(window.MediaSource&&MediaSource.isTypeSupported(mime)&&!(navigator.vendor||'').includes('Apple'))stream().catch(fallback)
else if(v.canPlayType('application/vnd.apple.mpegurl'))v.src='banks/film.m3u8'
else fallback()
