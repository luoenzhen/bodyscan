import json,re,sys,subprocess,numpy as np; from scipy.spatial import cKDTree; import scipy.sparse as sp; from scipy.sparse.csgraph import dijkstra,connected_components
sys.path.insert(0,'.'); from skinlib import V,T,VN,load
rng=np.random.default_rng(5); T0=np.load('raw/tree0.npy',allow_pickle=True).item()
def paths(n,ce): # split a graph into chains between branch points
    nb=[[] for _ in range(n)]; [(nb[a].append(b),nb[b].append(a)) for a,b in ce]; seen=set(); out=[]
    for s in [i for i in range(n) if len(nb[i])!=2]+list(range(n)):
        for q in nb[s]:
            if (s,q) in seen: continue
            p=[s,q]; seen|={(s,q),(q,s)}
            while len(nb[p[-1]])==2:
                x=[k for k in nb[p[-1]] if k!=p[-2]]
                if not x or (p[-1],x[0]) in seen: break
                seen|={(p[-1],x[0]),(x[0],p[-1])}; p.append(x[0])
            out.append(p)
    return out
def smooth(p,r,step): 
    for _ in range(3):
        if len(p)>2: p=p.copy(); p[1:-1]=p[1:-1]*.5+.25*(p[:-2]+p[2:]); r=r.copy(); r[1:-1]=r[1:-1]*.5+.25*(r[:-2]+r[2:])
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; n=max(2,int(np.ceil(L[-1]/step))+1); u=np.linspace(0,L[-1],n); return np.stack([np.interp(u,L,p[:,j]) for j in range(3)],1),np.interp(u,L,r)
ROOT={'artery':np.array([[.002,1.30,.03]]),'vein':np.array([[-.02,1.31,.02]]),'nerve':np.array([[0,1.555,-.012]])}
RMAX={'artery':.0135,'vein':.0125,'nerve':.0062}; BOOST={'artery':1.12,'vein':1.0,'nerve':1.45}; RMIN={'artery':.00035,'vein':.0004,'nerve':.0003}
OUT={}; KV=cKDTree(V)
_A=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); _a=np.linalg.norm(_A,axis=1); _f=rng.choice(len(T),900000,p=_a/_a.sum()); _w=rng.dirichlet([1,1,1],len(_f)); SP=(V[T[_f]]*_w[:,:,None]).sum(1); SN=_A[_f]/_a[_f,None]; KS=cKDTree(SP)
def winding(X): # 1 inside the skin, 0 outside: exact solid angles. "Which way does the nearest skin face" fails beside a crease such as the armpit.
    out=np.zeros(len(X))
    for k in range(0,len(X),60):
        a,b,c=[V[T[:,q]][None]-X[k:k+60,None] for q in range(3)]; la,lb,lc=[np.linalg.norm(q,axis=2) for q in (a,b,c)]; num=(a*np.cross(b,c)).sum(2); den=la*lb*lc+(a*b).sum(2)*lc+(b*c).sum(2)*la+(c*a).sum(2)*lb; out[k:k+60]=2*np.arctan2(num,den).sum(1)/(4*np.pi)
    return out
_d=rng.normal(size=(30,3)); _d/=np.linalg.norm(_d,axis=1,keepdims=True)
def enclosed(X): # in the mouth or throat: "outside" the skin by the sums, yet shut in by it on nearly every side
    H=T[V[T][:,:,1].max(1)>1.36]; v0=V[H[:,0]].astype(np.float32); X=X.astype(np.float32); e1=(V[H[:,1]]-v0).astype(np.float32); e2=(V[H[:,2]]-v0).astype(np.float32); out=np.zeros(len(X)); near=KS.query(X)[0]
    for u in _d.astype(np.float32):
        p=np.cross(u,e2); det=(e1*p).sum(1); ok=np.abs(det)>1e-14; iv=np.where(ok,1/np.where(ok,det,1),0)
        for k in range(0,len(X),200):
            t=X[k:k+200,None]-v0[None]; a=(t*p[None]).sum(2)*iv; q=np.cross(t,e1[None]); b=(q@u)*iv; w=(q*e2[None]).sum(2)*iv; out[k:k+200]+=((a>=0)&(b>=0)&(a+b<=1)&(w>1e-6)&ok).any(1)
    return out/len(_d)>.8
