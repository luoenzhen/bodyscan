from scipy.spatial import cKDTree
import json,re,numpy as np,fast_simplification as fs
ix=json.load(open('raw/index.json')); mm=np.memmap('raw/all.bin',dtype=np.uint8,mode='r')
P=lambda e: np.frombuffer(mm[e['po']:e['po']+e['v']*12],dtype=np.float32).reshape(-1,3).copy()
Fl=lambda e: np.frombuffer(mm[e['fo']:e['fo']+e['v']*4],dtype=np.uint32)
I=lambda e: np.frombuffer(mm[e['io']:e['io']+e['t']*12],dtype=np.uint32).reshape(-1,3).copy()
# --- group rules: layer, group, regex on base name (first match wins) ---
M=[
('traps',r'trapezius muscle$'),
('neck',r'^(Sternocleidomastoid|Scalenus|Splenius|Levator scapulae|Omohyoid|Sternohyoid|Sternothyroid|Thyrohyoid|Longus c|Semispinalis colli|Semispinalis cap|Rectus posterior|Obliquus|Rectus anterior cap|Rectus lateralis|Longissimus c|Spinalis c|Iliocostalis colli|Multifidus colli)'),
('shoulders',r'deltoid muscle$'),
('rotator',r'^(Infraspinatus muscle|Subscapularis muscle|Supraspinatus muscle|Teres minor muscle)$'),
('chest',r'(pectoralis major muscle\)?|^Pectoralis minor muscle)$'),
('biceps',r'(biceps brachii$|^Brachialis muscle|^Coracobrachialis)'),
('triceps',r'(triceps brachii$|^Anconeus)'),
('forearms',r'(^Brachioradialis|carpi|^Palmaris longus|digitorum (profundus|superficialis)|flexor digitorum superficialis|^Flexor pollicis longus|^Pronator|pronator teres|^Supinator|^Extensor (digitorum|indicis|pollicis longus|pollicis brevis|digiti minimi)$|^Abductor pollicis longus)'),
('abs',r'^(Rectus abdominis muscle|Pyramidalis muscle|Linea alba)$'),
('obliques',r'^(External abdominal|Internal abdominal|Transversus abdominis)'),
('lats',r'^(Latissimus dorsi|Teres major) ?'),
('midback',r'^(Rhomboid|Serratus posterior superior)'),
('lowerback',r'^(Iliocostalis|Longissimus thoracis|Spinalis thoracis|Multifidus|Quadratus lumborum|Semispinalis thoracis|Interspinales|Rotatores|Serratus posterior inferior|Posterior layer of thoracolumbar)'),
('pelvicfloor',r'^(Coccygeus|Iliococcygeus|Pubo-analis|Pubococcygeus|External anal)'),
('hipflexors',r'^(Psoas major|Iliacus muscle|Tensor fasciae|Sartorius)'),
('glutes',r'^(Gluteus|Piriformis muscle|Superior gemellus|Inferior gemellus|Obturator internus|Quadratus femoris|Obturator externus)'),
('quads',r'^(Rectus femoris|Vastus)'),
('hamstrings',r'(biceps femoris$|^Semi(membranosus|tendinosus) muscle)'),
('adductors',r'(^Adductor (brevis|longus|magnus)$|^\(Adductor minimus|^Gracilis|^Pectineus)'),
('calves',r'(gastrocnemius$|^Soleus|^Calcaneal tendon|^Plantaris|^Popliteus|^Tibialis posterior|^Flexor (digitorum|hallucis) longus)'),
('shins',r'^(Tibialis anterior|Extensor digitorum longus|Tendon of extensor digitorum longus|Extensor hallucis longus|Fibularis (tertius|brevis|longus))'),
('itband',r'^Iliotibial tract'),
('footmuscles',r'(of foot$|hallucis( brevis)?$|^Extensor (digitorum|hallucis) brevis|^Flexor digitorum brevis|^Plantar interossei|^Quadratus plantae|^Plantar aponeurosis|^Abductor hallucis)'),
('handmuscles',r'(of hand$|pollicis( brevis| muscle)?$|^Palmar interossei|^Palmar aponeurosis|^Flexor retinaculum of wrist)'),
('jawmuscles',r'(masseter$|pterygoid muscle$|^Temporalis muscle)'),
('face',r'(^Epicranial|^Frontalis|^Occipitalis|^Temporoparietalis|^Bucinator|^Corrugator|^Depressor|^Levator (anguli|labii|naso)|^Mentalis|^Nasalis|^Orbicularis|orbicularis oculi$|^Procerus|^Risorius|^Zygomaticus)'),
('throat',r'(digastric|^Mylohyoid|^Geniohyoid|^Stylohyoid|^Platysma XX)'),
('ribmuscles',r'^(External intercostal muscles|Serratus anterior|Subclavius)'),
]
B=[
('skull',r'^(Ethmoid|Frontal|Inferior nasal|Lacrimal|Maxilla|Nasal bone|Occipital|Palatine|Parietal|Sphenoid|Temporal|Vomer|Zygomatic)( bone)?( concha bone)?$'),
('mandible',r'^(Mandible|Hyoid bone|Articular disc of temporomandibular joint)$'),
('neckbones',r'^(Atlas|Axis|Vertebra C)'),('upperspine',r'^Vertebra T'),('lowerspine',r'^(Vertebra L|Sacrum|Coccyx)'),
('discs',r'^Intervertebral disc'),
('ribs',r'( rib$|^Costal cartilage)'),('sternum',r'( of sternum$|^Xiphoid)'),
('clavicle',r'^Clavicle'),('scapula',r'^Scapula'),('humerus',r'^Humerus'),('forearmbones',r'^(Radius|Ulna)$'),
('handbones',r'(metacarpal bone$|of hand$|^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum) bone)'),
('pelvis',r'^(Hip bone|Pubic symphysis|Interpubic disc)$'),('femur',r'^Femur$'),('patella',r'^Patella$'),('shinbones',r'^(Tibia|Fibula)$'),
('footbones',r'(metatarsal bone$|of foot$|^(Calcaneus|Cuboid|Navicular|Talus|.*cuneiform))'),
('joints',r'^(Medial meniscus|Lateral meniscus|Anterior cruciate ligament|Posterior cruciate ligament|Fibular collateral ligament|Superficial part of tibial collateral ligament|Glenoid labrum|Acetabular labrum|Ulnar collateral ligament|Radial collateral ligament|Annular ligament of radius|Anterior tibiofibular ligament|Tibionavicular ligament|Tibiocalcaneal ligament|Lateral talocalcaneal ligament|Sacrotuberous ligament|Inguinal ligament|Ligament of head of femur|Infrapatellar fat pad)$'),
]
O=[
('brain',r'^(Medulla oblongata|Pons|Midbrain|.*(gyrus|gyri|sulcus|Lat_Fis|Insula|lobule|Culmen|Declive|Flocculus|vermis|Occipital pole|Cuneus|Precuneus|Temporal plane|Temporal pole|Tonsil of cerebellum|Lingula of cerebellum|Corpus callosum)).*'),
('eyes',r'^(Sclera|Cornea|Iris|Lateral rectus|Medial rectus|Superior rectus|Inferior rectus|Superior oblique|Inferior oblique|Lacrimal gland)'),
('teeth',r'^(Lower|Upper) (canine|.*incisor|.*molar|.*premolar)|^Gingiva'),
('tonsils',r'^(Palatine tonsil|Tongue$|Uvula|Soft palate)'),
('thyroid',r'^(Thyroid gland|Superior parathyroid|Inferior parathyroid)'),
('heart',r'^(Left atrium|Right atrium|Left ventricle|Right ventricle|Left coronary artery|Right coronary artery|Anterior interventricular artery|Circumflex artery of heart|Great cardiac vein|Middle cardiac vein|Coronary sinus|Pulmonary trunk|Bifurcation of pulmonary)'),
('lungs',r'( of (left|right) lung$)|^(Trachea|Left main bronchus|Right main bronchus|Larynx|Thyroid cartilage|Cricoid cartilage|Epiglottis)'),
('diaphragm',r'^Diaphragm$'),('oesophagus',r'^(Oesophagus|Laryngopharynx|Oropharynx)$'),('stomach',r'^Stomach$'),
('liver',r'segment of liver|^Liver$'),('gallbladder',r'^(Gallbladder|Bile duct)$'),('pancreas',r'^Pancreas$'),('spleen',r'^Spleen$'),
('adrenals',r'^Suprarenal gland'),('smallbowel',r'^(Duodenum|Jejunum)$'),('largebowel',r'^(Ascending|Descending|Sigmoid|Transverse) colon$'),
('appendix',r'^Vermiform appendix'),('prostate',r'^(Prostate|Seminal gland|Ductus deferens|Ejaculatory duct)$'),('testes',r'^(Testis|Epididymis)$'),('bladder',r'^(Urinary bladder|Ureter)$'),
('lymph',r'( nodes?\)?$)|thymus$'),
]
V=[('arteries',r'^(Ascending aorta|Aortic arch|Thoracic aorta|Abdominal aorta|Brachiocephalic trunk|Coeliac trunk|(Left |Right )?(common |Common |internal |Internal |external |External )?(carotid|iliac|subclavian|Subclavian|Common carotid) artery|Left subclavian artery|Right subclavian artery|Axillary artery|Brachial artery|Radial artery|Ulnar artery|Femoral artery|Deep femoral artery|Popliteal artery|Anterior tibial artery|Posterior tibial artery|Fibular artery|Dorsalis pedis artery|(Left|Right) renal artery|Superior mesenteric artery|Inferior mesenteric artery|Vertebral artery|Facial artery|Superficial temporal artery|Occipital artery|Posterior intercostal arteries|Superficial palmar arch|Plantar arch|Proper palmar digital arteries|Splenic artery|Common hepatic artery|Internal thoracic artery|(Left|Right) pulmonary artery)$'),
('veins',r'^(Superior vena cava|Inferior vena cava.*|(Left|Right) brachiocephalic vein|(Left |Right )?(Internal|External) jugular vein|(Left|Right) subclavian vein|Axillary vein|Brachial veins|Cephalic vein|Basilic vein|Median cubital vein|(Common|External|Internal) iliac vein|Femoral vein|Popliteal vein|Great saphenous vein|Small saphenous vein|Hepatic portal vein|(Left|Right) renal vein|Azygos vein|(Left|Right) (superior|inferior) pulmonary vein|Dorsal venous network of hand|Dorsal venous arch of foot|Superior mesenteric vein|Posterior tibial veins)$')]
N=[('nerves',r'^(White matter of spinal cord|Cauda equina|Sciatic nerve|Tibial nerve|Common fibular nerve|Deep fibular nerve|Superficial fibular nerve|Sural nerve|Femoral nerve|Saphenous nerve|Obturator nerve|Lateral femoral cutaneous nerve|Pudendal nerve|Median nerve|Ulnar nerve|Radial nerve|Musculocutaneous nerve|Axillary nerve|.*brachial plexus|Superficial branch of radial nerve|Deep branch of radial nerve|Common palmar digital.*|Proper palmar digital.*|Vagus nerve \(X\)|Intercostal nerves|Accessory nerve \(XI\)|Medial plantar nerve|Lateral plantar nerve|Spinal ganglion|Suprascapular nerve|Trigeminal nerve \(V\)|Mental nerve|Optic nerve \(II\)|Posterior antebrachial cutaneous nerve|Iliohypogastric nerve|Ilio-inguinal nerve|Phrenic nerve)$')]
RULES={'muscular':[('muscle',M),('organ',O)],'skeletal':[('bone',B),('organ',O)],'joints':[('bone',B)],'visceral':[('organ',O)],'lymphatic':[('organ',O)],'nervous':[('organ',O),('nerve',N)],'cardiovascular':[('organ',[O[5]]),('vessel',V)]}
SKIP=re.compile(r'fascia$|bursa|sheath|retinacul|septum|Kidney|Renal pelvis|Cochlea|Vestibule|White matter of telen|renal arteries|Nucleus|lateral hypothal|Orbital part of orbic XX|Lat_Fis-ant XX')
AREA={'muscle':3.0e-5,'bone':1.5e-5,'organ':1.7e-5,'vessel':0.6e-5,'nerve':0.5e-5}
HI={'prostate':.12,'testes':.06,'obliques':1.7,'lats':1.2,'itband':1.6,'ribmuscles':1.3,'diaphragm':1.6,'lowerback':.8,'neck':.6,'forearms':.6,'rotator':.7,'midback':.8,'shins':.7,'pelvicfloor':.5,'throat':.4,'handbones':.35,'footbones':.45,'teeth':.12,'eyes':.12,'face':.6,'skull':.55,'mandible':.5,'gallbladder':.4,'adrenals':.4,'appendix':.3,'thyroid':.35,'tonsils':.4,'neckbones':.5,'upperspine':.7,'patella':.6,'brain':.62,'heart':.45,'handmuscles':.6,'footmuscles':.7,'smallbowel':.6,'joints':.5,'lymph':.8,'forearmbones':.7,'clavicle':.7,'sternum':.7,'discs':.8,'liver':1.2,'lungs':1.1,'pancreas':.5,'spleen':.8,'stomach':.8}
def weld(v,t):
    q=np.round(v*50000).astype(np.int64); _,f,inv=np.unique(q,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1)
    v2=v[f]; t2=inv[t]; ok=(t2[:,0]!=t2[:,1])&(t2[:,1]!=t2[:,2])&(t2[:,0]!=t2[:,2]); return v2.astype(np.float32),t2[ok]
