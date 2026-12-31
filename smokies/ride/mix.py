"""The Narrow Reach. Original synthetic field sound, no voice, music or samples.
Run from the repository root with Python, NumPy, SciPy and Node.
"""
import json,subprocess
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt

# Same initial state and 100 ms simulation integration as the visual sequence.
run="""
const Population=require('./population.js'),pop=new Population();
pop.all=pop.all.filter(a=>a.s<=19000||a.s>=20400);
for(let a of pop.all.slice(0,7))a.s+=19655;
pop.order();pop.seek(19655);
let frames=[];
for(let k=0;k<=520;k++){
 frames.push([0,1,2,3,4,5].map(id=>{const a=pop.all.find(b=>b.id===id);return [a.s,a.dist,a.v]}));
 pop.tick()
}
console.log(JSON.stringify(frames));
"""
tr=np.array(json.loads(subprocess.check_output(['node','-e',run],cwd=Path(__file__).resolve().parent)))
F=48000;length=52;N=F*length;x=np.arange(N)/F;pi=np.pi
rng=np.random.default_rng(19655);mix=np.zeros((N,2),'f')
def noise(n,a,b):
 y=sosfilt(butter(2,[a,b],fs=F,btype='band',output='sos'),rng.normal(size=n))
 return (y/(np.std(y)+1e-10)).astype('f')
def ease(q):
 u=np.clip(q,0,1);return u*u*(3-2*u)
def shot(a,b,d=.32):return (ease((x-a)/d)*ease((b-x)/d)).astype('f')
def wob(f):
 z=np.linspace(0,length,int(f*length)+2);return np.interp(x,z,rng.uniform(-1,1,len(z))).astype('f')
def local(l):return np.arange(round(l*F))/F
def tone(f):return np.sin(np.cumsum(f)*(2*pi/F))
def event(start,y,p=0):
 i=round(start*F);n=min(len(y),N-i)
 if n<=0:return
 for c in range(2):
  a=y*np.sqrt(.5*(1+(2*c-1)*p))
  mix[max(0,i):i+n,c]+=a[max(-i,0):n]
def at(track,t):return float(track[min(N-1,max(0,round(t*F)))])
def sample(t,id,j):return np.interp(t,np.arange(521)/10,tr[:,id,j])
def ticks(id,col,spacing,a,b,axle=0):
 t=np.arange(521)/10;v=tr[:,id,col]+axle
 if v[-1]<v[0]:v=v[::-1];t=t[::-1]
 return [s for s in np.interp(np.arange(np.ceil(v[0]/spacing),np.floor(v[-1]/spacing)+1)*spacing,v,t) if a<=s<=b]
road=shot(-1,4.78,.54);low=shot(24.63,33.36,.9);rise=shot(45.6,56,4.65)
dog=shot(4.28,7.28,.44)+.62*np.exp(-((x-11.73)/.87)**2)
chair=shot(12.78,18.22,.44);pram=shot(32.77,39.28,.56)
ride=shot(6.68,13.25,.53)+shot(17.8,25.3,.56)+shot(38.76,46.4,.65)
speed=np.interp(x,np.arange(521)/10,tr[:,0,2]).astype('f')
close=ride+.07*low+.81*np.exp(-((x-36.01)/.45)**2)+.74*np.exp(-((x-16.12)/.41)**2)
stream=(.69-.57*road+low*(.98-.56*ease((x-25)/7))-.49*rise)
# Spatial perspectives alternate on reversed close-ups, then widen over the river.
wind=1+.16*wob(.86)+.07*wob(4)+.21*rise
for c in range(2):
 side=1-2*c
 mix[:,c]+=(.009*noise(N,115,485)+.0035*noise(N,2500,7950))*wind
 mix[:,c]+=stream*(1+side*.16*(1-2*(dog+pram)-low))*(1+.09*wob(2.6)+.044*wob(7))*(.017*noise(N,74,340)+.024*noise(N,255,1210)+.010*noise(N,970,3180)+.007*noise(N,4120,9560))
 mix[:,c]+=(.027*noise(N,46,133)+.013*noise(N,210,740)+.006*noise(N,1040,3250))*(.15+road)
# Car on the left of the opening road camera reaches the lens at 0.30 s.
for t,v,sep,g,pan in [(.30,31.85,3.53,.79,-.9),(5.92,17.8,21,.26,.66),(12.26,19,28,.31,.82),(20.55,17,25,.28,.82),(28.3,17,47,.11,-.6),(37.7,22,24,.3,-.8),(43.81,19,23,.26,.81)]:
 u=local(6)-3;z=u*v;d=np.hypot(z,sep);df=343/(343+v*z/d)
 car=.036*tone(df*75)+.014*tone(df*151)+.051*noise(len(u),72,227)+.092*noise(len(u),310,1360)+.026*noise(len(u),1580,5260)
 event(t-3,car*g*(4/d)**.86*np.cos(pi*u/6)**2,pan*sep/d)
