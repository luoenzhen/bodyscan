import re
from fit import *
import trimesh
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
X=np.load('raw/Xeyes.npy'); z=np.load('raw/fitted.npz'); Y=z['Y'];Q=z['Q'];bv=z['bv']; uvQ=FT[G=='body']; face0=z['face']; ear0=z['ear']; fing0=z['fing']; hand0=z['hand']; fold0=z['fold']
hw0=Wt[bv][:,gs.index('head')]
# ---- one Catmull-Clark step ----
def cc(P,Q,attrs):
    n=len(P); fp=P[Q].mean(1); e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); es=np.sort(e,1); u,inv=np.unique(es,axis=0,return_inverse=True); inv=inv.reshape(-1); m=len(Q)
    fi=np.tile(np.arange(m),4); cnt=np.bincount(inv,minlength=len(u)); sf=np.zeros((len(u),3)); np.add.at(sf,inv,fp[fi]); mid=P[u].mean(1); ep=np.where((cnt==2)[:,None],(P[u].sum(1)+sf)/4,mid)
    F_=np.zeros((n,3)); nf=np.zeros(n); [ (np.add.at(F_,Q[:,k],fp),np.add.at(nf,Q[:,k],1)) for k in range(4)]; R=np.zeros((n,3)); ne=np.zeros(n); [ (np.add.at(R,u[:,k],mid),np.add.at(ne,u[:,k],1)) for k in (0,1)]
    F_/=nf[:,None]; R/=ne[:,None]; vp=(F_+2*R+(nf-3)[:,None]*P)/nf[:,None]; bd=np.zeros(n,bool); bd[u[cnt!=2].ravel()]=True; vp[bd]=P[bd]
    NP=np.concatenate([vp,ep,fp]); E_=inv.reshape(4,m).T+n; C_=np.arange(m)+n+len(u)
    NQ=np.concatenate([np.stack([Q[:,k],E_[:,k],C_,E_[:,(k-1)%4]],1) for k in range(4)])
    return NP,NQ,[np.concatenate([a,a[u].mean(1),a[Q].mean(1)]) for a in attrs]
def lin(U,Q):  # uv: plain midpoints, same face order
    n=len(U); e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); u,inv=np.unique(np.sort(e,1),axis=0,return_inverse=True); inv=inv.reshape(-1); m=len(Q); E_=inv.reshape(4,m).T+n; C_=np.arange(m)+n+len(u)
    return np.concatenate([U,U[u].mean(1),U[Q].mean(1)]),np.concatenate([np.stack([Q[:,k],E_[:,k],C_,E_[:,(k-1)%4]],1) for k in range(4)])
P,Q2,(hw,face,ear,fing,hand,fold,WG)=cc(Y,Q,[hw0,face0,ear0*1.,fing0,hand0,fold0,Wt[bv]]); U2,UQ2=lin(VT,uvQ)
tri=lambda q:np.concatenate([q[:,[0,1,2]],q[:,[0,2,3]]]); TT=tri(Q2)
def nrm(P):
    c=np.cross(P[TT[:,1]]-P[TT[:,0]],P[TT[:,2]]-P[TT[:,0]]); nn=np.zeros_like(P); [np.add.at(nn,TT[:,k],c) for k in range(3)]; return nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
# ---- pull muscle definition through: a sharper distance field, small steps ----
fz=np.load('raw/field.npz'); lo=fz['lo']; vx=.003
import os
if not os.path.exists('raw/field2.npy'):
    src=open('skin2.py').read().split("S|=ell((0,1.522")[0]+"S=ndi.binary_fill_holes(S)\n"; ns={}; exec(src,ns); S_=ns['S']; sd=np.clip(ndi.distance_transform_edt(~S_)-ndi.distance_transform_edt(S_),-30,30).astype(np.float32); np.save('raw/field2.npy',ndi.gaussian_filter(sd,1.5))
f2=np.load('raw/field2.npy'); n=len(P); e=np.concatenate([Q2[:,[0,1]],Q2[:,[1,2]],Q2[:,[2,3]],Q2[:,[3,0]]]); e=np.unique(np.sort(e,1),axis=0)
Ad=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); deg=np.asarray(Ad.sum(1)).ravel(); Ln=sp.eye(n)-sp.diags(1/deg)@Ad
soft=np.clip(1-hw*1.0,0,1)*np.clip(1-fing*1.4,0,1)*np.clip(1-hand*.9,0,1)*np.clip(1-fold*1.6,0,1)
LL=(Ln.T@sp.diags(1+300*(1-soft))@Ln).tocsc(); samp=lambda a,P:ndi.map_coordinates(a,((P-lo)/vx).T,order=1,mode='nearest')
for it in range(6):
    nn=nrm(P); f=samp(f2,P)-2.3; step=-(f*vx)[:,None]*nn*.75; step=np.clip(step,-.006,.006); pull=soft*.9; w=pull+.5*np.clip(hw*1.2,0,1)+1e-4; lu=splu((sp.diags(w)+4.5*LL).tocsc()); P=P+np.stack([lu.solve(pull*step[:,k]) for k in range(3)],1)