out={}; miss={}
_r=[P(e) for e in ix if e['name']=='Rectus abdominis muscle.l'][0]; RY=np.linspace(_r[:,1].min(),_r[:,1].max(),40); RX=np.array([ _r[np.abs(_r[:,1]-y)<0.012][:,0].max() for y in RY])
def add(layer,group,name,side,v,t,f=None):
    out.setdefault(layer,{}).setdefault(group,[]).append((name,side,v,t,np.zeros(len(v),np.uint32) if f is None else f))
def bean(c,size,tilt,yaw,side):
    n,m=40,28; u=np.linspace(0,2*np.pi,n,endpoint=False); w=np.linspace(0,np.pi,m)
    V=[];
    for b in w:
        for a in u:
            x,y,z=np.sin(b)*np.cos(a),np.cos(b),np.sin(b)*np.sin(a)
            h=np.exp(-((y/0.42)**2))*max(0.,-x)**1.6   # hilum dent on the -x side
            r=1-0.42*h; X=x*r+0.20*(1-y*y)*0.9-0.1; V.append((X*size[0],y*size[1],z*size[2]*(1-0.12*h)))
    V=np.array(V); T=[]
    for i in range(m-1):
        for j in range(n):
            a,b2,c2,d=i*n+j,i*n+(j+1)%n,(i+1)*n+j,(i+1)*n+(j+1)%n; T+=[(a,b2,c2),(b2,d,c2)]
    T=np.array(T); V[:,0]*=side; T=T if side<0 else T[:,::-1]
    ct,st=np.cos(tilt*side),np.sin(tilt*side); R1=np.array([[ct,-st,0],[st,ct,0],[0,0,1]])
    cy,sy=np.cos(yaw*side),np.sin(yaw*side); R2=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])
    V=V@R1.T@R2.T+np.array(c); return V.astype(np.float32),T
