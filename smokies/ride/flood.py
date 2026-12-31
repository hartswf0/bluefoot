#!/usr/bin/python3
"""FEMA NFHL screen for the R01 Walland Gap reach, not an engineering study.
Run with GDAL's osgeo bindings and curl. Argument is the unpacked R01 folder.
All spatial operations in NAD83 / UTM 17N. Only the displayed polygons are
simplified. Returned station values are linear interpolations in R01 grid metres.
"""
import concurrent.futures as cf
import csv,datetime,json,subprocess,sys,math
from pathlib import Path
from osgeo import ogr
base='https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/'
fields={28:'FLD_ZONE,ZONE_SUBTY,SFHA_TF',16:'BFE_LN_ID,ELEV,LEN_UNIT,V_DATUM',3:'FIRM_PAN,EFF_DATE'}
folder=Path(sys.argv[1] if len(sys.argv)>1 else 'Full-route-R01')
rows=[]
with open(folder/'GroundTrace.csv') as f:
 for r in csv.DictReader(f):
  st=float(r['Grid_m'])
  if 19320<=st<=20100:rows.append((st,float(r['E_m']),float(r['N_m'])))
assert rows[0][0]==19320 and rows[-1][0]==20100
axis=ogr.Geometry(ogr.wkbLineString)
def point(x,y):
 p=ogr.Geometry(ogr.wkbPoint)
 p.AddPoint_2D(x,y)
 return p
points=[]
for st,x,y in rows:
 axis.AddPoint_2D(x,y)
 points.append(point(x,y))
clip=axis.Buffer(500,16)
x,X,y,Y=clip.GetEnvelope()
bounds=','.join(map(str,[math.floor(x),math.floor(y),math.ceil(X),math.ceil(Y)]))
def query(layer):
 q='?where=1%3D1&f=geojson&geometry='+bounds+'&geometryType=esriGeometryEnvelope&inSR=26917&outSR=26917&returnGeometry=true&outFields='+fields[layer]
 data=json.loads(subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--max-time','45','--retry','2',base+str(layer)+'/query'+q]))
 assert not data.get('exceededTransferLimit') and 'features' in data and '26917' in data['crs']['properties']['name'],str(data)[:180]
 return data['features']
def parts(g,kind):
 if g.IsEmpty():return
 if g.GetGeometryName()==kind:yield g
 elif g.GetGeometryCount()>0:
  for i in range(g.GetGeometryCount()):yield from parts(g.GetGeometryRef(i),kind)
def line(g):
 return [[round(x-240000,2),round(3960000-y,2)] for x,y,*_ in g.GetPoints()]
def proj(px,py):
 best=(1e10,None)
 for (s,x,y),(t,a,b) in zip(rows,rows[1:]):
  dx=a-x;dy=b-y;u=max(0,min(1,((px-x)*dx+(py-y)*dy)/max(1e-15,dx*dx+dy*dy)))
  dist=math.hypot(x+u*dx-px,y+u*dy-py)
  best=min(best,(dist,s+u*(t-s)))
 assert best[0]<.01
 return round(best[1],2)
out={'source':base+'28','bfeSource':base+'16','panelSource':base+'3','projection':'EPSG:26917, x = E - 240000, z = 3960000 - N','zones':[],'bfe':[],'panels':[]}
hits=[set()for _ in points]
with cf.ThreadPoolExecutor(3)as exe:
 for layer,features in zip(fields,exe.map(query,fields)):
  for f in features:
   p=f['properties']
   g=ogr.CreateGeometryFromJson(json.dumps(f['geometry']))
   if not g.IsValid():g=g.MakeValid()
   if not clip.Intersects(g):continue
   if layer==28:
    zone=p['FLD_ZONE'];subtype=p.get('ZONE_SUBTY') or ''
    for i,a in enumerate(points):
     if g.Intersects(a):hits[i].add((zone,subtype))
    for poly in parts(g.Intersection(clip).SimplifyPreserveTopology(.4),'POLYGON'):
     out['zones'].append({'zone':zone,'subtype':subtype,'rings':[line(r) for r in poly]})
   elif layer==16 and axis.Intersects(g):
    assert p['LEN_UNIT']=='Feet' and p['V_DATUM']=='NAVD88'
    for l in parts(g.Intersection(clip),'LINESTRING'):
     for q in parts(l.Intersection(axis),'POINT'):
      out['bfe'].append(dict(id=p['BFE_LN_ID'],feet=p['ELEV'],metres=round(p['ELEV']*.3048,4),station=proj(q.GetX(),q.GetY()),line=line(l)))
   elif layer==3 and axis.Intersects(g):
    out['panels'].append({'panel':p['FIRM_PAN'],'effective':datetime.datetime.fromtimestamp(p['EFF_DATE']/1000,datetime.timezone.utc).date().isoformat()})
out['bfe'].sort(key=lambda b:b['station'])
out['screen']={'from':19320,'to':20100,'samples':len(rows),'onlyAE':sum(h=={('AE','')} for h in hits),'deckSamples':sum(19606<=r[0]<=19942 for r in rows),'deckOnlyAE':sum(h=={('AE','')} and 19606<=r[0]<=19942 for h,r in zip(hits,rows))}
print('Input envelope',bounds,'screen',out['screen'],'zones at points',set(map(tuple,hits)))
print('Panel',out['panels'],'nearby zones',[(z['zone'],z['subtype'],len(z['rings'])) for z in out['zones']])
print([{k:v for k,v in b.items() if k!='line'}for b in out['bfe']])
assert out['zones'] and out['bfe'] and out['panels']
Path(__file__).with_suffix('.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
