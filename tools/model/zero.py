# Give the digit 0 an open counter, so an emergency number such as 000 reads plainly.
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
import array
P='/home/claude/bodyscan/fonts/atkinson.woff2'
f=TTFont(P); g=f['glyf']['zero']; V=list(f['gvar'].variations['zero']); C=list(g.coordinates); fl=list(g.flags)
iL,iR,iB,iT=24,31,16,36
L,R,B,T=C[iL][0],C[iR][0],C[iB][1],C[iT][1]
cx,cy,rx,ry=324,335,264,347
uv=[((x-cx)/rx,(y-cy)/ry) for x,y in C[:16]]; uv=[uv[0]]+uv[:0:-1]; ff=[fl[0]]+fl[15:0:-1]
new=[(round((L+R)/2+u*(R-L)/2),round((B+T)/2+v*(T-B)/2)) for u,v in uv]
g.coordinates=GlyphCoordinates(C[:16]+new); g.flags=array.array('B',fl[:16]+ff); g.endPtsOfContours=[15,31]; g.numberOfContours=2
if hasattr(g,'program'): g.program.fromBytecode(b'')
for t in V:
    d=t.coordinates; z=lambda i:d[i] or (0,0)
    assert all(x is not None for x in d[:39]), 'sparse'
    dl,dr,db,dt=z(iL)[0],z(iR)[0],z(iB)[1],z(iT)[1]
    t.coordinates=list(d[:16])+[(round(dl*(1-u)/2+dr*(1+u)/2),round(db*(1-v)/2+dt*(1+v)/2)) for u,v in uv]+list(d[39:43])
f['gvar'].variations['zero']=V
g.recalcBounds(f['glyf'])
for n in f['name'].names:
    if n.nameID in(1,3,4,6,16): n.string=n.toUnicode().replace('Atkinson Hyperlegible Next','Bodyscan Sans').replace('AtkinsonHyperlegibleNext','BodyscanSans')
f.flavor='woff2'; f.save(P); print('ok')
