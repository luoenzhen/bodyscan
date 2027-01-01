# The organs a woman has and the atlas man has not: modelled for Bodyscan from Gray's proportions. Positions of the pelvic ones are given in the man's pelvis, then warped with everything else.
import numpy as np; from skimage import measure; import fast_simplification as fs
def field(caps,lo,hi,h,k=.004): # smooth union of round cones (a,b,ra,rb)
    dim=np.ceil((hi-lo)/h).astype(int)+1; g=np.stack(np.meshgrid(*[lo[i]+np.arange(dim[i])*h for i in range(3)],indexing='ij'),-1); acc=np.zeros(dim)
    for a,b,ra,rb in caps:
        a,b=np.asarray(a,float),np.asarray(b,float); R=max(ra,rb)+6*k; c0=np.maximum(((np.minimum(a,b)-R-lo)/h).astype(int),0); c1=np.minimum(((np.maximum(a,b)+R-lo)/h).astype(int)+2,dim); sl=tuple(slice(x,y) for x,y in zip(c0,c1)); p=g[sl]
        if 0 in p.shape: continue
        ab=b-a; t=np.clip(((p-a)@ab)/max(ab@ab,1e-12),0,1); d=np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t); acc[sl]+=np.exp(np.clip(-d/k,-40,40))
    return g,-k*np.log(np.maximum(acc,1e-18))
def mesh(caps,h=.0011,k=.004,scale=None,n=None,pad=.02):
    P=np.array([c[:3] for q in caps for c in(q[0],q[1])],float); r=max(max(q[2],q[3]) for q in caps); lo,hi=P.min(0)-r-pad,P.max(0)+r+pad; g,f=field(caps,lo,hi,h,k); v,t,_,_=measure.marching_cubes(f.astype(np.float32),0,spacing=(h,)*3); v=v+lo; t=t[:,::-1]
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (v[t[:,0]]*c).sum()<0: t=t[:,::-1]
    if n and len(t)>n: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=n)
    return np.asarray(v,float),np.asarray(t)
def curve(pts,m=14):
    pts=np.array(pts,float); from scipy.interpolate import CubicSpline; u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; return CubicSpline(u,pts)(np.linspace(0,u[-1],m))
