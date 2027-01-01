# Write every layer of the woman: the man's layers through the warp, her own skin and organs, and the acupoints carried over skin point by skin point.
import json,os,subprocess,struct,numpy as np,trimesh; from scipy.spatial import cKDTree
from fbuild import warp,S0,L0,Pm,TT,nrm,Q2; import forgans
os.makedirs('raw/f/pk',exist_ok=True); pk=json.load(open('raw/packed.json')); pb=open('raw/packed.bin','rb').read(); rng=np.random.default_rng(0)
NS,NL=nrm(S0),nrm(L0); nip=np.load('raw/f/Pf.npz')['nip']
def arr(st):
    a=np.frombuffer(pb,np.float32,st[3]*3,st[2]).reshape(-1,3); t=np.frombuffer(pb,np.uint32,st[5]*3,st[4]).reshape(-1,3); o=st[6]; f=np.frombuffer(pb,np.uint32,st[3],o); ao=np.frombuffer(pb,np.float32,st[3],o+st[3]*4); ex=np.frombuffer(pb,np.float32,st[3]*3,o+st[3]*8).reshape(-1,3); return a,t,f,ao,ex
fd=open('raw/f/pk/packed.bin','wb'); idx={}
def put(L,g,n,s,v,t,f,a,ex):
    o=fd.tell(); fd.write(np.asarray(v,np.float32).tobytes()); o2=fd.tell(); fd.write(np.asarray(t,np.uint32).tobytes()); o3=fd.tell(); fd.write(np.asarray(f,np.uint32).tobytes()); fd.write(np.asarray(a,np.float32).tobytes()); fd.write(np.asarray(ex,np.float32).tobytes()); idx.setdefault(L,{}).setdefault(g,[]).append([n,s,o,len(v),o2,len(t),o3])
b=lambda P,c,r:np.exp(-(((P-np.array(c))/np.array(r))**2).sum(1))
def room(n,P): # make room for the womb between bladder and bowel
    P=P.copy()
    if n=='Urinary bladder': c=np.array([0,.852,.012]); P=c+(P-c)*[1,.86,.74]+[0,-.004,.008]
    if n=='Jejunum': w=b(P,(0,.885,.025),(.055,.045,.05)); P[:,1]+=.030*w; P[:,2]+=.006*w
    if n=='Sigmoid colon': w=b(P,(.0,.89,-.03),(.05,.05,.03)); P[:,0]+=.012*w; P[:,2]-=.010*w
    return P
def ao(v,t,dist=.03,K=48):
    m=trimesh.Trimesh(v,t,process=False); n=m.vertex_normals; occ=np.zeros(len(v))
    for _ in range(K):
        d=rng.normal(size=v.shape); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d+n*1.02; d/=np.linalg.norm(d,axis=1,keepdims=True); loc,ir,_=m.ray.intersects_location(v+n*5e-4,d,multiple_hits=False); h=np.zeros(len(v)); h[ir]=1-np.clip(np.linalg.norm(loc-(v+n*5e-4)[ir],axis=1)/dist,0,1); occ+=h
    return 1-occ/K
for L,gs in pk.items():
    if L in('vessel','nerve','skin'): continue
    for g,ss in gs.items():
        if g in('prostate','testes'): continue
        for st in ss:
            v,t,f,a,ex=arr(st); wide=L=='muscle' or g in('heart','diaphragm'); v2=warp(room(st[0],v.astype(float))); put(L,g,st[0],st[1],v2,t,f,a,warp(ex.astype(float)) if wide else v2)
    print(L,flush=True)
for g,n,s,v,t in forgans.pelvic(): v2=warp(v); put('organ',g,n,s,v2,t,np.zeros(len(v2)),ao(v2,t),v2)
for c,s in zip(nip,('l','r')):
    i=cKDTree(S0).query(c)[1]; v,t,v2,t2=forgans.breast(S0,NS,L0,NL,S0[i],np.random.default_rng(5)); put('organ','breasts','Mammary gland',s,v,t,np.zeros(len(v)),ao(v,t),v); put('organ','breasts','Lactiferous ducts',s,v2,t2,np.zeros(len(v2)),ao(v2,t2,.01),v2); print('breast',s,len(t),len(t2))
