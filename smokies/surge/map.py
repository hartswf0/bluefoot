"""Render BR10 centerlines with true plan positions. Pass the ride data directory."""
from pathlib import Path
import sys, json, math
import numpy as np
out=Path(__file__).resolve().parent
data=Path(sys.argv[1])
d,p,f=[json.loads((data/(k+'.json')).read_text())for k in ('gap','parcels','flood')]
offsets=json.loads((out/'study.json').read_text())
s=np.arange(19945,20177)
t=np.array(d['track'])[:,::2]
v=np.gradient(t,axis=0)[:,::-1]*[1,-1]
n=v/np.linalg.norm(v,axis=1)[:,None]
O=t[939]
theta=math.radians(25)
rot=np.array([[math.cos(theta),-math.sin(theta)],[math.sin(theta),math.cos(theta)]])
scale=2.45
def screen(points):
    return (np.asarray(points)-O)@rot*scale+[180,152]
def local(points):
    return np.asarray(points)-[5000,5300]
bg='#10231f'
ink='#f8f4df'
colors={'A':'#ffcf78','B':'#72ded1','C':'#ff8362'}
edge='#cca7c1'
bfe='#99caff'
parts=[f'''<svg xmlns="http://www.w3.org/2000/svg" width="720" height="588" viewBox="0 0 360 294" role="img" aria-labelledby="title desc">
<title id="title">BR10 • Three concept centerlines</title>
<desc id="desc">Plan at 20+039. The low path is closest to the assessment boundary. The truss is closest to US 321. The dashed FEMA elevation line intersects all three layouts.</desc>
<defs><clipPath id="map"><path d="M0 0H360V239H0Z"/></clipPath></defs>
<rect width="360" height="294" fill="{bg}"/>
<g font-family="Arial, sans-serif" font-weight="600">
<g clip-path="url(#map)">''']
def line(points,c,w,dash='',opacity=1):
    pts=' '.join(f'{x:.2f},{y:.2f}'for x,y in points)
    parts.append(f'<polyline points="{pts}" fill="none" stroke="{c}" stroke-linejoin="round" stroke-width="{w}" opacity="{opacity}" stroke-dasharray="{dash or "none"}"/>')
def label(x,y,txt,c=ink,size=12,anchor='start',angle=0):
    parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{c}" text-anchor="{anchor}" stroke="{bg}" stroke-width="3" paint-order="stroke" transform="rotate({angle} {x} {y})">{txt}</text>')
for j in range(-8,9):
    for a,b in [([j*20,-200],[j*20,200]),([-200,j*20],[200,j*20])]:
        line(screen([O+a,O+b]),'#274239',.4)
for pts in p['streets']:
    line(screen(local(pts)),'#607c74',1.4)
river=screen(np.array(d['flow'])[:,::2])
line(river,'#1d5261',20)
line(river,'#6dc4db',1.1,'6 3')
road=screen(np.array(d['road'])[:,::2])
line(road,'#475956',15)
line(road,'#d4d3b3',.9,'7 4')
for pts in p['parcels']:
    a=screen(local(pts))
    if a[:,0].min()>360 or a[:,0].max()<0 or a[:,1].min()>239 or a[:,1].max()<0:continue
    line(a,edge,1.1,opacity=.8)
for code,o in offsets.items():
    a=screen(t[s-19100]+n[s-19100]*np.asarray(o)[:,None])
    line(a,bg,5)
    line(a,colors[code],3)
    if code=='C':
        for j in [20021,20057]:
            x,y=a[j-19945]
            line([(x,y-5),(x,y+5)],colors[code],2)
line(screen(local(f['bfe'][2]['line'])),bfe,2,'5 3')
# BR10 from R01 Register.csv, projected NAD83 / UTM 17N
x,y=screen([245343.642-245000,3954700-3954581.428])
parts.append(f'<circle cx="{x}" cy="{y}" r="4.2" fill="{bg}" stroke="{ink}" stroke-width="2"/>')
line([(x,y-4),(x-20,107),(x-29,107)],ink,1)
label(144,111,'BR10',ink,13,'end')
label(21,48,'Little River','#b5edfa',13,'start',-13)
label(251,212,'US 321',ink,13,'start',4)
label(212,77,'964 ft',bfe,13)
label(316,62,'N',ink,12,'middle')
parts.append('<path d="M0 -13L5 7L0 4L-5 7Z" fill="#f8f4df" transform="translate(323 75) rotate(-25)"/>')
line([(8,119),(8,124),(8+20*scale,124),(8+20*scale,119)],ink,2)
label(8,114,'20 m')
parts.append('</g>')
line([(0,239),(360,239)],'#42665b',1)
for x,txt,key in [(12,'A  Low path','A'),(135,'B  Trestle','B'),(251,'C  Truss','C')]:
    line([(x,255),(x+17,255)],colors[key],3)
    label(x+22,259,txt,colors[key])
line([(12,278),(29,278)],edge,1.6)
label(34,282,'Parcel line',edge)
line([(135,278),(152,278)],bfe,2,'5 3')
label(157,282,'FEMA elevation line',bfe)
parts.append('</g></svg>')
(out/'site.svg').write_text('\n'.join(parts)+'\n')
