# pre-render list pictures: python3 stills.py  -> ../bodyscan/moves/*.webp
import io,os; from shoot import serve,ARGS; from playwright.sync_api import sync_playwright; from PIL import Image
base=serve(); out='/home/claude/bodyscan/moves/'; os.makedirs(out,exist_ok=True); tot=0
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); g=b.new_page(viewport=dict(width=640,height=480)); g.on('pageerror',lambda e:print('ERR',e))
    g.goto(base+'CREDITS.md'); g.set_content('<base href="'+base+'"><style>html,body{margin:0;background:transparent}canvas{width:640px;height:480px;display:block}</style>')
    g.evaluate("async()=>{window.__stills=1;const {trainer}=await import('%sjs/trainer.js');const {MOVES}=await import('%sjs/data/moves.js');const {EXTRA}=await import('%sjs/data/moves3d.js');window.t=trainer();window.M=MOVES;window.X=EXTRA;document.body.append(t.canvas);await t.ready;}"%(base,base,base))
    for i in g.evaluate('Object.keys(M).filter(k=>M[k].fig||X[k]?.p)'):
        g.evaluate("async(i)=>{await t.show({...M[i],id:i});t.playing=false;t.clock=(t.spec.beat||1500)/1000+.001;t.turn(0);}",i)
        im=Image.open(io.BytesIO(g.screenshot(omit_background=True))).resize((400,300),Image.LANCZOS); im.save(out+i+'.webp',quality=72,method=6,alpha_quality=80); tot+=os.path.getsize(out+i+'.webp')
    b.close()
print(tot/1e3,'KB')
