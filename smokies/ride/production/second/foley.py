"""Environmental soundtrack. Run python foley.py to create sound.wav in cwd.
Requires NumPy and SciPy. Synthetic effects only. No sample library or score.
The cut list supplies the master clock, including retimed flood events.
"""
import os
for key in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'):
    os.environ[key]='1'
from math import pi
from pathlib import Path
import json
import numpy as np
from scipy.signal import sosfilt, butter
from scipy.io.wavfile import write
from shots import shots, fps

F=48000
rng=np.random.default_rng(2003902)
rand=rng.uniform
cuts={}
end=0
for k,scene,d,a,b,mode in shots:
    cuts[k]=(end,d,a,b)
    end+=d
def at(k,offset=0):
    return cuts[k][0]+offset
def source(k,s):
    start,d,a,b=cuts[k]
    assert a<=s<=b
    return start+d*(s-a)/(b-a)

strike, failure = source(21,21),source(23,36.15)
N=round(F*end)
mix=np.zeros((N,2),'f')
def time(d):
    return np.arange(round(F*d))/F
def ease(u):
    u=np.clip(u,0,1)
    return u*u*(3-2*u)
def curve(t,points):
    return np.interp(t,*zip(*points)).astype('f')
def noise(n,lo,hi):
    band=butter(2,(lo,hi),fs=F,btype='band',output='sos')
    x=sosfilt(band,rng.standard_normal(n))
    return np.float32(x/x.std())
def wave(freq):
    return np.sin((2*pi/F)*np.cumsum(freq))
def air(t,rate):
    n=2+int(t[-1]*rate)
    return np.interp(t,np.linspace(0,t[-1],n),rand(-1,1,n)).astype('f')
def add(start,y,pan=0):
    # Equal-power positioning. Keep the sub bass coherent at the centre.
    i=round(start*F)
    n=min(len(y),N-i)
    if n<=0:return
    for c in range(2):
        line=y*np.sqrt(.5+(c-.5)*pan)
        mix[i:i+n,c]+=line[:n]
def pulse(start,d,p,g,bands,tones=(),attack=.001):
    t=time(d)
    x=sum(gain*noise(len(t),a,b) for a,b,gain in bands)
    for a,b,gain in tones:
        x+=gain*wave(a+(b-a)*t/d)
    y=g*x*np.exp(-5.9*t/d)*ease(t/attack)*ease((d-t)/.003)
    add(start,y,p)
    return y

# Continuous air across edits. Independent gusts on the tree line, common
# low end. Jobs short enough for a small working set even at 48 kHz.
def bed(points,lo,hi,rate,spread,pan=0):
    start=points[0][0]
    t=time(points[-1][0]-start)
    n=len(t)
    env=curve(t,[(s-start,g) for s,g in points])
    env*=1+.3*air(t,rate)+.085*air(t,rate*7)
    common=noise(n,lo,hi)*np.sqrt(1-spread**2)
    for side in (-1,1):
        y=common+spread*noise(n,lo,hi)*(1+.18*air(t,rate*2))
        add(start,y*env*np.sqrt(1+side*pan),side)

# Keep the perspectives across the atlas shots gently moving.
wind=[(0,.004),(at(2),.010),(at(3,5),.006),(at(4),.009),
      (at(5,6),.013),(at(7,2),.007),(at(8),.011),(at(9,5),.006),
      (at(10),.012),(at(12),.007),(at(15),.005),(at(16,2),.012),
      (at(18),.007),(at(19),.004),(at(20),0)]
bed(wind,69,286,.61,.53)
bed([(t,g*.52) for t,g in wind],300,920,.71,.88)
bed([(t,g*.11) for t,g in wind],2450,7230,1.3,.97)
for k,sec,p in [(1,1,-.7),(2,.2,.57),(3,4,-.74),(5,3,.8),(6,1,.6),
                 (7,6,-.5),(9,2,-.7),(17,2,.76),(18,.2,-.61)]:
    t=time(2.65)
    add(at(k,sec),.0026*noise(len(t),1400,7630)*(1+.43*air(t,17))*np.sin(pi*t/2.65)**2,p)

