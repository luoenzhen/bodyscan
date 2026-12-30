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
# a calm, sculpted face: level mouth, strong brow and jaw, deep-set eyes
for t_,w_ in [('mouth/mouth-lowerlip-volume-incr',.2),('mouth/mouth-upperlip-volume-incr',.25),('mouth/mouth-cupidsbow-incr',.2),('mouth/mouth-scale-horiz-incr',.12),('chin/chin-prominent-incr',.35),('chin/chin-width-incr',.5),('chin/chin-bones-incr',.55),('chin/chin-height-decr',.15),('head/head-fat-decr',.25),('head/head-square',.5),('head/head-rectangular',.15),('nose/nose-width1-incr',.25),('nose/nose-width2-decr',.1),('nose/nose-flaring-decr',.2),('nose/nose-hump-decr',.2),('nose/nose-greek-incr',.25),('eyebrows/eyebrows-trans-down',.3),('eyebrows/eyebrows-trans-forward',.4),('mouth/mouth-angles-up',.16),('forehead/forehead-trans-backward',.1),('neck/neck-scale-horiz-incr',.25)]: tgt(t_,w_)
for q_ in('l','r'):
    for t_,w_ in [('eyes/%s-eye-bag-decr',.6),('eyes/%s-eye-scale-incr',.2),('eyes/%s-eye-corner2-up',.1),('cheek/%s-cheek-bones-incr',.3),('cheek/%s-cheek-volume-decr',.05),('ears/%s-ear-wing-decr',.35)]: tgt(t_%q_,w_)
sk=json.load(open(D+'rigs/default.mhskel')); wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in sk['bones'].items()}
