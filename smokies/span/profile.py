#!/usr/bin/env python3
"""Extended C profile and plan envelope review. Python 3, NumPy, GDAL/OGR with GEOS, curl.
Run from any directory, passing the ride data directory containing gap.json.
Optional --county uses an unmodified county ArcGIS JSON response. Optional
--dem takes the R01 Context/3DEP_corridor_6.tif for ground checks.
"""
from pathlib import Path
import argparse,json,subprocess,hashlib,csv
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
ii=np.arange(19945,20177)-19100
n=normal(raw)[ii]
offsets=json.loads((args.ride.parent/'surge'/'study.json').read_text())
assert len(offsets['C'])==len(ii)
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
origin=geom('Point',world(raw[19945-19100]).tolist())
indices=[i for i,q in enumerate(polys)if q.Contains(origin)]
assert len(indices)==1
land=polys[indices[0]]
edge=land.Boundary()
roads=geom('MultiLineString',[context(r).tolist()for r in p['streets']])
buildings=[polygon(context(r))for r in p['buildings']]
line=geom('LineString',context(f['bfe'][2]['line']).tolist())
v=load('variant')
alt=raw.copy()
alt[ii]+=np.array(offsets['C'])[:,None]*n
idx=np.arange(19606,19943)-19100
alt[idx]-=np.array(v['shift'])[:,None]*normal(raw)[idx]
s=np.arange(19840,20226)
ii=s-19100
axis=alt[ii]; dx=np.linalg.norm(np.diff(axis,axis=0),axis=1)
def approach(start,end,g0,g1,L,R,widths):
 x=np.r_[0,np.cumsum(widths)]; total=x[-1]
 m=(end-start-.5*(L*g0+R*g1))/(total-(L+R)/2)
 # Integrate a trapezoid of tangent grades over true horizontal distance.
 return start+g0*x+(m-g0)*(x.clip(0,L)**2/(2*L)+np.maximum(x-L,0))+(g1-m)*np.maximum(x-(total-R),0)**2/(2*R)
west=approach(v['rise'][234],297.72,(v['rise'][234]-v['rise'][233])/np.linalg.norm(alt[ii[0]]-alt[ii[0]-1]),0,20,12,dx[:181])
east=approach(297.72,d['deck'][1125],0,(d['deck'][1126]-d['deck'][1125])/np.linalg.norm(alt[ii[-1]+1]-alt[ii[-1]]),10,10,dx[217:])
y=np.round(np.r_[west[:-1],np.full(37,297.72),east[1:]],6)
plan=np.c_[s,np.round(axis[:,0],6),y,np.round(axis[:,1],6)]
axis=plan[:,[1,3]]
u=normal(axis)
center=world(axis)
linework=geom('LineString',center.tolist())
assert linework.IsSimple()
assert y[0]==v['rise'][234] and y[-1]==d['deck'][1125]
assert abs(np.linalg.norm(axis[0]-alt[ii[0]]))<1e-5
assert abs(np.linalg.norm(axis[-1]-alt[ii[-1]]))<1e-5
def side(q):
    return world(axis+q*u)
def strip(r):
    return polygon(np.vstack([side(-r),side(r)[::-1]]))
def check(name,g):
    assert g.IsValid() and not g.IsEmpty()
    assert land.Contains(g)
    assert not any(h.Intersects(g) for j,h in enumerate(polys) if j!=indices[0])
    distances=[g.Distance(edge),g.Distance(roads),min(g.Distance(h) for h in buildings)]
    assert min(distances)>0
    print(name,'boundary / roads / buildings',*[round(m,4) for m in distances])
    return distances
# OGR uses inscribed arcs. Enlarge sweep slightly so every point within
# 3.20 m of the centerline and the round ends falls inside the test.
buffer=linework.Buffer(3.21,32)
assert 3.21*np.cos(np.pi/128)>3.2
check('deck',strip(2.2))
check('protection',strip(3.2))
check('extended envelope',buffer)
footprint=buffer.Union(strip(3.2))
chord=axis[217]-axis[181]
chord=chord/np.linalg.norm(chord)
for j in (181,217):
    # Check aprons along chord, at local normal and swept over six stations each way.
    along=chord
    apron=polygon(np.vstack([side(-4)[j-6:j+7],side(4)[j-6:j+7][::-1]]))
    for lateral in (u[j],chord[::-1]*[1,-1]):
        m=lateral*4
        n=lateral[::-1]*[-1,1]*6
        box=polygon(world(axis[j]+[m+n,m-n,-m-n,-m+n]))
        apron=apron.Union(box)
    check('apron '+str(s[j]),apron)
    footprint=footprint.Union(apron)
