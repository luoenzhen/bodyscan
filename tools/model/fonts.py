# Heading font: only the Chinese characters the site uses, one weight.
import re,glob,os,io
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
from fontTools.merge import Merger
site='/home/claude/bodyscan'
txt=''.join(open(f,encoding='utf8').read() for f in glob.glob(site+'/js/**/*.js',recursive=True) if 'names.js' not in f)
chars={c for c in txt if '\u3000'<=c<='\u9fff' or '\uff00'<=c<='\uffef' or c in '“”‘’…—·'}
css=open('node_modules/@fontsource-variable/noto-sans-sc/wght.css').read()
tmp='raw/fnt'; os.makedirs(tmp,exist_ok=True); parts=[]
for f in glob.glob(tmp+'/*'): os.remove(f)
left=set(chars)
for m in re.finditer(r"url\(\./files/([^)]+\.woff2)\)[^}]*unicode-range:\s*([^;}]+)",css):
    rng=set()
    for r in m[2].split(','):
        r=r.strip()[2:]; a,b=(r.split('-')+[r])[:2] if '-' in r else (r,r); rng|=set(range(int(a,16),int(b,16)+1))
    use={c for c in left if ord(c) in rng}
    if not use or 'latin' in m[1]: continue
    left-=use
    ft=TTFont('node_modules/@fontsource-variable/noto-sans-sc/files/'+m[1]); ft=instantiateVariableFont(ft,{'wght':730})
    o=subset.Options(); o.layout_features=[]; o.name_IDs=[]; o.notdef_outline=True; o.hinting=False
    s=subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in use]); s.subset(ft)
    for t in('GSUB','GPOS','GDEF','BASE','vhea','vmtx','VORG','STAT','MVAR','HVAR'):
        if t in ft: del ft[t]
    ft.flavor=None; p=f'{tmp}/{len(parts)}.ttf'; ft.save(p); parts.append(p)
print(len(chars),'chars',len(parts),'slices, missing',''.join(sorted(left)))
f=Merger().merge(parts); f.flavor='woff2'; f.save(site+'/fonts/head-sc.woff2')
import shutil; g=[x for x in glob.glob('node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/*') if 'latin-wght-normal' in x and 'latin-ext' not in x]; print(g); shutil.copy(g[0],site+'/fonts/atkinson.woff2')
open(site+'/fonts/OFL-Atkinson.txt','w').write(open('node_modules/@fontsource-variable/atkinson-hyperlegible-next/LICENSE').read()+'\nModified for this site: renamed "Bodyscan Sans"; the digit zero has no slash.\n'); shutil.copy('node_modules/@fontsource-variable/noto-sans-sc/LICENSE',site+'/fonts/OFL-NotoSansSC.txt')
for x in glob.glob(site+'/fonts/*'): print(x,os.path.getsize(x))
exec(open('zero.py').read())
