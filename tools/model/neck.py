# The neck: a fuller column as in the reference, with its muscles, voice box, collarbones and the notch between them.
import numpy as np; from scipy.spatial import cKDTree; from scipy import sparse as sp
ST=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def graph(Q,n):
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); e=np.unique(np.sort(e,1),axis=0); A=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); return A,np.maximum(np.asarray(A.sum(1)).ravel(),1)
def normals(P,Q):
    T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]); c=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n=np.zeros_like(P); [np.add.at(n,T[:,k],c) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def dline(P,C): # distance to a polyline, and how far along it
    C=np.asarray(C,float); d=np.full(len(P),9.); u=np.zeros(len(P)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    for i in range(len(C)-1):
        a,b=C[i],C[i+1]; ab=b-a; t=np.clip((P-a)@ab/(ab@ab),0,1); q=np.linalg.norm(P-a-t[:,None]*ab,axis=1); m=q<d; d[m]=q[m]; u[m]=(L[i]+t[m]*(L[i+1]-L[i]))/L[-1]
    return d,u
def sculpt(P,Q,ear,chinY,notch,half,clav,male=True,jawY=None):
    """notch: y,z of the hollow between the collarbones; half: half width of the neck; clav: collarbone as points, left side"""
    P=P.copy(); n=len(P); A,deg=graph(Q,n); ny,nz=notch; top=chinY+.055; near=np.abs(P[:,0])<.12; span=chinY-ny
    zone=near*ST(ny-.02,ny+.02,P[:,1])*ST(top+.03,top-.01,P[:,1])*(1-np.clip(ear*3,0,1))
    face=ST(chinY-.012,chinY+.004,P[:,1])*ST(-.030,.000,P[:,2]); k0=zone*(1-face)
    # 1. even out the crease at the nape and the step under the ears, keeping the volume
    for _ in range(140): P=P+(.5*k0)[:,None]*(A@P/deg[:,None]-P)
    # 2. width: a smooth column from the jaw angle to the slope of the shoulders
    ys=np.linspace(ny+.005,top,24); core=(k0>.02)&(np.abs(P[:,0])<.085); w=np.array([np.abs(P[core&(np.abs(P[:,1]-y)<.008)][:,0]).max() if (core&(np.abs(P[:,1]-y)<.008)).any() else half for y in ys]); print('neck half width mm',(w*1000).round(0))
    t=(ys-ny)/(top-ny); goal=half*(1+.10*np.exp(-((t-.0)/.22)**2)+.06*ST(.6,1.,t)); f=np.clip(goal/w,1,1.4); g=np.interp(P[:,1],ys,f); kk=near*ST(ny+.0,ny+.035,P[:,1])*ST(top+.012,top-.018,P[:,1])*(1-np.clip(ear*3,0,1))*ST(.115,.09,np.abs(P[:,0]))*(1-face); P[:,0]*=1+(g-1)*kk
    if not male: # the neck stays a column and flares only at its base
        x=np.abs(P[:,0]); u=np.clip((x-half*.86)/.085,0,1); lim=ny+.006+(.060)*(1-u)**2.6; on=(x>half*.86)&(x<.145)&(P[:,1]>ny-.03)&(P[:,1]<top)&(ear<.05)&(P[:,2]>-.10); over=np.where(on,P[:,1]-lim,0); ex=ST(half*.86,half*1.05,x)*ST(.145,.120,x); mv=np.clip(over,0,.045)*ex
        for _ in range(12): mv=np.maximum(mv,0); mv=mv+.5*(A@mv/deg-mv)
        P[:,1]-=mv; fl=ST(half*.9,half*1.5,x)*(mv>0); print('shoulder slope lowered by mm',(mv.max()*1000).round(1))
        k1=np.clip(ST(0,.004,mv),0,1)
        for _ in range(60): P=P+(.5*np.maximum(k1,0))[:,None]*(A@P/deg[:,None]-P)
    for _ in range(25): P=P+(.5*k0)[:,None]*(A@P/deg[:,None]-P)
    N=normals(P,Q); tr=cKDTree(P); snap=lambda C:P[tr.query(np.asarray(C,float))[1]]; amp=np.zeros(n); G=lambda d,s:np.exp(-(d/s)**2)
    mas=np.array([.066 if male else .060,chinY+.056,-.030]); fr=P[(np.abs(P[:,0])<.01)&(P[:,2]>0)]; zf=lambda y:fr[np.abs(fr[:,1]-y)<.008][:,2].max() if (np.abs(fr[:,1]-y)<.008).any() else nz
    m1=1. if male else .62
    for s in(1,-1):
        S=np.array([s,1,1]); q=[mas*S]+[((1-u)*mas+u*np.array([.010,ny+.006,nz]))*S+np.array([0,0,.012*np.sin(np.pi*u)]) for u in np.linspace(.15,1,12)]; C=snap(q); d,u=dline(P,C); body_=ST(0,.18,u)*ST(1.02,.93,u)
        amp+=m1*(.0046*G(d,.0085)-.0016*G(d-.0185,.008))*body_*(P[:,2]>-.05) # the long muscle from behind the ear to the breastbone
        K=np.asarray(clav)*S; C=snap(K+np.array([0,.004,.012])); d,u=dline(P,C); e=ST(0,.10,u)*ST(1.,.84,u); up=P-C[np.array([0])]; amp+=m1*.0040*G(d,.0068)*e # collarbone
        C2=snap(np.asarray(clav)[2:-3]*S+np.array([0,.022,.004])); d,u=dline(P,C2); amp-=m1*.0042*G(d,.0115)*ST(0,.2,u)*ST(1,.75,u) # hollow above it
    ly=ny+span*(.60 if male else .58); r=P-np.array([0,ly,zf(ly)]); amp+=(.0062 if male else .0016)*np.exp(-((r[:,0]/.0085)**2+((r[:,1])/.011)**2+(r[:,2]/.03)**2)); r=P-np.array([0,ly-.021,zf(ly-.021)]); amp+=(.0026 if male else .0008)*np.exp(-((r[:,0]/.011)**2+(r[:,1]/.008)**2+(r[:,2]/.03)**2))
    r=P-np.array([0,ny+.004,zf(ny+.004)]); amp-=(.0075 if male else .0052)*np.exp(-((r[:,0]/.0095)**2+(r[:,1]/.0105)**2+(r[:,2]/.03)**2)) # the notch
    amp*=1-face
    for _ in range(3): amp=amp+.5*(A@amp/deg-amp)
    return P+N*amp[:,None]
