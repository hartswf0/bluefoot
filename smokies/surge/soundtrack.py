from pathlib import Path
from playwright.sync_api import sync_playwright
import numpy as np, json,base64
from scipy.io import wavfile
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page()
 p.add_script_tag(content='''const min=Math.min,floor=Math.floor,cl=(x,l=0,h=1)=>Math.max(l,min(h,x)),mix=(a,b,t)=>a+(b-a)*t,sm=x=>(x=cl(x),x*x*(3-2*x));'''+Path('model.js').read_text()+Path('sound.js').read_text())
 data=p.evaluate('''async cuts=>{
  let seconds=cuts.reduce((a,b)=>a+b[3],0),ctx=new OfflineAudioContext(2,seconds*48000,48000),audio=makeSound(ctx),at=0
  for(const [k,start,end,len] of cuts){
   let sample=historyFor(k,3,true)
   for(let i=0;i<len*20;i++){
    let state=sample(start+(end-start)*i/(len*20))
    audio({...state,riding:state.time<6,running:true,enabled:true},at/20)
    at++
   }
  }
  let buf=await ctx.startRendering(),out=new Int16Array(buf.length*2)
  for(let ch=0;ch<2;ch++){
   const a=buf.getChannelData(ch)
   for(let i=0;i<a.length;i++)out[i*2+ch]=32767*cl(a[i],-1,1)*cl((a.length-i)/74000)*cl(i/16000)
  }
  let bytes=new Uint8Array(out.buffer),s=''
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
 }''',json.load(open('edl.json')))
 a=np.frombuffer(base64.b64decode(data),dtype='<i2').reshape(-1,2)
 print('samples',a.shape,'peak',np.max(np.abs(a)), 'RMS',np.std(a))
 wavfile.write('surge.wav',48000,a)