# Paired songbird calls crossing the valley. Reflections arriving at different
# times across the stereo field help the distance change as the camera moves.
def call(start,pan,g,count,quick=False):
    base=rand(2300,3090)
    for i in range(count):
        d=rand(.042,.084) if quick else rand(.105,.214)
        t=time(d)
        x=t/d
        f=base*(1+.32*np.sin(pi*x+rand(-.9,1))-.19*x+.034*np.sin(234*t))
        f+=rand(-213,270)+72*air(t,98)
        y=(wave(f)+.076*wave(2*f)+.026*noise(len(t),2000,4800))
        y*=g*rand(.61,1.04)*np.sin(pi*x)**1.5
        add(start,y,pan)
        add(start+.064,y*.189,-pan*.68)
        add(start+.172,y*.078,-pan)
        start+=d+(rand(.018,.044) if quick else rand(.05,.128))
for k,o,p,g,n in [(1,.7,-.67,.033,3),(1,2.39,.73,.013,6),
    (2,3.03,-.41,.024,3),(3,1.9,.43,.018,4),(3,7.15,-.58,.013,6),
    (4,1.82,-.79,.025,2),(5,2.4,.57,.024,3),(5,3.83,-.65,.013,7),
    (5,9.47,.65,.012,2),(6,2.57,-.63,.031,4),(7,3.17,.74,.022,5),
    (7,6.76,-.3,.019,4),(8,.31,-.52,.03,2),(9,3.56,.56,.021,3),
    (9,5.95,-.56,.017,5),(10,1.01,.82,.029,3),(11,1.71,-.75,.031,5),
    (13,1.66,-.76,.022,2),(15,1.02,.67,.017,4),(16,2.89,-.28,.032,3),
    (17,3.33,.65,.022,3),(18,1.72,-.5,.024,6),(25,2.78,.6,.011,2),
    (26,.98,-.56,.023,3),(26,2.57,.73,.013,5)]:
    call(at(k,o),p,g,n,n>=5)

# A tyre pass, engine load and Doppler. The map puts the road well below us.
for k,o,sep,v,side,g in [(1,4.8,38,24,.7,.6),(2,2.8,9,16,-.79,.65),
    (3,3.8,39,25,-.79,.76),(3,8.6,22,18,.85,.74),(4,1.4,15,15,.8,.8),
    (5,1.6,35,21,.73,.74),(5,6.47,28,24,.7,.94),(6,.66,11,23,.84,.62),
    (7,1.33,23,20,-.71,.74),(7,7.53,31,22,.68,.91),(8,2.73,9,22,.82,.86),
    (9,1.97,32,24,.75,.7),(9,6.1,24,26,-.72,.87),(10,1.17,11,18,.8,.86),
    (11,4.55,27,22,.66,.63),(13,.31,22,23,.82,.7),(15,1.74,21,19,-.48,.72),
    (17,.68,25,20,-.55,.65),(18,1,12,15,.69,.65)]:
    t=time(8)-4
    z=v*t
    r=np.hypot(z,sep)
    f=rand(71,110)*343/(343+v*z/r)
    y=.028*wave(f)+.013*wave(2*f)+.031*noise(len(t),69,216)
    y+=.049*noise(len(t),385,1370)+.021*noise(len(t),1780,5670)
    add(at(k,o-4),g*y*(5.5/r)**1.17*np.cos(pi*t/8)**2,side*sep/r)

