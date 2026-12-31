"""Crop original USGS 2015 1 m surface at pixel centers for BR10."""
from osgeo import gdal
import json,sys,base64,zlib,numpy as np
from pathlib import Path
gdal.UseExceptions()
src=gdal.Open(sys.argv[1])
x,y,dx,h,w=145, -12,1,274,439
E,N=245000+x,3954700-y
px,py=gdal.ApplyGeoTransform(gdal.InvGeoTransform(src.GetGeoTransform()),E,N)
data=src.ReadAsArray(round(px),round(py),w,h)
assert data.min()>200 and data.max()<550
q=(data*50).round().astype('<i2')
q[:,1:]-=q[:,:-1]
out=[x+.5,y+.5,dx,h,w,base64.b64encode(zlib.compress(q.tobytes(),9)).decode()]
Path(__file__).with_name('br10.json').write_text(json.dumps(out))
