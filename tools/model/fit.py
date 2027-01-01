import sys,re; from mh import *
from scipy import ndimage as ndi, sparse as sp
from scipy.sparse.linalg import splu
s=.1; V=V*s; J={k:v*s for k,v in J.items()}; bones={n:(a*s,b*s,p) for n,(a,b,p) in bones.items()}
ix=json.load(open('raw/index.json')); mm=np.memmap('raw/all.bin',dtype=np.uint8,mode='r')
A={}
for e in ix: A.setdefault(e['name'],np.frombuffer(mm[e['po']:e['po']+e['v']*12],dtype=np.float32).reshape(-1,3).astype(float))
def ends(P,near):
    c=P.mean(0); u=np.linalg.svd(P-c,full_matrices=False)[2][0]; t=(P-c)@u; lo,hi=np.quantile(t,[0,1]); k=.09*(hi-lo)
    a,b=P[t<lo+k].mean(0),P[t>hi-k].mean(0); return (a,b) if np.linalg.norm(a-near)<np.linalg.norm(b-near) else (b,a)
N={}
for S,sg in(('l',1),('r',-1)):
    H=A['Humerus.'+S]; top=H[H[:,1]>H[:,1].max()-.035].mean(0); d=H[H[:,1]<H[:,1].min()+.03].mean(0)
    U=A['Ulna.'+S]; R=A['Radius.'+S]; up=U[U[:,1]>U[:,1].max()-.03].mean(0)
    E=(d+up)/2+np.array([0,.004,.004]); W=(R[R[:,1]<R[:,1].min()+.015].mean(0)*.6+U[U[:,1]<U[:,1].min()+.015].mean(0)*.4)-np.array([0,.012,0])
    N['S'+S],N['E'+S],N['W'+S]=top,E,W
    dist=H[H[:,1]<H[:,1].min()+.03]; i=np.argmax(sg*dist[:,0]); j=np.argmin(sg*dist[:,0]); N['Eax'+S]=dist[i]-dist[j]
    prev=W
    for f,(o,m) in enumerate(zip(('first','second','third','fourth','fifth'),('First','Second','Third','Fourth','Fifth')),1):
        a,b=ends(A[f'{m} metacarpal bone.{S}'],W); chain=[a,b]
        for ph in(('Proximal','Distal') if f==1 else('Proximal','Middle','Distal')):
            p,q=ends(A[f'{ph} phalanx of {o} finger of hand.{S}'],chain[-1]); chain[-1]=(chain[-1]+p)/2 if len(chain)>1 else p; chain.append(q)
        v=chain[-1]-chain[-2]; chain[-1]=chain[-1]+v/np.linalg.norm(v)*.006; N[f'F{f}{S}']=chain
    Fm=A['Femur.'+S]; hd=Fm[(Fm[:,1]>Fm[:,1].max()-.055)&(sg*Fm[:,0]<(sg*Fm[:,0]).min()+.05)&(sg*Fm[:,0]>.03)]; N['H'+S]=(hd.min(0)+hd.max(0))/2
    Tb=A['Tibia.'+S]; N['K'+S]=(Fm[Fm[:,1]<Fm[:,1].min()+.03].mean(0)+Tb[Tb[:,1]>Tb[:,1].max()-.02].mean(0))/2; N['A'+S]=A['Talus.'+S].mean(0)
    for f,(o,m) in enumerate(zip(('first','second','third','fourth','fifth'),('First','Second','Third','Fourth','Fifth')),1):
        a,b=ends(A[f'{m} metatarsal bone.{S}'],N['A'+S]); D_=A[f'Distal phalanx of {o} finger of foot.{S}']; p,q=ends(D_,b); N[f'T{f}{S}']=[b,p,q+np.array([0,0,.006])]
    N['heel'+S]=A['Calcaneus.'+S][A['Calcaneus.'+S][:,2].argmin()]
C=(A['Cornea.l'].mean(0)+A['Cornea.r'].mean(0))/2
sku=np.concatenate([A[k] for k in A if k.split('.')[0] in('Parietal bone','Occipital bone','Frontal bone','Temporal bone')])
# ---- segment transforms ----
def frame(a,b,ref): x=(b-a)/np.linalg.norm(b-a); z=np.cross(x,ref); z/=np.linalg.norm(z); return np.stack([x,np.cross(z,x),z],1)
def seg(a,b,ref,a2,b2,ref2,w=1.):
    F1,F2=frame(a,b,ref),frame(a2,b2,ref2); k=np.linalg.norm(b2-a2)/np.linalg.norm(b-a); M=F2@np.diag([k,w,w])@F1.T; return M,a2-M@a
