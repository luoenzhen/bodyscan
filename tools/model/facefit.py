# Fit face shapes to the shading of the reference picture (nose, eyes, mouth, cheeks, jaw), on top of the measured proportions.
import sys,os,re,glob,json,numpy as np,time; from PIL import Image; from scipy import ndimage as ndi, sparse as sp
from faces import *; from fem import *
TD=D+'targets/'; SKIP=re.compile(r'age|epicanthus|ear-|dimples|mouth-laugh|philtrum-X|head-angle|head-trans|cleft|triangular|head-scale|head-fat|neck|double|nose-scale|eye-trans|eye-scale|eyes/.-eye-(height3|push)|nubian|hump-X|asym|nose-(compression|curve|trans|volume)|mouth-trans-(in|out|up|down)|mouth-scale|chin-(prognath|height|width|triangle)|eye-(bag-(in|out|height)|eyefold|height|corner)|philtrum|septumangle-decr|eyebrows-trans-up|forehead-(nubian|trans)|lowerlip-ext|upperlip-ext')
def names():
    o=[]
    for d in('forehead','eyebrows','nose','mouth','chin','cheek','eyes'):
        for f in sorted(glob.glob(TD+d+'/*.target')):
            n=d+'/'+os.path.basename(f)[:-7]
            if '/r-' in n or SKIP.search(n): continue
            o.append(n.replace('/l-','/%s-'))
    return o
def delta(n):
    P=np.zeros((len(base()),3)); [add(P,q,1.) for q in ([n%'l',n%'r'] if '%' in n else [n])]; return P*.1
bq=F[G=='body']; bvv=np.unique(bq)
def start(sex):
    if sex=='m': return X.copy(),X[bvv,1].max(),X[LM['chin'],1],Tm['head'][0]
    else:
        from fem import pose,shape; Xx,fx,_=pose(shape(cup=1.22,firm=.95)); cr=Xx[bvv,1].max(); chin=cr-.215; M=Tm['head'][0]*.915*fx[0]; nk=(1.38,1.405,1.455)
    Y,top,H=warp(Xx,sex,bvv,cr,chin,push=PUSH[sex],neck=nk); return Y,cr,chin,M
def build(sex):
    Y,cr,chin,M=start(sex); inv=-np.ones(len(Y),int); head=Y[:,1]>chin-.05; q=bq[head[bq].all(1)&(Y[bq][:,:,2].max(1)>-.03)]; vs=np.unique(q); inv[vs]=np.arange(len(vs)); q=inv[q]
    # two subdivision steps as one sparse matrix
    n=len(vs); S=sp.eye(n,format='csr')
    for _ in range(2):
        m=len(q); N_=S.shape[0]; e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); u,iv=np.unique(np.sort(e,1),axis=0,return_inverse=True); iv=iv.reshape(-1); cnt=np.bincount(iv)
        Fp=sp.coo_matrix((np.full(4*m,.25),(np.repeat(np.arange(m),4),q.ravel())),shape=(m,N_)).tocsr(); Mid=sp.coo_matrix((np.full(2*len(u),.5),(np.repeat(np.arange(len(u)),2),u.ravel())),shape=(len(u),N_)).tocsr()
        EF=sp.coo_matrix((np.ones(4*m),(iv,np.tile(np.arange(m),4))),shape=(len(u),m)).tocsr(); ii=cnt==2; Ep=sp.diags(np.where(ii,.5,1.))@Mid+sp.diags(np.where(ii,.25,0.))@(EF@Fp)
        VF=sp.coo_matrix((np.ones(4*m),(q.ravel(),np.repeat(np.arange(m),4))),shape=(N_,m)).tocsr(); nf=np.maximum(np.asarray(VF.sum(1)).ravel(),1); VE=sp.coo_matrix((np.ones(2*len(u)),(u.ravel(),np.repeat(np.arange(len(u)),2))),shape=(N_,len(u))).tocsr(); ne=np.maximum(np.asarray(VE.sum(1)).ravel(),1); bd=np.zeros(N_); bd[u[cnt!=2].ravel()]=1
        Vp=sp.diags((1-bd)/nf)@(sp.diags(1/nf)@(VF@Fp)+2*sp.diags(1/ne)@(VE@Mid)+sp.diags(nf-3)@sp.eye(N_)) + sp.diags(bd)@sp.eye(N_)
        S=sp.vstack([Vp,Ep,Fp]).tocsr()@S; E_=iv.reshape(4,m).T+N_; C_=np.arange(m)+N_+len(u); q=np.concatenate([np.stack([q[:,k],E_[:,k],C_,E_[:,(k-1)%4]],1) for k in range(4)])
    return Y,cr,chin,M,vs,S,q
