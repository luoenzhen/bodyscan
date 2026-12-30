from fit import *
# distance field of the anatomy (without the mannequin's added nose, lips and ears)
src=open('skin2.py').read(); src=src.split("S|=ell((0,1.522")[0]+"S=ndi.binary_fill_holes(S)\nlab"+src.split("S=ndi.binary_fill_holes(S)\nlab",1)[1]; src=src.split("f=s1*w+base*(1-w)")[0]+"f=s1*w+base*(1-w)\n"
src=src.replace("-14,14)","-40,40)")
import os
if not os.path.exists('raw/field.npz'):
    ns={}; exec(src,ns); np.savez('raw/field.npz',f=ns['f'].astype(np.float32),lo=ns['lo'],w=ns['w'].astype(np.float32))
z=np.load('raw/field.npz'); fld=z['f']; lo=z['lo']; vx=.003; g3=np.gradient(fld)
def samp(a,P): return ndi.map_coordinates(a,((P-lo)/vx).T,order=1,mode='nearest')
bv=np.unique(F[G=='body']); inv=-np.ones(len(V),int); inv[bv]=np.arange(len(bv)); Q=inv[F[G=='body']]; Y=X[bv].copy(); W=Wt[bv]
n=len(bv); E=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); E=np.unique(np.sort(E,1),axis=0); E=E[E[:,0]!=E[:,1]]
Ad=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); deg=np.asarray(Ad.sum(1)).ravel(); Lp=sp.diags(deg)-Ad; Ln=sp.diags(1/deg)@Lp; LL=(Ln.T@Ln).tocsc()
hw=W[:,gs.index('head')]; fing=sum(W[:,i] for i,g in enumerate(gs) if re.match(r'[ft]\d',g)); hand=sum(W[:,i] for i,g in enumerate(gs) if g.startswith('hand'))
face=hw*np.clip((Y[:,2]-.012)/.03,0,1)*np.clip((1.665-Y[:,1])/.03,0,1)
# ears: the parts of the head mesh well outside the skull
ear=(hw>.5)&(np.abs(Y[:,0])>.066)&(np.abs(Y[:,1]-1.575)<.05)&(Y[:,2]<.035)&(Y[:,2]>-.055)
thick=np.where(fing>.3,.9,np.where(hand>.4,1.2,2.1)); thick=thick+.4*(W[:,gs.index('trunk')]>.5); thick=np.where((hw>.6)&(Y[:,1]>1.55),.75,thick)
def normals(P):
    t=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); nn=np.zeros_like(P); c=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); [np.add.at(nn,t[:,k],c) for k in range(3)]; return nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
