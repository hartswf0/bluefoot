"""North-up relief, 4 metres per pixel. Use /usr/bin/python3 relief.py ridge geo"""
import sys
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
from osgeo import osr
from PIL import Image,ImageDraw
import json
tiles,geo=map(Path,sys.argv[1:3])
def tile(x,y):
 a=np.array(Image.open(tiles/f'{x}-{y}.png'),float)
 return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
dem=np.block([[tile(x,y) for x in range(545,549)] for y in range(805,808)])
src=osr.SpatialReference();dest=osr.SpatialReference()
src.ImportFromEPSG(26917);dest.ImportFromEPSG(3857)
tr=osr.CoordinateTransformation(src,dest)
def proj(x,z):
 a,b,h=tr.TransformPoint(x+240000,3960000-z)
 return (np.array([a,-b])/40075016.686+.5)*524288-np.array([545,805])*256-.5
base=Image.new('RGB',(7000,4000))
mask=Image.new('L',base.size)
for im in geo.glob('NAIP*.tif'):
 _,a,b=im.stem.split('_')
 pt=((int(a)-240000+14000)//4,(3960000-int(b)-4000+5000)//4)
 base.paste(Image.open(im).convert('RGB').resize((1000,1000),1),pt)
 mask.paste(255,pt+(pt[0]+1000,pt[1]+1000))
# Blend the ortho tiles along the actual corridor. Taper at source edges.
track=np.array(json.load(open('points.json')))[:,[0,2]]
sweep=Image.new('L',(700,400))
ImageDraw.Draw(sweep).line(((track+[14000,5000])/40).ravel().tolist(),255,46)
from scipy.ndimage import distance_transform_edt
fall=gaussian_filter(np.array(sweep,float)/255,10)
edge=np.clip(distance_transform_edt(np.array(mask.resize((700,400)))>192)/19,0,1)
alpha=np.minimum(np.clip(fall*1.40,0,1),edge*edge*(3-2*edge))
alpha=Image.fromarray(np.uint8(alpha*255)).resize(base.size,3)
# Interpolate a sparse grid of projected tile coordinates, then sample elevation.
projgrid=np.array([[proj(4*x-13998,4*y-4998) for x in range(0,7001,100)] for y in range(0,4001,100)])
rng=np.random.default_rng(739)
for start in range(0,4000,200):
 box=(0,start,7000,start+200)
 y,x=np.mgrid[start-1:start+201,:7000]
 uv=[map_coordinates(projgrid[:,:,k],[y/100,x/100],order=1,mode='nearest') for k in [1,0]]
 el=map_coordinates(dem,uv,order=3,mode='nearest')
 dy,dx=np.gradient(el,4)
 shade=np.clip((dx*.73+dy*.66)*2.5,-.83,1.23)
 high=np.clip((el-275)/500,0,1)
 contour=np.clip((np.cos(el*.12566)-.96)*12,0,.4)
 z=(shade*.84+high*.8+contour*.17)[1:-1,:,None]
 rock=np.array([30.,54.,55.])+z*np.array([53,58,44])
 a=np.array(alpha.crop(box))[:,:,None]/255
 rgb=np.array(base.crop(box))
 col=rgb*.66+rgb.mean(axis=2,keepdims=True)*.26+np.array([2,13,16])
 out=rock*(1-a*.84)+col*a*.84+rng.normal(0,2.7,a.shape)
 base.paste(Image.fromarray(np.clip(out,2,250).astype('uint8')),box)
base.save('relief.jpg',quality=95,subsampling=0)
base=Image.open('relief.jpg')
# Standalone basemap for the mobile inspector, 14 metres per pixel.
base.resize((2000,1143),Image.Resampling.LANCZOS).save(
 Path(__file__).resolve().parents[1]/'route.jpg',quality=89,subsampling=0)