W,Hh=104,128; CZ=[.085]
def shadow(P,q,K=48):
    import trimesh; t=np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); m=trimesh.Trimesh(P,t,process=False); n=m.vertex_normals; rng=np.random.default_rng(0); o=np.zeros(len(P)); f=np.nonzero(n[:,2]>-.1)[0]
    for _ in range(K):
        d=rng.normal(size=(len(f),3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d+n[f]*1.02; d/=np.linalg.norm(d,axis=1,keepdims=True); o[f]+=m.ray.intersects_any(P[f]+n[f]*6e-4,d)
    return 1-o/K
def render(P,T,cr,chin,L,eyes,eyeT,AO=1.):
    chin=(chin-CX)*CD/(CD-CZ[0])+CX; k=(905-100)/8/(cr-chin); I=np.full((Hh,W),np.nan); Zb=np.full(Hh*W,-9.); out=np.full(Hh*W,.94); nb=np.full(Hh*W,0)
    def nor(P,T): c=np.cross(P[T[:,2]]-P[T[:,0]],P[T[:,3]]-P[T[:,1]]); n=np.stack([sum(np.bincount(T[:,j],c[:,a],len(P)) for j in range(4)) for a in range(3)],1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    res=[]
    N=nor(P,T)
    aos=[np.broadcast_to(AO,len(P)),np.full(len(eyes),.6)]
    for (V_,N_,e) in((P,N,0),(eyes,eyeT,1)):
        s=CD/(CD-V_[:,2]); x=W/2+V_[:,0]*s*k; y=100/8+(cr-((V_[:,1]-CX)*s+CX))*k; res.append((x,y,V_[:,2],N_,np.full(len(V_),e)))
    x,y,z,Nn,e=[np.concatenate([r[i] for r in res]) for i in range(5)]
    ao_=np.concatenate(aos); f=Nn[:,2]>.02; ao_=ao_[f]; x,y,z,Nn,e=x[f],y[f],z[f],Nn[f],e[f]
    ld=np.array([0,np.sin(L[0]),np.cos(L[0])]); sh=L[1]+L[2]*np.clip(Nn@ld,0,1)**L[3]+L[4]*np.clip(Nn[:,2],0,1)**2; sh=sh*ao_**1.3; sh=np.where(e>0,sh*.5,sh)
    ix=np.floor(x).astype(int); iy=np.floor(y).astype(int); ok=(ix>=0)&(iy>=0)&(ix<W)&(iy<Hh); ix,iy,z,sh=ix[ok],iy[ok],z[ok],sh[ok]; id_=iy*W+ix
    zm=np.full(W*Hh,-9.); np.maximum.at(zm,id_,z); keep=z>zm[id_]-.004; w=np.bincount(id_[keep],minlength=W*Hh); v=np.bincount(id_[keep],sh[keep],minlength=W*Hh); vv,ww=ndi.gaussian_filter(v.reshape(Hh,W),.7),ndi.gaussian_filter(w.astype(float).reshape(Hh,W),.7); im=np.where(w.reshape(Hh,W)>0,v.reshape(Hh,W)/np.maximum(w.reshape(Hh,W),1),np.where(ww>.25,vv/np.maximum(ww,1e-6),.94)); return im,(w>0).reshape(Hh,W)
if __name__=='__main__':
    LW,LS=float(os.environ.get('LW','1.1')),float(os.environ.get('LS','1.3')); nm=names(); DD=[delta(n) for n in nm]; print(len(nm),'shapes'); eyq=F[np.isin(G,['helper-l-eye','helper-r-eye'])]; eyv=np.unique(eyq); ref=Image.open('raw/f/ref.png').convert('L'); sheet=[]
    for sex in sys.argv[1:] or ['f','m']:
        Y,cr,chin,M,vs,S,q=build(sex); cr0=cr; _h=Y[bvv]; _h=_h[_h[:,1]>chin]; print('image crown',cr.round(4),'of',cr0.round(4),'chin z',Y[LM['chin'],2].round(3)); R=np.asarray(ref.crop((0,0,832,1024) if sex=='f' else (848,0,1680,1024)).resize((W,Hh),Image.BOX)).astype(float)/255
        cx={'f':383,'m':424}[sex]/8-W/2; R=ndi.shift(R,(0,-cx),order=1,mode='nearest'); 
        cen=Y[eyv]; eN=np.zeros_like(cen); 
        for s in(1,-1): m=cen[:,0]*s>0; c=cen[m].mean(0); eN[m]=(cen[m]-c)/np.linalg.norm(cen[m]-c,axis=1,keepdims=True)
        B=np.stack([(d[vs]@M.T) for d in DD]); use=np.abs(B).max((1,2))>2e-4; B=B[use]; nn=[n for n,u in zip(nm,use) if u]; n=len(nn); SB=np.stack([S@b for b in B]); P0=S@Y[vs]
        # soft strokes on the nose and around it, for what the ready-made shapes lack
        Hm=cr-chin; Hi=cr-((chin-CX)*CD/(CD-CZ[0])+CX); zt=Y[LM['tip'],2]; ST=[]; 
        for (ax,ay,rx,ry) in [(.0,.47,.03,.05),(.045,.49,.025,.05),(0,.55,.026,.045),(.05,.56,.026,.045),(0,.615,.030,.030),(.045,.62,.020,.030),(.075,.645,.022,.025),(.035,.672,.018,.014),(0,.680,.022,.016),(.10,.64,.022,.035),(.10,.60,.03,.04),(.16,.60,.05,.045),(.15,.44,.07,.022),(.15,.53,.06,.022),(.0,.73,.03,.02),(.06,.77,.03,.016),(0,.775,.03,.014),(0,.835,.05,.014),(0,.885,.05,.018),(.11,.80,.022,.022),(.17,.70,.05,.05),(.20,.82,.05,.05),(.07,.95,.05,.03)]:
            PI=np.c_[P0[:,0]*CD/(CD-P0[:,2]),(P0[:,1]-CX)*CD/(CD-P0[:,2])+CX]; yy=cr-ay*Hi; dz=np.zeros(len(P0)); 
            for s in((1,-1) if ax else (1,)): dz+=np.exp(-(((PI[:,0]-s*ax*Hi)/(rx*Hi))**2+((PI[:,1]-yy)/(ry*Hi))**2))*(P0[:,2]>.02)
            ST.append(dz)
        ST=np.array(ST)*.01; ns=len(ST); yy,xx=np.mgrid[0:Hh,0:W]; fy=(yy-100/8)/((905-100)/8); fx_=np.abs(xx-W/2+.5)/((905-100)/8)
        wt=((fy>.425)&(fy<.96)&(fx_<np.interp(fy,REF[sex]['YF'],REF[sex]['XF'])-.045)).astype(float); wt*=1+2.2*np.exp(-((fx_/.11)**4+((fy-.60)/.11)**4))+.8*np.exp(-((fx_/.16)**4+((fy-.80)/.07)**4)); wt=np.sqrt(wt)
        bl=lambda a:ndi.gaussian_filter(a,1.25); Rb=bl(R)
        MW=np.array([(3.2 if sex=='m' else 1.5) if ('mouth/' in a) else (2.6 if sex=='m' and re.search('nose-base|nostrils|septum|cheek-(volume|inner)',a) else 1.) for a in nn]); wt=wt*(1-.75*(sex=='m')*np.exp(-((fx_/.16)**4+((fy-.755)/.035)**4)))
        def im(z):
            w=z[:n]; s=z[n:n+ns]; P=P0+np.tensordot(w,SB,1); P[:,2]+=s@ST; I,_=render(P,q,cr,chin,z[n+ns:n+ns+5],cen,eN,AOv[0]); return I
        def res(z): return np.r_[((bl(im(z))-Rb)*wt).ravel()*3.,z[:n]*LW*MW,z[n:n+ns]*LS]
        AOv=[shadow(P0,q)]
        z=np.r_[np.zeros(n+ns),.55,.10,.45,1.5,.12]; lo=np.r_[np.zeros(n),-np.ones(ns)*.9,.0,0,.0,.8,0]; hi=np.r_[np.full(n,.75),np.ones(ns)*.9,1.1,.4,1.4,4,.6]; t0=time.time(); mu=.3; r=res(z); print(sex,'start',(r@r).round(3),n,ns)
        for it in range(16):
            J=np.zeros((len(r),len(z))); 
            for i in range(len(z)):
                h=.08 if i<n+ns else .03; h=-h if z[i]+h>hi[i] else h; z2=z.copy(); z2[i]+=h; J[:,i]=(res(z2)-r)/h
            for _ in range(5):
                A_=J.T@J+mu*np.eye(len(z)); free=np.ones(len(z),bool); d=np.zeros(len(z))
                for _k in range(4): # bounds
                    d[:]=0; d[free]=np.linalg.solve(A_[np.ix_(free,free)],-(J.T@r)[free]); z2=np.clip(z+d,lo,hi); bad=((z<=lo)&(d<0))|((z>=hi)&(d>0)); 
                    if not (bad&free).any(): break
                    free&=~bad
                r2=res(z2)
                if r2@r2<r@r: z,r,mu=z2,r2,mu*.5; break
                mu*=3
            else: break
            if it in(3,7): P_=P0+np.tensordot(z[:n],SB,1); P_[:,2]+=z[n:n+ns]@ST; AOv[0]=shadow(P_,q); r=res(z)
            print(it,(r@r).round(3),round(time.time()-t0),flush=True)
        print([(a,round(float(b),2)) for a,b in zip(nn,z[:n]) if b>.04]); print('strokes',z[n:n+ns].round(2),'light',z[n+ns:].round(2))
        # as a displacement of the base mesh
        dY=np.zeros_like(Y); dY[vs]=np.tensordot(z[:n],B,1); k=Y[vs]; 
        sub=np.zeros(len(vs)); kI=np.c_[k[:,0]*CD/(CD-k[:,2]),(k[:,1]-CX)*CD/(CD-k[:,2])+CX]
        for (ax,ay,rx,ry),a in zip([(.0,.47,.03,.05),(.045,.49,.025,.05),(0,.55,.026,.045),(.05,.56,.026,.045),(0,.615,.030,.030),(.045,.62,.020,.030),(.075,.645,.022,.025),(.035,.672,.018,.014),(0,.680,.022,.016),(.10,.64,.022,.035),(.10,.60,.03,.04),(.16,.60,.05,.045),(.15,.44,.07,.022),(.15,.53,.06,.022),(.0,.73,.03,.02),(.06,.77,.03,.016),(0,.775,.03,.014),(0,.835,.05,.014),(0,.885,.05,.018),(.11,.80,.022,.022),(.17,.70,.05,.05),(.20,.82,.05,.05),(.07,.95,.05,.03)],z[n:n+ns]):
            for s in((1,-1) if ax else (1,)): sub+=a*.01*np.exp(-(((kI[:,0]-s*ax*Hi)/(rx*Hi))**2+((kI[:,1]-(cr-ay*Hi))/(ry*Hi))**2))*(k[:,2]>.02)
        dY[vs,2]+=sub; _e=np.concatenate([bq[:,[0,1]],bq[:,[1,2]],bq[:,[2,3]],bq[:,[3,0]]]); _A=sp.coo_matrix((np.ones(2*len(_e)),(np.r_[_e[:,0],_e[:,1]],np.r_[_e[:,1],_e[:,0]])),shape=(len(Y),)*2).tocsr(); _d=np.maximum(np.asarray(_A.sum(1)).ravel(),1); _w=np.where(Y[:,1]>chin-.03,1.,0)[:,None]
        for _ in range(3): dY=dY+.5*_w*(_A@dY/_d[:,None]-dY)
        np.savez(f'raw/f/fit_{sex}.npz',d=dY)
        big=lambda a:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).resize((624,768),Image.BICUBIC)); g=grey(*cc2(Y+dY,bq),Y+dY*0,eyq,cr,chin); g=np.asarray(Image.fromarray(g).resize((624,768),Image.LANCZOS)); g2=np.asarray(Image.fromarray(grey(*cc2(Y+dY,bq),Y,eyq,cr,chin,yaw=.6)).resize((624,768),Image.LANCZOS)); sheet.append(np.hstack([big(Rb),big(bl(im(z))),big(im(z)),g,g2]))
    Image.fromarray(np.vstack(sheet)).save('raw/f/fit.png')