MOVED=[]
def inset(X,gap): # keep everything under the skin: only points that are truly outside it, or nearly touching it, move, and only by what is needed
    X0=X.copy(); shut=np.zeros(len(X),bool); gap=np.broadcast_to(gap,len(X))
    for it_ in range(4):
        d,i=KS.query(X); h=((X-SP[i])*SN[i]).sum(1); near=d<gap; q=(h>0)&(d>.0015); ins=np.ones(len(X),bool)
        if q.any(): ins[q]=winding(X[q])>.5
        z=~ins&(X[:,1]>1.40)&(d>.0015)
        if it_==0 and z.any(): shut[np.nonzero(z)[0][enclosed(X[z])]]=True; print('  shut in the mouth or throat, left alone:',shut.sum(),flush=True)
        ins|=shut; near&=~shut
        ins&=~((h>0)&(d<=.0015)); mv=near|~ins
        if not mv.any(): break
        X=X.copy(); X[mv]=SP[i[mv]]-SN[i[mv]]*gap[mv,None]
    MOVED.append(np.linalg.norm(X-X0,axis=1)); return X
def inside(X): d,i=KS.query(X); return (((X-SP[i])*SN[i]).sum(1)<0)&(d>.0012)
def flow(S,X,R,e): # distance along the tree from the heart, or from the brain stem
    n=len(X)
    tr=cKDTree(X); pr=tr.query_pairs(.0022,output_type='ndarray'); big=np.nonzero(R>.002)[0]; ex=[pr]; 
    for i in big: q=np.array(tr.query_ball_point(X[i],R[i]*1.5)); ex.append(np.c_[np.full(len(q),i),q])
    E=np.concatenate([e]+ex); 
    for _ in range(14):
        w=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)+1e-6; G=sp.coo_matrix((w,(E[:,0],E[:,1])),shape=(n,n)).tocsr(); nc,lab=connected_components(G,False); 
        if nc==1: break
        main=np.bincount(lab).argmax(); a=np.nonzero(lab==main)[0]; b=np.nonzero(lab!=main)[0]; d,i=cKDTree(X[a]).query(X[b]); best={}
        for k in np.argsort(-d): best[lab[b[k]]]=k
        ks=np.array(list(best.values())); lim=np.quantile(d[ks],.6)+1e-9; ks=ks[d[ks]<=lim]; E=np.concatenate([E,np.c_[b[ks],a[i[ks]]]])
    w=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)+1e-6; G=sp.coo_matrix((w,(E[:,0],E[:,1])),shape=(n,n)).tocsr(); s0=tr.query(ROOT[S],k=3)[1].ravel(); F=dijkstra(G,directed=False,indices=s0,min_only=True); print('  flow max',F[np.isfinite(F)].max().round(2),'unreached',(~np.isfinite(F)).sum(),'comps',nc); F=np.where(np.isfinite(F),F,0)
    return F
