"""Compare a visualization alternative to mapped constraints. No survey inference."""
import numpy as np,json
from pathlib import Path
base=Path(__file__).parent
d=json.load(open(base/'gap.json'));p=json.load(open(base/'parcels.json'))
f=json.load(open(base/'flood.json'));ref=f['bfe'][1]
t=np.array(d['track'])[:,::2]+[5000,5300]
def normal(t):
 v=np.gradient(t,axis=0);l=v[:,::-1]*[1,-1];return l/np.linalg.norm(l,axis=1)[:,None]
def distance(t,lines):
 a=np.concatenate([x[:-1] for x in lines]);b=np.concatenate([x[1:] for x in lines]);v=b-a
 delta=t[:,None,:]-a;u=np.clip((delta*v).sum(axis=2)/(v*v).sum(axis=1).clip(1e-10),0,1)
 return np.sqrt(((delta-u[:,:,None]*v)**2).sum(axis=2).min(axis=1))
def sm(x):
 a=np.clip(x,0,1);return a*a*(3-2*a)
s=np.arange(19606,19943);ii=s-19100
old=t[ii]
o=7.4*sm((s-19606)/59)*sm((19942-s)/63)
path=old-o[:,None]*normal(t)[ii]
elev=np.array(d['deck'])[ii];blend=sm((s-19606)/142)*sm((19942-s)/151)
h=elev+(293.65-elev)*blend
# Smooth transition through the bends of the old ground-following profile.
h=np.interp(s,[19606,19942],[elev[0],elev[-1]])*(1-blend)+293.65*blend
def crossing(pts):
 a,b=np.array(ref['line'])
 v=(pts-a)@np.array([a[1]-b[1],b[0]-a[0]])
 j=np.where(v[:-1]*v[1:]<=0)[0][0]
 return s[j]-v[j]/(v[j+1]-v[j])
sta=crossing(path)
out=dict(shift=o.round(4).tolist(),rise=h.round(4).tolist(),station=round(sta,3),oldY=round(np.interp(crossing(old),s,elev),3),newY=round(np.interp(sta,s,h),3))
for name,q in [('old',old),('new',path)]:
 for key,items in p.items():
  vals=np.vstack([distance(q+normal(q)*k,items)for k in np.arange(-1.8,1.81,.3)])
  out[name+key]=round(float(vals.min()),3)
  if key=='parcels':out[name+'near']=int(np.sum(vals.min(axis=0)<.2))
print({k:v for k,v in out.items() if type(v)!=list})
print('min/max step',np.linalg.norm(np.diff(path,axis=0),axis=1).min(),np.linalg.norm(np.diff(path,axis=0),axis=1).max(),'max grade',max(abs(np.diff(h))))
assert out['newparcels']>1 and out['newbuildings']>40 and out['newstreets']>9
(base/'variant.json').write_text(json.dumps(out))
