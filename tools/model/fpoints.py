# Acupoints and meridian lines on the woman: same place on the same mesh.
import json,re,numpy as np,trimesh; P=np.load('raw/Pm.npz'); Pm,TT=P['P'],P['TT']; S=np.load('raw/f/Pf.npz')['P']; tm=trimesh.Trimesh(Pm,TT,process=False); ts=trimesh.Trimesh(S,TT,process=False); N=ts.vertex_normals
def carry(Q,lift=True):
    Q=np.asarray(Q,float); c,d,f=trimesh.proximity.closest_point(tm,Q); b=trimesh.triangles.points_to_barycentric(tm.triangles[f],c); b=np.clip(b,0,1); b/=b.sum(1,keepdims=True); n=(N[TT[f]]*b[:,:,None]).sum(1); n/=np.linalg.norm(n,axis=1,keepdims=True); nm=tm.face_normals[f]; h=((Q-c)*nm).sum(1); return (S[TT[f]]*b[:,:,None]).sum(1)+n*np.clip(h,-.001,.002)[:,None],n,d
src=open('../bodyscan/js/data/points.js').read(); rows=json.loads('['+src.split('= [',1)[1].rsplit(']',1)[0].strip().rstrip(',')+']'); X,n,d=carry([np.array(r[3])/1e4 for r in rows]); print(len(rows),'points, farthest from skin mm',(d.max()*1000).round(2)); pts={}
for r,x,q in zip(rows,X,n):
    if x[1]>1.5:
        o=x-np.array([0,x[1],-.045]); o/=np.linalg.norm(o); q=q if q@o>.45 else o
    if abs(r[3][0])<8: x=np.array([0,x[1],x[2]])
    pts[r[0]]=[int(round(v*1e4)) for v in x]+[int(round(v*100)) for v in q]
L=json.load(open('../bodyscan/models/meridians.json')); out={}; sm=0
for m,ls in L.items():
    out[m]=[]
    for l in ls:
        a=np.cumsum(np.array(l).reshape(-1,3),0)/1e4; y,_,d=carry(a); 
        if m in('CV','GV'): y[:,0]=0
        q=np.round(y*1e4).astype(int); out[m].append(np.r_[q[:1],np.diff(q,axis=0)].ravel().tolist()); sm=max(sm,np.linalg.norm(np.diff(y,axis=0),axis=1).max())
json.dump(dict(pts=pts,lines=out),open('../bodyscan/models/f/meridians.json','w'),separators=(',',':')); print('longest step mm',sm*1000)
LM=json.load(open('raw/face_lm.json')); z=np.load('raw/fitted.npz'); bv=z['bv'].tolist(); I=lambda k:bv.index(LM[k])
for nm,Q in(('m',Pm),('f',S)): print(nm,'mouth',Q[I('stom')].round(4).tolist(),'corner',Q[I('corner')].round(4).tolist(),'chin',Q[I('chin')].round(4).tolist(),'tip',Q[I('tip')].round(4).tolist())
from scipy.spatial import cKDTree
C=[[0.1614,1.3098],[0.2050,1.1154],[0.2130,1.0914],[0.2620,0.8630],[0.0589,0.6444],[0.0655,0.5099],[0.0735,0.3449],[0.0685,0.1360],[.128,1.30],[.098,1.02],[.040,.94],[.0,1.38],[0,1.42],[0,1.465],[0,1.375],[.0,.93]]
F=tm.vertex_normals[:,2]>.35; idx=np.nonzero(F)[0]; k=cKDTree(Pm[idx][:,:2]); i=idx[k.query(C)[1]]; print('open',[[round(float(v),4) for v in S[q][:2]] for q in i]); print('male z',Pm[i][:,2].round(3).tolist(),'female z',S[i][:,2].round(3).tolist())