for e in ix:
    nm=e['name']; side=''
    if nm[-2:] in('.l','.r'): side=nm[-1]; nm=nm[:-2]
    if SKIP.search(nm): continue
    cut=nm in('External abdominal oblique muscle','Internal abdominal oblique muscle','Transversus abdominis muscle')
    hit=None
    for layer,rules in RULES[e['sys']]:
        for g,rx in rules:
            if re.search(rx,nm): hit=(layer,g);break
        if hit:break
    if not hit: miss.setdefault(e['sys'],set()).add(nm); continue
    layer,g=hit; v,t=weld(P(e),I(e))
    if cut:
        c=v[t].mean(1); lim=np.interp(c[:,1],RY,RX); t=t[~((c[:,2]>0.0)&(np.abs(c[:,0])<lim-0.004)&(c[:,1]>0.86))]; u,inv=np.unique(t,return_inverse=True); v=v[u]; t=inv.reshape(-1,3)
    a=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1).sum()/2
    tgt=int(max(24,a/(AREA[layer]*HI.get(g,1)))); 
    if layer in('vessel','nerve'): tgt=int(min(max(40,len(t)*0.11),4000))
    if tgt<len(t): v,t=fs.simplify(v,t.astype(np.int32),target_count=tgt,agg=5); v=np.asarray(v,np.float32)
    f=None
    if layer=='muscle':
        fl=Fl(e)
        if fl.all() : f=np.ones(len(v),np.uint32)
        elif fl.any(): f=fl[cKDTree(P(e)).query(v)[1]]
    add(layer,g,nm,side,v,np.asarray(t),f)