# soften the crease under the chin and in the armpits
crease=np.exp(-((P-[0,1.462,.045])**2/np.array([.05,.022,.035])**2).sum(1))
crease+=sum(1.6*np.exp(-((P-[s_*.050,1.500,-.002])**2/np.array([.02,.017,.032])**2).sum(1)) for s_ in(1,-1))
for _ in range(60): P=P-(.5*np.clip(crease,0,1))[:,None]*(Ln@P)
# superellipse from the forehead to the widest part of the skull: fills the hollow at the temples
_t=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); hd_v=(hw>.6)&(ear<.1)&(P[:,1]>1.56); ys=np.arange(1.56,1.70,.004)
_W=ndi.gaussian_filter1d(np.array([np.abs(P[hd_v&(np.abs(P[:,1]-y)<.006)&(P[:,2]<-.005)][:,0]).max() for y in ys]),2); _Z=ndi.gaussian_filter1d(np.array([P[hd_v&(np.abs(P[:,1]-y)<.006)&(np.abs(P[:,0])<.02)][:,2].max() for y in ys]),2)
W_=np.interp(P[:,1],ys,_W); Z_=np.interp(P[:,1],ys,_Z); q_=np.clip((P[:,2]+.03)/(Z_+.03),0,1); X_t=.985*W_*(1-q_**2.5)**(1/2.5); g_=np.where(hd_v,_t(1.578,1.605,P[:,1])*_t(1.70,1.68,P[:,1])*_t(.036,.050,np.abs(P[:,0]))*(P[:,2]>-.03),0); d_=np.clip(X_t-np.abs(P[:,0]),0,.010)*g_; [d_.__setitem__(slice(None),d_+.5*(hw>.5)*(Ad@d_/deg-d_)) for _ in range(40)]; print('temple fill mm',round(d_.max()*1000,1)); P[:,0]+=np.sign(P[:,0])*d_
# temples and skull: no ridge between forehead and side
_sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); sk_=np.clip((hw-.4)*4,0,1)*(1-np.clip(ear*2,0,1)*(P[:,1]<1.602))*np.maximum(_sm(.040,.056,np.abs(P[:,0])),_sm(1.635,1.655,P[:,1]))*_sm(1.555,1.585,P[:,1]); vol0=np.abs(P[:,0]).max()
for _ in range(70): P=P-(.5*sk_)[:,None]*(Ln@P); P=P+(.51*sk_)[:,None]*(Ln@P)*.92
_f=np.load('raw/f/skin0.npz'); P=_f['S'].copy(); hw_m=hw; from fbuild import warp as _W
def _wn(o): return [ _wn(x) for x in o ] if isinstance(o,list) else _W(np.asarray(o,float)[None])[0]
_nx={k:N[k] for k in N if k.startswith('Eax')}; _s={k[3:]:N['E'+k[3:]] for k in _nx}
for k in list(N):
    if k in _nx: N[k]=_W((_s[k[3:]]+_nx[k]/2)[None])[0]-_W((_s[k[3:]]-_nx[k]/2)[None])[0]
    else: N[k]=_wn(N[k] if isinstance(N[k],list) else N[k])
for k in list(A):
    if k.split('.')[0] in('Cephalic vein','Basilic vein','Median cubital vein','Dorsal venous network of hand','Dorsal venous arch of foot','Great saphenous vein','Median antebrachial vein'): A[k]=_W(A[k])
def chestband(p):
    x,y,zz=p[...,0],p[...,1],p[...,2]; top=1.345-.030*np.exp(-(x/.055)**2)*(zz>0)+.0*x; bot=1.145; strap=(np.abs(np.abs(x)-.082)<.022)&(y>1.25)&(y<1.47); d=np.minimum(top-y,y-bot); return np.where(strap,np.maximum(d,.022-np.abs(np.abs(x)-.082)),d)
# ---- landmarks on the final surface ----
near=lambda p:P[((P-p)**2).sum(1).argmin()]
def track(p0):  # a point given on the unposed mesh, found on the final one
    i=((V[bv]-p0)**2).sum(1).argmin(); return P[i]
nip=[track(bones['breast'+s_][1]) for s_ in('.L','.R')]; print('NIP',nip)
for c in nip: # covered by the top: no nipple relief
    k_=np.exp(-(np.linalg.norm(P-c,axis=1)/.025)**4)
    for _ in range(400): P=P-(.5*k_)[:,None]*(Ln@P)
