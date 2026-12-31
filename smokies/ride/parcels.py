#!/usr/bin/python3
"""Boundary linework & structures for the Walland Gap scene, 30 Dec 2026.
Run /usr/bin/python3 ride/parcels.py from the project root after ground.py.
Requires GDAL Python bindings and curl. --cache PATH uses saved raw responses.

Blount County, Tennessee, BlountParcels layer 0 (service updated 30 Dec 2026).
https://www.arcgis.com/home/item.html?id=10c32044f30448429f04e54c1f9c1441
Property assessment reference only. Location and ownership are nonconclusive.
No legal description, survey, easement, access or right of way is established.
Data may omit recent changes. Only geometry is exported. Boundaries are lines,
not fences. Clipped open lines must NOT be closed to form fictitious boundaries.

Blount County, Tennessee, BlountCenterlines layer 1, subset of road centerlines.
https://www.arcgis.com/home/item.html?id=48bad49a3b3e4315ae41cd6b9f729108
These lines include the highway and have no road widths or traffic controls.

USA Structures by Oak Ridge National Laboratory and FEMA Geospatial Response
Office, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
https://www.arcgis.com/home/item.html?id=0ec8512ad21e4bb987d7e848d14e7e24
Changes: spatial subset, reprojection, local metre offsets, rounded coordinates,
attributes removed. These footprints are mapped estimates, not a field inventory.
Height values are absent here. Any extrusions and roof shapes are illustrative.
Small, recently built or screened structures may be omitted.

Horizontal CRS EPSG:26917. X = Easting - 240000, Z = 3960000 - Northing.
Window is the track between grid stations 19300 and 20150, buffered by 200 m.
Footprints intersecting this window are kept intact, up to 211 m from axis.
Boundary and road lines clipped to the window are simplified at 8 cm tolerance.
"""
import argparse
import json
from pathlib import Path
import subprocess
from osgeo import ogr

ogr.UseExceptions()
root=Path(__file__).resolve().parent
args=argparse.ArgumentParser()
args.add_argument('--cache',type=Path)
opts=args.parse_args()
parcel='https://services3.arcgis.com/NIOS5f3vobGvnGtD/arcgis/rest/services/BlountParcels/FeatureServer/0'
street='https://services3.arcgis.com/NIOS5f3vobGvnGtD/arcgis/rest/services/BlountCenterlines/FeatureServer/1'
structure='https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0'
query=('/query?geometry=-83.824,35.699,-83.81,35.708&geometryType=esriGeometryEnvelope'
       '&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=true&outSR=26917&f=json')
def features(url,key):
    if opts.cache:
        raw=(opts.cache/key).read_bytes()
    else:
        raw=subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','60',url+query])
    d=json.loads(raw)
    if 'error' in d or d.get('exceededTransferLimit') or d['spatialReference']['wkid']!=26917:
        raise ValueError('Incomplete or mismatched geometry response')
    return [r['geometry']for r in d['features']]
def line(points):
    result=ogr.Geometry(ogr.wkbLineString)
    for x,z in points:result.AddPoint_2D(x,z)
    return result
def local(ring):
    return [(p[0]-240000,3960000-p[1]) for p in ring]
def coords(shape):
    out=[]
    for x,z in shape.GetPoints():
        p=[round(x,2),round(z,2)]
        if not out or p!=out[-1]:out.append(p)
    return out

track=json.loads((root/'ground.json').read_text())['track']
axis=line([(p[0],p[2]) for p in track[9650:10076]])
window=axis.Buffer(200,32)
def clipped(lines):
    for source in lines:
        boundary=line(local(source))
        if not boundary.Intersects(window):continue
        cut=boundary.Intersection(window)
        for shape in ([cut] if cut.GetGeometryName()=='LINESTRING' else cut):
            if shape.GetGeometryName()!='LINESTRING' or shape.Length()<.2:continue
            points=coords(shape.Simplify(.08))
            if len(points)>=2:yield points

out={'parcels':[],'buildings':[],'streets':[]}
count=0
for geom in features(parcel,'lq'):
    runs=list(clipped(geom['rings']))
    if runs:count+=1
    out['parcels'].extend(runs)
for geom in features(structure,'f0'):
    for ring in geom['rings']:
        footprint=line(local(ring))
        if not footprint.Intersects(window):continue
        assert footprint.IsRing()
        out['buildings'].append(coords(footprint))
for geom in features(street,'blroadq'):
    out['streets'].extend(clipped(geom['paths']))
print('Parcels with linework in window',count)
print('Linework and footprints',[(k,len(v),sum(map(len,v)))for k,v in out.items()])
print('Footprint distances in metres',sorted(round(line(g).Distance(axis),1)for g in out['buildings']))
assert out['parcels'] and out['buildings']
(root/'parcels.json').write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')