for S in T0:
    segs=[]; AL=[x for x in T0[S] if len(x[4])]; o_=np.r_[0,np.cumsum([len(x[2]) for x in AL])]; ALL=inset(np.concatenate([x[2] for x in AL]),np.minimum(np.clip(np.concatenate([x[3] for x in AL])*BOOST[S],RMIN[S],RMAX[S]),.003)+.0022); CEN=iter([ALL[a:b] for a,b in zip(o_,o_[1:])])
    for nm,sd,cen,rad,ce in T0[S]:
        if len(ce)==0: continue
        moved=next(CEN)
        for p in paths(len(cen),ce.tolist()):
            r=np.clip(rad[p]*BOOST[S],RMIN[S],RMAX[S]); 
            if len(p)==2 and np.linalg.norm(cen[p[0]]-cen[p[1]])<.0012: continue
            q,r=smooth(moved[p],r,float(np.clip(1.6*np.median(r),.0028,.007))); segs.append((nm,sd,q,r))
    X=np.concatenate([q[2] for q in segs]); own=np.repeat(np.arange(len(segs)),[len(q[2]) for q in segs]); K=cKDTree(X); br=0
    ends=[(i,j) for i in range(len(segs)) for j in (0,-1)]; E_=np.array([segs[i][2][j] for i,j in ends]); dd,ii=K.query(E_,k=40,distance_upper_bound=.011); add={}
    for (i,j),d_,q_ in zip(ends,dd,ii):
        p=segs[i][2]; u=p[j]-p[1 if j==0 else -2]; u=u/(np.linalg.norm(u)+1e-9)
        if np.linalg.norm(p[0]-p[-1])<.004: continue
        for d1,q1 in zip(d_,q_):
            if not np.isfinite(d1): break
            if own[q1]==i: continue
            if d1<.0016: break # already touching
            c=((X[q1]-p[j])@u)/d1
            if c>.5 and (d1<.0045 or c>.8): add[i,j]=X[q1]; br+=1; break
    for (i,j),x in add.items(): nm,sd,q,r=segs[i]; segs[i]=(nm,sd,np.r_[x[None],q],np.r_[r[0],r]) if j==0 else (nm,sd,np.r_[q,x[None]],np.r_[r,r[-1]])
    print(S,'gaps closed',br)
    print('  moved under the skin: max mm',(np.concatenate(MOVED).max()*1e3).round(1),'over 5 mm',(np.concatenate(MOVED)>.005).sum()); MOVED.clear()
    # one graph over everything
    X=np.concatenate([s[2] for s in segs]); R=np.concatenate([s[3] for s in segs]); off=np.r_[0,np.cumsum([len(s[2]) for s in segs])]; e=np.concatenate([np.c_[np.arange(a,b-1),np.arange(a+1,b)] for a,b in zip(off,off[1:])])
    depth=cKDTree(V).query(X)[0]; print(S,'paths',len(segs),'nodes',len(X))
    F0=flow(S,X,R,e); U=np.zeros_like(X); 
    for a,b in zip(off,off[1:]): u=np.gradient(X[a:b],axis=0) if b-a>2 else np.repeat((X[b-1]-X[a])[None],b-a,0); U[a:b]=u*(1 if F0[b-1]>=F0[a] else -1)
    U/=np.linalg.norm(U,axis=1,keepdims=True)+1e-9; NM=np.concatenate([[q[0]]*len(q[2]) for q in segs]); trunk_=np.array([bool(re.search(r'spinal|Cauda|root|Root|plexus|ympathetic|Vagus|\([IVX]+\)|Optic|optic|aorta|cava|ortal',x)) for x in NM])
    # ---- grow fine branches toward the skin and into the muscles; like real ones they leave their parent forwards, at a sharp angle ----
    insk={'artery':.0065,'vein':.0035,'nerve':.0045}[S]; ns={'artery':4200,'vein':4600,'nerve':2600}[S]; nm_={'artery':3000,'vein':1000,'nerve':900}[S]
    fa=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1); f=rng.choice(len(T),ns,p=fa/fa.sum()); b=rng.dirichlet([1,1,1],ns); at=(V[T[f]]*b[:,:,None]).sum(1)-(VN[T[f]]*b[:,:,None]).sum(1)*insk
    mv=np.concatenate([load('muscle',g)[0] for g in ('quads','hamstrings','glutes','calves','shins','chest','lats','abs','obliques','biceps','triceps','shoulders','forearms','adductors','traps','lowerback')]); at=np.concatenate([at,mv[rng.choice(len(mv),nm_)]+rng.normal(size=(nm_,3))*.003])
    inhead=(X[:,1]>1.56)&(depth>.013); ok=~inhead&(R<.0062)&~trunk_
    if S=='nerve': ok&=X[:,1]<1.5; at=at[at[:,1]<1.48]
    nodes=list(X[ok]); dirs=list(U[ok]); src=list(np.nonzero(ok)[0]); N0=len(nodes); par=[-1]*N0; D=.0052; alive=np.ones(len(at),bool); near0=cKDTree(X[ok]).query(at)[0]; alive&=near0>.006
    for it in range(150 if S!='nerve' else 0):
        A=at[alive]; 
        if len(A)<30: break
        tr=cKDTree(np.array(nodes)); dk,ik=tr.query(A,k=24,distance_upper_bound=.085); d=dk[:,0]; nd=np.array(nodes); dr=np.array(dirs); vv=A[:,None]-nd[np.minimum(ik,len(nd)-1)]; cs=(vv*dr[np.minimum(ik,len(nd)-1)]).sum(2)/(np.linalg.norm(vv,axis=2)+1e-9); cs=np.where(np.isfinite(dk),cs,-1); pick=np.argmax(cs>.45,1); i=ik[np.arange(len(A)),pick]; m=cs.max(1)>.45; kill=d<.0075; ai=np.nonzero(alive)[0]; alive[ai[kill]]=False; m&=~kill
        if not m.any(): break
        v=A[m]-nd[i[m]]; v/=np.linalg.norm(v,axis=1,keepdims=True); g=np.zeros((len(nodes),3)); np.add.at(g,i[m],v); k=np.unique(i[m]); g=g[k]; g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9; g=g+dr[k]*1.15+rng.normal(size=(len(k),3))*.12; g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
        new=np.array(nodes)[k]+g*D; dd=tr.query(new)[0]; q=(dd>D*.45)&inside(new); 
        for a,b_,g_ in zip(k[q],new[q],g[q]): nodes.append(b_); par.append(int(a)); dirs.append(g_)
        if q.sum()==0: break
    Nn=np.array(nodes); par=np.array(par); ch=[[] for _ in range(len(Nn))]; [ch[p].append(c) for c,p in enumerate(par) if p>=0]
    rr=np.zeros(len(Nn)); 
    for c in range(len(Nn)-1,N0-1,-1): rr[c]=.00026 if not ch[c] else sum(rr[k]**2.6 for k in ch[c])**(1/2.6)
    R0=R[np.array(src)]; fine=[]
    for a in range(len(Nn)):
        for c in ch[a]:
            if a>=N0 and c==max(ch[a],key=lambda k:rr[k]): continue
            p=[a,c]
            while ch[p[-1]]: p.append(max(ch[p[-1]],key=lambda k:rr[k]))
            if a<N0 and len(p)<(5 if S=='nerve' else 4): continue
            r=rr[p].copy(); r[0]=r[1]; r=np.minimum(r,.0011 if S!='nerve' else .0008); q,r2=smooth(Nn[p],r,.0062); fine.append(('Fine '+{'artery':'arteries','vein':'veins','nerve':'nerve branches'}[S],'',q,r2))
    if S=='nerve': fine=[]
    print('  fine',len(fine),'nodes',sum(len(x[2]) for x in fine))
    allseg=segs+fine; X=np.concatenate([s[2] for s in allseg]); R=np.concatenate([s[3] for s in allseg]); off=np.r_[0,np.cumsum([len(s[2]) for s in allseg])]; e=np.concatenate([np.c_[np.arange(a,b-1),np.arange(a+1,b)] for a,b in zip(off,off[1:])]); n=len(X)
    F=flow(S,X,R,e)
    OUT[S]=[(s[0],s[1],s[2],s[3],F[a:b]) for s,a,b in zip(allseg,off,off[1:])]
