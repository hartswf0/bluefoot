#!/usr/bin/python3
"""Generate the local structures layer. Run after ground.py. Requires GDAL, NumPy, SciPy and curl.
Source, changes and limitations are given in buildings.md. Download cache is disposable.
"""
import json, hashlib, sys, subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from osgeo import ogr
import numpy as np
from scipy.spatial import cKDTree

root=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/tmp/bluefoot-structures')
cache.mkdir(parents=True,exist_ok=True)
axis=json.loads((root/'ground.json').read_text())
track=np.array(axis['track'])[:,::2]
tree=cKDTree(track)
url=('https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0/query'
     '?geometry={}&geometryType=esriGeometryEnvelope&inSR=26917&spatialRel=esriSpatialRelIntersects&returnGeometry=true&outSR=26917&f=json')

def load(rect):
    bbox=','.join(map(str,rect))
    path=cache/(bbox+'.json')
    if not path.exists():
        data=subprocess.check_output(['curl','-fsSL','--max-time','45','--retry','2',url.format(bbox)])
        if 'features' not in json.loads(data):raise ValueError(data[:300])
        path.write_bytes(data)
    body=json.loads(path.read_text())
    if body['spatialReference']['wkid']!=26917:raise ValueError(bbox)
    if body.get('exceededTransferLimit'):
        a,b,c,d=rect
        if c-a>d-b:
            mid=(a+c)//2;return load((a,b,mid,d))+load((mid,b,c,d))
        mid=(b+d)//2;return load((a,b,c,mid))+load((a,mid,c,d))
    print(bbox,len(body['features']),flush=True)
    return body['features']

def box(start):
    p=track[start:start+501]*[1,-1]+[240000,3960000]
    return tuple(np.r_[np.floor(p.min(0)-265),np.ceil(p.max(0)+265)].astype(int))

with ThreadPoolExecutor(5) as ex:
    all_features=[f for results in ex.map(load,[box(i) for i in range(0,len(track),500)]) for f in results]
print('including duplicates',len(all_features))

def shape(kind,coords):
    geom=ogr.CreateGeometryFromJson(json.dumps(dict(type=kind,coordinates=coords)))
    assert geom is not None
    return geom

def edges(points):
    return shape('LineString',points.tolist())

# The local C.2 construction is offset from the original regional proposal.
# Include both, along with the earlier shifted portion of the West approach.
variant=json.loads((root/'variant.json').read_text())
shifted=track[9803:9972].copy()
dirs=track[9804:9973]-track[9802:9971]
shifted-=np.array(variant['shift'])[::2,None]*dirs[:,::-1]*[1,-1]/np.linalg.norm(dirs,axis=1)[:,None]
span=np.array(json.loads((root.parent/'span/plan.json').read_text()))[:,[1,3]]+[5000,5300]
paths=[edges(m)for m in [track,shifted,span]]
roads=[(edges(np.array(m)[:,::2]),n*1.78+.52)for m,n in zip(axis['roads'],axis['lanes'])]
saved=[]
uncertain=[]
seen=set()
skipped={'complex':0,'path':0,'road':0,'overlap':0}
locations=[]
for f in all_features:
    rings=f['geometry']['rings']
    key=json.dumps(rings)
    if key in seen:continue
    seen.add(key)
    q=((np.array(rings[0])[:,:2]-[240000,3960000])*[1,-1]).round(2)
    near,at=tree.query(q)
    if near.min()>197:continue
    feature=shape('Polygon',[q.tolist()])
    if len(rings)!=1 or not feature.IsValid() or not 9<=feature.Area()<11000 or np.ptp(q,axis=0).max()>145:
        skipped['complex']+=1;continue
    clearance=min(feature.Distance(path) for path in paths)
    if clearance<6:
        skipped['path']+=1
        # Use actual closest regional two-metre segments. The shifted
        # alternatives have no close cases in this extract.
        local=range(max(0,at.min()-40),min(len(track)-1,at.max()+41))
        nearidx=[i for i in local if feature.Distance(edges(track[i:i+2]))<clearance+1.0]
        assert nearidx
        uncertain.append([nearidx[0]*2,(nearidx[-1]+1)*2,round(clearance,2),q[:-1].tolist()])
        continue
    if any(feature.Distance(r)<w+1 for r,w in roads):
        skipped['road']+=1;continue
    # Tolerate accidental boundary contacts but never overlapping volumes.
    if any(feature.Intersects(g) and feature.Intersection(g).Area()>.5 for g in locations):
        skipped['overlap']+=1;continue
    # Ensure positive winding in the local XZ plane. Remove closing point.
    if np.sum(q[:-1,0]*q[1:,1]-q[1:,0]*q[:-1,1])<0:q=q[::-1]
    locations.append(feature)
    saved.append([clearance,int(at[near.argmin()])*2,q[:-1].tolist()])
assert len(saved)>250
print('Saved',len(saved),'omitted',skipped,'nearest',sorted(saved)[:2])
print('Per 2 km:',np.histogram([s for _,s,_ in saved],bins=np.arange(0,24001,2000))[0])
data=[q for dist,s,q in sorted(saved)]
print('Review intervals', [i[:3] for i in sorted(uncertain)])
body=json.dumps(dict(buildings=data,review=sorted(uncertain)),separators=(',',':'),allow_nan=False)+'\n'
(root/'buildings.json').write_text(body)
print('SHA256',hashlib.sha256(body.encode()).hexdigest())
