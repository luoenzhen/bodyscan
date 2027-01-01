# 1) the woman's final skin on the man's mesh  2) a lean version of her  3) a smooth warp man -> lean woman for everything inside
import numpy as np, io, contextlib
from fem import *; import faces; from scipy.spatial import cKDTree
src=open('skinmesh.py').read(); i=src.index('def cc(P,Q,attrs):'); j=src.index('def lin(U,Q):'); exec(src[i:j])
M=np.load('raw/Pm.npz'); Pm,TT,tU,U2,hw,Q2=M['P'],M['TT'],M['tU'],M['U2'],M['hw'],M['Q2']; zf=np.load('raw/fitted.npz'); Qb,bv,Yb=zf['Q'],zf['bv'],zf['Y']
bq=np.unique(F[G=='body']); CUP=dict(cup=1.22,firm=.95,body=(('breast/breast-trans-up',.35),))
LEAN=[('averagemuscle-minweight',.62),('averagemuscle-averageweight',.38)]
def necks(P):
    return P
    sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); k=sm(1.395,1.43,P[:,1])*sm(1.535,1.475,P[:,1])*(np.abs(P[:,0])<.085); P=P.copy(); P[:,0]*=1+.20*k; P[:,2]=-.02+(P[:,2]+.02)*(1+.10*k); return P
Xf,fx,Jf=pose(shape(**CUP)); Xl,_,Jl=pose(shape(LEAN,0.,.8),fx)
cr=Xf[bq,1].max(); chin=cr-.215
# the lean body gets the very same head, hands and feet
def finish(Z): 
    Y,top,H=faces.warp(Z,'f',bq,cr,chin,push=faces.PUSH['f'],neck=(1.38,1.405,1.455)); return Y+np.load('raw/f/fit_f.npz')['d']
Xf=necks(Xf); Xl=necks(Xl); hv=Wt[:,gi['head']]; Xl=Xl+(Xf-Xl)*np.clip(hv*1.5,0,1)[:,None]; Xf=finish(Xf); d_=Xf-Xl; Xl=Xl+d_*np.clip(hv*1.5,0,1)[:,None]
def sub(X): P,Q,_=cc(X[bv],Qb,[]); return P
S0,L0=sub(Xf),sub(Xl); assert len(S0)==len(Pm)
import neck as _nk
Mn=np.load('raw/Pneck0.npz')['P']; CLAV=np.array([[.0146,1.3987,.0324],[.0241,1.4039,.0397],[.0379,1.4042,.0385],[.055,1.4091,.033],[.069,1.4062,.0257],[.0825,1.4086,.012],[.0968,1.4129,-.0084],[.1119,1.4153,-.0322],[.1273,1.4174,-.0374],[.1415,1.4164,-.0405]])
_i=cKDTree(Mn).query(CLAV+[0,.004,.012])[1]; cl_=L0[_i]-[0,.004,.012]; _n=cKDTree(Mn).query([[0,1.405,.060]])[1][0]; notch=(L0[_n,1],L0[_n,2]); print('notch',notch,'collarbone',cl_[[0,5,9]].round(3).tolist(),'chin',chin)
S0=_nk.sculpt(S0,Q2,M['ear'],chin,notch,.0505,cl_,False); L0=_nk.sculpt(L0,Q2,M['ear'],chin,notch,.0505,cl_,False)
nrm=lambda P:(lambda c:(lambda n:n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12))(sum((np.bincount(TT[:,k],c[:,0],len(P))[:,None]*[1,0,0]+np.bincount(TT[:,k],c[:,1],len(P))[:,None]*[0,1,0]+np.bincount(TT[:,k],c[:,2],len(P))[:,None]*[0,0,1]) for k in range(3))))(np.cross(P[TT[:,1]]-P[TT[:,0]],P[TT[:,2]]-P[TT[:,0]]))
# eyes: fit the eyeball into the lids, as for the man
_ri=np.array([np.nonzero(bv==i)[0][0] for i in faces.LM['ring'] if i in set(bv.tolist())]); rp=S0[_ri]; _x=(rp[:,0].min()+rp[:,0].max())/2-.0006; md=np.abs(rp[:,0]-_x)<.006; _y=(rp[md,1].min()+rp[md,1].max())/2; RAD=.0140
ok=np.abs(rp[:,0]-_x)<.0095; _z=float((rp[ok,2]-np.sqrt(RAD**2-((rp[:,0]-_x)**2+(rp[:,1]-_y)**2)[ok])).min()-.0004); eF=np.array([_x,_y,_z]); eM=M['eL']; print('eyes man',eM.round(4),'woman',eF.round(4))
thick=((S0-L0)*nrm(L0)).sum(1)*1000
for nm,a,b in(('thigh',.5,.8),('hips',.8,.98),('belly',.98,1.12),('chest',1.15,1.3),('shin',.1,.4)):
    m=(S0[:,1]>a)&(S0[:,1]<b)&(hw<.1); print(nm,'skin over lean mm',np.percentile(thick[m],[1,25,50,75,99]).round(1))
