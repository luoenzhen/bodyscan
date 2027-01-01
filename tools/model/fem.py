# Female body on the same mesh: shaped from MakeHuman's own female forms, put in the pose of the male figure.
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): from fit import *
Vm,Jm,bm=V,J,bones; Tm=T; wtj=sk['joints']
def base():
    return np.array([[float(x) for x in l.split()[1:4]] for l in open(D+'3dobjs/base.obj') if l.startswith('v ')])
def add(P,p,w):
    if not w: return
    for l in open(D+'targets/'+p+'.target'):
        if l[0] in '#\n': continue
        i,x,y,z=l.split(); P[int(i)]+=w*np.array([float(x),float(y),float(z)])
MIX=[('averagemuscle-averageweight',1.)]; NECK=.009
BODY=[('neck/neck-scale-horiz-incr',.55),('neck/neck-scale-depth-incr',.35),('torso/torso-scale-depth-incr',.0)]
def shape(mix=MIX,cup=1.0,firm=.8,face=(),body=()):
    """cup 0..1 from the smallest to average, 1..2 to the largest"""
    P=base()
    for e,w in(('caucasian',.82),('asian',.10),('african',.08)): add(P,f'macrodetails/{e}-female-young',w)
    for m,w in mix:
        add(P,f'macrodetails/universal-female-young-{m}',w); add(P,f'macrodetails/proportions/female-young-{m}-idealproportions',w)
        c={'mincup':max(0,1-cup),'averagecup':1-abs(cup-1),'maxcup':max(0,cup-1)}; f={'averagefirmness':1-firm,'maxfirmness':firm}
        for ck,cw in c.items():
            for fk,fw in f.items():
                import os
                p=f'breast/female-young-{m}-{ck}-{fk}'
                if os.path.exists(D+'targets/'+p+'.target'): add(P,p,w*cw*fw)
    for t_,w_ in tuple(BODY)+tuple(body): add(P,t_,w_)
    for t_,w_ in face:
        if '%s' in t_: add(P,t_%'l',w_); add(P,t_%'r',w_)
        else: add(P,t_,w_)
    return P*.1
def pose(P,fix=None,crown=1.7115,head=.915,abd=5.):
    Jf={k:P[v].mean(0) for k,v in wtj.items()}; hf=lambda n:Jf[sk['bones'][n]['head']]; tf=lambda n:Jf[sk['bones'][n]['tail']]; hm=lambda n:bm[n][0]; tmm=lambda n:bm[n][1]
    at=lambda M,a,b:(M,b-M@a); ap=lambda t,p:t[0]@p+t[1]; L={}
    hpm=(hm('upperleg01.L')+hm('upperleg01.R'))/2; hpf=(hf('upperleg01.L')+hf('upperleg01.R'))/2
    Mt=Tm['trunk']; L['trunk']=at(Mt[0],hpf,ap(Mt,hpm))
    res=lambda child,parent,pm:ap(Tm[child],pm)-ap(Tm[parent],pm) # how far the male fit moved this joint off its parent
    def link(child,parent,pm,pf):
        m=re.match(r'(ua|l1|l2|hand|f\d\d)([lr])$',child); M=Tm[child][0]; r=res(child,parent,pm)
        if m: # arms a little further out than the man's, clear of the wider hips
            a=np.deg2rad(abd)*(1 if m[2]=='l' else -1); Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); M=Rz@M; r=r if child[:2]=='ua' else Rz@r
        if child=='head': M=M*head; r=r+np.array([0,NECK,0])
        L[child]=at(M,pf,ap(L[parent],pf)+r)
    link('head','trunk',hm('head'),hf('head'))
    for S,SS in(('l','.L'),('r','.R')):
        Gm=hm('shoulder01'+SS)*.35+hm('upperarm01'+SS)*.65; Gf=hf('shoulder01'+SS)*.35+hf('upperarm01'+SS)*.65
        link('ua'+S,'trunk',Gm,Gf); link('l1'+S,'ua'+S,hm('lowerarm01'+SS),hf('lowerarm01'+SS)); link('l2'+S,'ua'+S,hm('lowerarm01'+SS),hf('lowerarm01'+SS)); link('hand'+S,'l2'+S,hm('wrist'+SS),hf('wrist'+SS))
        for f in range(1,6):
            for i in range(3): n=f'finger{f}-{i+1}'+SS; link(f'f{f}{i+1}{S}','hand'+S if i==0 else f'f{f}{i}{S}',hm(n),hf(n))
        link('ul'+S,'trunk',hm('upperleg01'+SS),hf('upperleg01'+SS)); link('ll'+S,'ul'+S,hm('lowerleg01'+SS),hf('lowerleg01'+SS)); link('ft'+S,'ll'+S,hm('foot'+SS),hf('foot'+SS))
        for f in range(1,6): n=f'toe{f}-1'+SS; link(f't{f}{S}','ft'+S,hm(n),hf(n))
    R=np.zeros_like(P); n0,n1=hf('neck01')[1],hf('head')[1]
    for g in gs:
        if g=='neck': k=np.clip((P[:,1]-n0)/(n1-n0),0,1)[:,None]; Q_=(1-k)*(P@L['trunk'][0].T+L['trunk'][1])+k*(P@L['head'][0].T+L['head'][1])
        else: Q_=P@L[g][0].T+L[g][1]
        R+=Wt[:,gi[g]:gi[g]+1]*Q_
    R[eyes]=P[eyes]@L['head'][0].T+L['head'][1]
    if fix is None:
        b=np.unique(F[G=='body']); lo_=R[b,1].min(); k=(crown-.0006)/(R[b,1].max()-lo_); fix=(k,np.array([0,.0006-lo_*k,0])); z0=X[b][(X[b][:,1]<.05)][:,2].mean(); z1=(R[b]*k)[(R[b]*k+fix[1])[:,1]<.05][:,2].mean(); fix[1][2]=z0-z1
    J2={n:(ap(L[gr],hf(n))*fix[0]+fix[1]) for n in sk['bones'] for gr in [grp(n) if grp(n)!='neck' else 'trunk']}
    return R*fix[0]+fix[1],fix,J2
BT=np.concatenate([F[G=='body'][:,[0,1,2]],F[G=='body'][:,[0,2,3]]])
if __name__=='__main__':
    from preview import shot
    P,fx,_=pose(shape()); print('scale',fx)
    P2,_,_=pose(shape([('averagemuscle-minweight',.6),('averagemuscle-averageweight',.4)],0,.8),fx)
    shot([(P,BT,'#8d9aa5')],'raw/f/a.png',views=((0,0),(35,0),(90,0),(180,0)),size=(1600,800)); shot([(X,BT,'#8d9aa5')],'raw/f/b.png',views=((0,0),(35,0),(90,0),(180,0)),size=(1600,800)); shot([(P2,BT,'#8d9aa5')],'raw/f/c.png',views=((0,0),(35,0),(90,0),(180,0)),size=(1600,800))
    from PIL import Image
    S=Image.new('RGB',(1600,2400)); [S.paste(Image.open(f'raw/f/{k}.png'),(0,800*i)) for i,k in enumerate('abc')]; S.save('raw/f/all.png')
