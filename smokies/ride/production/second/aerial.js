()=>{
 window.flightTake=(i,s,u)=>{
  let y=0,p=0,d=1
  switch(i){
  case 1:air(0,0,0,1,.0001+.9999*u);return
  case 3:y=-.62+.9*u;p=.18-.27*u;d=1.24+.37*u;break
  case 5:y=.61-.36*u;p=-.15-.04*u;d=1.43-.15*u;break
  case 7:y=-.46+.57*u;p=-.06+.08*u;d=1.42+.15*u;break
  case 9:y=.24-.53*u;p=.15-.13*u;d=1.43-.4*u;break
  case 17:y=-.28+.73*u;p=.22-.37*u;d=1.28+.65*u;break
  }
  air(s,y,p,d)
 }
}