Y0=Y.copy()
import trimesh
_t=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); tm_=trimesh.Trimesh(Y,_t,process=False); _n=normals(Y); hv=np.arange(n); rng=np.random.default_rng(0)
hit=np.zeros(len(hv)); K=40
for k in range(K):
    d=rng.normal(size=(len(hv),3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d*=np.sign((d*_n[hv]).sum(1,keepdims=True)); hit+=tm_.ray.intersects_any(Y[hv]+_n[hv]*2e-4,d)
occ=np.zeros(n); occ[hv]=hit/K; inner=(occ>.62)&(hw>.3); fold=np.clip((occ-.42)/.22,0,1)*(hw<.3); print('inner',inner.sum(),'fold',(fold>.5).sum())
face=hw*np.clip((Y[:,2]-.005)/.03,0,1)*np.clip((1.655-Y[:,1])/.03,0,1); face=np.maximum(face,inner*1.)
stiff=1+60*fold+400*np.clip(face*1.4,0,1)+60*ear+12*(fing>.3); LL=(Ln.T@sp.diags(stiff)@Ln).tocsc()
for it,lam in enumerate([400,250,150,90,60,40,25,16,10,7,5,4,3,3]):
    f=samp(fld,Y)-thick; gr=np.stack([samp(a,Y) for a in g3],1); gl=np.linalg.norm(gr,axis=1,keepdims=True); gr/=np.maximum(gl,.2)
    nn=normals(Y); step=-f[:,None]*gr*vx
    # pull along the surface normal too, so folds do not slide
    step=.65*step+.35*(-(f*vx)[:,None]*nn*np.sign((nn*gr).sum(1,keepdims=True)))
    ok=np.clip((nn*gr).sum(1),0,1)
    w=np.where(f<0,1.,.9)*(.15+.85*ok); w*=np.where(f<0,1-.93*face,1-.985*face); w=np.where(ear|inner,.0,w); w*=1-.97*fold; w*=np.where((fing>.3)&(f>0),.12,1); w*=np.where((hand>.4)&(f>0),.4,1)
    mx=np.linalg.norm(step,axis=1,keepdims=True); step*=np.minimum(1,.03/np.maximum(mx,1e-9))
    A_=(sp.diags(w+1e-4)+lam*LL).tocsc(); lu=splu(A_); d=np.stack([lu.solve(w*step[:,k]) for k in range(3)],1); Y+=d
    # keep the pose symmetric
    print(it,lam,'mean |f| mm',round(float(np.abs(f[w>.5]).mean()*3),2),'inside',int((f<-1).sum()),'move',round(float(np.linalg.norm(d,axis=1).max()),4))
# the front of the face stays on the measured points; between it and the fitted sides the shift is spread smoothly over the mesh
_c=(hw>.9)&(np.abs(Y0[:,0])<.054)&(Y0[:,2]>.050)&(Y0[:,1]>1.500)&(Y0[:,1]<1.603)|(inner&(Y0[:,2]>.03)); _o=_c&~inner; _dz=np.median((Y-Y0)[_o],0)*[0,.3,.8]
_t=(hw>.3)&(Y0[:,2]>-.015)&(Y0[:,1]>1.455)&(Y0[:,1]<1.704)&~_c&~ear; _w=np.where(_t,1e-4,1.); D_=Y-Y0; D_[_c]=_dz; _lu=splu((sp.diags(_w)+30*(Ln.T@Ln)*1.).tocsc()); D_=np.stack([_lu.solve(_w*D_[:,q]) for q in range(3)],1)
Y=np.where(((hw>.02)&(Y0[:,1]>1.42))[:,None],Y0+D_,Y); _f=samp(fld,Y)*3; print('face offset mm',(_dz*1000).round(1),'front verts under anatomy',int(((_f<-.3)&_o).sum()),'of',int(_o.sum()),'worst mm',round(float(_f[_o].min()),1),Y0[_o][_f[_o].argmin()].round(3))
from scipy.spatial import cKDTree as _K
for g_ in [k for k in np.unique(G) if k.startswith(('helper-l-eye','helper-r-eye'))]:
    v_=np.unique(F[G==g_]); d_=Y-X[bv]; out=(~inner); tr=_K(X[bv][out])
    if 'lash' in g_: _,i_=tr.query(X[v_],k=6); X[v_]+=d_[out][i_].mean(1)
    else: _,i_=tr.query(X[v_].mean(0)+[0,0,.012],k=40); X[v_]+=d_[out][i_].mean(0)
for a_,b_ in (('helper-l-eye','helper-r-eye'),):
    va,vb=np.unique(F[G==a_]),np.unique(F[G==b_]); ca,cb=X[va].mean(0),X[vb].mean(0); m_=(ca*[1,1,1]+cb*[-1,1,1])/2; X[va]+=m_-ca; X[vb]+=m_*[-1,1,1]-cb; print('eye centre',m_)
np.save('raw/Xeyes.npy',X)
f=samp(fld,Y); np.savez('raw/fitted.npz',Y=Y,Q=Q,bv=bv,face=face,fold=fold,ear=ear,fing=fing,hand=hand,f=f)
from preview import shot
TT=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); e=F[np.isin(G,['helper-l-eye','helper-r-eye'])]; ey=(X,np.concatenate([e[:,[0,1,2]],e[:,[0,2,3]]]),'#f4f4f0')
shot([(Y,TT,'#c99a7c'),ey],'raw/a.png',views=((0,0),(35,0),(90,0),(180,0)),size=(1600,800)); shot([(Y,TT,'#c99a7c'),ey],'raw/b.png',views=((0,0),(40,0),(90,0),(180,0)),size=(1600,640),zoom=.42,cy=1.55)
from PIL import Image
a=Image.open('raw/a.png');q=Image.open('raw/b.png');c=Image.new('RGB',(1600,1440));c.paste(a,(0,0));c.paste(q,(0,800));c.save('raw/c.png')
