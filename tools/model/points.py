import sys,json,re,numpy as np,trimesh; sys.path.insert(0,'.')
from skinlib import *; from points_def import T as DEF; from scipy.spatial import cKDTree
import scipy.sparse as sp; from scipy.sparse.csgraph import dijkstra
tm=trimesh.Trimesh(V,T,process=False); tree=cKDTree(V); J=json.load(open('raw/rig.json'))['joints']; A=lambda x:np.array(x,float)
def bone(g,n):
    v,t,nm=load('bone',g); return np.concatenate([v[a:b] for (m,s,a,b) in nm if re.search(n,m) and s in('','l',None)])
def hit(o,d,first=True):
    d=A(d)/np.linalg.norm(d); loc,_,tri=tm.ray.intersects_location(A(o)[None],d[None],multiple_hits=True)
    if not len(loc): return None
    k=np.linalg.norm(loc-A(o),axis=1); return loc[k.argmin() if first else k.argmax()]
def near(p): q,_,_=trimesh.proximity.closest_point(tm,A(p)[None]); return q[0]
nip=[float(x) for x in re.findall(r'-?\d\.\d+',open('raw/nip.txt').read())]; NX,NY=(abs(nip[0]),nip[1]); print('nipple',NX,NY)
CX=NX/4; YU=1.0; UP=(1.241-YU)/8; DN=(YU-.854)/5; BX=.0252
ribs,_,rn=load('bone','ribs'); ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth']
def riby(i,x):
    v=np.concatenate([ribs[a:b] for (m,s,a,b) in rn if s=='l' and (m.startswith(ORD[i-1]+' rib') or m.lower()==f'costal cartilage of {ORD[i-1].lower()} rib')]); v=v[v[:,2]>-.01]; k=np.abs(v[:,0]-max(x,.035))<.009; v=v[k] if k.any() else v[np.abs(v[:,0]-x).argsort()[:30]]; return v[:,1].mean()
VT={}
for g in('neckbones','upperspine','lowerspine'):
    v,_,nm=load('bone',g)
    for m,s,a,b in nm:
        k=re.match(r'Vertebra ([CTL]\d+)',m)
        if k: q=v[a:b]; VT[k[1]]=q[q[:,2].argmin()][1]-.006
VT.update(S1=.952,S2=.932,S3=.912,S4=.892)
# head arc in cun from the front hairline
mid=[]; C=A([0,1.62,-.012])
for a in np.linspace(-.12,4.35,500): mid.append(hit(C,[0,np.sin(a),np.cos(a)]))
mid=np.stack(mid); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(mid,axis=0),axis=1))]
i0=np.abs(mid[:,1]-1.611).argmin() if True else 0; front=[i for i in range(len(mid)) if mid[i,2]>0]; i0=min(front,key=lambda i:abs(mid[i,1]-1.611)); back=[i for i in range(len(mid)) if mid[i,2]<-.03]; i1=min(back,key=lambda i:abs(mid[i,1]-1.522)); HC=(s[i1]-s[i0])/15; print('head cun',HC)
def head(k,lat):
    p=A([np.interp(s[i0]+(k+3)*HC,s,mid[:,j]) for j in range(3)]); d=p-C; r=np.linalg.norm(d); d/=r; f=lat*HC/.083
    if k>7.5: return hit([0,p[1],-.02],[np.sin(f),0,-np.cos(f)])
    return hit(C,d*np.cos(f)+A([1,0,0])*np.sin(f))
def ring(a,b,k,ang): # around a limb: 0 front, 90 outside, 180 back, 270 inside
    o=A(a)+(A(b)-A(a))*k; r=np.radians(ang); ax=(A(b)-A(a)); ax/=np.linalg.norm(ax); d=A([np.sin(r),0,np.cos(r)]); d-=ax*(d@ax); return hit(o,d)
N=lambda x:('%g'%x)
def F(i): return [A(q) for q in J[f'F{i}l']]
palm=A(J['palml']); palm/=np.linalg.norm(palm)
def finger(f,t):
    q=F(f); 
    k=int(min(t,len(q)-1.001)); return q[k]+(q[k+1]-q[k])*(t-k),(q[k+1]-q[k])