def proc(X,Y,aniso=False):
    cx,cy=X.mean(0),Y.mean(0); U,S_,Vt=np.linalg.svd((Y-cy).T@(X-cx)); d=np.sign(np.linalg.det(U@Vt)); R=U@np.diag([1,1,d])@Vt; k=np.trace(np.diag(S_)@np.diag([1,1,d]))/((X-cx)**2).sum(); M=R*k; return M,cy-M@cx
T={}; hd=lambda n:bones[n][0]; tl=lambda n:bones[n][1]
# trunk: match hips and shoulders
G_={k:hd('shoulder01'+k)*.35+hd('upperarm01'+k)*.65 for k in('.L','.R')}
sh=(G_['.L']+G_['.R'])/2; hp=(hd('upperleg01.L')+hd('upperleg01.R'))/2; SH=(N['Sl']+N['Sr'])/2; HP=(N['Hl']+N['Hr'])/2
ky=(SH[1]-HP[1])/(sh[1]-hp[1]); kx=.99; print('trunk',ky,sh,SH)
M=np.diag([kx,ky,(kx+ky)/2]); T['trunk']=(M,np.array([0,HP[1]-ky*hp[1],(SH[2]+HP[2])/2-(kx+ky)/2*(sh[2]+hp[2])/2]))
# head: eyes, crown, back of skull, jaw
b_=np.unique(F[G=='body']); Vh=V[b_]; eyeL=V[np.unique(F[G=='helper-l-eye'])].mean(0); eyeR=V[np.unique(F[G=='helper-r-eye'])].mean(0); e0=(eyeL+eyeR)/2
crown=Vh[:,1].max(); back=Vh[Vh[:,1]>e0[1]][:,2].min(); wid=(Vh[(Vh[:,1]>e0[1]+.03)][:,0]).max()
crown2=sku[:,1].max()+.0065; back2=sku[:,2].min()-.0065; wid2=sku[sku[:,1]>C[1]+.03][:,0].max()+.0065
scl_l,scl_r=A['Sclera.l'],A['Sclera.r']; e1=((scl_l.min(0)+scl_l.max(0))/2+(scl_r.min(0)+scl_r.max(0))/2)/2
ky=(crown2-e1[1])/(crown-e0[1]); kz=(e1[2]-back2)/(e0[2]-back); kx=1.07; ky=ky*.985; print('head scale',kx,ky,kz)
Hs=np.diag([kx,ky,kz]); T['head']=(Hs,e1-Hs@e0)
import warp_face; print('skull half width',wid2); from faces import warp as _fw,PUSH as _pu; _t0=e1-Hs@e0; _X,_,_=_fw(V@Hs.T+_t0,'m',b_,crown2,A['Mandible'][:,1].min()-.0045,push=_pu['m']); import os as _os; _X=_X+(np.load('raw/f/fit_m.npz')['d'] if _os.path.exists('raw/f/fit_m.npz') and not _os.environ.get('NOFIT') else 0); V=(_X-_t0)@np.linalg.inv(Hs).T
for S,SS in(('l','.L'),('r','.R')):
    a,b,c=G_[SS],hd('lowerarm01'+SS),hd('wrist'+SS); ax=np.cross(b-a,c-b); ax/=np.linalg.norm(ax); ax2=N['Eax'+S]; 
    sg=1 if S=='l' else -1
    # lateral direction in the base pose: pick sign so that the hand side matches
    MCP=np.array([hd(f'finger{i}-1'+SS) for i in(2,3,4,5)]); MC2=np.array([N[f'F{i}{S}'][1] for i in(2,3,4,5)])
    X=np.vstack([c,MCP,hd('finger1-2'+SS)]); Y=np.vstack([N['W'+S],MC2,N['F1'+S][1]]); T['hand'+S]=proc(X,Y)
    k0=MCP[0]-MCP[3]; k1=MC2[0]-MC2[3]   # index minus little finger: radial (thumb) side
    if ax@k0<0: ax=-ax
    if ax2@k1<0: ax2=-ax2
    T['ua'+S]=seg(a,b,ax,N['S'+S],N['E'+S],ax2,.98)
    T['l1'+S]=seg(b,c,ax*.6+k0/np.linalg.norm(k0)*.4,N['E'+S],N['W'+S],ax2/np.linalg.norm(ax2)*.6+k1/np.linalg.norm(k1)*.4)
    T['l2'+S]=seg(b,c,ax*.15+k0/np.linalg.norm(k0)*.85,N['E'+S],N['W'+S],ax2/np.linalg.norm(ax2)*.15+k1/np.linalg.norm(k1)*.85)
    for f in range(1,6):
        ch=[hd(f'finger{f}-{i}'+SS) for i in(1,2,3)]+[tl(f'finger{f}-3'+SS)]; c2=N[f'F{f}{S}']; c2=c2 if f==1 else c2[1:]
        for i in range(3): T[f'f{f}{i+1}{S}']=seg(ch[i],ch[i+1],k0,c2[i],c2[i+1],k1,.97)
    h,k,an=hd('upperleg01'+SS),hd('lowerleg01'+SS),hd('foot'+SS); X_=np.array([1.,0,0])
    T['ul'+S]=seg(h,k,X_,N['H'+S]+[.006*sg,0,0],N['K'+S],X_,.92); 
    foot=np.array([an]+[hd(f'toe{i}-1'+SS) for i in range(1,6)]); heel=Vh[(np.sign(Vh[:,0])==sg)&(Vh[:,1]<Vh[:,1].min()+.04)]; heel=heel[heel[:,2].argmin()]
    f2=np.array([N['A'+S]]+[N[f'T{i}{S}'][0] for i in range(1,6)]); T['ft'+S]=proc(np.vstack([foot,heel]),np.vstack([f2,N['heel'+S]+[0,-.004,-.006]]))
    tv,tv2=foot[1:].mean(0)-an,f2[1:].mean(0)-N['A'+S]
    T['ll'+S]=seg(k,an,X_,N['K'+S],N['A'+S],X_)
    for f in range(1,6): last=tl(f'toe{f}-{2 if f==1 else 3}'+SS); T[f't{f}{S}']=seg(hd(f'toe{f}-1'+SS),last,X_,N[f'T{f}{S}'][0],N[f'T{f}{S}'][2],X_)
