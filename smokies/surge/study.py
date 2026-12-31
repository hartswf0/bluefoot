#!/usr/bin/env python3
"""BR10 plan envelope review. Python 3, NumPy, GDAL/OGR with GEOS, curl.
Run from any directory, passing the ride data directory containing gap.json.
Optional --county uses an unmodified county ArcGIS JSON response. Optional
--dem takes the R01 Context/3DEP_corridor_6.tif for ground checks.
"""
from pathlib import Path
import argparse,json,subprocess,hashlib
import numpy as np
from osgeo import ogr,gdal
gdal.UseExceptions()
ogr.UseExceptions()
out=Path(__file__).resolve().parent
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('ride',type=Path)
cli.add_argument('--county',type=Path)
cli.add_argument('--dem',type=Path)
args=cli.parse_args()
def load(k):
    return json.loads((args.ride/(k+'.json')).read_text())
d,p,f=map(load,['gap','parcels','flood'])
raw=np.array(d['track'])[:,::2]
def normal(t):
    u=np.gradient(t,axis=0)[:,::-1]*[1,-1]
    return u/np.linalg.norm(u,axis=1)[:,None]
def smooth(z):
    z=np.clip(z,0,1)
    return z*z*(3-2*z)
s=np.arange(19945,20177)
ii=s-19100
t=raw[ii]
n=normal(raw)[ii]
a,b=20021,20057
# Intersect each perpendicular section with a single straight truss axis.
start,end=[t[q-19945]-7*n[q-19945]for q in (a,b)]
perp=(end-start)[::-1]*[1,-1]
chord=((start-t)@perp)/(n@perp)
# Lateral offset with zero ties, including gradual steering into and out of the chord.
C=np.where(s<a,smooth((s-19945)/(a-19945)),smooth((20100-s)/(20100-b)))
C*=np.where((s>=a)&(s<=b),chord,-7+(chord+7)*smooth((s-a+22)/22)*smooth((b+20-s)/20))
B=-3.5*smooth((s-19945)/53)*smooth((20100-s)/43)
offsets={k:np.round(v,6).tolist()for k,v in dict(A=s*0.,B=B,C=C).items()}
url=('https://services3.arcgis.com/NIOS5f3vobGvnGtD/arcgis/rest/services/BlountParcels/FeatureServer/0/query'
     '?geometry=-83.824,35.699,-83.81,35.708&geometryType=esriGeometryEnvelope'
     '&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=true&outSR=26917&f=json')
data=args.county.read_bytes() if args.county else subprocess.check_output(['curl','-fsSL','--retry','2',url])
features=json.loads(data)
assert features['spatialReference']['wkid']==26917 and not features.get('exceededTransferLimit')
print('County response SHA-256',hashlib.sha256(data).hexdigest())
def geom(kind,pts):
    g=ogr.CreateGeometryFromJson(json.dumps(dict(type=kind,coordinates=pts)))
    return g if g.IsValid() else g.MakeValid()
def polygon(pts):
    return geom('Polygon',[np.vstack([pts,pts[0]]).tolist()])
def world(pts):
    return [245000,3954700]+pts*[1,-1]
def context(pts):
    return [240000,3960000]+np.asarray(pts)*[1,-1]
def ring(q):
    result=None
    for coords in q['rings']:
        g=geom('Polygon',[coords])
        result=g if result is None else result.SymDifference(g)
    return result
polys=[ring(x['geometry']) for x in features['features']]
origin=geom('Point',world(t[0]).tolist())
indices=[i for i,q in enumerate(polys)if q.Contains(origin)]
assert len(indices)==1
land=polys[indices[0]]
edge=land.Boundary()
roads=geom('MultiLineString',[context(r).tolist()for r in p['streets']])
buildings=[polygon(context(r))for r in p['buildings']]
line=geom('LineString',context(f['bfe'][2]['line']).tolist())
if args.dem:
    ds=gdal.Open(str(args.dem))
    assert ds.GetSpatialRef().GetAuthorityCode(None)=='26917'
    left,dx,_,top,_,dy=ds.GetGeoTransform()
    assert (dx,dy)==(1.,-1.)
    x0,y0=3100,5200
    grid=ds.ReadAsArray(x0,y0,500,450)
    def sample(pt):
        x,y=(pt-[left,top])*[1,-1]-[x0+.5,y0+.5]
        i,j=int(x),int(y)
        arr=grid[j:j+2,i:i+2]
        assert 280<arr.min()<=arr.max()<315
        return [1-y+j,y-j]@arr@[1-x+i,x-i]
for k,width in zip('ABC',[3.44,3.6,4.4]):
    shifts=np.array(offsets[k])
    assert shifts[0]==shifts[-1]==0
    alt=raw.copy()
    alt[ii]+=shifts[:,None]*n
    center=world(alt[ii])
    # Match the forward-centered three-step normal of pathAt, also check central difference.
    dv=alt[ii+2]-alt[ii-1]
    v=dv[:,::-1]*[1,-1]/np.linalg.norm(dv,axis=1)[:,None]
    edges=[]
    for norm in [v,normal(alt)[ii]]:
        l,r=[world(alt[ii]+j*width*.5*norm)for j in (-1,1)]
        edges.append(polygon(np.vstack([l,r[::-1]])))
    footprint=edges[0].Union(edges[1])
    # Include cap envelopes at the assumed nominal bents and abutments.
    caps={'A':[20033,20045],'B':[19975],'C':[*range(19957,20022,8),20057]}[k]
    if k!='A':
        while caps[-1]<20157:
            caps.append(min(20157,caps[-1]+9))
    print(k,'caps',len(caps),caps)
    ax=normal(alt)[ii]
    for station in caps:
        j=station-19945
        # 2 m longitudinal cap box. Include both local and straight-chord orientations.
        for lateral in [ax[j],v[j]]+([perp/np.linalg.norm(perp)] if k=='C' and station in (a,b) else []):
            u=width/2*lateral
            h=lateral[::-1]*[-1,1]
            box=polygon(world(alt[station-19100]+[u+h,u-h,-u-h,-u+h]))
            footprint=footprint.Union(box)
    assert land.Contains(footprint)
    assert not any(q.Intersects(footprint)for i,q in enumerate(polys)if i!=indices[0])
    sep=footprint.Distance(edge)
    assert sep>1.5
    print(k,'offset range',shifts.min(),shifts.max(),'boundary',sep,'road center',footprint.Distance(roads),'buildings',min(h.Distance(footprint) for h in buildings))
    print('critical area',min((polygon([l[j],r[j],r[j+1],l[j+1]]).Distance(edge),s[j])for j in range(len(s)-1)))
    print('local at 20+039',geom('LineString',[l[94].tolist(),r[94].tolist()]).Distance(edge))
    hits=geom('LineString',center.tolist()).Intersection(line)
    if not hits.IsEmpty():
        pt=np.array(hits.GetPoint()[:2])
        print('BFE crossing at',pt,'station',np.interp(pt[0],center[:,0],s))
    else: print('BFE line not intersected')
    if k=='C':
        m=(s>=a)&(s<=b)
        print('truss length',np.linalg.norm(start-end),'residual',max(abs((alt[ii][m]-start)@perp))/np.linalg.norm(perp))
    if args.dem:
        z=np.array([sample(q)for q in center])
        window=(s>=a)&(s<=b)
        print('2015 DEM center over truss interval',z[window].min(),z[window].max(),'at 20+039',z[94],'low',s[z.argmin()])
(out/'study.json').write_text(json.dumps(offsets,separators=(',',':'))+'\n')
