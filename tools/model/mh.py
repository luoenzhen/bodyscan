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
sk=json.load(open(D+'rigs/default.mhskel')); wt=json.load(open(D+'rigs/default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones={n:(J[b['head']],J[b['tail']],b['parent']) for n,b in sk['bones'].items()}
