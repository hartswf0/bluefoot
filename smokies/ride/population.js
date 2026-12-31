// Fixed-step, two-way greenway traffic. Distances are grid metres.
// A passing rider reserves a gap until the last member of a group is clear.
class Population {
 constructor(length=23893.902,seed=9914){
  this.length=length;this.time=0;this.all=[];this.runs=[];this.counts={passes:0,yields:0};
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const add=(s,dir,kind,speed)=>{const a={id:this.all.length,s,dir,kind,speed,v:speed,dist:rnd()*9,phase:rnd()*13,mode:'ride',side:0,pass:null};this.all.push(a);return a}
  this.me=add(0,1,'bike',6)
  // A family outing at the west end. All actors subsequently use the same rules.
  add(22,1,'dog',1.36);add(68,-1,'bike',5.4);add(99,-1,'chair',1.57);
  add(105,1,'stroller',1.28);add(183,-1,'dog',1.41);add(203,1,'chair',1.65);add(263,-1,'stroller',1.23)
  for(const dir of [1,-1]){
   let i=0
   for(let s=(dir===1?307:358);s<length-10;s+=83+rnd()*99){
    const kind=(dir===1?['bike','dog','chair','bike','stroller','dog','bike','stroller']:['bike','stroller','chair','dog','bike','chair','dog'])[i++%(dir===1?8:7)]
    add(s,dir,kind,kind==='bike'?4.15+3.27*rnd():kind==='chair'?1.43+.64*rnd():1.22+.26*rnd())
   }
  }
  this.order()
 }
 order(){this.all.sort((a,b)=>a.s-b.s)}
 seek(s){
  const a=this.me;a.s=Math.max(0,Math.min(this.length,s));a.pass=null;a.v=a.speed;a.side=0;a.mode='ride'
  // Move the spectator bike alone. Cancel reservations nearby to allow a safe re-entry.
  for(const b of this.all)if(b!==a){
   if(b.pass&&(Math.abs(b.s-a.s)<150||b.pass.group.includes(a))){b.pass=null;b.side=0;b.mode='ride'}
  }
  // Preserve the exact map station. Move same-lane neighbors only on explicit relocation.
  this.order()
  for(let dir of [-1,1]){
   let last=a.s
   for(let j=this.all.indexOf(a)+dir;j>=0&&j<this.all.length;j+=dir){
    const b=this.all[j];if(b.dir<0)continue
    if((b.s-last)*dir>9)break
    last=b.s=last+dir*9
   }
  }
  this.order()
 }
 tick(dt=.1){
  this.time+=dt
  const all=this.all,L=this.length;
  this.order()
  const passing=this.runs;passing.length=0
  for(let a of all){a.held=false;if(a.pass){passing.push(a);for(let b of a.pass.group)b.held=true}}
  for(let i=0;i<all.length;i++){
   const a=all[i],d=a.dir,old=a.mode
   let v=a.speed;a.mode='ride'
   if(!a.pass){
    let next=null,oncoming=null,group=[],gap=1e6,span=0,fast=0
    for(let j=i+d;j>=0&&j<all.length;j+=d){
     const b=all[j],g=(b.s-a.s)*d;if(g>170)break
     if(b.dir!==d){if(!oncoming)oncoming=b;continue}
     if(b.pass&&!b.pass.back&&b.side>.85)continue
     if(!next){next=b;gap=g}
     if(g-span<35||b===next){group.push(b);span=g;fast=Math.max(fast,b.speed,b.v)}
     else if(oncoming)break
     else span=-100
    }
    if(next&&gap<Math.max(16,a.v*2.6)){
     // Assisted chair can clear a short, slow group. Stay on the audited
     // wheel line through C.2, with a buffer for completing a merge.
     const assisted=a===this.me&&a.kind==='chair'
     let free=(assisted?gap<7.5&&fast<1.50&&(a.s<19770||a.s>20255):a.kind==='bike')&&
      !a.held&&!next.pass&&a.speed>next.v+(assisted?.07:.35)&&
      !passing.some(b=>Math.abs(a.s-b.s)<175)&&group.length<=4
     if(free){
      for(let j=i-d;j>=0&&j<all.length&&Math.abs(a.s-all[j].s)<4;j-=d)if(all[j].dir!==d)free=false;
      const cruise=assisted?2.46:Math.max(8.1,fast+2.25,a.speed+.95);
      const reach=Math.max(...group.map(b=>(b.s-a.s)*d))
      const seconds=(reach+5)/(cruise-fast)+1.4+Math.max(0,cruise-a.v)/3.5
      const clear=oncoming?(oncoming.s-a.s)*d:171
      // Reserve a landing space as well as passing distance.
      for(let j=i+d;j>=0&&j<all.length;j+=d){
       const b=all[j],g=(b.s-a.s)*d
       if(g>180)break
       if(b.dir===d&&!group.includes(b)){if(g<reach+21+seconds*Math.max(0,fast-1.2))free=false;break}
      }
      free=free&&seconds<(assisted?16:12)&&clear>seconds*(cruise+(oncoming?Math.max(oncoming.speed,oncoming.v):8))+5
      if(free){
       a.pass={group,cruise,back:false};passing.push(a);for(let b of group)b.held=true
      }
     }
     if(!free){
      v=Math.min(v,Math.max(0,next.v+(gap-6.5)*.63))
      if(v<a.speed-.12&&(a.kind==='bike'||assisted)){a.mode='yield';if(a===this.me&&old!=='yield')this.counts.yields++}
     }
    }
   }
   if(a.pass){
    let p=a.pass
    if(!p.back&&p.group.every(b=>(a.s-b.s)*d>5||Math.abs(a.s-b.s)>500))p.back=true
    const rate=dt/1.27
    a.side=Math.min(1,Math.max(0,a.side+(p.back?-rate:rate)))
    v=p.back?a.speed:p.cruise
    a.mode=p.back?'merge':'pass'
    if(!p.back&&a.side<.86){
     const b=p.group[0];v=Math.min(v,b.v+Math.max(0,((b.s-a.s)*d-3)/Math.max(.2,(.88-a.side)*1.27)))
    }
    if(p.back&&a.side===0){a.pass=null;a.mode='ride';if(a===this.me)this.counts.passes++}
   }
   a.nv=Math.max(a.v-3.4*dt,Math.min(v,a.v+2.1*dt))
   if(!a.pass||a.pass.back){
    for(let j=i+d;j>=0&&j<all.length;j+=d){
     const b=all[j],g=(b.s-a.s)*d
     if(g>21)break
     if(b.dir===d&&(!b.pass||b.pass.back||b.side<.85)){
      a.nv=Math.min(a.nv,Math.max(.5,b.v+(g-4)*1.2));break
     }
    }
   }
  }
  for(let a of all){
   a.v=a.nv;let ds=a.v*dt
   a.dist+=ds;a.s+=ds*a.dir
   if(a===this.me){a.s=Math.min(L,a.s);continue}
   if(a.s>L+160||a.s< -160){
    a.s=a.dir>0?-145:L+145;a.pass=null;a.side=0
    for(const b of all)if(b!==a&&b.dir===a.dir)a.s=a.dir>0?Math.min(a.s,b.s-14):Math.max(a.s,b.s+14)
   }
  }
 }
 offset(a){
  const u=a.side*a.side*(3-2*a.side)
  return a.dir*((a.kind==='dog'?-.60:-.86)+u*1.68)
 }
}
if(typeof module!=='undefined')module.exports=Population
