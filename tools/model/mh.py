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
for e,w in(('caucasian',.82),('asian',.10),('african',.08)): tgt(f'macrodetails/{e}-male-young',w)
tgt('macrodetails/universal-male-young-averagemuscle-averageweight',.45); tgt('macrodetails/universal-male-young-maxmuscle-averageweight',.55)
tgt('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions',.45); tgt('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.55)
EXP='expression/units/caucasian/'
# the face: a calm, regular base; warp_face.py then moves the measured points onto the reference
FACE=[('nose/nose-point-width-decr',.45),('nose/nose-width1-decr',.35),('nose/nose-width2-decr',.35),('nose/nose-greek-incr',.25),('nose/nose-hump-decr',.1),('nose/nose-flaring-decr',.3),('head/head-fat-decr',.12),('head/head-rectangular',.15),('chin/chin-bones-incr',.2),('chin/chin-prominent-incr',.4),('mouth/mouth-angles-up',.35),('mouth/mouth-lowerlip-volume-incr',.2),('mouth/mouth-lowerlip-middle-up',.25),('eyebrows/eyebrows-trans-forward',.25),('eyebrows/eyebrows-trans-down',.45)]
FSIDE=[('eyes/%s-eye-bag-decr',.6),('cheek/%s-cheek-bones-incr',.15),('cheek/%s-cheek-volume-incr',.15)]
for t_,w_ in FACE: tgt(t_,w_)
for q_ in('l','r'):
    for t_,w_ in FSIDE: tgt(t_%q_,w_)
sk=json.load(open(D+'rigs/default.mhskel')); wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in sk['bones'].items()}