eL,eR=[X[np.unique(F[G==g])].mean(0) for g in('helper-l-eye','helper-r-eye')]
from warp_face import LM
_ri=np.array([np.nonzero(bv==i)[0][0] for i in LM['ring'] if i in set(bv.tolist())]); _rp=P[_ri]; _c=_rp.mean(0); 
_R=.0140; _x=(_rp[:,0].min()+_rp[:,0].max())/2-.0006; _mid=np.abs(_rp[:,0]-_x)<.006; _y=(_rp[_mid,1].min()+_rp[_mid,1].max())/2
_dd=(_rp[:,0]-_x)**2+(_rp[:,1]-_y)**2; _ok=np.abs(_rp[:,0]-_x)<.0095; _z=float((_rp[_ok,2]-np.sqrt(_R**2-_dd[_ok])).min()-.0004); print('ring',_rp.round(4).tolist())
eL=np.array([_x,_y,_z]); eR=eL*[-1,1,1]; print('eyeball',eL.round(5),'lid gap mm',((np.linalg.norm(_rp-eL,axis=1)-_R)*1000).round(1))
nn=nrm(P)
# ---- shorts: a fitted garment, slightly raised ----
def shorts(p):
    x,y,zz=p[...,0],p[...,1],p[...,2]; waist=.965+.022*np.clip(-zz/.09,-1,1)+.012*(np.abs(x)/.15)**2; hem=.725+.03*np.clip((np.abs(x)-.04)/.1,0,1)
    d=np.minimum(waist-y,y-hem); return np.where(np.abs(x)<.205,d,-1.)
arm=sum(Wt[bv][:,i] for i,g in enumerate(gs) if g[:2] in('ha','l1','l2','ua') or re.match(r'f\d',g)); arm=np.concatenate([arm,np.zeros(len(P)-len(arm))]); 
_e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); _u=np.unique(np.sort(_e,1),axis=0); arm[len(Y):len(Y)+len(_u)]=arm[_u].mean(1); arm[len(Y)+len(_u):]=arm[Q].mean(1)
sd_=np.where(arm<.3,np.maximum(shorts(P),np.where(hw<.2,chestband(P),-1)),-1); P=P+nn*(np.clip(sd_/.006,0,1)*.0)[:,None]; nn=nrm(P)
def hairline(q):
    t_=np.arctan2(np.abs(q[:,0]),q[:,2]-.005); return np.interp(t_,[0,.5,.8,1.05,1.3,1.55,1.8,2.2,3.2],[1.659,1.657,1.648,1.637,1.606,1.6,1.59,1.535,1.5])
