// One alignment feeds the surface, camera, cross section and mobile rider.
let offsets,lines={},worlds={},patch,damage=[],soil,stone,oldHeight,roadTraffic
function grade(key,s){
 const z=D.deck[s-19100]
 if(s<=lo||s>=hi||key==='X'||key==='A')return z
 let top=schemes[key].floor,start=key==='C'?20021:20030,end=key==='C'?20057:20048
 // Linear ramps with a rounded crest. The high truss needs further approach design.
 function ramp(d,l){return d>=l?1:(d<l-8?d:l-8+((d-l+8)*(1-(d-l+8)/16)))/(l-4)}
 return s<start?mix(D.deck[lo-19100],top,ramp(s-lo,start-lo)):mix(D.deck[hi-19100],top,ramp(hi-s,hi-end))
}
function alignment(k){
 let a=[]
 for(let s=lo-4;s<=hi+4;s++){
  let i=s-19100,p=D.track[i],b=D.track[i-1],c=D.track[i+1],q=atan2(c[0]-b[0],c[2]-b[2]),o=offsets[k]?.[s-lo]||0
  a.push(V(p[0]+o*cos(q),grade(k,s),p[2]-o*sin(q)))
 }
 let len=[0]
 for(let i=1;i<=hi-lo;i++)len.push(len[i-1]+a[i+4].distanceTo(a[i+3]))
 const f=(s,o=0,h=0)=>{
  const u=cl(s-lo+4,1,a.length-2.01),i=floor(u),p=a[i].clone().lerp(a[i+1],u-i),d=a[i+2].clone().sub(a[i-1]),angle=atan2(d.x,d.z)
  return p.add(V(o*cos(angle),h,-o*sin(angle)))
 }
 f.lengths=len;return f
}
function bar(g,a,b,w,h,col){
 let d=b.clone().sub(a).normalize(),x=d.clone().cross(abs(d.y)>.999?V(0,0,1):V(0,1,0)).normalize(),y=x.clone().cross(d).normalize()
 let ends=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.clone().addScaledVector(x,i*w*.5).addScaledVector(y,j*h*.5))
 let u=ends(a),v=ends(b)
 for(let i=0;i<4;i++){let j=(i+1)%4;g.quad(u[i],u[j],v[j],v[i],col)}
 g.quad(u[0],u[3],u[2],u[1],col);g.quad(...v,col)
}
function buildWorks(k,bridge){
 let f=lines[k],group=new T.Group;scene.add(group)
 const moving=[],asphalt=C(0x676966),iron=C(k==='C'?0x9c422b:0x335552),dark=C(0x212f2f),sand=C(0xc1ad8e),ivory=C(0xffe6a5),rust=C(0xb06235),concrete=C(0xbcb6a1)
 const matTop=mat({side:T.DoubleSide,vertexColors:true,map:noiseTex(k==='B'||k==='C'?'planks':'pave')})
 const paved=bridge?mat({side:T.DoubleSide,vertexColors:true,map:noiseTex('pave')}):null
 function piece(start,end,kind,hinge,drop=0,lag=0){
  let rg=new T.Group,beam=new Batch,top=new Batch
  group.add(rg)
  const high=kind!=='pave',tr=kind==='truss',w=high?(tr?1.91:1.69):1.72,thick=high?.24:.155,wood=k==='B'||k==='C'
  for(let s=start;s<end;s++){
   let col=high?(wood?C(0xdba776):C(0xdcc7a3)):asphalt
   if(bridge&&high&&wood){
    for(let i=0;i<6;i++){
     const a=s+i/6,b=s+(i+1)/6
     const tone=.965+.086*sin(47*a)+.04*sin(81*a)
     top.quad(f(a,-w),f(b,-w),f(b,w),f(a,w),col.clone().multiplyScalar(tone),a/4,0,b/4,1)
    }
   }else top.quad(f(s,-w),f(s+1,-w),f(s+1,w),f(s,w),col,s/4,0,(s+1)/4,1)
   for(let sign of [-1,1]){
    let x=w*sign
    beam.quad(f(s,x),f(s+1,x),f(s+1,x,-thick),f(s,x,-thick),high?sand:dark)
    if(!high){
     let o=x-sign*.12
     beam.quad(f(s,o,.006),f(s+1,o,.006),f(s+1,o-sign*.04,.006),f(s,o-sign*.04,.006),ivory)
    }
   }
   if(!high&&s%4===0)beam.quad(f(s,-.036,.008),f(s+1,-.036,.008),f(s+1,.036,.008),f(s,.036,.008),C(0xf0b442))
   beam.quad(f(s,-w,-thick),f(s,w,-thick),f(s+1,w,-thick),f(s+1,-w,-thick),dark)
   if(high&&wood)for(let j=0;j<6;j++){
    let r=s+j/6
    beam.quad(f(r,-w,.006),f(r,w,.006),f(r+.011,w,.006),f(r+.011,-w,.006),C(0x724b35))
   }
  }
  for(let s of [start,end])beam.quad(f(s,-w),f(s,w),f(s,w,-thick),f(s,-w,-thick),high?sand:dark)
  if(high){
   for(let sign of [-1,1]){
    let o=sign*(w-.095)
    for(let s=start;s<end;s+=1.5){
     let t=min(s+1.5,end)
     bar(beam,f(s,o,-.25),f(s,o,1.24),.075,.075,iron)
     bar(beam,f(s,o,1.21),f(t,o,1.21),.104,.083,wood?rust:iron)
     if(bridge){
      const steel=C(0x63615b)
      // Shoe and stirrup on the inside face of each railing post.
      bar(beam,f(s-.099,o,.043),f(s+.099,o,.043),.174,.058,steel)
      bar(beam,f(s-.088,o,1.164),f(s+.088,o,1.164),.118,.032,dark)
      for(let y of [.194,1.106])beam.rod(f(s,o,y),f(s,o-sign*.057,y),.021,.021,steel,6,true)
      bar(beam,f(s,o-sign*.055,1.22),f(t,o-sign*.055,1.22),.009,.022,sand)
      if(tr&&s%6===start%6)bar(beam,f(s,o-sign*.039,.89),f(s,o-sign*.039,1.039),.054,.016,ivory)
     }
     bar(beam,f(s,o,.09),f(t,o,.09),.105,.13,iron)
     for(let j=1;j<=6;j++)beam.rod(f(s,o,.14+.14*j),f(t,o,.14+.14*j),.012,.012,concrete,4)
     for(let y of [-.53,-.235])bar(beam,f(s,o*.75,y),f(t,o*.75,y),.28,.055,dark)
     bar(beam,f(s,o*.75,-.38),f(t,o*.75,-.38),.085,.31,iron)
    }
    bar(beam,f(end,o,-.25),f(end,o,1.24),.075,.075,iron)
    if(tr){
     let x=sign*2
     for(let h of [4.25,-.23])bar(beam,f(start,x,h),f(end,x,h),.249,.285,iron)
     for(let j=0;j<12;j++){
      let s=start+j*3,t=s+3,h=j%2?4.25:-.23
      bar(beam,f(s,x,h),f(t,x,4.02-h),.16,.17,iron)
      bar(beam,f(s,x,-.23),f(s,x,4.25),.137,.14,iron)
      for(let y of [-.16,4.17]){
       bar(beam,f(s-.19,x,y),f(s+.19,x,y),.255,.37,iron)
       for(let v of [-.1,.1])beam.rod(f(s+v,x-.16*sign,y),f(s+v,x+.16*sign,y),.038,.038,dark,6,true)
      }
      if(bridge){
       let z=x-sign*.128
       // Folded edge of upper chord, darker collar and paired bolt heads.
       bar(beam,f(s,z,4.125),f(t,z,4.125),.051,.032,rust)
       bar(beam,f(s-.145,z,4.18),f(s+.145,z,4.18),.022,.296,C(0x763823))
       for(let r of [-.089,.089])for(let y of [4.106,4.261])
        beam.rod(f(s+r,z,y),f(s+r,z-sign*.026,y),.027,.027,concrete,6,true)
      }
      if(sign===1){
       bar(beam,f(s,-2,4.22),f(s,2,4.22),.17,.165,iron)
       for(let i of [-1,1])beam.rod(f(s,-2*i,4.27),f(t,2*i,4.27),.032,.032,dark,5)
      }
     }
     bar(beam,f(end,x,-.23),f(end,x,4.25),.17,.18,iron)
    }
   }
   for(let s=start;s<end;s+=3)bar(beam,f(s,-w,-.54),f(s,w,-.54),.18,.21,iron)
  }
  let origin=f(hinge||start);rg.position.copy(origin)
  for(let obj of [beam.obj(vmat,true),top.obj(!high&&paved?paved:matTop,false)]){
   obj.position.copy(origin).negate();rg.add(obj)
  }
  if(bridge)bridge.mount(rg,origin,start,end)
  if(drop){
   let toward=f(hinge===start?end:start).sub(origin).setY(0),axis=V(toward.z,0,-toward.x).normalize(),dist=toward.length()
   moving.push(q=>{
    let u=cl((q.fracture-lag)/1.45),a=u*u*(1+.12*sin(PI*u)),twist=.06*a
    rg.quaternion.setFromAxisAngle(axis,Math.asin(min(.92,drop/dist))*a)
    rg.rotateOnWorldAxis(toward.normalize(),twist)
    rg.position.copy(origin).addScaledVector(axis,.21*a);if(k==='X'&&start===20038)rg.position.y-=2.36*a
   })
  }
 }
 function pier(s,fall=false,solid=false){
  let g=new Batch,head=f(s,0,-.7)
  if(solid){
   bar(g,f(s,-1.68,-.96),f(s,1.68,-.96),.64,.69,concrete)
   bar(g,f(s,-1.65,-2.27),f(s,1.65,-2.27),.59,2.15,sand)
  }else{
   bar(g,f(s,-1.68,-.72),f(s,1.68,-.72),.42,.27,concrete)
   for(let x of [-1.13,1.13]){
    let a=f(s,x,-.8),b=a.clone();b.y=min(Y(a.x,a.z)-(fall?3.3:1.8),a.y-1)
    g.rod(b,a,.21,.21,iron,10,true)
    g.rod(a,f(s,x,-1.02),.256,.256,rust,10)
    if(a.y-b.y>3.8)bar(g,f(s,x,-1.02),f(s,-x,-3.15),.12,.1,iron)
   }
  }
  let o=g.obj(vmat,true);group.add(o)
  if(fall){
   const pivot=head.clone();pivot.y=Y(head.x,head.z)-.45
   const wrap=new T.Group();group.add(wrap);wrap.add(o);wrap.position.copy(pivot);o.position.copy(pivot).negate()
   const axis=f(s,1).sub(f(s,-1)).normalize()
   moving.push(q=>{let a=ease(q.fracture,0,1.5);wrap.quaternion.setFromAxisAngle(axis,a*1.08);wrap.position.copy(pivot);wrap.position.y-=a*1.55})
  }
 }
 if(bridge){
  bridge.assemble(piece)
  return group
 }
 if(k==='X'){
  piece(lo,20033,'pave');piece(20033,20038,'pave',20033,2.65);piece(20038,20041,'pave',20041,2.1,.27)
  piece(20041,20045,'pave',20045,2.07,.48);piece(20045,hi,'pave')
 }
 if(k==='A'){
  piece(lo,20033,'pave');piece(20033,20045,'low');piece(20045,20049,'pave',20045,2.42);piece(20049,20052,'pave',20052,1.24,.21);piece(20052,hi,'pave')
  pier(20033,false,true);pier(20045,false,true)
 }
 if(k==='B'||k==='C'){
  let start=k==='B'?19975:19957,end=20157
  piece(lo,start,'pave');piece(end,hi,'pave')
  let points=k==='B'?[19975]:[19957,19965,19973,19981,19989,19997,20005,20013,20021,20057]
  while(points.at(-1)<end)points.push(min(end,points.at(-1)+9))
  for(let i=0;i<points.length;i++){
   const s=points[i],t=points[i+1],weak=k==='B'?20038:20057
   pier(s,s===weak)
   if(t)piece(s,t,t-s>15?'truss':'steel',s===weak?t:s,s===weak||t===weak?(k==='B'?3.37:3.72):0,s===weak?.27:.08)
  }
 }
 talus(k,group,f,moving);group.visible=false
 return {group,update:q=>moving.forEach(fn=>fn(q))}
}