for s,c in((1,(0.063,1.112,-0.016)),(-1,(-0.062,1.094,-0.010))):
    v,t=bean(c,(0.028,0.054,0.0195),0.28,-0.45,s); add('organ','kidneys','Kidney','l' if s>0 else 'r',v,t)
import trimesh
from scipy import sparse as sp
from scipy.sparse.linalg import splu
rng=np.random.default_rng(0)
def vnorm(v,t):
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); n=np.zeros_like(v); [np.add.at(n,t[:,k],c) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
# ---- fibre coordinates: each point carries the place where its muscle fibre starts ----
DIR=[(r'External abdominal',(-.55,-.8,.1)),(r'Internal abdominal',(-.6,.75,.1)),(r'Transversus abd',(1,0,0)),(r'Gluteus maximus',(.62,-.7,.1)),(r'Gluteus medius',(.1,-1,0)),(r'External intercostal',(-.55,-.8,.25)),(r'Serratus anterior',(-.2,.35,-.9)),(r'Frontalis|Occipitalis',(0,1,0)),(r'Temporalis',(0,-1,.1)),(r'Descending part of trap',(.7,-.7,0)),(r'Transverse part of trap',(1,.1,0)),(r'Ascending part of trap',(.6,.8,0)),(r'Sternocostal head|Abdominal part',(1,.35,-.3)),(r'Clavicular head of pec',(.8,-.6,0)),(r'Latissimus',(.75,.65,.2)),(r'deltoid',(.1,-1,0)),(r'Rhomboid',(.7,-.7,0)),(r'Infraspinatus|Subscapularis',(.85,.5,0)),(r'Masseter|masseter',(0,-1,-.25)),(r'Diaphragm',None)]
def fibres(v,t,name,side):
    n=len(v); e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); c=v-v.mean(0)
    if name=='Diaphragm': x=np.hypot(v[:,0]*.75,v[:,2]-.01)
    else:
        d=None
        for rx,dd in DIR:
            if re.search(rx,name): d=np.array(dd,float)
        if d is not None: d=d*[1 if side!='r' else -1,1,1]
        else: d=np.linalg.svd(c,full_matrices=False)[2][0]
        x=c@(d/np.linalg.norm(d))
    a,b=np.quantile(x,[.05,.95]); L=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1); w=1/np.maximum(L,1e-4); w/=w.mean()
    A=sp.coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); Lp=sp.diags(np.asarray(A.sum(1)).ravel())-A
    xn=np.clip((x-a)/max(b-a,1e-6),0,1); fix=((x<=a)|(x>=b))*50.+.02
    u=splu((Lp+sp.diags(fix)).tocsc()).solve(fix*xn)
    # start from the broader attachment so fans open the right way
    sa,sb=v[x<=a],v[x>=b]
    if len(sa)>2 and len(sb)>2 and sb.std(0).sum()>sa.std(0).sum(): u=1-u
    s=v.copy(); ip,ij=A.indptr,A.indices; ad=A.data
    for i in np.argsort(u):
        nb=ij[ip[i]:ip[i+1]]; g=u[i]-u[nb]; m=g>1e-6
        if m.any() and u[i]>.03: k=ad[ip[i]:ip[i+1]][m]*g[m]; s[i]=(k[:,None]*s[nb[m]]).sum(0)/k.sum()
    return s.astype(np.float32)
