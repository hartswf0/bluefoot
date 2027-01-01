"""Build two levels of true relief for the regional camera.
Run with the same ridge and geo directories as ../horizon.py.
"""
from pathlib import Path
from osgeo import osr,gdal
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
import subprocess
out=Path(__file__).resolve().parents[2]
gdal.UseExceptions()
def tile(x,y):
 a=np.array(Image.open(f'ridge/{x}-{y}.png'),float)
 return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
dem=np.block([[tile(x,y) for x in range(545,549)] for y in range(805,808)])
src,dest=osr.SpatialReference(),osr.SpatialReference()
src.ImportFromEPSG(26917);dest.ImportFromEPSG(3857)
tr=osr.CoordinateTransformation(src,dest)
def proj(x,z):
 a,b,h=tr.TransformPoint(float(x+240000),float(3960000-z))
 return (np.array([a,-b])/40075016.686+.5)*524288-np.array([545,805])*256-.5
def heights(x0,z0,width,depth,res):
 u,v=width//res,depth//res
 grid=np.array([[proj(x+x0,z+z0) for x in range(0,width+1,1000)] for z in range(0,depth+1,1000)])
 iz,ix=np.mgrid[:v+1,:u+1]
 coords=[map_coordinates(grid[:,:,i],[iz*res/1000,ix*res/1000],order=1) for i in (1,0)]
 return map_coordinates(dem,coords,order=3,mode='nearest')
# x=-16 km to +16 km, z=-6 to 14 km. 25 m detail grid near the route.
h=heights(-16000,-6000,32000,20000,25)
fine=np.full_like(h,-9999)
for tif in Path('geo').glob('3DEP*.tif'):
 a=gdal.Warp('',str(tif),format='MEM',outputBounds=(223987.5,3945987.5,256012.5,3966012.5),width=1281,height=801,dstNodata=-9999,resampleAlg='average')
 fine=np.maximum(fine,a.ReadAsArray())
from scipy.ndimage import distance_transform_edt
w=np.clip((distance_transform_edt(fine>-9000)-1)/6,0,1)
h=h*(1-w)+fine*w
far=heights(-28000,-24000,56000,56000,100)
np.concatenate([h.ravel(),far.ravel()]).clip(0,5000).__mul__(4).round().astype('<u2').tofile(out/'flight.bin')
if not Path('bg.jpg').exists():
 url='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=224000%2C3946000%2C256000%2C3966000&bboxSR=32617&size=3200%2C2000&imageSR=32617&format=jpg&f=image'
 subprocess.run(['curl','-fLs',url,'-o','bg.jpg'],check=True)
rgb=Image.open('bg.jpg').convert('RGB').resize((4000,2500),1)
for tif in Path('geo').glob('NAIP*.tif'):
 _,x,y=tif.stem.split('_')
 px,py=(int(x)-224000)//8,(3962000-int(y))//8
 mask=Image.fromarray((255*np.clip(distance_transform_edt(np.pad(np.ones((500,500)),1))[1:-1,1:-1]/25,0,1)).astype('uint8'))
 rgb.paste(Image.open(tif).convert('RGB').resize((500,500),1),(px,py),mask)
# Integrate shadows from ridges east of the corridor and soft ambient occlusion.
dx,dz=np.gradient(h,25)
light=1+.86*np.clip(dx*.38-dz*.9,-.7,.46)
shade=np.zeros_like(h)
for i in range(1,118):
 j=-round(i*.42)
 terrain=np.roll(h,(-j,-i),(0,1))-h
 terrain[:abs(j)]=0;terrain[:,-i:]=0
 shade=np.maximum(shade,np.clip((terrain-i*25*.235)/(7+i*.67),0,1))
light=gaussian_filter(light*(1-.44*shade),.95)
l=np.array(Image.fromarray(light.astype('f')).resize(rgb.size,3))[:,:,None]
a=np.asarray(rgb,dtype='f')
grey=np.mean(a,axis=2,keepdims=True)
a=(a*.89+grey*.11)*l
a=a*np.array([1.05,1.005,.89])+np.clip(1-grey/120,0,.85)*[0.,6.,16.]
Image.fromarray(a.clip(0,255).astype('uint8')).save(out/'flight.jpg',quality=89,subsampling=0)
print(h.shape,h.min(),h.max(),far.shape,int((w>0).sum()))
