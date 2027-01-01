# Put measured face points where they are in the reference picture (front view), on a posed mesh in metres.
import numpy as np, json; from scipy.interpolate import RBFInterpolator
LM=json.load(open('/home/claude/build/raw/face_lm.json')); CX=.857; CD=3.88
REF={ # share of head height measured down from the crown; x as a share of head height
 'f':dict(TG=dict(inn=(.086,.498),out=(.222,.484),up=(None,.463),lo=(None,.512),ala=(.071,.648),sub=(0,.664),tip=(0,.618),lipT=(0,.750),stom=(0,.785),lipB=(0,.850),corner=(.117,.786)),
   YF=[.10,.172,.276,.38,.44,.484,.589,.693,.74,.797,.849,.90,.953,.982],XF=[.229,.288,.333,.341,.341,.335,.324,.307,.295,.277,.252,.222,.172,.122],EAR=(.483,.698,.400)),
 'm':dict(TG=dict(inn=(.088,.472),out=(.230,.469),up=(None,.445),lo=(None,.491),ala=(.081,.664),sub=(0,.688),tip=(0,.634),lipT=(0,.742),stom=(0,.769),lipB=(0,.830),corner=(.121,.780)),
   YF=[.10,.172,.276,.38,.44,.484,.589,.693,.74,.797,.849,.90,.953,.982],XF=[.252,.306,.342,.354,.354,.351,.339,.322,.308,.294,.278,.250,.200,.145],EAR=(.486,.705,.413))}
def warp(X,sex,body,crownY,chinY,neck=(1.385,1.40,1.45),push=(),depth=()):
    """X: posed vertices in metres (all of them). push: (centre,radii,move) soft sculpting strokes, mirrored, in head units from the crown"""
    R=REF[sex]; TG,YF,XF=R['TG'],R['YF'],np.array(R['XF'])*.955; X=X.copy(); ears=np.array(LM['ears']); n0,n1,n2=neck
    pr=lambda P:np.c_[P[:,0]*CD/(CD-P[:,2]),(P[:,1]-CX)*CD/(CD-P[:,2])+CX]
    isear=np.zeros(len(X),bool); isear[ears]=True; head=body[X[body,1]>n2-.01]
    ye=X[[LM['inn'],LM['out']],1].mean(); yc=X[LM['chin'],1]; c0=(ye-chinY)/(ye-yc); y=X[:,1]
    dy=np.where(y>ye,0,np.where(y>yc-.012,(ye-y)*(1-c0),(ye-yc+.012)*(1-c0)*np.clip((y-n0)/(yc-.012-n0),0,1))); near=np.clip((.14-np.abs(X[:,0]))/.03,0,1); X[:,1]+=dy*near
    for it in range(4):
        p=pr(X); top=p[head,1].max(); czh=X[LM['chin'],2]; cy=(chinY-CX)*CD/(CD-czh)+CX; H=top-cy; C=[];D_=[]
        def add(i,x,y,w=1.):
            s=CD/(CD-X[i,2]); d=np.zeros(3)
            if x is not None: d[0]=np.sign(X[i,0])*x*H/s-X[i,0] if x else -X[i,0]
            if y is not None: d[1]=(top-y*H-CX)/s+CX-X[i,1]
            C.append(X[i]); D_.append(d)
            if abs(X[i,0])>.002: C.append(X[i]*[-1,1,1]); D_.append(d*[-1,1,1])
        for k,(x,y_) in TG.items(): add(LM[k],x,y_)
        add(LM['chin'],0,1.)
        for y_,x in zip(YF,XF):
            Y=top-y_*H; c=[i for i in head if X[i,0]>0 and not isear[i] and abs(p[i,1]-Y)<.006 and X[i,2]>(-.055 if y_>.46 else -.2)]
            if not c: continue
            i=max(c,key=lambda i:p[i,0]); d=np.array([x*H*(CD-X[i,2])/CD-X[i,0],0,0]); C+=[X[i],X[i]*[-1,1,1]]; D_+=[d,d*[-1,1,1]]
        for q in body[(X[body,1]<n1+.045)&(X[body,1]>n1)&(np.abs(X[body,0])<.075)][::6]: C.append(X[q]); D_.append(np.zeros(3))
        for q in body[(X[body,2]<-.06)&(X[body,1]>n2+.09)&(np.abs(X[body,0])<.035)][::9]: C.append(X[q]); D_.append(np.zeros(3))
        Ca=np.array(C);Da=np.array(D_); _,u=np.unique(Ca.round(5),axis=0,return_index=True); f=RBFInterpolator(Ca[u],Da[u],kernel='linear',smoothing=1e-3,degree=0)
        m=X[:,1]>n1; k=np.clip((X[m,1]-n1)/(n2-n1),0,1)[:,None]; k=k*k*(3-2*k); k=k*np.clip((.13-np.abs(X[m,:1]))/.03,0,1); X[m]+=f(X[m])*k
    print('largest correction left mm',round(np.abs(Da).max()*1000,1),'head height',round(H,4))
    p=pr(X); top=p[head,1].max(); H=top-((chinY-CX)*CD/(CD-X[LM['chin'],2])+CX)
    zf=X[LM['tip'],2]
    for (cx,cy_,cz),(rx,ry,rz),(mx,my,mz) in push: # cz measured back from the nose tip
        for s in((1,-1) if cx or mx else (1,)):
            c=np.array([s*cx*H,top-cy_*H,zf-cz*H]); w=np.exp(-(((X-c)/(np.array([rx,ry,rz])*H))**2).sum(1)); w*=(X[:,1]>n2); X+=w[:,None]*np.array([s*mx,my,mz])*H
    ew=np.zeros(len(X))
    for i,k in LM['earw']: ew[i]=k
    e0,e1,ex=R['EAR']; b0,b1=X[ears].min(0),X[ears].max(0); y0,y1=top-e1*H,top-e0*H; xin=np.median(X[ears,0])-.004; sc=(y1-y0)/(b1[1]-b0[1]); sx=(ex*H-xin)/(b1[0]-xin)
    T_=np.c_[np.sign(X[:,0])*(xin+(np.abs(X[:,0])-xin)*np.where(np.abs(X[:,0])>xin,sx,1)),y0+(X[:,1]-b0[1])*sc,X[:,2]]; X2=X+(T_-X)*ew[:,None]
    mi=np.array(LM['mir']); r_=(X2[:,0]<0)&(X[:,1]>n1); X2[r_]=X2[mi[r_]]*[-1,1,1]; return X2,top,H