def grp(n):
    S='l' if n.endswith('.L') else 'r'; b=n.split('.')[0]
    if re.match(r'(spine|root|pelvis|breast|clavicle)',b): return 'trunk'
    if b.startswith('shoulder'): return 'trunk'
    if b.startswith('neck'): return 'neck'
    if b.startswith('upperarm'): return 'ua'+S
    if b=='lowerarm01': return 'l1'+S
    if b=='lowerarm02': return 'l2'+S
    if b.startswith(('wrist','metacarpal')): return 'hand'+S
    m=re.match(r'finger(\d)-(\d)',b)
    if m: return f'f{m[1]}{m[2]}{S}'
    if b.startswith('upperleg'): return 'ul'+S
    if b.startswith('lowerleg'): return 'll'+S
    if b=='foot': return 'ft'+S
    m=re.match(r'toe(\d)',b)
    if m: return f't{m[1]}{S}'
    return 'head'
gs=sorted(set(T)|{'neck'}); gi={g:i for i,g in enumerate(gs)}; Wt=np.zeros((len(V),len(gs)))
for n,l in wt.items():
    for i,w in l: Wt[i,gi[grp(n)]]+=w
Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
tm=lambda g:T[g]; T['neck']=(None,None); X=np.zeros_like(V)
n0,n1=hd('neck01')[1],hd('head')[1]
for g in gs:
    if g=='neck':
        k=np.clip((V[:,1]-n0)/(n1-n0),0,1)[:,None]; P=(1-k)*(V@T['trunk'][0].T+T['trunk'][1])+k*(V@T['head'][0].T+T['head'][1])
    else: P=V@T[g][0].T+T[g][1]
    X+=Wt[:,gi[g]:gi[g]+1]*P
eyes=np.unique(np.concatenate([F[G=='helper-l-eye'].ravel(),F[G=='helper-r-eye'].ravel()])); X[eyes]=V[eyes]@T['head'][0].T+T['head'][1]
np.savez('raw/posed.npz',X=X,Wt=Wt,gs=gs)
if __name__=='__main__':
    from preview import shot
    b=F[G=='body']; TT=np.concatenate([b[:,[0,1,2]],b[:,[0,2,3]]]); z=np.load('raw/skin.npz')
    shot([(X,TT,'#c99a7c')],'raw/a.png',views=((0,0),(35,0),(180,0)),size=(1200,720)); shot([(X,TT,'#c99a7c'),(z['v'],z['t'],'#4477cc')],'raw/b.png',views=((0,0),(90,0),(180,0)),size=(1200,720))
    from PIL import Image
    a=Image.open('raw/a.png');q=Image.open('raw/b.png');c=Image.new('RGB',(1200,1440));c.paste(a,(0,0));c.paste(q,(0,720));c.save('raw/c.png')