check('full',footprint)
for j in (0,181,199,217,-1):
    print(s[j], 'center to boundary',round(geom('Point',center[j].tolist()).Distance(edge),4))
hits=linework.Intersection(line)
assert hits.GetGeometryName()=='POINT'
xy=np.array(hits.GetPoint()[:2])
print('FEMA line at',xy,np.interp(xy[0],center[:,0],s))
print('length',linework.Length(),'truss length',np.linalg.norm(axis[217]-axis[181]))
print('E limits',np.min(center[:,0]),np.max(center[:,0]))
print('N limits',np.min(center[:,1]),np.max(center[:,1]))
delta=np.diff(axis,axis=0)
du=np.diff(u,axis=0)
dz=np.diff(y)
def lengths(q):
    return np.linalg.norm(delta+q*du,axis=1)
def grades(q):
    return 100*dz/lengths(q)
# Minimize squared horizontal step over all constant offsets |q| <= 2.2.
qstar=np.clip(-np.sum(delta*du,axis=1)/(du*du).sum(axis=1).clip(1e-20),-2.2,2.2)
worst=np.abs(grades(qstar[:,None]))
assert worst.max()<4.5
print('worst',worst.max(),s[worst.argmax()])
for q in (-2.2,-.45,0,2.2):
    g=grades(q)
    print('offset',q,'max up',round(g.max(),5),'max down',round(g.min(),5),'at',s[abs(g).argmax()])
print('extrema',y.min(),s[y.argmin()],np.min(y[217:]),s[y[217:].argmin()+217],y.max())
print('ties',grades(0)[:3],grades(0)[-3:])
if args.dem:
    src=gdal.Open(str(args.dem))
    gt=src.GetGeoTransform()
    assert src.GetSpatialRef().GetAuthorityCode(None)=='26917'
    assert gt==(242000.,1.,0.,3960000.,0.,-1.)
    grid=src.ReadAsArray(3000,5100,700,660)
    def dem(q):
        x,y=(world(q)-[gt[0],gt[3]])*[1,-1]-[3000.5,5100.5]
        j,h=int(x),int(y)
        a=grid[h:h+2,j:j+2]
        assert a.min()>280 and a.max()<350
        return [1-y+h,y-h] @ a @ [1-x+j,x-j]
    heights=np.array([[dem(pt+lat*normal)for lat in np.arange(-2.2,2.21,.2)]for pt,normal in zip(axis,u)])
    c=y-heights.max(axis=1)
    print('ground above deck',s[c<0].min(),s[c<0].max(),'max',round(-c.min(),4),'at',s[c.argmin()])
    for j in (0,181,217,-36,-30,-20,-1):
        print(s[j], 'surface',y[j],'terrain center,max',round(heights[j,11],4),round(heights[j].max(),4))
print('nearest station',s[np.argmin([geom('Point',q.tolist()).Distance(edge)for q in center])])
(out/'plan.json').write_text(json.dumps(plan.tolist(),separators=(',',':'))+'\n')
with (out/'profile.csv').open('w',newline='') as fp:
    writer=csv.writer(fp,lineterminator='\n')
    writer.writerow(['Study_station_m','Easting_26917_m','Northing_26917_m','Surface_NAVD88_m','Horizontal_m','Grade_center_pct','Grade_chair_minus045_pct','Grade_minus220_pct','Grade_plus220_pct','Worst_abs_grade_pct','Boundary_from_axis_m'])
    cumulative=np.r_[0,np.cumsum(lengths(0))]
    g=np.column_stack([grades(q)for q in [0,-.45,-2.2,2.2]]+[worst])
    for j,st in enumerate(s):
        writer.writerow([st,*np.round(center[j],6),y[j],round(cumulative[j],4),*(np.round(g[j],5).tolist() if j<len(g) else ['']*5),round(geom('Point',center[j].tolist()).Distance(edge),3)])