// Restore raw 1 m heights near BR10, blending back to the regional terrain
// outside the comparison. Only the local mesh is reshaped by the loss envelope.
function makeSite(){
 let raw=patch.get.bind(patch)
 const blend=(x,z)=>ease(min(x-145,583-x,z+12,261-z),1,25)
 ground={get(x,z){return mix(near.get(x,z),raw(x,z),blend(x,z))}}
 const box=lines.X(BR),center=box.clone()
 const dir=P(BR+6).sub(P(BR-6)).setY(0).normalize(),across=V(dir.z,0,-dir.x)
 let g=new T.BufferGeometry,buf=[],colors=[],uv=[],ix=[],rows=[],w=301
 for(let j=0;j<=190;j++)for(let i=0;i<w;i++){
  let p=center.clone().addScaledVector(dir,i-133).addScaledVector(across,j-85)
  let n=j*w+i,H=Y(p.x,p.z),c=C(0x828045).lerp(C(0x8e7252),cl((290.6-H)/1.9)).multiplyScalar(R(.71,1.23))
  buf.push(p.x,H,p.z);colors.push(c.r,c.g,c.b);uv.push(p.x/4,p.z/4)
  if(i&&j)ix.push(n-w-1,n-1,n,n-w-1,n,n-w)
  if(i>20&&i<279&&j>40&&j<117)rows.push({p,n,H,c,i})
 }
 g.setAttribute('position',new T.Float32BufferAttribute(buf,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals()
 soil=add(g,mat({map:noiseTex('soil'),vertexColors:true,side:T.DoubleSide}),false,true)
 for(let k in schemes){
  const f=lines[k],mid=schemes[k].weak,m=f(mid),length=f(mid+1).sub(f(mid-1)).setY(0).normalize(),side=V(length.z,0,-length.x)
  let edits=[]
  for(let {p,n,H,c,i} of rows){
   let along=p.clone().sub(m).dot(length),ac=p.clone().sub(m).dot(side)
   let loss=(1-ease(abs(along+.14*ac+sin(ac)*.32),k==='X'?3:1,k==='X'?8:5.5))*(1-ease(abs(ac-1),2,9))*(.91+.14*sin(n))
   let guess=cl(round(BR+i-133),lo,hi),best=1e6,s=guess
   for(let t=max(lo,guess-12);t<=min(hi,guess+12);t++){
    let v=f(t),d=(p.x-v.x)**2+(p.z-v.z)**2
    if(d<best){best=d;s=t}
   }
   let dist=sqrt(best),h=H
   const fill=k==='X'||k==='A'&&(s<20033||s>20045)||k==='B'&&(s<19975||s>=20157)||k==='C'&&(s<19957||s>=20157)
   if(dist<3.4){
    let target=f(s).y-.115
    h=mix(H,fill?target:min(target-.27,H),1-ease(dist,1.88,3.4))
   }
   if(dist<3.4||loss>0)edits.push({n,h,loss,c,H})
  }
  worlds[k].edits=edits
 }
 oldHeight=buf
}
let prevLand='',prevDepth=-1
function erosion(k,depth){
 const a=soil.geometry.attributes,xyz=a.position.array,co=a.color.array
 if(k===prevLand&&depth===prevDepth)return
 if(prevLand!==k&&prevLand){
  for(let {n,H,c} of worlds[prevLand].edits){xyz[n*3+1]=H;c.toArray(co,n*3)}
 }
 for(let {n,h,loss,c} of worlds[k].edits){
  let d=loss*min(4.3,depth),m=cl(d*1.25)
  xyz[n*3+1]=h-d
  co[n*3]=mix(c.r,.145,m);co[n*3+1]=mix(c.g,.061,m);co[n*3+2]=mix(c.b,.03,m)
 }
 a.position.needsUpdate=a.color.needsUpdate=true;soil.geometry.computeVertexNormals();prevLand=k;prevDepth=depth
}
function garden(){
 const m=P(BR),t=P(BR+4).sub(P(BR-4)).setY(0).normalize(),b=V(t.z,0,-t.x)
 for(let k of ['trees','brush','thicket','rock','cut','shore','reeds','bank']){
  D[k]=D[k].filter(([x,z])=>{
   let v=V(x-m.x,0,z-m.z),l=v.dot(t),w=v.dot(b)
   if(abs(l)>248||abs(w)>185||l< -165)return false
   if(l<69&&l> -65&&w> -18&&w<44)return false
   let i=round(BR+l)
   for(let s=max(lo,i-12);s<=min(hi,i+12);s+=3){
    let p=lines.X(s)
    if((x-p.x)**2+(z-p.z)**2<(k==='trees'||k==='thicket'?75:13))return false
   }
   return true
  })
 }
 forest()
 // Suppress the inherited procedurally scattered grass crossing shifted ramps.
 for(let {list} of forestPieces)for(let mesh of list)if(mesh.material===vmat)mesh.visible=false
 const g=new Batch
 for(let j=0;j<4100;j++){
  let s=R(lo,hi),o=rand()<.54?R(3.2,23):R(-16,-11),p=P(s,o);p.y=Y(p.x,p.z)
  if(p.y<287.22||abs(s-BR)<25&&abs(o)<10)continue
  let h=R(.11,.47),col=C(pick([0xb7924c,0xb7a547,0x759040,0x909746]))
  for(let i=0;i<4;i++){
   let r=R(0,6.28),e=V(.04*cos(r),0,.04*sin(r)),u=p.clone().add(V(R(-.16,.16),-.12,R(-.16,.16))),q=u.clone().add(V(.13*cos(r),h+.12,.13*sin(r)))
   g.quad(u,u.clone().add(e),q,q.clone().addScaledVector(e,-.1),col.clone().multiplyScalar(.29),0,0,1,1,col)
  }
 }
 g.obj(vmat)
}

// An apron of cobble around the low crossing plus erodible material near
// each failure seat. Sample the moving triangle grid at every stone root.
function talus(k,group,f,moving){
 const ico=new T.DodecahedronGeometry(1,0),g=new T.InstancedMesh(ico,new T.MeshLambertMaterial({flatShading:true}),490)
 const pieces=[],dummy=new T.Object3D()
 const p0=P(BR),t0=P(BR+6).sub(P(BR-6)).setY(0).normalize(),o0=V(t0.z,0,-t0.x)
 for(let j=0;j<490;j++){
  const apron=k==='A'&&j<225
  let s=apron?pick([20033,20045])+R(-1.55,1.55):schemes[k].weak+R(-6.6,6.6)
  let side=apron?R(-1.48,1.48):R(-2.5,5.2),p=f(s,side),r=apron?R(.08,.31):R(.04,.28)
  let v=p.clone().sub(p0),x=v.dot(t0)+133,y=v.dot(o0)+85,idx=floor(x)+301*floor(y)
  pieces.push({p,r,side,s,idx,a:x%1,b:y%1,lag:R(-.28,1.64),kick:R(.1,1.21),angle:R(0,TAU)})
  g.setColorAt(j,C(pick([0x6b5143,0x5a4a39,0x534636,0x655547,0x9b7656,0x8f8174])).multiplyScalar(R(.62,1.43)))
 }
 group.add(g);g.frustumCulled=false
 moving.push(q=>{
  let h=soil.geometry.attributes.position.array
  pieces.forEach(({p,r,side,s,idx,a,b,lag,kick,angle},i)=>{
   let u=ease(q.fracture-lag,0,1.55),d=cl(q.depth/1.65,0,1)
   let y=mix(mix(h[idx*3+1],h[(idx+1)*3+1],a),mix(h[(idx+301)*3+1],h[(idx+302)*3+1],a),b)
   dummy.position.copy(p)
   dummy.position.y=y-(abs(side)<1.89&&k!=='B'&&k!=='C'?.38*(1-d):.073)+sin(u*PI)*kick*.93
   dummy.position.addScaledVector(t0,sin(PI*u)*kick*cos(angle)*.83)
   dummy.rotation.set(angle*.4+u*3,angle+u,angle*.9-u*2)
   dummy.scale.set(r*1.25,r*.72,r);dummy.updateMatrix();g.setMatrixAt(i,dummy.matrix)
  })
  g.instanceMatrix.needsUpdate=true
 })
}
