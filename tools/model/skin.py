import json,numpy as np,time
from scipy import ndimage as ndi
from skimage import measure
import fast_simplification as fs
ix=json.load(open('raw/index.json')); mm=np.memmap('raw/all.bin',dtype=np.uint8,mode='r')
P=lambda e: np.frombuffer(mm[e['po']:e['po']+e['v']*12],dtype=np.float32).reshape(-1,3)
I=lambda e: np.frombuffer(mm[e['io']:e['io']+e['t']*12],dtype=np.uint32).reshape(-1,3)
vx=0.003; pad=0.03
lo=np.array([-0.335,0.0,-0.131])-pad; hi=np.array([0.335,1.71,0.137])+pad
dim=np.ceil((hi-lo)/vx).astype(int); g=np.zeros(dim,bool)
rng=np.random.default_rng(1)
skip=('penis','Glans','Testis','Epididymis','nodes','node','Cross','deferens','Seminal','Ejaculatory','Urethra','alar cartilage','nasal septal cartilage')
for e in ix:
    if e['sys'] not in('skeletal','muscular','joints','visceral'): continue
    if any(s in e['name'] for s in skip) or e['name'].startswith('Skin'): continue
    p=P(e);t=I(e); a,b,c=p[t[:,0]],p[t[:,1]],p[t[:,2]]
    ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
    n=np.maximum(1,np.ceil(ar/(vx*vx*0.25)).astype(int)); n=np.minimum(n,4000)
    r=np.repeat(np.arange(len(t)),n); u=rng.random((len(r),2)); f=u.sum(1)>1; u[f]=1-u[f]
    q=a[r]+(b[r]-a[r])*u[:,:1]+(c[r]-a[r])*u[:,1:]
    k=((q-lo)/vx).astype(int); g[k[:,0],k[:,1],k[:,2]]=True
print(dim,g.sum())
def ball(r):
    R=int(np.ceil(r)); z=np.mgrid[-R:R+1,-R:R+1,-R:R+1]; return (z**2).sum(0)<=r*r
# close using distance transforms
raise SystemExit
d=ndi.distance_transform_edt(~g); big=d<=R; 
big=ndi.binary_fill_holes(big)
for s in range(dim[1]): big[:,s,:]=ndi.binary_fill_holes(big[:,s,:])
sd_in=ndi.distance_transform_edt(big)
solid=(sd_in>R)|g   # closed solid
lab,n=ndi.label(solid); sz=ndi.sum(solid,lab,range(1,n+1)); solid=lab==(1+np.argmax(sz))
solid=ndi.binary_fill_holes(solid)
np.save('raw/solid.npy',solid); np.save('raw/lo.npy',lo)
sdf=ndi.distance_transform_edt(~solid)-ndi.distance_transform_edt(solid)
sdf=np.clip(sdf,-12,12)
np.save('raw/sdf.npy',sdf.astype(np.float32))
print('done')
