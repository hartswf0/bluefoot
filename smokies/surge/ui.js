const buttons=q=>Array.from(document.querySelectorAll(q))
function choose(selector,data,value){
 for(let b of buttons(selector))b.setAttribute('aria-pressed',String(b.dataset[data]===String(value)))
}
const labelStation=s=>floor(round(s)/1000)+'+'+String(round(s)%1000).padStart(3,'0')
const stamp=t=>floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')
const failureText={X:'The fill washes out',A:'The east approach breaks',B:'Two bays lose support',C:'The east bearing drops'}
function setViews(){
 $('view').replaceChildren(...(riding?[['Rider','rider'],['Follow','follow'],['Above','above']]:[['Film','film'],['Bank','bank'],['Above','above']]).map(pair=>new Option(...pair)))
 $('view').value=view
}
function hud(q,s){
 const title=schemes[key].name
 let label='',caption=''
 let wet=q.level>=q.deck
 if(riding){
  label=labelStation(s)+'   /   '+title;caption=s<lo+17?'Toward Townsend':s>=hi?'End of study':s>=20026&&s<20048?'BR10 · The hollow':''
  $('metres').textContent='Surface '+lines[key](s).y.toFixed(2)+' m'
  $('loss').textContent=round(s-lo)+' / 231 grid m'
 }else{
  label=(q.cut?'Water hidden':q.time<6?'20+039   /   Little River':title)+'   ·   '+(extra?'BFE +'+extra+' m':'BFE')+'   /   Scenario'
  if(!wood)label+=' · No drift'
  if(time<6)caption=time<.1?'The High Water Line':title
  else if(time<14)caption='A flood rises at Walland Gap'
  else if(time<19)caption='Water reaches the approaches'
  else if(time<25)caption=!wood?'An open flow path':key==='C'?'The trunk drifts past':time<21?'Timber in the current':key==='B'?'Debris collects at the piles':'A snag catches the timber'
  else if(time<q.revealEnd)caption=q.broken?failureText[key]:q.cut?'The bed erodes':'At the crest'
  else if(time<45)caption=q.broken?'The crossing is severed':'The water falls'
  else caption=q.broken?failureText[key]:'No release in this scenario'
  $('metres').textContent='River '+q.level.toFixed(2)+' m NAVD88'
  $('loss').textContent=wet&&!q.cut?'Above intact deck '+(q.level-q.deck).toFixed(2)+' m':'Release index '+Math.round(100*q.depth/schemes[key].limit)+'%'
 }
 $('caption').textContent=caption;$('signal').textContent=label
 $('go').textContent=running?'Pause':time>=duration()?'Replay':riding?(time?'Resume':'Start ride'):time===0?'Play flood':'Resume'
 $('mode').textContent=riding?'Flood':'Ride'
 $('timer').textContent=stamp(time);$('endtime').textContent=stamp(duration())
 $('timeline').max=duration();$('timeline').value=time
 choose('[data-key]','key',key)
}
function controls(){
 const stage=$('stage')
 setViews()
 function play(b){
  if(b&&time>=duration())time=0
  running=b;lastClock=performance.now();dirty=true
  if(!b&&mixSound)mixSound(atTime())
 }
 function focus(){angle=tilt=0;dirty=true}
 function modeLink(){
  const url=new URL(location.href)
  if(riding)url.searchParams.set('ride','1');else url.searchParams.delete('ride')
  history.replaceState({},'',url)
 }
 function changeMode(ride){
  play(false);riding=ride;modeLink();time=0;view=ride?'rider':'film';setViews();focus();savedShadow=''
 }
 function feedback(){
  choose('[data-level]','level',extra)
  let q=sim(54)
  $('result').textContent=schemes[key].name+' · '+q.peak.toFixed(2)+' m peak. '+(q.broken?'Modeled release at '+q.breakAt.toFixed(1)+' s in the film.':'No release at this setting. The approaches still flood.')
  $('comparison').innerHTML=Object.keys(schemes).map(k=>{
   const m=historyFor(k,extra,wood)(54),h=m.peak-m.deck
   return '<tr'+(k===key?' class="selected"':'')+'><td>'+schemes[k].name+'</td><td>'+(h>0?'+':'')+h.toFixed(2)+' m</td><td>'+(m.broken?m.breakAt.toFixed(1)+' s':'–')+'</td></tr>'
  }).join('')
  $('failure').textContent=q.broken?'Watch release':'Inspect peak erosion'
 }
 for(let b of buttons('[data-key]'))b.onclick=()=>{
  key=b.dataset.key;resetModel()
  let url=new URL(location.href);url.searchParams.set('path',key);history.replaceState({},'',url)
 }
 $('go').onclick=()=>play(!running)
 $('mode').onclick=()=>{
  changeMode(!riding)
  play(true)
 }
 $('timeline').oninput=e=>{play(false);time=+e.target.value;dirty=true}
 $('view').onchange=e=>{view=e.target.value;focus()}
 $('settings').onclick=()=>{play(false);feedback();$('more').showModal();$('more').scrollTop=0}
 $('field').onclick=()=>{
  play(false)
  let a=schemes[key]
  $('design').textContent=a.name+' · '+a.description+' Surface at the FEMA section is '+a.floor.toFixed(2)+' m NAVD88, '+abs(a.floor-bfe).toFixed(2)+' m '+(a.floor>bfe?'above':'below')+' the reference before any failure.'
  $('evidence').showModal();$('evidence').scrollTop=0
 }
 for(let b of buttons('.close'))b.onclick=()=>{b.closest('dialog').close();dirty=true}
 for(let b of buttons('[data-level]'))b.onclick=()=>{extra=Number(b.dataset.level);resetModel();feedback()}
 $('wood').onchange=e=>{wood=e.target.checked;resetModel();feedback()}
 $('cut').onchange=e=>{hideWater=e.target.checked;dirty=true}
 function inspect(t,b,camera='film'){
  $('more').close()
  if(riding)changeMode(false)
  time=t;view=camera;setViews();focus();play(b)
 }
 for(let b of buttons('[data-seek]'))b.onclick=()=>{let t=+b.dataset.seek;if(t===30||t===20.5)$('cut').checked=hideWater=false;inspect(t,false,t===30?'bank':'film')}
 $('failure').onclick=()=>{
  let t=sim(54).breakAt
  inspect(isFinite(t)?t-2:35,isFinite(t))
 }
 $('run').onclick=()=>inspect(0,true)
 $('sound').onclick=()=>{
  if(!mixSound)mixSound=makeSound()
  enabled=!enabled
  $('sound').setAttribute('aria-pressed',String(enabled))
  $('waves').setAttribute('d',enabled?'M16 8Q21 12 16 16M19 5Q26 12 19 19':'M17 9l5 6m0-6-5 6')
  if(enabled&&!running)play(true)
  dirty=true
 }
 let look=null,drag=false
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);look=[e.clientX,e.clientY,angle,tilt];drag=false}
 stage.onpointermove=e=>{if(!look)return;let x=e.clientX-look[0],y=e.clientY-look[1];if(Math.hypot(x,y)>5){drag=true;angle=look[2]-x*.005;tilt=cl(look[3]+y*.005,-1,1);dirty=true}}
 stage.onpointerup=()=>{if(look&&!drag)document.body.classList.toggle('clean');look=null}
 stage.onpointercancel=()=>look=null
 stage.ondblclick=()=>{focus();document.body.classList.remove('clean')}
 document.onvisibilitychange=()=>{if(document.hidden)play(false)}
 window.addEventListener('resize',size)
 document.onkeydown=e=>{
  if(document.querySelector('dialog[open]'))return
  if(e.code==='Escape'){focus();document.body.classList.remove('clean')}
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();play(!running)}
 }
 function tick(t){
  if(running){
   time=min(duration(),time+cl((t-lastClock)/1000,0,.35))
   if(time>=duration()){play(false);document.body.classList.remove('clean')}
   dirty=true
  }
  lastClock=t
  if(dirty)draw()
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