def ao(v,n,mesh,dist,K=64):
    occ=np.zeros(len(v))
    for k in range(K):
        d=rng.normal(size=v.shape); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d+n*1.02; d/=np.linalg.norm(d,axis=1,keepdims=True)
        o=v+n*6e-4; loc,ir,_=mesh.ray.intersects_location(o,d,multiple_hits=False); h=np.zeros(len(v)); h[ir]=1-np.clip(np.linalg.norm(loc-o[ir],axis=1)/dist,0,1); occ+=h
    return 1-occ/K
OCC={'muscle':(('muscle','bone'),.05),'bone':(('bone',),.07),'organ':(('organ',),.035)}
def soup(layers,skip=()):
    V=[];T=[];o=0
    for L in layers:
        for g,ss in out[L].items():
            if g in skip: continue
            for s in ss: V.append(s[2]);T.append(s[3]+o);o+=len(s[2])
    return trimesh.Trimesh(np.concatenate(V),np.concatenate(T),process=False)
full={}
for L,gs in out.items():
    mesh=soup(OCC[L][0],('lymph','diaphragm') if L=='organ' else ()) if L in OCC else None
    full[L]={}
    for g,ss in gs.items():
        V=np.concatenate([x[2] for x in ss]); N=np.concatenate([vnorm(x[2],x[3]) for x in ss]); a=ao(V,N,mesh,OCC[L][1]) if mesh is not None else np.ones(len(V)); o=0; full[L][g]=[]
        for (n,s,v,t,f) in ss:
            ex=fibres(v,t,n,s) if L=='muscle' or g=='heart' and 'ventricle' in n or g=='diaphragm' else np.zeros_like(v)
            full[L][g].append((n,s,v,t,f,a[o:o+len(v)],ex)); o+=len(v)
