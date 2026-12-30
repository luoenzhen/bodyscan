import json,numpy as np
from scipy import ndimage as ndi
from skimage import measure
import fast_simplification as fs
lo=np.load('raw/lo.npy'); vx=0.003
exec(open('skin.py').read().split("print(dim,g.sum())")[0])
def close(R):
    d=ndi.distance_transform_edt(~g); big=d<=R; big=ndi.binary_fill_holes(big)
    for s in range(dim[1]): big[:,s,:]=ndi.binary_fill_holes(big[:,s,:])
    return (ndi.distance_transform_edt(big)>R)|g
A=close(8); B=close(2.2); C=close(4)
X=lo[0]+np.arange(dim[0])*vx; Y=lo[1]+np.arange(dim[1])*vx
XX,YY=np.meshgrid(X,Y,indexing='ij')
hand=(np.abs(XX)>0.215)&(YY<0.98); foot=(YY<0.12); arm=(np.abs(XX)>0.17)&(YY<1.25)&~hand; leg=(YY<0.80)&~foot&~hand
S=A.copy()
for m,V in((hand,B),(foot,C),(arm,C),(leg,C)): S[m]=V[m]
Z=lo[2]+np.arange(dim[2])*vx
def ell(c,r,rot=0):
    x=(X-c[0])/r[0]; y=Y-c[1]; z=Z-c[2]; ca,sa=np.cos(rot),np.sin(rot)
    yy,zz=np.meshgrid(y,z,indexing='ij'); y2=(yy*ca-zz*sa)/r[1]; z2=(yy*sa+zz*ca)/r[2]
    return (x[:,None,None]**2+(y2**2+z2**2)[None])<1
S[(np.abs(XX)<0.045)&(YY<0.86)&(YY>0.74)]&=(Z<0.052)
S|=ell((0,1.522,0.058),(0.030,0.034,0.036))      # lips and chin
S|=ell((0,1.561,0.088),(0.0125,0.024,0.017),-0.45)  # nose
for s in(1,-1): S|=ell((s*0.078,1.578,-0.012),(0.011,0.030,0.017),-0.2)
S=ndi.binary_fill_holes(S)
lab,n=ndi.label(S); sz=ndi.sum(S,lab,range(1,n+1)); S=lab==(1+np.argmax(sz))
sd=np.clip(ndi.distance_transform_edt(~S)-ndi.distance_transform_edt(S),-14,14).astype(np.float32)
s1=ndi.gaussian_filter(sd,0.9); s2=ndi.gaussian_filter(sd,2.4); s3=ndi.gaussian_filter(sd,3.4)
# weight by location: detail in hands, feet and face; smooth elsewhere
Z=lo[2]+np.arange(dim[2])*vx
w=np.zeros(dim,np.float32)
w+= (hand.astype(np.float32))[:,:,None]
w+= np.clip((0.13-YY)/0.05,0,1)[:,:,None]
face=np.clip((YY-1.47)/0.04,0,1)[:,:,None]*np.clip((Z[None,None,:]-0.03)/0.03,0,1); 
w=np.clip(ndi.gaussian_filter(w,3),0,1)
base=s3*(1-face)+s2*face
f=s1*w+base*(1-w)
off=(1.9*(1-w)+0.9*w)  # skin thickness in voxels
f=f-off
v,t,_,_=measure.marching_cubes(f,0,spacing=(vx,)*3); v+=lo
print(len(v),len(t))
v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=46000)
# keep biggest piece
import trimesh
m=trimesh.Trimesh(v,t,process=True); m=max(m.split(only_watertight=False),key=lambda k:len(k.faces)); m.fix_normals()
if m.volume<0: m.invert()
print(len(m.vertices),len(m.faces),m.volume,m.bounds)
np.savez('raw/skin.npz',v=m.vertices.astype(np.float32),t=m.faces.astype(np.uint32))