# Water proximity. In the gorge the current follows the left bank, then
# broadens across the field. Short ripples appear between the larger sets.
for k,l,g,p in [(4,5,.014,-.42),(8,9,.013,-.28),(10,17,.016,-.32),(18,19,.009,-.45)]:
    a,b=at(k),at(l)
    points=[(a-1.65,0),(a+.26,g),(b-.41,g*.82),(b+1.41,0)]
    if k==10:
        points[2:2]=[(at(11),.01),(at(13),.014),(at(14),.022),(at(15),.018)]
    for lo,hi,amp in [(108,478,.85),(415,1460,1),(1830,5650,.32)]:
        bed([(s,v*amp) for s,v in points],lo,hi,2.3,.85,p)
    for s in rand(a,b,int(4*(b-a))):
        t=time(.34)
        add(s,g*.57*noise(len(t),rand(490,840),3050)*np.sin(pi*t/.34)**2,rand(-.82,.46))

# Rolling hum, freehub and cloth. Coasting fades away as the chair takes over.
for k in (2,4,6,8,10,18):
    a,b=at(k),at(k+1)
    t=time(b-a+.72)
    y=(.021*noise(len(t),187,914)+.008*noise(len(t),986,3460))
    add(a-.36,y*(1+.22*air(t,8))*ease(t/.66)*ease((t[-1]-t)/.66),.04)
    for tau in np.arange(.24,2.03,.0214):
        pulse(a+tau,.012,.27,.036*(1-tau/2.2)*rand(.5,1.2),[(2230,7610,.8)],[(3400,2840,.8)],.00028)
for k in [2,10]:
    for delay,g in [(0,.044),(.216,.023)]:
        t=time(1.44)
        y=sum(w*np.sin(2*pi*f*t)*np.exp(-t/e) for f,e,w in
              [(1561,.343,.82),(1567,.415,.35),(3932,.128,.19),(5593,.048,.12)])
        add(at(k,1.71+delay),y*g*ease(t/.002),-.41)
        add(at(k,1.79+delay),y*g*.17,.52)

# Match path.js and seat.js. Integrate the offset wheel line, not the nominal
# stationing, before inverting the handrim cycle and the two axle crossings.
plan=Path(__file__).resolve().parents[3]/'span'/'plan.json'
rows=np.array(json.loads(plan.read_text()))
stations,xyz=rows[:,0],rows[:,1:]
dz,dx=np.gradient(xyz[:,2]),np.gradient(xyz[:,0])
right=np.stack([dz,np.zeros_like(dx),-dx],axis=1)/np.hypot(dx,dz)[:,None]
centers=xyz-.45*right
metres=np.r_[0,np.cumsum(np.linalg.norm(np.diff(centers,axis=0),axis=1))]
clock=lambda s:source(next(k for k in (12,13,14,15) if cuts[k][2]<=s<=cuts[k][3]),s)
start,stop=cuts[12][2],cuts[15][3]
def proximity(s):
    return np.interp(s,[start,start+.54,20018,20019,20027,20031,20034,20035,stop-.82,stop],
                      [0,.34,.55,1,.98,.87,.75,.48,.25,0])
bed([(at(12)-.2,0),(at(12)+.46,.007),(at(13),.015),(at(14),.012),
     (at(15),.009),(at(16),0)],225,933,5,.49)
hands=[]
for m in np.arange(0,metres[-1],1.43):
    s=np.interp(m,metres,stations)
    if not start<=s<stop:continue
    when=clock(s)
    release=clock(min(stop,np.interp(m+1.61*.308,metres,stations)))
    d=release-when
    if d<.1: continue
    level=proximity(s)*rand(.76,1.09)
    hands.append(round(float(when),3))
    for side in (-1,1):
        t=time(d)
        pan=side*(.53 if s<20027 else .28)
        # Soft thump, close fabric brush following the arc, then a short release.
        y=pulse(when+.003*side,.174,pan,.076*level,[(110,391,.64),(1300,3050,.186)],
                [(304,211,.74),(619,574,.22),(162,134,.52)],.003)
        add(when+.027,.13*y,-pan)
        rub=noise(len(t),231,1767)+.19*noise(len(t),2350,4970)
        rub*=np.sin(pi*t/d)**1.37*(1+.53*air(t,22))*(1.32-t/d)
        add(when,level*.013*rub,pan)
        pulse(release,.16,pan,.017*level,[(581,2560,.64),(1480,5620,.48)],[(1732,1920,.32)],attack=.003)
