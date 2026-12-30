# Move the face, smoothly, so that measured points land where they are on the reference picture (seen through the same camera).
import numpy as np, json; from scipy.interpolate import RBFInterpolator; from scipy.spatial import cKDTree
CAM=np.array([0,.857,3.88]); LM=json.load(open('/home/claude/build/raw/face_lm.json'))
TG=dict(inn=(.093,.497),out=(.240,.492),up=(None,.463),lo=(None,.519),ala=(.074,.702),sub=(0,.722),tip=(0,.676),lipT=(0,.793),stom=(0,.820),lipB=(0,.862),corner=(.114,.811))
YF=np.array([.10,.172,.276,.38,.484,.589,.693,.797,.849,.90,.953,.982]); XF=np.array([.262,.318,.346,.354,.347,.333,.316,.290,.278,.258,.212,.150])
def warp(V,M,t,body,crownY,chinY,ears,quads,skull=None):
    """V head vertices in base units; X=V@M.T+t metres"""
    X=V@M.T+t; pr=lambda P:np.c_[P[:,0]*3.88/(3.88-P[:,2]),(P[:,1]-.857)*3.88/(3.88-P[:,2])+.857]
    total=np.zeros_like(X); head=body[(X[body,1]>1.44)]; isear=np.zeros(len(V),bool); isear[ears]=True
    # first the whole lower face, jaw and all, shortened to the length of the real jaw; the neck takes up the slack
    ye=X[[LM['inn'],LM['out']],1].mean(); yc=X[LM['chin'],1]; c0=(ye-chinY)/(ye-yc); y=X[:,1]; print('lower face scale',round(c0,3),'chin',round(yc,4),'->',round(chinY,4))
    dy=np.where(y>ye,0,np.where(y>yc-.012,(ye-y)*(1-c0),(ye-yc+.012)*(1-c0)*np.clip((y-1.385)/(yc-.012-1.385),0,1))); near=np.clip((.14-np.abs(X[:,0]))/.03,0,1); isear0=np.zeros(len(V),bool); isear0[ears]=True; isear0[[i for i in body if 0]]=True
    X[:,1]+=dy*near
    for it in range(4):
        p=pr(X); top=p[head,1].max(); czh=X[LM['chin'],2]; cy=(chinY-.857)*3.88/(3.88-czh)+.857; H=top-cy; C=[];D=[]
        def add(i,x,y,w=1.):
            s=3.88/(3.88-X[i,2]); d=np.zeros(3)
            if x is not None: d[0]=np.sign(X[i,0])*x*H/s-X[i,0] if x else -X[i,0]
            if y is not None: d[1]=(top-y*H-.857)/s+.857-X[i,1]
            C.append(X[i]); D.append(d); 
            if abs(X[i,0])>.002: C.append(X[i]*[-1,1,1]); D.append(d*[-1,1,1])
        for k,(x,y) in TG.items(): add(LM[k],x,y)
        
        add(LM['chin'],0,1.)
        # face outline
        for y,x in zip(YF,XF):
            Y=top-y*H; c=[i for i in head if X[i,0]>0 and not isear[i] and abs(p[i,1]-Y)<.006 and X[i,2]>-.055]
            if not c: continue
            i=max(c,key=lambda i:p[i,0]); tx=x*H*(3.88-X[i,2])/3.88; d=np.array([tx-X[i,0],0,0]); C+= [X[i],X[i]*[-1,1,1]]; D+=[d,d*[-1,1,1]]
        # ears as a block
        # still points: crown, back, and the neck
        for q in body[(X[body,1]<1.445)&(X[body,1]>1.40)&(np.abs(X[body,0])<.075)][::6]: C.append(X[q]); D.append(np.zeros(3))
        bk=body[(X[body,2]<-.06)&(X[body,1]>1.54)][::9]; [ (C.append(X[q]),D.append(np.zeros(3))) for q in bk]
        C=np.array(C);D=np.array(D); _,u=np.unique(C.round(5),axis=0,return_index=True); f=RBFInterpolator(C[u],D[u],kernel='linear',smoothing=1e-3,degree=0)
        m=X[:,1]>1.40; k=np.clip((X[m,1]-1.40)/.05,0,1)[:,None]; k=k*k*(3-2*k); k*=np.clip((.13-np.abs(X[m,:1]))/.03,0,1); X[m]+=f(X[m])*k
        print('warp',it,'max move mm',round(np.abs(D).max()*1000,1),'H',round(H,4))
    ew=np.zeros(len(V)); 
    for i,k in LM['earw']: ew[i]=k
    p=pr(X); top=p[head,1].max(); czh=X[LM['chin'],2]; H=top-((chinY-.857)*3.88/(3.88-czh)+.857); e=ears; b0,b1=X[e].min(0),X[e].max(0); y0,y1=top-.768*H,top-.497*H; xin=np.median(X[e,0])-.004
    sc=(y1-y0)/(b1[1]-b0[1]); sx=(.417*H-xin)/(b1[0]-xin); print('ear scale',round(sc,3),round(sx,3)); T_=np.c_[np.sign(X[:,0])*(xin+(np.abs(X[:,0])-xin)*np.where(np.abs(X[:,0])>xin,sx,1)), y0+(X[:,1]-b0[1])*sc, X[:,2]]
    X2=X+(T_-X)*ew[:,None]; mi=np.array(LM['mir']); r_=(X2[:,0]<0)&(X[:,1]>1.40); X2[r_]=X2[mi[r_]]*[-1,1,1]
    # mirror the left ear onto the right
    return (X2-t)@np.linalg.inv(M).T
