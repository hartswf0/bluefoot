#!/usr/bin/python3
"""Build view sectors from AWS Terrain Tiles and a coarse cover proxy from the existing NAIP exports. Arguments are directories of the Terrarium PNGs and unzipped GIS kit."""
import sys,json,subprocess,numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter,uniform_filter
from pathlib import Path
from osgeo import osr
from PIL import Image
tiles,geo=map(Path,sys.argv[1:3])
data=Path(__file__).resolve().parents[1]
axis=np.array(json.loads((data/'ground.json').read_text())['track'])
tiles.mkdir(exist_ok=True)
def tile(x,y):
 p=tiles/f'{x}-{y}.png'
 if not p.exists():subprocess.run(['curl','-fsSL',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/{x}/{y}.png','-o',str(p)],check=True)
 a=np.array(Image.open(p),float)
 return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
dem=np.block([[tile(x,y) for x in range(545,549)] for y in range(805,808)])
src=osr.SpatialReference();dest=osr.SpatialReference()
src.ImportFromEPSG(26917);dest.ImportFromEPSG(3857)
tr=osr.CoordinateTransformation(src,dest)
def proj(x,z):
 a,b,h=tr.TransformPoint(x+240000,3960000-z)
 return (np.array([a,-b])/40075016.686+.5)*524288-np.array([545,805])*256-.5
def skyline(p):
 x,h,z=p;c=proj(x,z);v=(proj(x+100,z)-c)/100;w=(proj(x,z+100)-c)/100
 a=np.arange(768)*np.pi/384;ray=(v[:,None]*np.cos(a)+w[:,None]*np.sin(a))
 out=[]
 for l,r in [(280,3250),(3250,10200),(10200,18500)]:
  d=np.arange(l,r,65)
  m=c[:,None,None]+ray[:,:,None]*d
  y=map_coordinates(dem,m[::-1],order=1,mode='nearest')
  elev=np.arctan(((y-h-3)/d).max(1))
  out.append(np.clip(gaussian_filter(elev,1,mode='wrap')*500+20,0,255))
 return np.stack(out,-1)
Image.fromarray(np.round([skyline(p) for p in axis[::60]]+[skyline(axis[-1])]).astype('uint8')).save(data/'horizon.png')
# RGB encodes canopy cue, grass cue, impervious cue. 8m pixel, top-left regional -8800,-2400.
mask=np.zeros((1440,2112,3),np.uint8)
for im in geo.glob('NAIP*.tif'):
 _,a,b=im.stem.split('_')
 x=(int(a)-240000+8800)//8;z=(3960000-int(b)-4000+2400)//8
 r,g,b=np.array(Image.open(im),np.float32).transpose(2,0,1)[:3]
 lum=.299*r+.587*g+.114*b
 green=np.clip((2*g-b-r-3)/24,0,1)
 rough=np.sqrt(np.maximum(0,uniform_filter(lum*lum,7)-uniform_filter(lum,7)**2))
 cover=green*np.clip((142-lum+.75*rough)/65,.03,1)
 for k,arr in enumerate([cover,green,(1-green)*np.clip((lum-76)/47,0,1)]):
  block=gaussian_filter(arr,2)[2::4,2::4]
  l,t=max(0,x),max(0,z);sub=mask[t:z+500,l:x+500,k]
  sub[:]=np.clip(block[t-z:t-z+sub.shape[0],l-x:l-x+sub.shape[1]]*255,0,255).astype('uint8')
Image.fromarray(mask).save(data/'cover.jpg',quality=86,subsampling=0)