def hdir(d,mode):
    d=d/np.linalg.norm(d); rad=np.cross(d,palm); rad*=np.sign(rad[0]); v=A([0,0,0.])
    for c in mode: v=v+{'r':rad,'u':-rad,'p':palm,'d':-palm*.8,'t':d}[c]
    return v
def place(rule):
    a=rule.split(); k=a[0]; f=[float(x) if re.match(r'^-?[.\d]+$',x) else x for x in a[1:]]
    if k=='P': return near(f),'',''
    if k=='X': return hit([0,f[1],0 if abs(f[2])>.01 else .3],[0,0,np.sign(f[2])]) if abs(f[2])>.01 else near([0,f[1],f[2]]),'',''
    if k=='F': return hit([f[0]*CX,f[1],0],[0,0,1]),'',''
    if k=='R': return hit([f[0],f[1],-.02],[0,0,-1]),'',''
    if k=='N': return hit([NX,NY,0],[0,0,1]),'',''
    if k=='B':
        x,c=f; y=YU+c*(UP if c>0 else DN); p=hit([x*CX,y,0],[0,0,1]); lv=('level with the navel','横平脐中') if c==0 else (f'{N(abs(c))} cun {"above" if c>0 else "below"} the navel',f'脐中{"上" if c>0 else "下"}{N(abs(c))}寸'); md=('on the midline','前正中线上') if x==0 else (f'{N(x)} cun from the midline',f'前正中线旁开{N(x)}寸'); return p,f'{"Upper belly" if c>0 else "Belly" if c==0 else "Lower belly"}, {lv[0]}, {md[0]}',f'{"上腹部" if c>0 else "腹部" if c==0 else "下腹部"}，{lv[1]}，{md[1]}'
    if k=='C':
        x,i=f; i=int(i); X=x*CX; y=(riby(i,X)+riby(i+1,X))/2; o=['','first','second','third','fourth','fifth','sixth','seventh'][i]; return hit([X,y,0],[0,0,1]),f'Chest, level with the {o} rib space, '+('on the midline' if x==0 else f'{N(x)} cun from the midline'),f'胸部，{"横平" if x==0 else ""}第{i}肋间隙，'+('前正中线上' if x==0 else f'前正中线旁开{N(x)}寸')
    if k=='V':
        x,v=f; o=A([x*BX,VT[v],-.02]); n=int(v[1:]); zh={'C':'颈椎','T':'胸椎','L':'腰椎'}.get(v[0])
        en=f'level with the {["","1st","2nd","3rd","4th"][n]} sacral opening' if v[0]=='S' else f'just below the spine tip of {v}'; z=f'横平第{n}骶后孔' if v[0]=='S' else f'第{n}{zh}棘突下'+('凹陷中' if x==0 else '')
        return hit(o,[0,0,-1]),{'C':'Neck','T':'Upper back','L':'Lower back','S':'Sacrum'}[v[0]]+', '+en+', '+('on the midline' if x==0 else f'{N(x)} cun from the midline'),{'C':'颈后区','T':'背部','L':'腰部','S':'骶区'}[v[0]]+'，'+z+'，'+('后正中线上' if x==0 else f'后正中线旁开{N(x)}寸')
    if k=='K':
        c,x=f; md=('on the midline','头正中线上') if x==0 else (f'{N(x)} cun from the midline',f'头正中线旁开{N(x)}寸'); return head(c,x),f'Head, {N(c)} cun behind the front hairline, {md[0]}',f'头部，前发际正中直上{N(c)}寸，{md[1]}' if x==0 else f'头部，前发际直上{N(c)}寸，{md[1]}'
    if k=='A':
        n,g=f; W=A(J['Wl'])+(A(J['Wl'])-A(J['El']))*.012; en,zh=('palm side, between the two middle tendons','掌长肌腱与桡侧腕屈肌腱之间') if g==0 else ('palm side, beside the little-finger tendon','尺侧腕屈肌腱的桡侧缘') if g>300 else ('back of the forearm, between the two bones','尺骨与桡骨间隙中点') if 175<g<190 else ('thumb side, on the line from Yangxi to Quchi','阳溪与曲池连线上'); side='腕背侧' if 95<g<240 else '腕掌侧'
        return ring(W,J['El'],n/12,g),f'Forearm, {N(n)} cun above the wrist crease, {en}',f'前臂，{side}远端横纹上{N(n)}寸，{zh}'
    if k=='U': n,g=f; return ring(J['El'],J['Sl'],n*.0247/.285,g),'',''
    if k=='L':
        y,g=f; H,K_,An=A(J['Hl']),A(J['Kl']),A(J['Al']); a,b=(K_,H) if y>=K_[1] else (An,K_); t=(y-a[1])/(b[1]-a[1]); p=ring(a,b,t,g)
        n=round((y-.0715)/.0215); 
        if 170<g<190: m=round((.431-y)/.0215); return p,f'Back of the calf, {m} cun below the crease behind the knee',f'小腿后区，腘横纹下{m}寸，腓肠肌两头之间'
        w=('behind the fibula','腓骨后缘') if g>100 else ('in front of the fibula','腓骨前缘') ; return p,f'Outer lower leg, {n} cun above the ankle bone, {w[0]}',f'小腿外侧，外踝尖上{n}寸，{w[1]}'
    if k=='H': i,t,m=f; o,d=finger(int(i),t); q=hit(o,hdir(d,m)); return (q if q is not None else near(o+hdir(d,m)*.004)),'',''
    if k=='M': i,j,t,m=f; o1,d=finger(int(i),t); o2,_=finger(int(j),t); return hit((o1+o2)/2,hdir(d,m)),'',''