_ear=sum(np.exp(-(((P[:,0]-s_*.079)/.014)**2+((P[:,1]-1.573)/.036)**2+((P[:,2]+.006)/.026)**2)) for s_ in (1,-1)); _h=np.where(hw>.35,np.clip((P[:,1]-hairline(P)+.001)/.016,0,1),0)*(1-np.clip(_ear*2.2,0,1)); _h=_h*0
# ---- paint, texel by texel ----
R=2048; tU=tri(UQ2); pos=np.zeros((R,R,3),np.float32); nor=np.zeros((R,R,3),np.float32); aux=np.zeros((R,R,7),np.float32); cov=np.zeros((R,R),bool)
Pref=np.load('raw/Pref.npy'); at=np.c_[hw,arm,fing,face,Pref]
uv=U2*R; uv[:,1]=R-uv[:,1]
for a,b in zip(TT,tU):
    q=uv[b]; x0,y0=np.floor(q.min(0)-1).astype(int); x1,y1=np.ceil(q.max(0)+1).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,R-1);y1=min(y1,R-1)
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-9: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); w1=((gx-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(gy-q[0,1]))/d; w2=((q[1,0]-q[0,0])*(gy-q[0,1])-(gx-q[0,0])*(q[1,1]-q[0,1]))/d; w0=1-w1-w2
    m=(w0>-.02)&(w1>-.02)&(w2>-.02); 
    if not m.any(): continue
    B=np.stack([w0[m],w1[m],w2[m]],1).astype(np.float32); yy,xx=np.nonzero(m); yy+=y0; xx+=x0
    pos[yy,xx]=B@P[a]; nor[yy,xx]=B@nn[a]; aux[yy,xx]=B@at[a]; cov[yy,xx]=True
idx=np.nonzero(cov); p=pos[idx]; nr=nor[idx]; hw_,arm_,fg_,fc_=aux[idx].T[:4]; pf=aux[idx][:,4:]
PAINT='''rng=np.random.default_rng(3); vol=[rng.random((48,48,48)).astype(np.float32) for _ in range(3)]
def noise(p,s,k=0): return ndi.map_coordinates(vol[k],(p*s).T%48,order=1,mode='grid-wrap')
fbm=lambda p,s,k=0:(noise(p,s,k)*.5+noise(p,s*2.1,k)*.27+noise(p,s*4.3,k)*.15+noise(p,s*9,k)*.08)
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
pb=np.where((hw_>.35)[:,None],pf,p); blob=lambda c,r:np.exp(-((pb-np.array(c))**2/np.array(r)**2).sum(1))
tone=np.array([214,161,128.]); col=np.repeat(tone[None],len(p),0)
m1=fbm(p,22)-.5; m2=fbm(p,75,1)-.5; m3=noise(p,900,2)-.5
col+=m1[:,None]*[16,24,24]+m2[:,None]*[10,17,17]+m3[:,None]*[9,10,10]
def mixc(c,a): global col; col=col*(1-a[:,None])+np.array(c)*a[:,None]
red=np.zeros(len(p))
for s_ in(1,-1):
    red+=.55*blob([s_*.036,1.553,.075],[.02,.016,.03])+.5*blob([s_*.078,1.575,-.005],[.014,.035,.03])
for S in('l','r'):
    red+=.4*blob(N['K'+S]+[0,.0,.05],[.04,.05,.04])+.45*blob(N['E'+S]+[0,-.0,-.035],[.03,.035,.025])
    for f in range(1,6): red+=.35*blob(N[f'F{f}{S}'][1],[.011]*3)+.35*blob(N[f'F{f}{S}'][-1],[.012]*3)+.4*blob(N[f'T{f}{S}'][2],[.012]*3)
red+=.6*blob([0,1.557,.112],[.014,.013,.02])
mixc([222,124,108],np.clip(red,0,.9)*.52)
# palms and soles: paler and pinker
hn={S:np.cross(N['F2'+S][1]-N['F5'+S][1],N['W'+S]-N['F3'+S][1]) for S in('l','r')}
palm=np.zeros(len(p))
for S,s_ in(('l',1),('r',-1)):
    h_=hn[S]/np.linalg.norm(hn[S]); h_*=np.sign(h_[2]); inh=(np.sign(p[:,0])==s_)&(arm_>.4)&(p[:,1]<N['W'+S][1]-.004); palm=np.where(inh,sm(.05,.5,nr@h_),palm)
sole=(p[:,1]<.05)*sm(.35,.8,-nr[:,1]); mixc([238,178,160],np.clip(palm*.75+sole*.7,0,.8))
# chest, arms get a touch more sun than belly and inner thigh
sun=sm(.9,1.35,p[:,1])*sm(-.3,.6,nr[:,1]+.4*np.abs(nr[:,0])); mixc([214,158,122],sun*.25)
# faint veins, from the real vein layer
vn=np.concatenate([A[k] for k in A if k.split('.')[0] in('Cephalic vein','Basilic vein','Median cubital vein','Dorsal venous network of hand','Dorsal venous arch of foot','Great saphenous vein','Median antebrachial vein')]); dv,_=cKDTree(vn).query(p,distance_upper_bound=.02); mixc([150,140,140],np.where(np.isfinite(dv),np.exp(-(np.clip(dv-.0035,0,1)/.0032)**2),0)*.17)
for c in nip:
    continue
    d=np.linalg.norm((p-c)*[1,1,.7],axis=1)+m2*.004; mixc([150,92,76],(1-sm(.0085,.0125,d))*.75); mixc([134,78,66],(1-sm(.002,.0042,d))*.6)
nav=near([0,1.045,.12]); 

# ---- the face ----
fm=hw_>.35; x,y,zf=pf[:,0],pf[:,1],pf[:,2]; ax=np.abs(x); front=fm&(nr[:,2]>-.05)&(zf>.03)
wob=noise(p,260)*.0016-.0008
# lips
MY,MX=1.5123,.0258; t=np.clip(ax/MX,0,1); up=.0103*(1-t**2.2)-.0016*np.exp(-(ax/.004)**2)+.0004; dn=.0098*(1-t**2.6)+.0004
dl=np.where(y>MY,up-(y-MY),dn-(MY-y)); lip=np.where(front&(ax<MX+.002),sm(-.0011,.0013,dl+wob*.5),0); mixc([204,128,112],lip*.34); mixc([112,58,52],np.where(front&(ax<MX),np.exp(-((y-MY)/.0011)**2),0)*0)
lipl=noise(np.c_[x*3,y*.3,zf*.3],700)-.5; col+=(lip*lipl*0)[:,None]
# nostrils, inner corner of the eye, lids
mixc([96,52,46],np.where(front,np.exp(-(((ax-.0072)/.0036)**2+((y-1.5432)/.0026)**2)),0)*sm(.0,.5,-nr[:,1])*.8)
ex,ey=.03354,1.5907; dx_,dy_=ax-ex,y-ey; print('eye',ex,ey)
mixc([206,140,122],np.where(front,np.exp(-((dx_/.017)**2+((dy_+.001)/.0095)**2)),0)*.12)
lidu=ey+.0052*(1-np.clip(np.abs(dx_)/.0145,0,1)**2)-.0004+.08*dx_; mixc([120,76,60],np.where(front&(np.abs(dx_)<.0145),np.exp(-((y-lidu-.0004)/.0011)**2),0)*.35); lidd=ey-.0046*(1-np.clip(np.abs(dx_)/.0138,0,1)**2)+.05*dx_; mixc([92,60,52],np.where(front&(np.abs(dx_)<.0135),np.exp(-((y-lidd)/.0009)**2),0)*.15)
# brows: many short strokes on a front projection
S0=3000; W0=.2; im=Image.new('L',(S0,S0),0); dr=ImageDraw.Draw(im); px=lambda X_,Y_:((X_+W0/2)/W0*S0,(1.575+W0/2-Y_)/W0*S0)
for s_ in(1,-1):
    for k in range(560):
        u=rng.random(); bx=.0125+u*.037; cen=1.6095+.0062*np.sin(np.clip(u*1.25,0,1)*np.pi*.62)-.0095*max(0,u-.62)**1.5*2; th=.0043*(1-.72*u**1.6)*(.55+.45*min(1,u*7)); by=cen+rng.normal()*th*.45
        an=np.deg2rad((74-88*min(1,u*1.5))+rng.normal()*13); L_=.0052+rng.random()*.0035; a_=px(s_*bx,by); b_=px(s_*(bx+np.cos(an)*L_),by+np.sin(an)*L_); dr.line([a_,b_],fill=int(150+90*rng.random()),width=2)
im=np.asarray(im.filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32)/255; bx_,by_=px(x,y); br=np.where(front,ndi.map_coordinates(im,[by_,bx_],order=1,mode='constant'),0)*0; mixc([38,27,23],np.clip(br*1.15,0,.84))
# scalp: cropped hair with a natural hairline
th_=np.arctan2(ax,zf-.005); hl=np.interp(th_,[0,.5,.8,1.05,1.3,1.55,1.8,2.2,3.2],[1.659,1.657,1.648,1.637,1.606,1.6,1.59,1.535,1.5]); hl=hl+(fbm(p,95)-.5)*.013+(noise(p,900)-.5)*.004
earz=sum(np.exp(-(((x-s_*.079)/.012)**2+((y-1.573)/.034)**2+((zf+.006)/.024)**2)) for s_ in(1,-1)); hair=np.where(fm,sm(-.006,.011,y-hl),0)*(1-np.clip(earz*2.4,0,1))
side=np.where(fm&(ax>.055)&(zf>-.002)&(zf<.027)&(y>1.565)&(y<1.612),sm(-.002,.006,np.minimum(.0075-np.abs(zf-.0125),y-1.567)),0)*.75; hair=np.maximum(hair,side*(1-np.clip(earz*2.6,0,1)))
hair=hair*0; hn1=noise(p,1500,1); hn2=noise(p,3100,2); hd_=np.clip(hair*1.7-.9*(1-hair)*hn1,0,1); mixc(np.array([33,25,22]),np.clip(hd_*(.80+.16*hn1),0,.95)); col+=(hair*(hn2-.5)*20)[:,None]
# shaved beard shadow
bd=np.where(fm&(zf>.0),1,0)*np.clip(sm(1.536,1.515,y)+np.exp(-((y-1.5275)/.006)**2)*(ax<.03)*1.,0,1)*sm(1.462,1.476,y)*sm(-.005,.02,zf); bd*=1-lip; mixc([150,122,112],bd*0)
# smooth, even skin on the head: keep only a trace of lip and socket colour
even=np.where(fm,sm(1.43,1.475,y),0)*.86; col+=(np.array([214,163,131.])-col)*even[:,None]*(1-.55*lip)[:,None]
# nails
nail=np.zeros(len(p)); rim=np.zeros(len(p)); free=np.zeros(len(p))
for S in('l','r'):
    h_=hn[S]/np.linalg.norm(hn[S]); h_*=np.sign(h_[2])
    for f in range(1,6):
        c=N[f'F{f}{S}']; tip,pr=c[-1],c[-2]; u=(tip-pr)/np.linalg.norm(tip-pr); back=-h_ if f>1 else -(h_*.45+np.cross(u,h_)*0)+0*h_
        if f==1:
            q=(N['F2'+S][1]-N['F1'+S][1]); q=q-u*(q@u); q/=np.linalg.norm(q); back=np.cross(u,q); back*=np.sign(back@(-h_)) if abs(back@h_)>.05 else 1
        back=back-u*(back@u); back/=np.linalg.norm(back); sd=np.cross(u,back); nb=p[(np.linalg.norm(p-tip,axis=1)<.02)&(np.abs((p-tip)@sd)<.009)]; top_=((nb-tip)@u).max() if len(nb) else 0; tip=tip+u*(top_-.0005); r=p-(tip-u*.0068); r=r-np.outer(r@back,back)*.55; print('nail',f,S,len(nb),round(float(top_),4)); a_,b_=r@u,r@sd; w_=.0054 if f<5 else .0045
        if f==1: w_=.0066
        dd=(np.abs(a_)/.0068)**3+(np.abs(b_)/w_)**3; ok_=(np.linalg.norm(r,axis=1)<.017)*sm(.0,.35,nr@back); nail=np.maximum(nail,ok_*sm(1.12,.86,dd)); rim=np.maximum(rim,ok_*np.exp(-((dd-1.25)/.35)**2)*(a_<.004)); free=np.maximum(free,ok_*sm(.0046,.0056,a_))
    for f in range(1,6):
        c=N[f'T{f}{S}']; k_=1.55 if f==1 else .85; ce=c[2]+[0,.0,-.0075*k_]; r=p-ce; dd=(np.abs(r[:,2])/(.0052*k_))**3+(np.abs(r[:,0])/(.0056*k_))**3; ok_=(np.linalg.norm(r,axis=1)<.03)*sm(.35,.7,nr[:,1]); nail=np.maximum(nail,ok_*sm(1.12,.86,dd)); rim=np.maximum(rim,ok_*np.exp(-((dd-1.25)/.35)**2))
mixc([150,98,82],np.clip(rim,0,1)*.42); mixc([232,188,176],nail*.86); mixc([244,226,214],nail*free*.7)
# shorts
sdp=np.where(arm_<.3,shorts(p),-1); _cb=np.where((arm_<.3)&(hw_<.2),chestband(p),-1); cl=sm(-.0011,.0013,sdp); wb=cl*(1-sm(.024,.0252,np.where(p[:,1]>.88,sdp,1))); hemb=cl*np.where(p[:,1]<.86,(1-sm(.013,.0142,sdp)),0)
knit=noise(np.c_[p[:,0],p[:,1]*.35,p[:,2]],2300)-.5; cloth=np.array([18,104,92.])+(knit*15+m2*13)[:,None]; cloth=np.where((wb>.5)[:,None],np.array([236,240,234.])+(noise(np.c_[p[:,0]*.1,p[:,1],p[:,2]*.1],2600)-.5)[:,None]*22,cloth); stripe=sm(.0105,.0092,np.abs(p[:,2]+.012+.05*(.86-p[:,1])))*(np.abs(nr[:,0])>.35)*(wb<.5); cloth=cloth*(1-stripe[:,None])+np.array([238,241,236.])*stripe[:,None]; cloth-=(np.exp(-((sdp-.0245)/.0007)**2)*(p[:,1]>.88)+np.exp(-((sdp-.0136)/.0006)**2)*(p[:,1]<.86))[:,None]*16
cl=cl*0; col=col*(1-cl[:,None])+cloth*cl[:,None]
ct=sm(-.0011,.0013,_cb)*0; top_=np.array([18,104,92.])+(knit*15+m2*13)[:,None]; top_=np.where(((_cb<.010)|(np.abs(p[:,1]-1.155)<.011))[:,None],np.array([236,240,234.]),top_); col=col*(1-ct[:,None])+top_*ct[:,None]; cl=np.maximum(cl,ct)
mat=np.full(len(p),255.); mat=np.where(nail>.4,236,mat); mat=np.where(lip>.5,236,mat); mat=mat-(mat-205)*np.clip(hd_*1.1,0,1); mat=mat-(mat-215)*np.clip(br*1.2,0,1); mat=np.where(cl>.5,160,mat)
'''
exec(PAINT)
img=np.zeros((R,R,4),np.float32); img[idx]=np.c_[np.clip(col,0,255),mat]; _,(iy,ix_)=ndi.distance_transform_edt(~cov,return_indices=True); img=img[iy,ix_]
Image.fromarray(img[:,:,:3].astype(np.uint8)).save('raw/f/skin_col.png'); Image.fromarray(img[:,:,3].astype(np.uint8)).save('raw/f/skin_mat.png')
# ---- the face again, five times finer, seen from the front ----
W2,H2=1152,1408; X0,X1,Y0_,Y1_=-.09,.09,1.48,1.70; fp=np.full((H2,W2),-9.,np.float32); fpos=np.zeros((H2,W2,3),np.float32); fnor=np.zeros((H2,W2,3),np.float32); faux=np.zeros((H2,W2,7),np.float32)
for a in TT:
    v3=P[a]
    if v3[:,1].max()<Y0_ or v3[:,2].max()<.0: continue
    q=np.c_[(v3[:,0]-X0)/(X1-X0)*W2,(Y1_-v3[:,1])/(Y1_-Y0_)*H2]; x0,y0=np.floor(q.min(0)).astype(int); x1,y1=np.ceil(q.max(0)).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,W2-1);y1=min(y1,H2-1)
    if x1<x0 or y1<y0: continue
    d=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(d)<1e-9: continue
    gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); w1=((gx-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(gy-q[0,1]))/d; w2=((q[1,0]-q[0,0])*(gy-q[0,1])-(gx-q[0,0])*(q[1,1]-q[0,1]))/d; w0=1-w1-w2; m=(w0>=-1e-4)&(w1>=-1e-4)&(w2>=-1e-4)
    if not m.any(): continue
    B=np.stack([w0[m],w1[m],w2[m]],1).astype(np.float32); yy,xx=np.nonzero(m); yy+=y0; xx+=x0; z_=B@v3[:,2]; k=z_>fp[yy,xx]; yy,xx,B=yy[k],xx[k],B[k]; fp[yy,xx]=z_[k]; fpos[yy,xx]=B@v3; fnor[yy,xx]=B@nn[a]; faux[yy,xx]=B@at[a]
fc=fp>-5; idx2=np.nonzero(fc); p=fpos[idx2]; nr=fnor[idx2]; nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-6); hw_,arm_,fg_,fc_=faux[idx2].T[:4]; pf=faux[idx2][:,4:]
exec(PAINT)
im3=np.zeros((H2,W2,4),np.float32); im3[idx2]=np.c_[np.clip(col,0,255),mat]; _,(iy,ix_)=ndi.distance_transform_edt(~fc,return_indices=True); im3=im3[iy,ix_]; q_=Image.fromarray(im3[:,:,:3].astype(np.uint8)); q_.putalpha(Image.fromarray(im3[:,:,3].astype(np.uint8))); q_.save('/home/claude/bodyscan/textures/face-f.webp',quality=88,alpha_quality=90,method=6); q_.convert('RGB').save('raw/f/face.png')
from scipy.spatial import cKDTree
import trimesh
# ---- ambient occlusion, then split at texture seams ----
tm2=trimesh.Trimesh(P,TT,process=False); occ=np.zeros(len(P)); K=96
for k in range(K):
    d=rng.normal(size=P.shape); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d+nn*1.02; d/=np.linalg.norm(d,axis=1,keepdims=True)
    o=P+nn*8e-4; loc,ir,_=tm2.ray.intersects_location(o,d,multiple_hits=False); h=np.zeros(len(P)); h[ir]=1-np.clip(np.linalg.norm(loc-o[ir],axis=1)/.22,0,1); occ+=h
