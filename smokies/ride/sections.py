"""Reconstruct each mapped flood line intersection with both 3D paths."""
import csv,json
import numpy as np
from pathlib import Path
root=Path(__file__).resolve().parent
def read(key):
    return json.loads((root/(key+'.json')).read_text())
d=read('gap')
v=read('variant')
t=np.array(d['track'])[:,::2]+[5000,5300]
n=np.gradient(t,axis=0)[:,::-1]*[1,-1]
n/=np.linalg.norm(n,axis=1)[:,None]
path=t.copy()
path[506:843]-=n[506:843]*np.array(v['shift'])[:,None]
h=np.array(d['deck'],dtype=float)
raised=h.copy()
raised[506:843]=v['rise']
with (root/'Sections.csv').open('w',newline='') as out:
    writer=csv.writer(out,lineterminator='\n')
    writer.writerow(['Study_only','FEMA_line','Grid_station_m','E_26917_m','N_26917_m','BFE_NAVD88_ft','BFE_NAVD88_m','Surface_NAVD88_m','Surface_minus_BFE_m'])
    for ref in read('flood')['bfe']:
        for name,axis,height in [('Earlier',t,h),('Alternative',path,raised)]:
            hits=0
            for a,b in zip(np.array(ref['line']),np.array(ref['line'])[1:]):
                side=(axis-a)@np.array([a[1]-b[1],b[0]-a[0]])
                for i in np.where(side[:-1]*side[1:]<=0)[0]:
                    r=-side[i]/(side[i+1]-side[i])
                    pt=axis[i]+r*(axis[i+1]-axis[i])
                    if not 0<=np.dot(pt-a,b-a)/np.dot(b-a,b-a)<=1:continue
                    z=height[i]+r*(height[i+1]-height[i])
                    hits+=1
                    writer.writerow([name,ref['id'],round(19100+i+r,3),round(pt[0]+240000,2),round(3960000-pt[1],2),ref['feet'],ref['metres'],round(z,3),round(z-ref['metres'],3)])
            assert hits==1
