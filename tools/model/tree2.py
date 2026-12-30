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
def inset(X,gap): # keep everything under the skin
    for _ in range(3):
        i=KV.query(X,k=6)[1]; n=VN[i].mean(1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; h=((X-V[i].mean(1))*n).sum(1); m=h>-gap; X=X-n*np.where(m,h+gap,0)[:,None]*.9
    return X
def inside(X): i=KV.query(X,k=6)[1]; return ((X-V[i].mean(1))*VN[i].mean(1)).sum(1)<-.0012
for S in T0:
    segs=[]; # (name, side, pts, r)
    for nm,sd,cen,rad,ce in T0[S]:
        if len(ce)==0: continue
        for p in paths(len(cen),ce.tolist()):
            r=np.clip(rad[p]*BOOST[S],RMIN[S],RMAX[S]); 
            if len(p)==2 and np.linalg.norm(cen[p[0]]-cen[p[1]])<.0012: continue
            c_=inset(cen[p],np.minimum(r,.003)+.0022); q,r=smooth(c_,r,float(np.clip(1.6*np.median(r),.0028,.007))); segs.append((nm,sd,q,r))
    # one graph over everything
    X=np.concatenate([s[2] for s in segs]); R=np.concatenate([s[3] for s in segs]); off=np.r_[0,np.cumsum([len(s[2]) for s in segs])]; e=np.concatenate([np.c_[np.arange(a,b-1),np.arange(a+1,b)] for a,b in zip(off,off[1:])])
    depth=cKDTree(V).query(X)[0]; print(S,'paths',len(segs),'nodes',len(X))
    # ---- grow fine branches toward the skin and into the muscles ----
    insk={'artery':.0065,'vein':.0035,'nerve':.0045}[S]; ns={'artery':4200,'vein':4600,'nerve':5200}[S]; nm_={'artery':3000,'vein':1000,'nerve':1600}[S]
    fa=np.linalg.norm(np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]),axis=1); f=rng.choice(len(T),ns,p=fa/fa.sum()); b=rng.dirichlet([1,1,1],ns); at=(V[T[f]]*b[:,:,None]).sum(1)-(VN[T[f]]*b[:,:,None]).sum(1)*insk
    mv=np.concatenate([load('muscle',g)[0] for g in ('quads','hamstrings','glutes','calves','shins','chest','lats','abs','obliques','biceps','triceps','shoulders','forearms','adductors','traps','lowerback')]); at=np.concatenate([at,mv[rng.choice(len(mv),nm_)]+rng.normal(size=(nm_,3))*.003])
    inhead=(X[:,1]>1.56)&(depth>.013); ok=~inhead&(R<.0062); nodes=list(X[ok]); src=list(np.nonzero(ok)[0]); N0=len(nodes); par=[-1]*N0; D=.0052; alive=np.ones(len(at),bool); near0=cKDTree(X[ok]).query(at)[0]; alive&=near0>.006
    for it in range(150):
        A=at[alive]; 
        if len(A)<30: break
        tr=cKDTree(np.array(nodes)); d,i=tr.query(A,distance_upper_bound=.085); m=np.isfinite(d); kill=d<.0075; ai=np.nonzero(alive)[0]; alive[ai[kill]]=False; m&=~kill
        if not m.any(): break
        v=A[m]-np.array(nodes)[i[m]]; v/=np.linalg.norm(v,axis=1,keepdims=True); g=np.zeros((len(nodes),3)); np.add.at(g,i[m],v); k=np.unique(i[m]); g=g[k]+rng.normal(size=(len(k),3))*.16; g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9
        new=np.array(nodes)[k]+g*D; dd=tr.query(new)[0]; q=(dd>D*.45)&inside(new); 
        for a,b_ in zip(k[q],new[q]): nodes.append(b_); par.append(int(a))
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
            r=rr[p].copy(); r[0]=r[1]; r=np.minimum(r,.0011 if S!='nerve' else .0008); q,r2=smooth(Nn[p],r,.0062); fine.append(('Fine '+{'artery':'arteries','vein':'veins','nerve':'nerve branches'}[S],'',q,r2))
    print('  fine',len(fine),'nodes',sum(len(x[2]) for x in fine))
    allseg=segs+fine; X=np.concatenate([s[2] for s in allseg]); R=np.concatenate([s[3] for s in allseg]); off=np.r_[0,np.cumsum([len(s[2]) for s in allseg])]; e=np.concatenate([np.c_[np.arange(a,b-1),np.arange(a+1,b)] for a,b in zip(off,off[1:])]); n=len(X)
    # ---- distance from the heart, or from the brain stem ----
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
a,af=sp_('artery'); v,vf=sp_('vein'); n,nf=sp_('nerve'); dump('vessel.bin',dict(arteries=a,veins=v,finearteries=af,fineveins=vf)); dump('nerve.bin',dict(nerves=n,finenerves=nf))