# The rendered deck has six boards per metre. A harder double knock marks
# the 20+021 transition. Contact amplitudes are a listening perspective.
for j in range(int(start*6),int(stop*6)):
    s=j/6
    g=rand(.38,1.12)*(2.8 if s in (20016,20021) else 1)
    pitch=rand(155,232)
    for axle,loud in ((.182,1),(-.182,.62)):
        cross=s-axle
        if not start<cross<stop:continue
        pulse(clock(cross),.114,.1,.038*g*loud*proximity(cross),
              [(93,513,.73),(570,1520,.265)],[(pitch,pitch*.88,1.18),(pitch*2.94,pitch*2.8,.34)],.0017)

# Flood. Separate wave faces, rain, spray and rock rumble. Duck the main bed
# in anticipation of the impact, then again as the east seat lets go.
rise=[(at(19)-.6,0),(at(19)+.53,.19),(at(20)-.4,.28),(at(20)+.3,.64),
      (at(21)-.3,.96),(strike-.42,1),(strike-.03,.42),(strike+.66,1.12),
      (at(22)-.18,1.01),(at(22)+.46,.75),(at(23)-.37,.78),(at(23)+.35,.97),
      (failure-.59,.95),(failure-.04,.28),(failure+1.1,.91),(at(24)-.23,.65),
      (at(24)+.42,.28),(at(25)-.23,.17),(at(25)+.35,.26),(at(26),.12),(end-.3,0)]
for lo,hi,g,rate,wide in [(31,98,.041,.87,.22),(103,382,.046,1.24,.71),
    (399,1530,.030,1.76,.91),(1070,3380,.014,3.2,.87),(2300,8710,.005,4.9,.93)]:
    bed([(s,g*v) for s,v in rise],lo,hi,rate,wide)
rain=[(at(19,2),0),(at(20,.14),.007),(at(21),.012),(at(22),.009),
      (at(23),.008),(failure,.005),(at(24),0)]
bed(rain,2500,8590,1.2,.94)
for s in rand(at(20)-.43,at(24),780):
    p=rand(-.89,.89)
    f=rand(970,4970)
    g=np.interp(s,*zip(*rain))
    pulse(s,rand(.014,.062),p,rand(2,5)*g,[(1820,8070,.65)],[(f,f*rand(.42,1.67),.88)],.00047)
for s in rand(at(20),at(24)-1,172):
    t=time(rand(.19,.91))
    gain=np.interp(s,*zip(*rise))*rand(.008,.035)
    x=noise(len(t),rand(190,960),rand(1260,4460))
    add(s,gain*x*np.sin(pi*t/t[-1])**2,rand(-.8,.8))

# Wood against concrete, three thin branch hits, then the displacement splash.
trunk=pulse(strike,.72,-.09,.31,[(56,484,.58),(540,1423,.28)],
            [(132,49,.98),(271,206,.54),(587,505,.21)],.001)
add(strike+.086,.22*trunk,.71)
for d,p,g in [(.008,-.04,.18),(.077,.35,.15),(.19,-.4,.096),(.54,-.33,.078)]:
    pulse(strike+d,.213,p,g,[(667,5140,.84)],[(387,262,1),(973,796,.44)])
pulse(strike+.135,1.95,.28,.123,[(157,725,.82),(731,3112,.64)],attack=.091)