lo=np.array([-.36,-.01,-.16]); ext=1.82; Q=65535/ext
def dump(fn,groups):
    head=dict(tree=1,lo=lo.tolist(),ext=ext,groups={}); blob=b''
    for g,segs in groups.items():
        segs=sorted(segs,key=lambda s:(s[0],s[1])); parts=[]; rows=[]; k=0
        for nm,sd,q,r,f in segs:
            if not parts or parts[-1][0]!=nm or parts[-1][1]!=sd: parts.append([nm,sd,k,0])
            parts[-1][3]+=1; k+=1; a=np.zeros((len(q),6),np.uint16); a[:,:3]=np.clip(np.round((q-lo)*Q),0,65535); a[:,3]=np.clip(np.round(r*2e6),1,65535); a[:,4]=np.clip(np.round(f*2e4),0,65535); a[0,5]=1; rows.append(a)
        a=np.concatenate(rows); head['groups'][g]=dict(n=len(a),p=parts,o=len(blob)); a.tofile('raw/_t.bin'); subprocess.run(['node','-e',"const fs=require('fs');import('meshoptimizer').then(async({MeshoptEncoder:E})=>{await E.ready;const b=new Uint8Array(fs.readFileSync('raw/_t.bin'));fs.writeFileSync('raw/_e.bin',E.encodeGltfBuffer(b,b.length/12,12,'ATTRIBUTES'))})"],check=True); z=open('raw/_e.bin','rb').read(); head['groups'][g]['l']=len(z); blob+=z+b'\0'*((4-len(z)%4)%4)
    h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); open('../bodyscan/models/'+fn,'wb').write(len(h).to_bytes(4,'little')+h+blob); print(fn,len(h),len(blob))
sp_=lambda S:([s for s in OUT[S] if not s[0].startswith('Fine ')],[s for s in OUT[S] if s[0].startswith('Fine ')])
a,af=sp_('artery'); v,vf=sp_('vein'); n,nf=sp_('nerve'); dump('vessel.bin',dict(arteries=a,veins=v,finearteries=af,fineveins=vf)); dump('nerve.bin',dict(nerves=n))