z=np.load('raw/skin3.npz'); e3=np.load('raw/eyes3.npz')
full['skin']={'skin':[('Skin','',z['v'],z['t'],np.zeros(len(z['v'])),z['ao'],np.c_[z['uv'],np.zeros(len(z['v']))])],'eyeball':[('Skin','',e3['v'],e3['t'],np.zeros(len(e3['v'])),np.ones(len(e3['v'])),np.zeros((len(e3['v']),3)))]}
out=full
fd=open('raw/packed.bin','wb'); idx={}
for L,gs in out.items():
    idx[L]={}; tot=0
    for g,ss in gs.items():
        ss.sort(key=lambda s:(s[0],s[1])); idx[L][g]=[]
        for n,s,v,t,f,a,ex in ss:
            o=fd.tell(); fd.write(v.astype(np.float32).tobytes()); o2=fd.tell(); fd.write(t.astype(np.uint32).tobytes()); o3=fd.tell(); fd.write((np.asarray(f)>0).astype(np.uint32).tobytes()); fd.write(np.asarray(a,np.float32).tobytes()); fd.write(np.asarray(ex,np.float32).tobytes()); idx[L][g].append([n,s,o,len(v),o2,len(t),o3]); tot+=len(t)
    print(L,tot,{g:sum(x[5] for x in s) for g,s in idx[L].items()})
json.dump(idx,open('raw/packed.json','w'))
for k,v in miss.items(): print('\nMISS',k,len(v), '; '.join(sorted(v))[:2500] if k not in('cardiovascular','nervous') else '')