# Settlement lasts 1.65 s in the source event. A pre-load scrape, initial crack,
# propagating tears and splash at the end of rotation share the retimed clock.
settled=source(23,36.15+1.65)
t=time(.81)
fric=wave(188+38*air(t,34))+wave(410+22*air(t,42))*.58+noise(len(t),521,1880)
add(failure-.81,.043*fric*ease(t/.72)*ease((.81-t)/.043),-.18)
snap=pulse(failure,.44,.04,.43,[(98,811,.58),(1190,5600,.33)],[(106,61,.88)],.00059)
add(failure+.135,.24*snap,.66)
pulse(failure+.027,2.43,0,.197,[(33,131,.83)],[(79,27,.86)],.018)
for d in [.03,.073,.105,.244,.409,.47,.58,.82,.96,1.06]:
    pulse(failure+d,rand(.096,.37),rand(-.57,.62),rand(.082,.152),
          [(166,541,.55),(826,5000,.93)],[(581,416,.45)])
for f,g in [(167,.052),(419,.043),(613,.024),(1177,.013)]:
    t=time(1.62)
    y=wave(f*(1-.25*ease(t/.94)+.034*air(t,20)))
    add(failure+.056,y*g*np.sin(pi*t/1.62)*(1+.53*air(t,34)),rand(-.45,.44))
    pulse(settled,2.32,rand(-.5,.5),g,[],[(f,.982*f,1)],.016)
pulse(settled,2.04,0,.217,[(48,272,.94),(444,1840,.38)],[(94,52,.61)],.017)
pulse(settled+.091,2.39,-.27,.103,[(260,1211,.71),(1060,4810,.43)],attack=.074)

# The intact comparison shares the receding river but no impacts.
bed([(at(24),0),(at(24,.55),.009),(at(25),.005),(at(25,.67),.009),
     (at(26),.006),(end,.003)],93,417,.73,.67)
bed([(at(25)-.2,0),(at(25,.47),.004),(at(26),.002),(end,0)],446,1650,2,.93)
bed([(at(26)-.62,0),(at(26,.47),.002),(end,0)],2020,6810,.92,.88)

# Short leaf flutters ride each larger gust. The creek and the low river get
# close, irregular rising bubble chirps in the gaps between wave faces.
for k,o,p in [(1,1.5,-.7),(4,1.14,.64),(6,1.4,.7),(7,6,-.4),(8,.48,-.43),
              (9,2.64,.6),(11,1,-.3),(16,2.05,.6),(26,1.37,-.49)]:
    for delay in rand(0,1.21,28):
        pulse(at(k,o+delay),rand(.024,.101),p,rand(.002,.007),
              [(890,2180,.57),(3310,8110,.84)],attack=.002)
for k,o,p in [(4,.28,-.48),(8,1.83,-.37),(11,.32,-.56),(14,1.03,-.36),
              (19,.16,.47),(24,1.82,-.54),(25,.18,.55),(25,2.03,-.46)]:
    for delay in rand(0,1.5,21):
        f=rand(403,1695)
        pulse(at(k,o+delay),rand(.036,.135),p,rand(.006,.027),[(719,2980,.48)],
              [(f,f*1.72,1)],.002)
# Fade ends and leave headroom for AAC true peaks. Check the two event times.
mix[:F]*=ease(time(1))[:,None]
mix[-3*F:]*=ease(time(3)[::-1]/2.72)[:,None]
mix=.825*np.tanh(3.2*mix)
assert np.isfinite(mix).all()
def db(v):return round(float(20*np.log10(max(1.e-8,v))),2)
print('seconds',end,'frames',end*fps,'samples',len(mix),'contacts',hands)
for n,a,b in [('all',0,end),('map',at(1),at(2)),('chair',at(13),at(15)),
              ('strike',strike-.25,strike+.7),('snap',failure-.25,failure+.7),
              ('pass',at(25),at(26))]:
    y=mix[round(a*F):round(b*F)]
    peak=np.unravel_index(abs(y).argmax(),y.shape)
    print(n,'RMS',db(y.std()),'peak',db(abs(y[peak])),'at',round(a+peak[0]/F,4))
write('sound.wav',F,np.rint(mix*32767).astype('<i2'))