def chain(c,r): r=np.broadcast_to(r,len(c)); return [(c[i],c[i+1],r[i],r[i+1]) for i in range(len(c)-1)]
def pelvic():
    out=[]; cerv=np.array([0,.866,-.036]); isth=np.array([0,.883,-.028]); fund=np.array([0,.913,.006])
    body=[(isth,fund,.0085,.0165)]+[(isth+(fund-isth)*.35,fund+np.array([s*.016,.001,-.002]),.009,.0105) for s in(1,-1)]; v,t=mesh(body,k=.006,n=3600); ax=(fund-isth)/np.linalg.norm(fund-isth); nn=np.cross([1,0,0],ax); d=(v-isth)@nn; v=v-np.outer(d*.22,nn); out.append(('uterus','Uterus','',v,t))
    v,t=mesh([(isth,cerv,.0095,.0118),(cerv,cerv+np.array([0,-.004,.002]),.0118,.0095)],k=.003,n=1200); out.append(('uterus','Cervix of uterus','',v,t))
    vg=curve([cerv+[0,-.001,.001],[0,.845,-.031],[0,.822,-.016],[0,.797,.004]],12); v,t=mesh(chain(vg,.0105),k=.004,n=1800); tr=np.gradient(vg,axis=0); tr/=np.linalg.norm(tr,axis=1,keepdims=True); i=((v[:,None]-vg[None])**2).sum(2).argmin(1); nb=np.cross(np.array([1,0,0.]),tr[i]); dd=((v-vg[i])*nb).sum(1); v=v-nb*(dd*.55)[:,None]; out.append(('uterus','Vagina','',v,t))
    rng=np.random.default_rng(4)
    for s,sd in((1,'l'),(-1,'r')):
        S=np.array([s,1,1]); c=curve([np.array([.016,.915,.004])*S,np.array([.030,.922,.002])*S,np.array([.046,.922,-.008])*S,np.array([.060,.914,-.022])*S,np.array([.062,.900,-.030])*S],22); r=np.interp(np.linspace(0,1,22),[0,.3,.6,.85,1],[.0019,.0021,.0032,.0046,.0052]); caps=chain(c,r); e=c[-1]; dr=(c[-1]-c[-3]); dr/=np.linalg.norm(dr); o1=np.cross(dr,[0,0,1.]); o1/=np.linalg.norm(o1); o2=np.cross(dr,o1)
        for q in range(11): a=q/11*2*np.pi; w=np.cos(a)*o1+np.sin(a)*o2; m=e+w*.0052+dr*.004; caps+=[(e+w*.0035,m,.0017,.0014),(m,m+w*.0035+dr*(.0065+.002*rng.random()),.0014,.0009)]
        v,t=mesh(caps,h=.0008,k=.0011,n=2600); out.append(('uterus','Uterine tube',sd,v,t))
        o=np.array([.050,.897,-.022])*S; ax=np.array([.45*s,.85,.1]); ax/=np.linalg.norm(ax); v,t=mesh([(o-ax*.0075,o+ax*.0075,.0082,.0078)],k=.003,n=900); nn=np.cross(ax,[0,0,1.]); nn/=np.linalg.norm(nn); v=v-np.outer(((v-o)@nn)*.25,nn); u=(v-o); v=v+u/np.linalg.norm(u,axis=1,keepdims=True)*(.0006*np.sin(u@np.array([900,300,200.]))*np.cos(u@np.array([200,800,500.])))[:,None]; out.append(('uterus','Ovary',sd,v,t))
        lg=curve([np.array([.018,.905,.0])*S,np.array([.032,.902,-.010])*S,o],8); v,t=mesh(chain(lg,.0013),h=.0008,k=.001,n=400); out.append(('uterus','Ligament of ovary',sd,v,t))
    return out
def breast(S,N,L,NL,nip,rng):
    """lobes of gland fanning out from the nipple, kept between the chest wall and the skin"""
    from scipy.spatial import cKDTree
    ks,kl=cKDTree(S),cKDTree(L); s=np.sign(nip[0]); i=ks.query(nip)[1]; ax=np.array([s*.18,.02,1.]); ax/=np.linalg.norm(ax); u=np.cross([0,1.,0],ax); u/=np.linalg.norm(u); w=np.cross(ax,u); tip=nip-ax*.004
    def clamp(p,r):
        for _ in range(3):
            d,j=ks.query(p); h=(p-S[j])@N[j]; 
            if h>-(r+.0055): p=p-N[j]*(h+r+.0055)
            d,j=kl.query(p); h=(p-L[j])@NL[j]
            if h<r+.001 and h>-.03: p=p+NL[j]*(r+.001-h)
        return p
    caps=[]; duct=[]
    for q in range(19):
        a=q*2.39996; rad=.020+.034*np.sqrt((q+.5)/19); dep=.036-.016*(rad-.02)/.034; e=tip-ax*dep+(np.cos(a)*u+np.sin(a)*w*(1. if np.sin(a)>0 else .8))*rad; m=tip-ax*.013+(np.cos(a)*u+np.sin(a)*w)*rad*.28; c=curve([tip,m,(m+e)/2+ax*.004,e],12); c=np.array([clamp(p,.002) if k>2 else p for k,p in enumerate(c)]); duct+=chain(c[:8],np.linspace(.0009,.0014,8))
        for k in range(5,12):
            r=.0032+.0036*np.sin(np.pi*min(1,(k-4)/7.5)); p=clamp(c[k],r)
            for _ in range(4): o=rng.normal(size=3); o/=np.linalg.norm(o); g=clamp(p+o*r*.95,r*.62); caps.append((g,g+1e-5,r*.62,r*.62))
    v,t=mesh(caps,h=.0012,k=.0011,n=5200); v2,t2=mesh(duct,h=.0008,k=.0008,n=2200); return v,t,v2,t2
