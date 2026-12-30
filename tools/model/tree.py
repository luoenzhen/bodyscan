# Vessels and nerves as centre lines: extract from Z-Anatomy tubes, join, then grow fine branches.
import json,re,sys,numpy as np; from scipy.spatial import cKDTree; import scipy.sparse as sp; from scipy.sparse.csgraph import dijkstra,connected_components
ix=json.load(open('raw/index.json')); mm=np.memmap('raw/all.bin',dtype=np.uint8,mode='r')
P=lambda e: np.frombuffer(mm[e['po']:e['po']+e['v']*12],dtype=np.float32).reshape(-1,3).astype(float); I=lambda e: np.frombuffer(mm[e['io']:e['io']+e['t']*12],dtype=np.uint32).reshape(-1,3).astype(int)
NO=re.compile(r'atrium|ventricle|papillary|leaflet|valve|retinal|ciliary|coronary|interventricular|Circumflex artery of heart|cardiac vein|basal vein of heart|Intrarenal|renal arter.*of|penis|testicular|Cochlear|Vestibul|Tympanic|\?|dura|Falx|Tentorium|nucleus|Nucleus|Ductus|ductus|thebes|Thebes|marginal vein|Oblique vein')
NERVE=re.compile(r'nerve|Nerve|brachial plexus|trunk|ympathetic|Cauda equina|Spinal ganglion|White matter of spinal cord|Chorda tympani|antebrachial cutaneous|cutaneous branch|digital branch|root of|Optic')
def sysof(e,b):
    if NO.search(b): return None
    if e['sys']=='nervous' and NERVE.search(b) and not re.search(r'(gyr|tract|fascic|horn|telencephalon)',b): return 'nerve'
    if e['sys']=='cardiovascular':
        if re.search(r'vein|Vein|venous|vena cava|sinus$|Vena|Venous|sinus ',b): return 'vein'
        return 'artery'