# ---- control points ----
rng=np.random.default_rng(1); tmn=nrm(Pm); cand=np.arange(len(Pm))
inn=np.zeros(len(Pm),bool); inn[(hw>.4)&(Pm[:,2]>.0)&(np.abs(Pm[:,0])<.05)&(tmn[:,2]<-.1)]=True # mouth and nostril lining
cell=np.where(hw>.3,.0075,np.where((np.abs(Pm[:,0])>.2)&(Pm[:,1]<.95),.0085,np.where(Pm[:,1]<.1,.0105,.021))); key=np.floor(Pm/cell[:,None]).astype(int); _,u=np.unique(np.c_[key,(cell*1e4).astype(int),(tmn@np.array([1,0,0])>0),(tmn[:,2]>0)],axis=0,return_index=True); u=u[~inn[u]]
A_=[Pm[u]]; B_=[L0[u]]; ball=rng.normal(size=(26,3)); ball/=np.linalg.norm(ball,axis=1,keepdims=True)
for s in(1,-1): A_.append(eM*[s,1,1]+ball*.0125); B_.append(eF*[s,1,1]+ball*.0121)
A_=np.concatenate(A_); B_=np.concatenate(B_); print('control points',len(A_))
from scipy.interpolate import RBFInterpolator
rbf=RBFInterpolator(A_,B_-A_,kernel='linear',smoothing=2e-4,degree=1)
def pelvis(P): # a wider, rounder lower pelvis with an open arch, as in women; acts on everything around it
    x=np.abs(P[:,0]); s=np.sign(P[:,0]); b=lambda c,r:np.exp(-(((x-c[0])/r[0])**2+((P[:,1]-c[1])/r[1])**2+((P[:,2]-c[2])/r[2])**2)); d=np.zeros_like(P)
    d[:,0]+=s*.0085*b((.045,.815,-.015),(.030,.030,.045))*np.clip(x/.02,0,1); d[:,0]+=s*.004*b((.055,.875,.0),(.045,.03,.05))*np.clip(x/.03,0,1); d[:,2]+=-.004*b((0,.90,-.06),(.04,.04,.03)); return d
def warp(P): return P+rbf(P)+pelvis(P)
if __name__=='__main__':
    import json
    lo=np.array([-.36,-.01,-.20]); st=.018; dim=np.ceil((np.array([.36,1.74,.20])-lo)/st).astype(int)+1; g=np.stack(np.meshgrid(*[lo[k]+np.arange(dim[k])*st for k in range(3)],indexing='ij'),-1).reshape(-1,3); print('lattice',dim,len(g))
    Dg=np.concatenate([warp(g[i:i+20000])-g[i:i+20000] for i in range(0,len(g),20000)]).reshape(*dim,3)
    np.savez('raw/f/field.npz',lo=lo,st=st,D=Dg); np.savez('raw/f/skin0.npz',S=S0,L=L0,eF=eF,RAD=RAD); np.save('raw/f/Xf.npy',Xf); json.dump({k:[float(x) for x in np.r_[v]] for k,v in Jf.items()},open('raw/f/joints.json','w'))
    from skinlib import load,pk
    from scipy.ndimage import map_coordinates as mc
    lat=lambda P:P+np.stack([mc(Dg[...,k],((P-lo)/st).T,order=1,mode='nearest') for k in range(3)],1)
    Tr=cKDTree(S0); N0=nrm(S0)
    for l in('bone','muscle','organ'):
        for gr in pk[l]:
            v,_,_=load(l,gr); v=v[rng.permutation(len(v))[:1500]]; e=warp(v); q=lat(v); d,i=Tr.query(q); h=((q-S0[i])*N0[i]).sum(1)*1000; er=np.linalg.norm(e-q,axis=1)*1000; o=(h>0)&(d<.02)
            if o.mean()>.003 or er.max()>1.2: print(l,gr,'outside %.1f%% max %.1f mm; lattice error p50 %.2f max %.2f'%(o.mean()*100,h[o].max() if o.any() else 0,np.median(er),er.max()))