PUSH={'f':[((.15,.495,.12),(.085,.035,.08),(0,0,-.016)),((.15,.43,.10),(.10,.035,.12),(0,.006,.006)),((.17,.60,.14),(.07,.05,.10),(.008,.004,.014)),((.0,.775,.06),(.07,.025,.08),(0,0,.010)),((.0,.83,.06),(.07,.025,.08),(0,0,.010)),((.20,.72,.18),(.06,.06,.10),(-.006,0,-.010)),((0,.97,.1),(.07,.05,.1),(0,0,.010))],
      'm':[((.13,.435,.10),(.13,.045,.12),(0,-.004,.015)),((.15,.485,.12),(.085,.032,.08),(0,0,-.020)),((.0,.45,.08),(.05,.05,.1),(0,0,.010)),((.18,.60,.14),(.06,.045,.10),(.008,.0,.016)),((.20,.72,.18),(.05,.06,.10),(-.004,0,-.014)),((.10,.96,.12),(.09,.05,.12),(.004,-.002,.020)),((.0,.97,.1),(.06,.05,.1),(0,0,.014)),((.26,.86,.30),(.06,.06,.12),(.012,-.006,0))]}
# ---- preview in the picture's own light ----
def cc2(P,Q):
    for _ in range(2):
        n=len(P); fp=P[Q].mean(1); e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); u,inv=np.unique(np.sort(e,1),axis=0,return_inverse=True); inv=inv.reshape(-1); m=len(Q); cnt=np.bincount(inv); sf=np.zeros((len(u),3)); np.add.at(sf,inv,fp[np.tile(np.arange(m),4)]); mid=P[u].mean(1); ep=np.where((cnt==2)[:,None],(P[u].sum(1)+sf)/4,mid)
        F_=np.zeros((n,3)); nf=np.zeros(n); R=np.zeros((n,3)); ne=np.zeros(n)
        for k in range(4): np.add.at(F_,Q[:,k],fp); np.add.at(nf,Q[:,k],1)
        for k in(0,1): np.add.at(R,u[:,k],mid); np.add.at(ne,u[:,k],1)
        nf=np.maximum(nf,1); ne=np.maximum(ne,1); F_/=nf[:,None]; R/=ne[:,None]; vp=(F_+2*R+(nf-3)[:,None]*P)/nf[:,None]; bd=np.zeros(n,bool); bd[u[cnt!=2].ravel()]=True; vp[bd]=P[bd]
        P=np.concatenate([vp,ep,fp]); E_=inv.reshape(4,m).T+n; C_=np.arange(m)+n+len(u); Q=np.concatenate([np.stack([Q[:,k],E_[:,k],C_,E_[:,(k-1)%4]],1) for k in range(4)])
    return P,Q