def reeb(v,t,one=False): # one: a nerve; strands of the same trunk become a single line, without loops
    key=np.round(v*2e5).astype(np.int64); _,f,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); v=v[f]; t=inv.reshape(-1)[t]; e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); e=e[e[:,0]!=e[:,1]]
    w=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)+1e-7; n=len(v); G=sp.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); nc,lab=connected_components(G,False); out=[]
    for c in range(nc):
        m=np.nonzero(lab==c)[0]
        if len(m)<8: continue
        d=dijkstra(G,indices=m[0]); s=m[np.argmax(np.where(np.isfinite(d[m]),d[m],-1))]; d=dijkstra(G,indices=s); L=d[m].max(); 
        area=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1)[lab[t[:,0]]==c].sum()/2; r0=max(1e-4,area/(2*np.pi*max(L,1e-3))); st=float(np.clip(1.8*r0,.0018,.008)); k=np.maximum(1,int(round(L/st))); st=L/k
        b=np.full(n,-1); b[m]=np.minimum((d[m]/st).astype(int),k-1); 
        keep=(b[e[:,0]]==b[e[:,1]])&(b[e[:,0]]>=0); H=sp.coo_matrix((np.ones(keep.sum()),(e[keep,0],e[keep,1])),shape=(n,n)); _,cl=connected_components(H,False); ids,ci=np.unique(cl[m],return_inverse=True)
        if one:
            K=len(ids); cnt=np.bincount(ci); c0=np.stack([np.bincount(ci,v[m,j])/cnt for j in range(3)],1); w0=np.bincount(ci,np.linalg.norm(v[m]-c0[ci],axis=1))/cnt; lev=np.zeros(K,int); lev[ci]=b[m]; up=np.arange(K)
            def fi(x):
                while up[x]!=x: x=up[x]
                return x
            for L_ in np.unique(lev):
                q_=np.nonzero(lev==L_)[0]
                for i_ in range(len(q_)):
                    for j_ in range(i_): 
                        a_,b_=q_[i_],q_[j_]
                        if np.linalg.norm(c0[a_]-c0[b_])<max(.0022,1.7*(w0[a_]+w0[b_])): up[fi(a_)]=fi(b_)
            root=np.array([fi(x) for x in range(K)]); _,ci=np.unique(root[ci],return_inverse=True)
        ids=np.unique(ci); K=len(ids); cnt=np.bincount(ci); cen=np.stack([np.bincount(ci,v[m,j])/cnt for j in range(3)],1); cid=np.full(n,-1); cid[m]=ci
        x=(cid[e[:,0]]!=cid[e[:,1]])&(cid[e[:,0]]>=0); ce=np.unique(np.sort(np.c_[cid[e[x,0]],cid[e[x,1]]],1),axis=0)
        if one and len(ce):
            le=np.linalg.norm(cen[ce[:,0]]-cen[ce[:,1]],axis=1)+1e-9; M=sp.csgraph.minimum_spanning_tree(sp.coo_matrix((le,(ce[:,0],ce[:,1])),shape=(K,K)).tocsr()).tocoo(); ce=np.sort(np.c_[M.row,M.col],1)
            for _ in range(3): # trim stubs the loops leave behind
                dg=np.bincount(ce.ravel(),minlength=K); le=np.linalg.norm(cen[ce[:,0]]-cen[ce[:,1]],axis=1); lf=(dg[ce]==1).any(1)&(dg[ce].max(1)>2)&(le<.005)
                if not lf.any(): break
                ce=ce[~lf]
        # local radius: spread across the axis
        nb=[[] for _ in range(K)]; [ (nb[a].append(q),nb[q].append(a)) for a,q in ce ]
        rad=np.zeros(K)
        for q in range(K):
            pts=v[m[ci==q]]-cen[q]; ax=(cen[nb[q]]-cen[q]) if nb[q] else []; a=ax[0]-(ax[1] if len(ax)>1 else 0) if len(nb[q]) else np.array([0,1,0.]); a=a/max(np.linalg.norm(a),1e-9); rad[q]=np.median(np.linalg.norm(pts-np.outer(pts@a,a),axis=1))
        if K>1: # carry each free end out to the very tip of the tube, so that neighbouring pieces meet
            for q in range(K):
                if len(nb[q])!=1: continue
                a=cen[q]-cen[nb[q][0]]; l=np.linalg.norm(a)
                if l<1e-6: continue
                a/=l; pts=v[m[ci==q]]; t_=pts@a; tip=pts[t_>t_.max()-max(4e-4,.15*(t_.max()-t_.min()))].mean(0); cen[q]=tip if len(pts)<4 else cen[q]+a*max(0,(tip-cen[q])@a)
        good=cnt>=3 if K>3 else np.ones(K,bool); out.append((cen,np.where(good,rad,np.median(rad)),ce))
    return out
if __name__=='__main__':
    T={'artery':[],'vein':[],'nerve':[]}
    for e in ix:
        if e['sys'] not in('cardiovascular','nervous'): continue
        nm=e['name']; side=''
        if nm[-2:] in('.l','.r'): side=nm[-1]; nm=nm[:-2]
        s=sysof(e,nm)
        if not s: continue
        for cen,rad,ce in reeb(P(e),I(e),s=='nerve' and 'White matter' not in nm): T[s].append((nm,side,cen,rad,ce))
    for s in T: print(s,'pieces',len(T[s]),'nodes',sum(len(x[2]) for x in T[s]),'names',len(set(x[0] for x in T[s])),'radius mm',np.percentile(np.concatenate([x[3] for x in T[s]])*1e3,[5,50,95,100]).round(2))
    np.save('raw/tree0.npy',np.array(T,dtype=object),allow_pickle=True)
    src=open('../bodyscan/js/data/names.js').read(); have=set(x.split('=')[0] for x in re.split(r'[|\n]',src))
    for s in T: print(s,'NEW:','|'.join(sorted(set(x[0] for x in T[s])-have)))
