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
# a calm, sculpted face after the reference: small deep-set eyes, straight nose, closed level mouth, rounded strong jaw
import os
FACE=[('mouth/mouth-lowerlip-volume-incr',.15),('mouth/mouth-upperlip-volume-incr',.1),('mouth/mouth-cupidsbow-incr',.2),('mouth/mouth-angles-up',.12),('mouth/mouth-trans-up',.35),('mouth/mouth-lowerlip-middle-up',.45),('mouth/mouth-lowerlip-ext-up',.45),('mouth/mouth-scale-horiz-decr',.15),
 ('chin/chin-prominent-incr',.35),('chin/chin-width-incr',.05),('chin/chin-bones-incr',.45),('chin/chin-height-incr',.05),
 ('head/head-square',.35),('head/head-fat-decr',.12),
 ('nose/nose-width1-incr',.1),('nose/nose-width2-decr',.35),('nose/nose-width3-decr',.55),('nose/nose-point-width-decr',.55),('nose/nose-flaring-decr',.55),('nose/nose-nostrils-width-decr',.3),('nose/nose-greek-incr',.35),('nose/nose-hump-decr',.15),('nose/nose-trans-up',.15),
 ('eyebrows/eyebrows-trans-down',.35),('eyebrows/eyebrows-trans-forward',.36),('eyebrows/eyebrows-angle-down',.1),('neck/neck-scale-horiz-incr',.25)]
FSIDE=[('eyes/%s-eye-bag-decr',.8),('eyes/%s-eye-scale-decr',.45),('eyes/%s-eye-height2-decr',.55),('eyes/%s-eye-height1-decr',.35),('eyes/%s-eye-height3-decr',.35),('eyes/%s-eye-push1-in',.0),('eyes/%s-eye-trans-in',.12),('cheek/%s-cheek-bones-incr',.25),('ears/%s-ear-wing-incr',.35)]
for t_,w_ in FACE: tgt(t_,w_)
for q_ in('l','r'):
    for t_,w_ in FSIDE: tgt(t_%q_,w_)
sk=json.load(open(D+'rigs/default.mhskel')); wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in sk['bones'].items()}