# Soft wind across the lens, freehub ratchet and rolling rubber.
event(0,(noise(N,150,630)*.017+noise(N,860,3220)*.008)*close*(.24+.76*speed/6)*(1+.14*wob(7)),.1)
for s in ticks(0,1,.127,7,46):
 if any(a<s<b for a,b in [(7.05,8.83),(11.6,13.02),(18.2,19.88),(23.45,25.3),(37,40.4),(44.22,46)]):
  y=local(.011);event(s,.021*noise(len(y),3070,8400)*np.exp(-y/.002)*at(close,s)*rng.uniform(.44,1),.23)
for t,p,k in [(8.5,.15,.063),(8.715,.16,.038),(32.64,-.26,.033),(32.88,-.27,.031)]:
 y=local(1.42)
 bell=sum(np.sin(2*pi*f*y)*a*np.exp(-y/e) for f,a,e in [(1275,.67,.36),(1281,.32,.235),(3170,.17,.124),(5055,.08,.09)])
 event(t,k*bell*ease(y/.0017),p);event(t+.064,.077*k*bell,-p)
# Different hardness and spacing for the wheel sets at deck joints.
for id,axles,gain,view,p in [(0,[-.535,.535],.55,close,.13),(3,[-.082,.282],.48,chair,-.11),(4,[.663,1.342],.42,pram,.02)]:
 for j,ax in enumerate(axles):
  for s in ticks(id,0,1,4.3,47,ax*(-1 if id==3 else 1)):
   g=at(view,s)*gain
   if g<.02:continue
   y=local(.116)
   q=np.exp(-y/.014)*(.06*noise(len(y),110,640)+.014*noise(len(y),1200,3360))+.026*np.sin(2*pi*rng.uniform(141,192)*y)*np.exp(-y/.026)
   event(s,q*g*rng.uniform(.63,1.13)*(1 if j else .8),p)
# Each push has a soft palm contact, friction over the rim arc, then release.
for t in ticks(3,1,1.43,12.8,18.0):
 y=local(.37);k=at(chair,t)
 for j in [-1,1]:
  q=.055*noise(len(y),102,472)*np.exp(-y/.026)*ease(y/.004)
  q+=.017*noise(len(y),550,2680)*np.sin(pi*y/.37)**1.6
  event(t+.008*j,q*.63*k,j*.32)
 y=local(.12);event(t+.316,.013*k*noise(len(y),1760,6400)*np.exp(-y/.023),.17)
event(0,noise(N,310,1560)*(.009*chair+.007*pram)*(1+.12*wob(12)),0)
# Heel, sole and toe at each half-stride. Quieter, uneven pattern for paws.
for id,period,view,p in [(1,1.45,dog,-.08),(4,1.265,pram,.1)]:
 for s in ticks(id,1,period/2,4.2,39.3):
  k=at(view,s)
  if k<.02:continue
  y=local(.175)
  q=(noise(len(y),75,434)*.094+noise(len(y),1060,3380)*.021)*np.exp(-y/.031)*ease(y/.005)
  q+=.043*np.sin(2*pi*178*y)*np.exp(-y/.046)+noise(len(y),780,2590)*.011*np.exp(-((y-.083)/.021)**2)
  event(s,k*q*rng.uniform(.59,.77),p)
for t in ticks(1,1,.926,4,12.5):
 for delta in [0,.043,.34,.384]:
  s=t+delta;y=local(.045)
  event(s,(.045*noise(len(y),315,960)+.014*noise(len(y),2450,7180))*np.exp(-y/.009)*at(dog,s),-.38)
 if rng.random()<.81:
  for j in range(2):
   y=local(.096);event(t+.063*j,.024*at(dog,t)*np.exp(-y/.024)*np.sin(2*pi*rng.uniform(3670,4910)*y),-.26)
# Nearby passes at the actual camera rather than at the rider's position.
for s,g,p in [(8.62,.039,-.65),(16.10,.037,-.67),(35.99,.042,.64)]:
 y=local(1.13);event(s-.565,g*(.82*noise(len(y),160,722)+.49*noise(len(y),1480,5610))*np.sin(pi*y/1.13)**3,p)
for start,pan,amp in [(4.96,.57,.024),(7.11,-.83,.016),(14.21,.63,.023),(20.16,-.58,.019),(21.3,.65,.024),(31.56,.58,.012),(37.12,-.52,.021),(42.82,.76,.026),(44.1,-.6,.016),(47.45,.21,.014)]:
 for j in range(rng.integers(2,5)):
  l=rng.uniform(.083,.17);y=local(l)
  f=rng.uniform(2390,3190)+rng.uniform(624,1550)*np.sin(pi*y/l+rng.uniform(-.6,.3))+rng.uniform(-500,50)*y/l+91*np.sin(280*y)
  event(start,(tone(f)+.067*tone(f*2))*np.sin(pi*y/l)**2*amp*rng.uniform(.52,1),pan)
  start+=l+rng.uniform(.042,.106)
mix*=shot(0,length,.49)[:,None]*ease((length-x)/2.17)[:,None]
mix=.88*np.tanh(3.24*mix)
print('peak',20*np.log10(np.max(np.abs(mix))),'rms',20*np.log10(np.std(mix)))
write('narrow.wav',F,np.round(mix*32767).astype('<i2'))
