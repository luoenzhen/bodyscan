import json,numpy as np
pk=json.load(open('/home/claude/build/raw/packed.json')); pb=open('/home/claude/build/raw/packed.bin','rb').read()
def load(l,g):
    vs=[];ts=[];b=0;names=[]
    for st in pk[l][g]:
        a=np.frombuffer(pb,np.float32,st[3]*3,st[2]).reshape(-1,3); t=np.frombuffer(pb,np.uint32,st[5]*3,st[4]).reshape(-1,3); vs.append(a); ts.append(t+b); names+= [(st[0],st[1],b,b+len(a))]; b+=len(a)
    return np.concatenate(vs).astype(float),np.concatenate(ts).astype(int),names
S,ST,_=load('skin','skin')
# weld seams
key=np.round(S*2e5).astype(np.int64); _u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); V=S[first]; T=inv.reshape(-1)[ST]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); VN=np.zeros_like(V); [np.add.at(VN,T[:,k],fn) for k in range(3)]; VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-12
