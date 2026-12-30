# The source head is 165 mm wide with skin; bring its sides in by 6 mm (all layers together, eyes and midline untouched).
import json,numpy as np,shutil,os
if not os.path.exists('raw/all0.bin'): shutil.copy('raw/all.bin','raw/all0.bin')
else: shutil.copy('raw/all0.bin','raw/all.bin')
mm=np.memmap('raw/all.bin',dtype=np.uint8,mode='r+'); sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); n=0
for e in json.load(open('raw/index.json')):
    P=np.frombuffer(mm[e['po']:e['po']+e['v']*12],dtype=np.float32).reshape(-1,3).copy(); k=sm(1.50,1.585,P[:,1])*(np.abs(P[:,0])<.14)
    if not k.any(): continue
    P[:,0]-=np.sign(P[:,0])*.0062*sm(.028,.074,np.abs(P[:,0]))*k; mm[e['po']:e['po']+e['v']*12]=np.frombuffer(P.astype(np.float32).tobytes(),np.uint8); n+=1
mm.flush(); print('moved',n)