ao=1-occ/K
np.savez('raw/f/Pf.npz',P=P,nip=np.array(nip),eL=eL); key=np.stack([TT.ravel(),tU.ravel()],1); u,inv=np.unique(key,axis=0,return_inverse=True); T_=inv.reshape(-1,3)
# drop what sits deep inside the mouth and sockets
np.savez('raw/f/skin3.npz',v=P[u[:,0]].astype(np.float32),n=nn[u[:,0]].astype(np.float32),uv=U2[u[:,1]].astype(np.float32),ao=ao[u[:,0]].astype(np.float32),t=T_.astype(np.uint32))
eq=F[np.isin(G,['helper-l-eye','helper-r-eye'])]; ev=np.unique(eq); im2=-np.ones(len(V),int); im2[ev]=np.arange(len(ev)); _rad=_R; _ic=trimesh.creation.icosphere(subdivisions=3,radius=1.); _k=_ic.vertices[:,2]>-.35; _f=_ic.faces[_k[_ic.faces].all(1)]
np.savez('raw/f/eyes3.npz',v=np.concatenate([_ic.vertices*_rad+eL,_ic.vertices*_rad+eR]).astype(np.float32),t=np.concatenate([_f,_f+len(_ic.vertices)]).astype(np.uint32),l=eL,r=eR); print('eye radius',_rad)
json.dump([float(q) for q in eL],open('raw/f/eye.json','w')); print('eyes',eL.round(5),eR.round(5)); print(len(u),len(T_),'nipples',nip)