def grey(P,Q,eyesP,eyesQ,crown,chin,W=832,H=1024,px0=100,px1=905,yaw=0.,soft=0):
    """numpy z-buffer render, head framed like the enlarged picture"""
    import trimesh
    cz=.085; chin=(chin-CX)*CD/(CD-cz)+CX; k=(px1-px0)/(crown-chin); c,s=np.cos(yaw),np.sin(yaw); Rm=np.array([[c,0,-s],[0,1,0],[s,0,c]]); cen=np.array([0,0,-.01]); Img=np.full((H,W),240.); Z=np.full((H,W),-9.)
    for V_,q,eye in((P,Q,0),(eyesP,eyesQ,1)):
        t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); t=t[V_[t][:,:,1].max(1)>chin-.06]; A=(V_-cen)@Rm.T; A=A.copy(); pers=CD/(CD-A[:,2]); A[:,0]*=pers; A[:,1]=(A[:,1]-CX)*pers+CX; n=np.cross(A[t[:,1]]-A[t[:,0]],A[t[:,2]]-A[t[:,0]]); vn=np.zeros_like(A); [np.add.at(vn,t[:,j],n) for j in range(3)]; vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12
        N=vn; lam=np.clip(N@np.array([0,.62,.78]),0,1); fr=np.clip(N[:,2],0,1); I=255*np.clip(.05+.16*fr+.72*lam**1.6*fr**.9,0,1); I=I*(.45 if eye else 1); px=np.c_[W/2+A[:,0]*k,px0+(crown-(A[:,1]))*k]
        for a in t:
            q3=px[a]; x0,y0=np.floor(q3.min(0)).astype(int); x1,y1=np.ceil(q3.max(0)).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,H-1)
            if x1<x0 or y1<y0: continue
            d=(q3[1,0]-q3[0,0])*(q3[2,1]-q3[0,1])-(q3[2,0]-q3[0,0])*(q3[1,1]-q3[0,1])
            if abs(d)<1e-9: continue
            gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); w1=((gx-q3[0,0])*(q3[2,1]-q3[0,1])-(q3[2,0]-q3[0,0])*(gy-q3[0,1]))/d; w2=((q3[1,0]-q3[0,0])*(gy-q3[0,1])-(gx-q3[0,0])*(q3[1,1]-q3[0,1]))/d; w0=1-w1-w2; z=w0*A[a[0],2]+w1*A[a[1],2]+w2*A[a[2],2]; m=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)&(z>Z[y0:y1+1,x0:x1+1]); Z[y0:y1+1,x0:x1+1][m]=z[m]; Img[y0:y1+1,x0:x1+1][m]=(w0*I[a[0]]+w1*I[a[1]]+w2*I[a[2]])[m]
    return Img.astype(np.uint8)
if __name__=='__main__':
    import sys; from fem import *; from PIL import Image
    P,fx,_=pose(shape()); b=np.unique(F[G=='body']); ref=Image.open('raw/f/ref.png').convert('L'); S=Image.new('L',(840*4,1024*2))
    import io,contextlib
    eyq=F[np.isin(G,['helper-l-eye','helper-r-eye'])]; bq=F[G=='body']
    for r,(sex,Xx) in enumerate((('f',P),('m',X))):
        cr=Xx[b,1].max(); ch0=Xx[LM['chin'],1]; print(sex,'crown',cr.round(4),'chin now',ch0.round(4)); chin=1.478 if sex=='m' else cr-.215
        Y,top,H=warp(Xx,sex,b,cr,chin,push=PUSH[sex],neck=(1.385,1.40,1.45) if sex=='m' else (1.38,1.405,1.455))
        A,Q=cc2(Y,bq); g=grey(A,Q,Y,eyq,cr,chin); g2=grey(A,Q,Y,eyq,cr,chin,yaw=.6); g0=grey(*cc2(Xx,bq),Xx,eyq,cr,ch0)
        S.paste(ref.crop((0,0,832,1024) if sex=='f' else (848,0,1680,1024)),(0,1024*r)); 
        S.paste(Image.fromarray(g).resize((52,64),Image.BOX).resize((832,1024),Image.LANCZOS),(840,1024*r)); S.paste(Image.fromarray(g),(1680,1024*r)); S.paste(Image.fromarray(g2),(2520,1024*r))
    S.save('raw/f/faces.png')