# A plan view with both details drawn from the same unsimplified footprint.
# Clip large land polygons before writing to avoid distributing property data.
svg=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 760" width="920" height="760">
<title>Alternative C at 20+039, mapped assessment envelope</title>
<rect width="920" height="760" fill="#122928"/>
<style>text{fill:#f8f1df;font-family:system-ui,sans-serif;font-size:18px}.small{font-size:16px;fill:#c4d4cb}.gold{fill:#ffda91;font-size:22px;font-weight:600}</style>
<text x="24" y="36" class="gold">C.2   /   The Long Rise</text><text x="896" y="36" text-anchor="end">19+840   →   20+225</text>
''']
def label(x,y,txt,style=''):
    svg.append(f'<text x="{x}" y="{y}" class="{style}">{txt}</text>')
for i,(color,txt) in enumerate([('#fff1cc','Deck limit'),('#e79843','Work envelope'),('#fc877c','Assessment line'),('#879a99','US 321 axis'),('#6fbbd0','River axis')]):
    a=[24,181,378,580,754][i]
    svg.append(f'<path d="M{a} 72h28" stroke="{color}" stroke-width="5"/>')
    label(a+36,78,txt,'small')
direction=center[-1]-center[0]
direction/=np.linalg.norm(direction)
basis=np.array([direction,[direction[1],-direction[0]]])
def render(idx,origin,box,scale,bar):
    x,z,w,h=box
    xy=np.array([x+w/2,z+h/2])
    def pt(q):
        return (np.array(q)-origin)@basis.T*scale+xy
    clip=polygon((np.array([[-w,-h],[w,-h],[w,h],[-w,h]])/2/scale)@basis+origin)
    svg.append(f'<clipPath id="v{idx}"><rect x="{x}" y="{z}" width="{w}" height="{h}"/></clipPath><g clip-path="url(#v{idx})"><rect x="{x}" y="{z}" width="{w}" height="{h}" fill="#192127"/>')
    def linepath(coords):
        return 'M'+' '.join(f'{a:.2f},{b:.2f}' for a,b in pt(coords))
    def draw(g,fill,stroke='none',weight=1):
        if g.IsEmpty():return
        if g.GetGeometryCount():
            for gg in g:draw(gg,fill,stroke,weight)
        else:
            svg.append(f'<path d="{linepath(g.GetPoints())}" fill="{fill}" stroke="{stroke}" stroke-width="{weight}"/>')
    draw(land.Intersection(clip),'#2b4340')
    draw(edge.Intersection(clip),'none','#fc877c',2.5)
    for k,col in [('road','#879a99'),('flow','#6fbbd0')]:
        g=geom('LineString',world(np.array(d[k])[:,::2]).tolist())
        draw(g.Intersection(clip),'none',col,3)
    draw(footprint.Intersection(clip),'#e79843')
    draw(strip(2.2).Intersection(clip),'#fff1cc')
    draw(linework.Intersection(clip),'none','#3b4b43',1.4)
    for j in [181,217,311]:
        xx,yy=pt(center[j])
        svg.append(f'<circle cx="{xx}" cy="{yy}" r="5.5" fill="#142725" stroke="#ffdb8f" stroke-width="2"/>')
    if idx==0:
        for j,lab in [(199,'Truss'),(311,'Tightest fit')]:
            xx,yy=pt(center[j])
            svg.append(f'<path d="M{xx} {yy-12}v-38" stroke="#ffda91" stroke-width="2"/>')
            label(xx-24,yy-57,lab)
        xx,yy=pt([0,1])-pt([0,0])
        svg.append(f'<path d="M59 164l{xx*14} {yy*14}" stroke="#fff" stroke-width="3"/>')
        label(30,128,'N')
    svg.append(f'<path d="M{x+16} {z+h-19}h{scale*bar}" stroke="#fff" stroke-width="3"/>')
    label(x+26+scale*bar,z+h-13,str(bar)+' m','small')
    svg.append('</g>')
render(0,(center[0]+center[-1])/2,(24,100,872,245),2.05,50)
label(24,389,'Bearing aprons','gold')
label(470,389,'20+151   /   1.60 m left','gold')
render(1,center[199],(24,410,426,202),7.35,10)
render(2,center[311],(470,410,426,202),14,5)
label(24,646,'Two 8 × 12 m apron allowances','small')
label(470,646,'6.4 m protection corridor at the bend','small')
label(24,702,'Blount County assessment mapping   /   NAD83 UTM 17N   /   December 2026','small')
label(24,733,'Concept limits only. Confirm boundaries, highway rights, utilities and staging by survey.','small')
(out/'fit.svg').write_text('\n'.join(svg)+'</svg>\n')