# ---- rig for the exercise figure ----
from collections import OrderedDict
names=list(gs); W4=np.array(WG); 
# spine: split the trunk by height so it can bend
ti=names.index('trunk'); yT=P[:,1]; hy=(N['Hl'][1]+N['Hr'][1])/2; sy=N['Sl'][1]; cuts=[hy+.02,hy+.16,hy+.30,hy+.43]; seg_=[]; prev_=np.ones(len(P))
for c in cuts: k=sm(c-.05,c+.05,yT); seg_.append(prev_-prev_*k); prev_=prev_*k
seg_.append(prev_); tw=W4[:,ti].copy(); cols=OrderedDict((f'sp{i}',tw*seg_[i]) for i in range(5))
for j,n_ in enumerate(names):
    if n_=='trunk': continue
    m=re.match(r't(\d)([lr])$',n_)
    key='toe'+m[2] if m else n_
    cols[key]=cols.get(key,0)+W4[:,j]
# diffuse weights around the big joints
def diff(a,mask,it): 
    for _ in range(it): a=a+(.5*mask)*(Ad@a/deg-a)
    return a
jm=np.zeros(len(P))
for S in('l','r'):
    jm=np.maximum(jm,np.exp(-(np.linalg.norm(P-N['S'+S],axis=1)/.085)**4)); jm=np.maximum(jm,np.exp(-(np.linalg.norm(P-N['H'+S],axis=1)/.11)**4)); jm=np.maximum(jm,.8*np.exp(-(np.linalg.norm(P-N['K'+S],axis=1)/.07)**4)); jm=np.maximum(jm,.6*np.exp(-(np.linalg.norm(P-N['E'+S],axis=1)/.05)**4))
