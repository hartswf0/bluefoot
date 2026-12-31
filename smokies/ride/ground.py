#!/usr/bin/python3
"""Rebuild Bluefoot ride geometry with GDAL, SciPy and NumPy on Python 3.
Run ground.py [path to unpacked Full-route-R01] to write ground.json beside this file.
Metres, EPSG 26917. WebGL (X,Y,Z) = (E−240000, NAVD88, 3960000−N).
GroundTrace and public agency context are inputs. Smoothing, off-DEM backdrop,
water stage, widths and road profiles are for illustration only.
"""
from pathlib import Path
import sys,json,base64,zlib
from osgeo import gdal,osr
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
gdal.UseExceptions()
root=Path(sys.argv[1] if len(sys.argv)>1 else 'Full-route-R01')
context=root/'Context'
source,target=osr.SpatialReference(),osr.SpatialReference()
source.ImportFromEPSG(4326); target.ImportFromEPSG(26917)
source.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
convert=osr.CoordinateTransformation(source,target)
def norm(dx):
    return np.linalg.norm(dx,axis=-1)
def smooth(q,sigma):
    # Reflect differences around each endpoint, retaining the two end positions.
    n=min(len(q)-1,int(4*sigma+1))
    padded=np.r_[2*q[0]-q[n:0:-1],q,2*q[-1]-q[-2:-n-2:-1]]
    return nd.gaussian_filter1d(padded,sigma,axis=0)[n:-n]
def rows(plan,y):
    return np.c_[plan[:,0],y,plan[:,1]]
def runs(mask):
    for i,j in np.where(np.diff(np.r_[False,mask,False]))[0].reshape(-1,2):
        if j-i>=4: yield slice(i,j)
def points(line):
    a=np.asarray(convert.TransformPoints(line))[:,:2]
    return (a-[240000,3960000])*[1,-1]
def resample(a,step):
    a=a[np.r_[True,norm(np.diff(a,axis=0))>.01]]
    s=np.r_[0,norm(np.diff(a,axis=0)).cumsum()]
    d=np.linspace(0,s[-1],1+int(np.ceil(s[-1]/step)))
    return np.array([np.interp(d,s,col)for col in a.T]).T

# The field file also has irregular review stations and a repeated row.
a=np.loadtxt(root/'GroundTrace.csv',delimiter=',',skiprows=1)
a=a[np.unique(a[:,0],return_index=True)[1]]
a=a[(a[:,0]%2==0)|(a[:,0]==a[-1,0])]
assert np.all(a[:-1,0]==np.arange(0,23894,2)) and a[-1,0]==23893.902
raw=(a[:,1:3]-[240000,3960000])*[1,-1]
xz=raw.copy()
# Repair only three tiny retraced slivers in the GIS trace. Do not change stations.
for m,n in [(8442,8468),(8604,8618),(17756,17774)]:
    xz[m//2:n//2+1]=np.linspace(raw[m//2],raw[n//2],(n-m)//2+1)
xz=smooth(xz,1.9)
height=smooth(a[:,3],6.5)
track=rows(xz,height)
tree=cKDTree(xz)
ds=np.diff(xz,axis=0)
changes=np.diff(np.unwrap(np.arctan2(ds[:,0],ds[:,1])))
print("Track count, minimum step, max plan adjustment, max turn, max grade",len(xz),norm(ds).min(),norm(xz-raw).max(),np.degrees(abs(changes)).max(),abs(np.diff(height)/norm(ds)).max())
assert norm(ds).min()>1 and abs(changes).max()<.75
out={'track':track.round(3).tolist(),'roads':[],'lanes':[],'mph':[],'water':[],'widths':[],'waterNames':[]}

# Sample sparse clipped 2015 bare earth rasters. Blanks are never treated as sea level.
grids=[]
for path in sorted(context.glob("3DEP_corridor_*.tif")):
    src=gdal.Open(str(path))
    e,dx,_,n,_,dy=src.GetGeoTransform()
    assert dx==1 and dy==-1
    grid=src.ReadAsArray()
    grid[grid==src.GetRasterBand(1).GetNoDataValue()]=np.nan
    grids.append((e-240000+.5,3960000-n+.5,grid))
def ground(x,z):
    b=np.full(x.shape,np.nan,np.float32)
    for u,v,g in grids:
        ok=(x>=u)&(z>=v)&(x<u+g.shape[1]-1)&(z<v+g.shape[0]-1)
        sample=nd.map_coordinates(g,[z[ok]-v,x[ok]-u],order=1)
        b[ok]=np.where(np.isfinite(sample),sample,b[ok])
    return b
def crossingProfile(y):
    # Bridge decks are often absent from bare earth data. Span brief depressions.
    filled=np.interp(np.arange(len(y)),np.flatnonzero(np.isfinite(y)),y[np.isfinite(y)])
    return nd.gaussian_filter1d(nd.grey_closing(filled,size=11),2)
def features(name):
    for f in json.loads((context/(name+'.geojson')).read_text())['features']:
        g=f['geometry']
        for line in g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]:
            yield f['properties'],points(line)
