# Compare the drawn nerves with the source atlas, name by name.
import json,struct,subprocess,sys,numpy as np; from collections import defaultdict; from scipy.spatial import cKDTree; import tree
b=open(sys.argv[1] if len(sys.argv)>1 else '../bodyscan/models/nerve.bin','rb').read(); n=struct.unpack('<I',b[:4])[0]; H=json.loads(b[4:4+n]); B=b[4+n:]; lo=np.array(H['lo']); Q=65535/H['ext']
def dec(g):
    m=H['groups'][g]; open('raw/_x.bin','wb').write(B[m['o']:m['o']+m['l']]); subprocess.run(['node','-e',"const fs=require('fs');import('meshoptimizer').then(async({MeshoptDecoder:D})=>{await D.ready;const o=new Uint8Array(%d*12);D.decodeGltfBuffer(o,%d,12,fs.readFileSync('raw/_x.bin'),'ATTRIBUTES');fs.writeFileSync('raw/_y.bin',o)})"%(m['n'],m['n'])],check=True); a=np.fromfile('raw/_y.bin',np.uint16).reshape(-1,6); X=a[:,:3]/Q+lo; st=np.nonzero(a[:,5]==1)[0]; en=np.r_[st[1:],len(a)]; return m,X,a[:,3]/2e6,list(zip(st,en))
if __name__=='__main__':
    D=defaultdict(list)
    for g in H['groups']:
        m,X,R,S=dec(g); tot=sum(np.linalg.norm(np.diff(X[a:c],axis=0),axis=1).sum() for a,c in S); print(g,len(S),'pieces, total length m',tot.round(1))
        if g.startswith('fine'): continue
        for nm,sd,k,c in m['p']: D[nm,sd]+= [(X[a:q],R[a:q]) for a,q in S[k:k+c]]
    src=defaultdict(list); skip=set()
    for e in tree.ix:
        if e['sys']!='nervous': continue
        nm=e['name']; sd=''
        if nm[-2:] in('.l','.r'): sd=nm[-1]; nm=nm[:-2]
        if tree.sysof(e,nm)!='nerve': skip.add(nm); continue
        src[nm,sd].append(tree.P(e))
    print('left out of source:',sorted(skip)); print()
    for k in sorted(set(src)|set(D)):
        if k not in D: print('NOT DRAWN',k); continue
        P=np.concatenate([x[0] for x in D[k]]); L=sum(np.linalg.norm(np.diff(x[0],axis=0),axis=1).sum() for x in D[k])
        s=np.concatenate(src[k]); d=cKDTree(P).query(s)[0]*1000; d2=cKDTree(s).query(P)[0]*1000
        sp=P.max(0)-P.min(0); print('%-62s %s len %4.0f cm y %.2f-%.2f | src y %.2f-%.2f | src->line med %.1f p99 %.1f max %.0f | line->src p95 %.1f max %.0f | r %.2f'%(k[0][:62],k[1] or '-',L*100,P[:,1].min(),P[:,1].max(),s[:,1].min(),s[:,1].max(),np.median(d),np.percentile(d,99),d.max(),np.percentile(d2,95),d2.max(),np.median(np.concatenate([x[1] for x in D[k]]))*1000))