for k in cols: cols[k]=diff(cols[k],jm,28)
# half-way joints keep volume when a limb folds
for S in('l','r'):
    for a_,b_,m_ in((f'ua{S}','sp4',f'mS{S}'),(f'ua{S}',f'l1{S}',f'mE{S}'),(f'ul{S}','sp0',f'mH{S}'),(f'ul{S}',f'll{S}',f'mK{S}')):
        k=np.minimum(cols[a_],cols[b_]); cols[a_]=cols[a_]-k; cols[b_]=cols[b_]-k; cols[m_]=2*k
bn=list(cols); BW=np.stack([cols[k] for k in bn],1); BW=np.clip(BW,0,None); BW/=BW.sum(1,keepdims=True); order=np.argsort(-BW,1)[:,:4]; w4=np.take_along_axis(BW,order,1); w4/=w4.sum(1,keepdims=True); wq=np.floor(w4*255).astype(int); wq[:,0]+=255-wq.sum(1)
# which surface muscle lies under each skin point
pk=json.load(open('raw/packed.json'))['muscle']; pb_=open('raw/packed.bin','rb').read(); MG=[g_ for g_ in pk if g_ not in('face','throat','jawmuscles','handmuscles')]; vv=[];gg=[]
for gi_,g_ in enumerate(MG):
    for st in pk[g_]: a_=np.frombuffer(pb_,np.float32,st[3]*3,st[2]).reshape(-1,3); vv.append(a_); gg.append(np.full(len(a_),gi_))
