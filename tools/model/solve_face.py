# Solve MakeHuman face-shape weights so the projected face matches the measurements taken from the reference picture.
import os,re,json,glob; from mh_base import *; from scipy.optimize import least_squares
TD=D+'targets/'; b_=np.unique(F[G=='body']); eyeV=np.unique(F[G=='helper-l-eye'])
def load(p):
    d=np.zeros_like(V)
    for l in open(TD+p+'.target'):
        if l[0] in '#\n': continue
        i,x,y,z=l.split(); d[int(i)]=[float(x),float(y),float(z)]
    return d
SKIP=re.compile(r'age|epicanthus|wing-incrX|ear-shape|ear-rot|ear-flap|ear-lobe|nose-curve|nose-moregreek|dimples|mouth-laugh|philtrum-X|head-angle|trans-(in|out|backward|forward)$|head-trans|neck-(trans|double|back|scale-vert|scale-depth)|cleft|triangular|head-scale-vert|eyefold-(convex|concave)|nubian|jaw-drop|hump|base|eye-push')
KEEP=re.compile(r'eyebrows-trans-(forward|backward)|eye-trans|cheek-trans|nose-trans-(up|down|forward)|mouth-trans')
names=[]
for d in('head','forehead','eyebrows','nose','mouth','chin','cheek','eyes','ears','neck'):
    for f in sorted(glob.glob(TD+d+'/*.target')):
        n=d+'/'+os.path.basename(f)[:-7]
        if '/r-' in n: continue
        if SKIP.search(n) and not KEEP.search(n): continue
        names.append(n.replace('/l-','/%s-'))
Ds=[]
for n in names: Ds.append(load(n%'l')+load(n%'r') if '%' in n else load(n))
Ds=np.array(Ds); print(len(names),'shapes')
V0=V.copy(); by=lambda n:Ds[names.index(n)]
near=lambda p,sel:sel[np.linalg.norm(V0[sel]-p,axis=1).argmin()]
# landmark vertices, found from how the shapes themselves move
lash=np.unique(F[(G=='helper-l-eyelashes-1')|(G=='helper-l-eyelashes-2')]); from scipy.spatial import cKDTree
bt=cKDTree(V0[b_]); dl,il=bt.query(V0[lash]); ring=np.unique(b_[il[dl<.03]]); inn,out=ring[V0[ring][:,0].argmin()],ring[V0[ring][:,0].argmax()]
fr=b_[(V0[b_][:,2]>1.0)&(V0[b_][:,0]>-.001)]
eb=[i for i in fr if np.linalg.norm(V0[i]-V0[eyeV].mean(0)-[0,0,.35])<.22]; cx_=V0[eyeV].mean(0)[0]
up=max([i for i in ring if abs(V0[i][0]-cx_)<.09],key=lambda i:V0[i][1]); lo=min([i for i in ring if abs(V0[i][0]-cx_)<.09],key=lambda i:V0[i][1])
corner=b_[np.where(V0[b_][:,0]>0,by('mouth/mouth-scale-horiz-incr')[b_][:,0],-1).argmax()]; ala=b_[np.where(V0[b_][:,0]>0,by('nose/nose-flaring-incr')[b_][:,0],-1).argmax()]
mid=b_[(np.abs(V0[b_][:,0])<.004)&(V0[b_][:,2]>1.05)]; mid=mid[np.argsort(-V0[mid][:,1])]; mp=V0[mid]
tip=mid[mp[:,2].argmax()]; k=[i for i in mid if V0[i][1]<V0[tip][1]]; sub=min([i for i in k if V0[i][1]>7.22],key=lambda i:V0[i][2]) if k else tip
wg=np.linalg.norm(by('ears/%s-ear-wing-incr'),axis=1)*(V0[:,0]>0); ear=np.nonzero(wg>.25*wg.max())[0]; print('ear box',V0[ear].min(0).round(2),V0[ear].max(0).round(2),len(ear))
chin=mid[np.argmin(V0[mid][:,1]-0*V0[mid][:,2]+np.where(V0[mid][:,1]<6.45,9,0))]
stom=[i for i in mid if 6.9<V0[i][1]<7.25]
print('eye in/out',V0[inn].round(2),V0[out].round(2),'lids',V0[up].round(2),V0[lo].round(2),'corner',V0[corner].round(2),'ala',V0[ala].round(2),'tip',V0[tip].round(2),'sub',V0[sub].round(2),'chin',V0[chin].round(2),'ears',len(ear)); 0 and print('mid profile',[(round(a,2),round(b,2)) for a,b in mp[:,1:]])
pick=lambda y,z:min(mid,key=lambda i:(V0[i][1]-y)**2+(V0[i][2]-z)**2)
sub,lipT,stom,lipB,chin=pick(7.60,1.60),pick(7.53,1.63),pick(7.42,1.57),pick(7.33,1.57),pick(6.96,1.22)
headv=b_[V0[b_][:,1]>6.55]; hs=np.zeros(len(V),bool); hs[headv]=True; isear=np.zeros(len(V),bool); isear[ear]=True; isear[[i for i in headv if V0[i][0]<0]]=False
E_=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]])[np.repeat(True,4*len(F))]; Gf=np.tile(G=='body',4); E_=E_[Gf]; E_=np.unique(np.sort(E_,1),axis=0); E_=E_[hs[E_].all(1)&(V0[E_][:,:,0]>-.001).all(1)]
Ec=E_[~isear[E_].any(1)]; use=np.unique(np.concatenate([E_.ravel(),eyeV,[inn,out,up,lo,corner,ala,tip,sub,lipT,stom,lipB,chin],ear])); pos=np.full(len(V),-1); pos[use]=np.arange(len(use)); Du=Ds[:,use]; Vu=V0[use]
q=lambda i:pos[i]; Ec=pos[Ec]; ears=pos[ear]
CAM=np.array([0,.857,3.88]); crownY=1.7115; eyeY=1.597; eyeZ=.0743; back=-.105
def proj(w,kx):
    P=Vu+np.tensordot(w,Du,1); e=P[q(eyeV)].mean(0); top=P[:,1].max(); ky=(crownY-eyeY)/(top-e[1])*.985; kz=.105; X=np.stack([P[:,0]*kx*.1,(P[:,1]-e[1])*ky+eyeY,(P[:,2]-e[2])*kz+eyeZ],1); s=CAM[2]/(CAM[2]-X[:,2]); return np.stack([X[:,0]*s,(X[:,1]-CAM[1])*s+CAM[1]],1),X
