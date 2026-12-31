// Little River, station 20+039. Original synthetic effects. No external audio.
// Live: call makeSound() from a gesture, then call update(state) on every change.
// Offline: makeSound(offlineContext), then update(state, timeInSeconds) for each frame.
function makeSound(context) {
 const ctx=context||new (window.AudioContext||window.webkitAudioContext)()
 // The generated energy is below 10 kHz. A half-rate buffer keeps setup
 // light on phones, while the device resamples into its own output clock.
 const rate=Math.min(24000,ctx.sampleRate), live=typeof ctx.resume==='function' && !ctx.startRendering
 const out=ctx.createGain(), guard=ctx.createDynamicsCompressor()
 guard.threshold.value=-11; guard.knee.value=8; guard.ratio.value=7
 guard.attack.value=.002; guard.release.value=.23
 out.gain.value=.84; out.connect(guard).connect(ctx.destination)
 if(live && ctx.state==='suspended')ctx.resume()
 let seed=2003911
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,exp,cos,PI,min,max}=Math, tau=2*PI
 const pin=x=>max(0,min(1,x))
 const library=new Map()
 function clip(key,duration,paint){
  if(library.has(key))return library.get(key)
  const b=ctx.createBuffer(2,Math.ceil(rate*duration),rate)
  for(let k=0;k<2;k++)paint(b.getChannelData(k),k)
  library.set(key,b);return b
 }
 // Dual lowpasses form a noise band. Normalization keeps different sample rates comparable.
 function band(a,low,high,amp,start=0,len=a.length/rate,decay=0){
  let l=0,h=0,r=0,sum=0,lo=1-exp(-tau*low/rate),hi=1-exp(-tau*high/rate)
  const from=Math.floor(start*rate),n=min(a.length-from,Math.floor(len*rate))
  if(n<=0)return
  let v=new Float32Array(n)
  for(let i=0;i<n;i++){
   const w=rnd()*2-1
   h+=(w-h)*hi;r+=(h-r)*hi;l+=(r-l)*lo
   const x=r-l;sum+=x*x;v[i]=x
  }
  const scale=amp/Math.sqrt(sum/n+1e-12)
  if(decay){
   for(let i=0;i<n;i++)a[from+i]+=v[i]*scale*min(1,i/16,(n-1-i)/50)*exp(-decay*i/n)
  }else{
   for(let i=0;i<n;i++)a[from+i]+=v[i]*scale*min(1,i/16,(n-1-i)/50)
  }
 }
 function ping(a,start,len,f,end,amp,decay=6,waver=0){
  let phase=0
  const j=Math.floor(start*rate),n=min(a.length-j,Math.floor(len*rate))
  for(let i=0;i<n;i++){
   const u=i/n
   phase+=tau/rate*(f+(end-f)*u+waver*sin(9*u))
   a[j+i]+=amp*sin(phase)*min(1,36*u,22*(1-u))*exp(-decay*u)
  }
 }
 const tracks={}
 function loop(name,duration,paint){
  tracks[name]={buf:clip(name,duration,paint),level:0}
 }
 loop('wind',4.73,(a,k)=>{
  band(a,41,176,.067);band(a,178,720,.019)
  for(let i=0;i<a.length;i++)a[i]*=.79+.21*sin(2*tau*i/a.length+k*.81)
 })
 loop('current',5.13,(a,k)=>{
  band(a,128,693,.043);band(a,1150,3330,.021);band(a,380,905,.02)
  for(let i=0;i<a.length;i++)a[i]*=(k?1:.7)*(.89+.11*cos(7*tau*i/a.length+.7*k))
 })
 loop('rapids',3.71,(a,k)=>{
  band(a,23,100,.06);band(a,100,505,.063);band(a,850,4950,.033)
  for(let i=0;i<40;i++)band(a,659,2400,.032,rnd()*3.58,.122,4.3)
 })
 loop('rain',3.23,(a,k)=>{
  band(a,1900,8100,.034);band(a,310,2600,.023)
  for(let i=0;i<235;i++){
   const t=rnd()*3.18
   band(a,1350,7010,.029+rnd()*.032,t,.034,6)
   if(i%6===0)ping(a,t,.032,2700+rnd()*1100,1100+rnd()*700,.048)
  }
 })
 loop('bike',2.31,(a,k)=>{
  band(a,285,1325,.016)
  for(let i=0;i<113;i++){
   const t=i*2.31/113
   if(t>1.87)break
   const amp=.019+.008*cos(i*.58)
   band(a,1550,6120,amp,t,.008,4)
   ping(a,t,.011,3180,2420,amp)
  }
 })
 loop('joints',1.77,(a,k)=>{
  for(let t of [.12,.31,.98,1.17]){
   band(a,132,802,.048,t,.099,6)
   ping(a,t,.12,235,174,.042)
  }
 })
 // A brief branch strike, secondary twigs, then displaced water.
 function strike(){
  return clip('strike',1.8,(a,k)=>{
   ping(a,0,.52,130,43,.38)
   band(a,80,940,.18,0,.35,6)
   for(let [t,p] of [[.008,-.37],[.094,.31],[.148,.56],[.402,.51]]){
    const g=(k?1+p:1-p)*.116
    band(a,712,4321,g,t,.085,6);ping(a,t,.19,420,209,g*.86)
   }
   band(a,411,3355,.08,.086,1.65,4)
  })
 }
 function rupture(option){
  const steel=option==='B'||option==='C', truss=option==='C'
  return clip('shift'+option,3.55,(a,k)=>{
   const pan=k?1:-1, w=option==='A'?.63:1
   ping(a,.005,.95,94,34,.42*w)
   band(a,35,348,.21*w,0,1.74,4)
   band(a,435,1628,.118*w,.4,2.7,5)
   for(let t of [.002,.064,.147,.24,.42,.482,.599,.684,1.02,1.21,1.48]){
    const g=.14*w*(1-.45*t)*(1+pan*.33*cos(10*t))
    band(a,620,5010,g,t,.1+rnd()*.12,5)
    band(a,102,550,g,t,.37,5)
   }
   if(steel){
    // Strained metallic scrape and dissimilar impact resonances.
    for(let f of (truss?[159,409,611,1120]:[236,572,935,1304])){
     ping(a,.06,.8,f,f*.68,.058,3.9,f*.08)
     ping(a,.51,truss?2.55:1.72,f,f*.987,.074,6)
    }
   }else{
    for(let i=0;i<45;i++)band(a,750,4060,.048*w,.27+rnd()*1.78,.088,5)
   }
   band(a,96,322,.088*w,.83,2.7,6)
  })
 }
 function birds(){
  return clip('birds',.78,(a,k)=>{
   for(let [t,f,g] of [[.01,2640,3440],[.197,3710,2580],[.34,2980,2840]]){
    ping(a,t+(k?.0006:0),.14,f,g,k?.011:.033,2.2,223)
    ping(a,t+.093,.18,f,g,k?.005:.004,3,187)
   }
  })
 }
 let active=false,previous=null,last=0
 const started=new Set()
 function play(buf,t,looped=false,gain=1,position=0){
  const node=ctx.createBufferSource(),vol=ctx.createGain()
  node.buffer=buf;node.loop=looped
  vol.gain.value=0;vol.gain.setValueAtTime(looped?0:gain,t)
  node.connect(vol).connect(out)
  const source={node,vol}
  started.add(source)
  node.onended=()=>{started.delete(source);node.disconnect();vol.disconnect()}
  node.start(t,position%buf.duration)
  return source
 }
 function stop(t){
  for(const {node,vol} of started){
   const a=vol.gain
   if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t)
   else a.cancelScheduledValues(t)
   a.setTargetAtTime(0,t,.004);node.stop(t+.025)
  }
  started.clear();active=false
 }
 function update(s,at=ctx.currentTime){
  const t=max(at,ctx.currentTime),now=max(0,s.time),dt=previous?now-previous.time:0
  const reset=previous&&(s.option!==previous.option||s.riding!==previous.riding||
    dt<-.002||dt>max(.5,2*(t-last)+.2))
  if(active&&(!s.enabled||!s.running||reset))stop(t)
  if(s.enabled&&s.running){
   const begin=!active
   if(begin){
    if(live&&ctx.state==='suspended')ctx.resume()
    for(const tr of Object.values(tracks)){
     tr.src=play(tr.buf,t,true,0,now);tr.level=0
    }
    active=true
   }
   const rain=pin(s.rain||0),f=pin(s.surge||0),jam=pin(s.jam||0)
   const steel=s.option==='B'||s.option==='C',wet=pin((s.level-s.deck+1.2)/2.4)
   const gust=.88+.17*sin(1.21*now)+.11*sin(2.69*now)
   const duck=.5*exp(-4*Math.abs(s.impact??-100))+.67*exp(-2*Math.abs(s.fracture??-100))
   const gains={
    wind:(.18+.64*rain+.19*f)*gust,
    current:.49+f*.42+.08*jam,
    rapids:f*(.58+.19*wet+.21*jam)*(.98+.08*sin(now*1.94)),
    rain:rain*(.88+.13*gust),
    bike:s.riding?1:0,
    joints:s.riding&&steel?.77:0
   }
   for(let [name,tr] of Object.entries(tracks)){
    const g=gains[name]*(1-duck)
    if(Math.abs(g-tr.level)>.002||begin){
     tr.src.vol.gain.setTargetAtTime(g,t,begin?.027:.081)
     tr.level=g
    }
   }
   if(!begin&&dt>0){
    const edge=key=>previous[key]<0&&s[key]>=0&&s[key]<.6&&previous[key]>-1
    if(edge('impact'))play(strike(),t)
    if(edge('fracture'))play(rupture(s.option),t)
    for(let mark of [1.3,6.45,14.77,19.21,27.76,42.79,51.4])
     if(previous.time<mark&&now>=mark&&rain<.24&&f<.42)play(birds(),t)
   }
  }
  previous={...s};last=t
 }
 update.dispose=()=>{stop(ctx.currentTime);if(live)ctx.close()}
 return update
}