P=[]; bad=[]
for l in DEF:
    c,zh,py,rule,en,cn=l.split('|'); p,e2,z2=place(rule)
    if p is None: bad.append(c); continue
    mer=re.match(r'[A-Z]+',c)[0]; P.append(dict(c=c,m=mer,zh=zh,py=py,p=p,en=en or e2,cn=cn or z2)); assert P[-1]['en'] and P[-1]['cn'],c
print(len(P),'bad',bad); q17=[q for q in P if q['c']=='ST18'][0]; q17['p']=hit([NX,NY-.024,0],[0,0,1]); ix={q['c']:q for q in P}
# ---- what lies beneath ----
import pathlib
nmz=dict(re.findall(r'"([^"]+)":\s*"([^"]+)"',open('../bodyscan/js/data/names.js').read())) or {}
def cloud(l,gs=None):
    vs=[];nm=[]
    for g in pk[l]:
        if gs and g not in gs: continue
        v,t,names=load(l,g); 
        for m,sd,a,b in names: vs.append(v[a:b]); nm+= [(g,m,sd)]*(b-a)
    vs=np.concatenate(vs); return cKDTree(vs),nm
lay=dict(m=cloud('muscle'),n=cloud('nerve'),v=cloud('vessel'),b=cloud('bone'),o=cloud('organ',['lungs','heart','liver','stomach','spleen','kidneys','largebowel','smallbowel','bladder','gallbladder','thyroid','brain','eyes','diaphragm','pancreas'])); kid=None
nrm=lambda p: VN[tree.query(p,k=8)[1]].mean(0)
def under(q):
    p=q['p']; n=nrm(p); n/=np.linalg.norm(n); out={}
    def scan(key,depths,rad,mx):
        t,nm=lay[key]; seen=[]
        for d in depths:
            for i in t.query_ball_point(p-n*d,rad):
                g,m,sd=nm[i]
                if (sd=='r') and p[0]>.004: continue
                if re.search('fascia|poneurosis|retinaculum|Superficial venous|venous network',m): continue
                if m not in [x[1] for x in seen]: seen.append((g,m,d))
            if len(seen)>=mx: break
        return seen[:mx]
    out['m']=scan('m',np.arange(.002,.034,.004),.006,2); out['n']=scan('n',np.arange(.002,.056,.004),.011,1); out['v']=scan('v',np.arange(.002,.030,.004),.009,1); out['b']=scan('b',np.arange(.002,.030,.004),.007,1)
    if q['m']!='X' and .86<p[1]<1.45 and abs(p[0])<.16 and p[2]>-.2: out['o']=scan('o',np.arange(.01,.066,.006),.010,1)
    elif p[1]>1.44: pass
    return out