vv=np.concatenate(vv); gg=np.concatenate(gg); dd_,ii_=cKDTree(vv).query(P,k=5); rgn=gg[ii_[:,0]]+1; rgn[(hw>.45)|(hand>.4)|(fing>.3)]=0
sel=u[:,0]; out=np.zeros((len(sel),12),np.uint8); out[:,:4]=order[sel]; out[:,4:8]=wq[sel]; out[:,8]=rgn[sel]; out[:,9]=np.clip(dd_[sel,0]*4000,0,255); _mw=np.fromfile('raw/rigw.bin',np.uint8).reshape(-1,12); out[:,8:10]=_mw[:,8:10]; out.tofile('raw/f/rigw.bin')
F_=lambda a:[round(float(x),5) for x in a]; jo={k:F_(N[k]) for k in N if k[0] in 'SEWHKA' and len(k)==2}
for S in('l','r'):
    for f_ in range(1,6): jo[f'F{f_}{S}']=[F_(c_) for c_ in N[f'F{f_}{S}']]
    jo['T'+S]=F_(np.mean([N[f'T{i}{S}'][0] for i in range(1,6)],0)); jo['Eax'+S]=F_(N['Eax'+S]); jo['palm'+S]=F_(hn[S]/np.linalg.norm(hn[S])*np.sign(hn[S][2]))
json.dump(dict(bones=bn,joints=jo,groups=MG,spine=[float(c) for c in cuts],hy=float(hy),sy=float(sy)),open('raw/f/rig.json','w')); print('bones',len(bn),bn)