YF=np.array([.068,.172,.276,.38,.484,.589,.693,.797,.849,.90,.953,.985]); XF=np.array([.24,.318,.346,.354,.347,.333,.316,.29,.278,.262,.215,.15])
def measure(w,kx):
    p,X=proj(w,kx); top=p[:,1].max(); H=top-p[q(chin)][1]; f=lambda i:(top-p[q(i)][1])/H; x=lambda i:p[q(i)][0]/H
    a,b=p[Ec[:,0]],p[Ec[:,1]]; con=[]
    for y in top-YF*H:
        m=(a[:,1]-y)*(b[:,1]-y)<=0; t=(y-a[m,1])/np.where(np.abs(b[m,1]-a[m,1])<1e-9,1e-9,b[m,1]-a[m,1]); con.append((a[m,0]+t*(b[m,0]-a[m,0])).max()/H if m.any() else 0)
    ey=(top-p[ears][:,1])/H
    M=dict(eye_y=(f(inn)+f(out))/2,eye_tilt=f(inn)-f(out),eye_in=x(inn),eye_out=x(out),eye_open=f(lo)-f(up),ala=x(ala),sub=f(sub),tip=f(tip),lipT=f(lipT),stom=f(stom),lipB=f(lipB),cornx=x(corner),corny=f(corner),ear_top=ey.min(),ear_bot=ey.max(),ear_x=p[ears][:,0].max()/H)
    for i,c in enumerate(con): M[f'w{YF[i]}']=c
    M['H']=H; M['chinz']=X[q(chin)][2]; return M
TG=dict(eye_y=.495,eye_tilt=.004,eye_in=.093,eye_out=.240,eye_open=.046,ala=.086,sub=.720,tip=.680,lipT=.786,stom=.823,lipB=.862,cornx=.1276,corny=.826,ear_top=.495,ear_bot=.770,ear_x=.417); TG.update({f'w{y}':x for y,x in zip(YF,XF)})
WT=dict(eye_open=2.,eye_tilt=1.5,ear_top=.9,ear_bot=.9,ear_x=.6,tip=.6); WT.update({'w0.068':.3,'w0.172':.5,'w0.953':.6,'w0.985':.4})
if __name__=='__main__':
    n=len(names); lam=np.array([.075]*n)
    for i,nm in enumerate(names):
        if re.search('eye-(height|bag|corner|eyefold)',nm): lam[i]=.085
        if re.search('head-(diamond|round|oval|rect|square|invert|fat)',nm): lam[i]=.06
    # weights a sculptor would add regardless of the front view: brow ridge, firm chin
    prior=np.zeros(n); 
    for k,v in {'eyebrows/eyebrows-trans-forward':.12,'eyebrows/eyebrows-trans-down':.2,'chin/chin-prominent-incr':.25,'chin/chin-bones-incr':.3,'eyes/%s-eye-bag-decr':.5,'cheek/%s-cheek-bones-incr':.25,'nose/nose-greek-incr':.15,'nose/nose-point-width-decr':.2}.items(): prior[names.index(k)]=v
    def res(z):
        M=measure(z[:n],z[n]); return np.r_[[(M[k]-TG[k])*100*WT.get(k,1.) for k in TG],(z[:n]-prior)*lam*22]
    z0=np.r_[np.clip(prior,.001,.99),1.03]; r=least_squares(res,z0,bounds=(np.r_[np.zeros(n),.97],np.r_[np.full(n,.7),1.07]),max_nfev=40)
    M0,M1=measure(z0[:n]*0,1.03),measure(r.x[:n],r.x[n]); print('cost',r.cost,'kx',r.x[n])
    for k in TG: print(f'{k:9s} want {TG[k]:.3f}  start {M0[k]:.3f}  now {M1[k]:.3f}')
    print('H',M1['H'],'chinz',M1['chinz']); W=[(nm,round(float(w),3)) for nm,w in zip(names,r.x[:n]) if w>.02]; print(len(W),W); json.dump(dict(w=W,kx=float(r.x[n])),open('raw/face_weights.json','w'))