tot={}
for q in P: q['u']=under(q)
# ---- meridian lines along the skin ----
ed=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0); w=np.linalg.norm(V[ed[:,0]]-V[ed[:,1]],axis=1); G=sp.coo_matrix((np.r_[w,w],(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(len(V),)*2).tocsr()
def path(a,b):
    ia,ib=tree.query(a)[1],tree.query(b)[1]; d,pr=dijkstra(G,indices=ia,return_predecessors=True,limit=np.linalg.norm(a-b)*2.2+.08); seq=[]; k=ib
    while k!=ia and k>=0: seq.append(k); k=pr[k]
    pts=np.concatenate([[a],V[seq[::-1]] if len(seq) else np.zeros((0,3)),[b]]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; n=max(2,int(np.ceil(L[-1]/.005))+1); pts=np.stack([np.interp(np.linspace(0,L[-1],n),L,pts[:,j]) for j in range(3)],1)
    for r in range(26):
        pts[1:-1]=pts[1:-1]*.4+.3*(pts[:-2]+pts[2:])
        if r%5==4 or r==25: 
            q,_,_=trimesh.proximity.closest_point(tm,pts); pts[1:-1]=q[1:-1]
    return pts
SEG={}
for m in ['LU','LI','ST','SP','HT','SI','BL','KI','PC','TE','GB','LR','CV','GV']:
    c=[q['c'] for q in P if q['m']==m]; num=lambda i:f'{m}{i}'
    if m=='ST': ch=[c[:8],['ST5']+c[8:]]
    elif m=='BL': ch=[[num(i) for i in range(1,31)]+['BL31','BL32','BL33','BL34','BL35'],['BL30','BL36','BL37','BL38','BL39','BL40'],['BL10']+[num(i) for i in range(41,55)]+['BL40'],['BL40']+[num(i) for i in range(55,68)]]
    elif m=='GB': ch=[[num(i) for i in range(1,45)]]
    else: ch=[c]
    if m=='CV': ch=[c[1:]]
    lines=[]
    for q in ch: lines.append(np.concatenate([path(ix[a]['p'],ix[b]['p'])[(0 if i==0 else 1):] for i,(a,b) in enumerate(zip(q,q[1:]))]))
    SEG[m]=lines; print(m,sum(len(x) for x in lines),end=' ')
np.save('raw/points.npy',dict(P=P,SEG=SEG),allow_pickle=True); print()
for c in('ST36','LI4','PC6','GB21','CV17','BL13','CV12','ST25','GB20','LU1','GB30','BL23','CV4'): print(c,ix[c]['p'].round(3),ix[c]['en'],'|',ix[c]['cn'],{k:[(x[1],round(float(x[2]),3)) for x in v] for k,v in ix[c]['u'].items()})

import subprocess
mm=lambda p:[int(round(float(x)*1e4)) for x in p]
rows=[]
for q in P:
    n=nrm(q['p']); n/=np.linalg.norm(n)
    if q['p'][1]>1.5: # lids, lips and nostrils fold inwards: face outwards from the head instead
        r=q['p']-A([0,q['p'][1],-.012]); r/=np.linalg.norm(r); n=n if n@r>.45 else r
    rows.append([q['c'],q['zh'],q['py'],mm(q['p']),[int(round(float(x)*100)) for x in n],q['en'],q['cn'],{k:[[x[0],x[1]] for x in v] for k,v in q['u'].items() if v}])
    if q['c'].startswith('EX'): rows[-1][0]='EX-HN5'
open('../bodyscan/js/data/points.js','w').write('// Generated by tools/model/points.py from the point rules and the 3D anatomy.\n// code, Chinese, pinyin, position (0.1 mm), surface normal, location in English and Chinese, structures beneath.\nexport const POINTS = [\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+',\n];\n')
L={m:[[c for i,p in enumerate(x) for c in (mm(p) if i==0 else [a-b for a,b in zip(mm(p),mm(x[i-1]))])] for x in v] for m,v in SEG.items()}
json.dump(L,open('../bodyscan/models/meridians.json','w'),separators=(',',':'))
for c in('GB20','BL10','GB30','BL40','ST17','ST18','HT9','PC9','BL60','LR3','SP6','CV22','ST9','HT1','GB24','LR14'): print(c,ix[c]['p'].round(3),{k:[x[1] for x in v] for k,v in ix[c]['u'].items()})