pieces=[]
for p,line in features('TDOT_SR073'):
    attrs=(p['NBR_LANES'],p['SPD_LMT'])
    if pieces and pieces[-1][0]==attrs and norm(pieces[-1][1][-1]-line[0])<.1:
        pieces[-1]=(attrs,np.vstack([pieces[-1][1],line[1:]]))
    else: pieces.append((attrs,line))
for (lanes,limit),line in pieces:
    axis=resample(line,5)
    y=ground(*axis.T)
    ok=tree.query(axis)[0]<310
    for sl in runs(ok):
        if np.isfinite(y[sl]).sum()<4:continue
        z=crossingProfile(y[sl])
        out['roads'].append(rows(axis[sl],z).round(2).tolist())
        out['lanes'].append(lanes);out['mph'].append(limit)
        print("Road",lanes,limit,len(z),"missing",np.isnan(y[sl]).sum(),"max vertical step",np.max(abs(np.diff(z))))
for i in range(1,len(out['roads'])):
    u=out['roads'][i-1][-1]; v=out['roads'][i][0]
    if norm(np.subtract(u,v)[::2])<.1:
        u[1]=v[1]=round(.5*(u[1]+v[1]),2)
road=np.vstack(out['roads'])
prox=cKDTree(road[:,::2]).query(xz)[0]
for threshold in (4,7,12):
    print("Road axis within",threshold,"m, station count",int((prox<threshold).sum()),"runs",[(2*s.start,2*s.stop)for s in runs(prox<threshold)][:15])
for props,line in features("TIGER_LINEARWATER"):
    name=props["FULLNAME"]
    width={'Little Riv':32,'Pistol Crk':9,'Brown Crk':5,'Crooked Crk':5,'Hesse Crk':6,'Reed Crk':4}.get(name)
    if not width:continue
    axis=smooth(resample(line,5),2 if width>=16 else 1)
    dist=tree.query(axis)[0]
    for s in runs(dist<300):
        q=axis[s]
        if np.min(dist[s])>190: continue
        normal=np.gradient(q,axis=0)[:,::-1]*[1,-1]
        normal/=norm(normal)[:,None]
        y=ground(*(q[:,None,:]+normal[:,None,:]*np.linspace(-width*.44,width*.44,11)[:,None]).transpose(2,0,1))
        # Low cross-section quantile suppresses high banks where a line misses the channel.
        valid=np.isfinite(y).any(1)
        if valid.sum()<4:continue
        low=np.nanpercentile(y[valid],15,axis=1)
        z=np.interp(np.arange(len(q)),np.flatnonzero(valid),low)
        z=nd.gaussian_filter1d(nd.grey_opening(z,size=17 if width>16 else 7),3)+.12
        out['water'].append(rows(q,z).round(2).tolist())
        out['widths'].append(width);out['waterNames'].append(name)
        print("Water",name,len(z),"min dist",dist[s].min(),"missing",sum(~valid),"z range",z.min(),z.max(),"max vertical step",np.max(abs(np.diff(z))))

# Extrapolate outside the original clipped terrain for the distant horizon.
# Core ground heights stay at 2 cm quantization. Away from data fade toward
# a smoothed boundary surface and then toward a constant far beyond the route.
def dem(step):
    xmin,zmin=np.floor((raw.min(0)-520)/step).astype(int)*step
    xmax,zmax=np.ceil((raw.max(0)+520)/step).astype(int)*step
    z,x=np.mgrid[zmin:zmax:step,xmin:xmax:step]
    b=ground(x,z)
    invalid=np.isnan(b)
    distance,pix=nd.distance_transform_edt(invalid,return_indices=True)
    gap=nd.map_coordinates(distance,[(xz[:,1]-zmin)/step,(xz[:,0]-xmin)/step],order=1)*step
    print("Samples",b.shape,"fraction measured",float((~invalid).mean()),"max missing near track",gap.max())
    b=b[tuple(pix)]
    # Blend over increasingly wide spatial scales away from measured ground.
    for sigma in [2,6,14]:
        blend=np.clip(distance/sigma-.2,0,1)
        b+=blend*(nd.gaussian_filter(b,sigma)-b)
    blend=np.clip((distance*step-175)/150,0,1)
    b+=blend*blend*(3-2*blend)*(293-b)
    assert np.isfinite(b).all() and b.min()>200 and b.max()<600
    rawgrid=np.rint(b*50).astype('<i2')
    delta=rawgrid.copy()
    delta[:,1:]=np.diff(rawgrid,axis=1)
    code=base64.b64encode(zlib.compress(delta.tobytes(),9)).decode()
    decoded=np.frombuffer(zlib.decompress(base64.b64decode(code)),dtype='<i2').reshape(b.shape).cumsum(axis=1)
    assert np.array_equal(decoded,rawgrid)
    return [int(xmin),int(zmin),step,*b.shape,code]
for step in [6,7,8]:
    out['dem']=dem(step)
    data=json.dumps(out,allow_nan=False,separators=(',',':'))
    print('Bytes',len(data))
    if len(data)<2700000:break
Path(__file__).with_suffix('.json').write_text(data+'\n')
