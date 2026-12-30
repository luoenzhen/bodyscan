import json,numpy as np
D='/home/claude/makehumancommunity/makehuman/makehuman/data/'
V=[];VT=[];F=[];FT=[];G=[];g=''
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f '):
        p=[x.split('/') for x in l.split()[1:]]; F.append([int(x[0])-1 for x in p]); FT.append([int(x[1])-1 for x in p]); G.append(g)
V=np.array(V);VT=np.array(VT);F=np.array([f if len(f)==4 else f+[f[-1]] for f in F]);FT=np.array([f if len(f)==4 else f+[f[-1]] for f in FT]);G=np.array(G)
def tgt(p,w):
    for l in open(D+'targets/'+p+'.target'):
        if l[0] in '#\n': continue
        i,x,y,z=l.split(); V[int(i)]+=w*np.array([float(x),float(y),float(z)])
for e,w in(('caucasian',.4),('asian',.45),('african',.15)): tgt(f'macrodetails/{e}-male-young',w)
tgt('macrodetails/universal-male-young-averagemuscle-averageweight',.45); tgt('macrodetails/universal-male-young-maxmuscle-averageweight',.55)
tgt('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions',.45); tgt('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.55)
EXP='expression/units/caucasian/'
for t_,w_ in [(EXP+'mouth-corner-puller',.42),('mouth/mouth-angles-up',.35),(EXP+'mouth-elevation',.0),('mouth/mouth-lowerlip-volume-incr',.25),('mouth/mouth-upperlip-volume-incr',.2),('mouth/mouth-cupidsbow-incr',.3),('chin/chin-prominent-incr',.35),('chin/chin-width-decr',.25),('chin/chin-bones-incr',.35),('head/head-fat-decr',.45),('head/head-oval',.3),('nose/nose-width2-decr',.35),('nose/nose-width3-decr',.35),('nose/nose-point-width-decr',.35),('nose/nose-flaring-decr',.3),('forehead/forehead-scale-vert-incr',.1),('eyebrows/eyebrows-trans-up',.15)]: tgt(t_,w_)
for q_ in('l','r'):
    for t_,w_ in [('eyes/%s-eye-scale-incr',.45),('eyes/%s-eye-bag-decr',.6),('eyes/%s-eye-corner2-up',.25),('eyes/%s-eye-height2-incr',.25),('cheek/%s-cheek-bones-incr',.45),('cheek/%s-cheek-volume-decr',.2),('cheek/%s-cheek-inner-decr',.15),('ears/%s-ear-wing-decr',.5),('ears/%s-ear-scale-decr',.25)]: tgt(t_%q_,w_)
sk=json.load(open(D+'rigs/default.mhskel')); wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in sk['bones'].items()}