z=np.load('raw/f/skin3.npz'); e3=np.load('raw/f/eyes3.npz'); idx2=[]
put('skin','skin','Skin','',z['v'],z['t'],np.zeros(len(z['v'])),z['ao'],np.c_[z['uv'],np.zeros(len(z['v']))]); put('skin','eyeball','Skin','',e3['v'],e3['t'],np.zeros(len(e3['v'])),np.ones(len(e3['v'])),np.zeros((len(e3['v']),3)))
fd.close(); json.dump(idx,open('raw/f/pk/packed.json','w'))
for q in('rigw.bin','rig.json'): os.replace('raw/f/'+q,'raw/f/pk/'+q) if os.path.exists('raw/f/'+q) else None
subprocess.run(['node','pack.mjs'],env={**os.environ,'SRC':'raw/f/pk','OUTD':'../bodyscan/models/f'},check=True)
# ---- vessels and nerves: the centre lines, warped, then kept under her skin ----
TMs=trimesh.Trimesh(S0,TT,process=False); f_=rng.choice(len(TT),700000,p=TMs.area_faces/TMs.area); w_=rng.dirichlet([1,1,1],len(f_)); SP=(S0[TT[f_]]*w_[:,:,None]).sum(1); SN=TMs.face_normals[f_]; KS=cKDTree(SP)
def tuck(X,gap):
    for _ in range(3): d,i=KS.query(X); h=((X-SP[i])*SN[i]).sum(1); m=(h>-gap)&(d<.010)&~((X[:,1]>1.47)&(X[:,1]<1.56)&(np.abs(X[:,0])<.03)); X=X.copy(); X[m]=SP[i[m]]-SN[i[m]]*gap[m,None]
    return X,m.sum()
JSD="const fs=require('fs');import('meshoptimizer').then(async({MeshoptDecoder:D,MeshoptEncoder:E})=>{await D.ready;await E.ready;const [m,a,b,n]=process.argv.slice(1);const x=new Uint8Array(fs.readFileSync(a));if(m==='d'){const o=new Uint8Array(n*12);D.decodeGltfBuffer(o,+n,12,x,'ATTRIBUTES');fs.writeFileSync(b,o)}else fs.writeFileSync(b,E.encodeGltfBuffer(x,x.length/12,12,'ATTRIBUTES'))})"
DROP='penis|esticular|permatic|rostat'; import re
for fn in('vessel','nerve'):
    bb=open(f'../bodyscan/models/{fn}.bin','rb').read(); n=struct.unpack('<I',bb[:4])[0]; H=json.loads(bb[4:4+n]); B=bb[4+n:]; lo=np.array(H['lo']); Q=65535/H['ext']; blob=b''; ren=set()
    for g,m in H['groups'].items():
        open('raw/_x.bin','wb').write(B[m['o']:m['o']+m['l']]); subprocess.run(['node','-e',JSD,'d','raw/_x.bin','raw/_y.bin',str(m['n'])],check=True); a=np.fromfile('raw/_y.bin',np.uint16).reshape(-1,6).copy(); X=warp(a[:,:3]/Q+lo); R=a[:,3]/2e6*.93; X,left=tuck(X,np.minimum(R,.003)+.0018)
        a[:,:3]=np.clip(np.round((X-lo)*Q),0,65535); a[:,3]=np.clip(np.round(R*2e6),1,65535); st=np.nonzero(a[:,5]==1)[0]; en=np.r_[st[1:],len(a)]; keep=[];P=[];k=0
        for p in m['p']:
            nm=p[0]
            if re.search('penis',nm): ren.add(nm); continue
            if re.search('esticular',nm): ren.add(nm); nm=nm.replace('testicular','ovarian').replace('Testicular','Ovarian')
            P.append([nm,p[1],k,p[3]]); k+=p[3]; keep+=[a[st[q]:en[q]] for q in range(p[2],p[2]+p[3])]
        a=np.concatenate(keep); a.tofile('raw/_t.bin'); subprocess.run(['node','-e',JSD,'e','raw/_t.bin','raw/_e.bin','0'],check=True); zz=open('raw/_e.bin','rb').read(); m.update(n=len(a),p=P,o=len(blob),l=len(zz)); blob+=zz+b'\0'*((4-len(zz)%4)%4); print(fn,g,len(a),'still touching',left)
    h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); open(f'../bodyscan/models/f/{fn}.bin','wb').write(len(h).to_bytes(4,'little')+h+blob); print(fn,len(blob),'renamed or dropped',ren)
