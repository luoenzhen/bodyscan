# Twelve rounds of random use, each with its own screen size, language, input and seed. Checks after every step.
import random,re,sys; from playwright.sync_api import sync_playwright; from shoot import serve,ARGS
base=serve(); SETUPS=[(1280,800,'en-AU',0,'light'),(390,844,'en-AU',1,'light'),(390,844,'zh-CN',1,'dark'),(1440,900,'zh-CN',0,'dark'),(820,1180,'en-AU',1,'light'),(320,568,'zh-CN',1,'light'),(1024,600,'en-AU',0,'dark'),(844,390,'en-AU',1,'light'),(1920,1080,'zh-CN',0,'light'),(412,915,'en-AU',1,'dark'),(768,1024,'zh-CN',1,'light'),(1366,768,'en-AU',0,'light')]
fails=[]; only=[int(x) for x in sys.argv[1:]] or range(len(SETUPS))
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for r in only:
        w,h,lo,touch,mode=SETUPS[r]; rnd=random.Random(1000+r); errs=[]; bad=[]; steps=[]
        c=b.new_context(viewport=dict(width=w,height=h),locale=lo,has_touch=bool(touch),is_mobile=bool(touch),color_scheme=mode,reduced_motion='reduce' if r%2 else 'no-preference',service_workers='block'); g=c.new_page(); g.set_default_timeout(8000)
        g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300])); g.on('dialog',lambda d:d.dismiss())
        g.goto(base); g.wait_for_function("window.__body&&__body.layers.skin&&__body.layers.bone",timeout=90000); g.evaluate('()=>{__body.r.render=()=>{}}')
        ids=g.evaluate("async()=>{const a=await import(location.pathname+'js/pages.js');return a.INDEX().map(x=>x.id)}"); ids=[i for i in ids if not i.startswith('tcm/p/')]+[i for i in ids if i.startswith('tcm/p/')][::25]+['body/muscles']*12+['body/bones']*6+['body/organs']*6+['body/skin']*3+['quiz','move','me','guides','tcm','aid']
        muscles=[i for i in ids if i.startswith('muscle/')]
        def tapbody():
            for _ in range(25):
                if g.evaluate('()=>{const a=__body.cam,b=__body.to;return Object.keys(b).every(k=>Math.abs(a[k]-b[k])<.002)}'): break
                g.wait_for_timeout(120)
            q=g.evaluate("""([a,z])=>{const b=__body,c=b.canvas.getBoundingClientRect();for(let i=0;i<60;i++){const x=c.width*((a+i*.137)%1),y=c.height*((z+i*.211)%1),X=c.left+x,Y=c.top+y;if(X<1||Y<1||X>innerWidth-1||Y>innerHeight-1||document.elementFromPoint(X,Y)!==b.canvas)continue;const k=b.pick(x,y);if(k)return[X,Y,k.layer,k.group,k.part.name]}return null}""",[rnd.random(),rnd.random()])
            if not q: return None
            before=g.evaluate('location.hash'); (g.touchscreen.tap if touch else g.mouse.click)(q[0],q[1]); g.wait_for_timeout(140)
            after=g.evaluate('location.hash'); 
            if '/tcm' in before or before=='#/quiz' : return q
            lit=g.evaluate('!!__body.spot||location.hash.startsWith("#/pain/")')
            if not lit: bad.append(('tap did nothing',before,after,q))
            return q
        for s in range(46):
            k=rnd.choice(['go','go','go','tap','tap','tap','tap','row','chip','turn','zoom','lang','back','drag','muscle'])
            try:
                if k=='go': i=rnd.choice(ids); g.evaluate(f"location.hash='#/{i}'"); g.wait_for_timeout(120); steps.append(i)
                elif k=='muscle': i=rnd.choice(muscles); g.evaluate(f"location.hash='#/{i}'"); g.wait_for_timeout(200); steps.append(i)
                elif k=='tap': steps.append(('tap',tapbody()))
                elif k in('row','chip'):
                    n=g.evaluate("(k)=>{const a=[...document.querySelectorAll(k==='row'?'.anat details:not([hidden])>summary':'.anat .chips button:not([hidden])')].filter(e=>e.offsetParent);window._e=a;return a.length}",k)
                    if n:
                        j=rnd.randrange(n); g.evaluate("(j)=>_e[j].click()",j); g.wait_for_timeout(120); st=g.evaluate("(j)=>[_e[j].getAttribute('aria-pressed')??String(_e[j].parentElement.open),__body.spot?.re||null,(__body.hot||[]).length]",j); steps.append((k,st))
                        if st[0]=='true' and not(st[1] and st[2]): bad.append(('row does not light up',g.evaluate('location.hash'),j,st))
                elif k=='turn': e=g.locator('.stage-tools button:visible'); n=e.count(); n and e.nth(rnd.randrange(n)).click(); g.wait_for_timeout(60)
                elif k=='zoom': g.evaluate(f"__body.zoom({rnd.choice([.7,1.3])})")
                elif k=='lang': g.evaluate("[...document.querySelectorAll('.lang button')].find(b=>b.getAttribute('aria-pressed')!=='true')?.click()"); g.wait_for_timeout(150)
                elif k=='back': g.go_back(); g.wait_for_timeout(120)
                elif k=='drag':
                    x,y=w*.5,h*.3; g.mouse.move(x,y); g.mouse.down(); g.mouse.move(x+rnd.randint(-120,120),y+rnd.randint(-60,60),steps=4); g.mouse.up()
            except Exception as e: bad.append((k,str(e)[:160]))
            if '/' not in g.url: g.goto(base)
            t=g.evaluate("""()=>{const v=document.querySelector('.view:not([hidden])'),q=v&&v.offsetParent?v:document.querySelector('.panel');const f=q?.innerText||'';return{h:location.hash,title:!!(q?.querySelector('h1')),junk:(f.match(/\\bnull\\b|undefined|NaN|\\[object/)||[])[0],over:document.documentElement.scrollWidth-innerWidth,nan:Object.values(__body.cam).some(x=>!isFinite(x))}}""")
            if not t['title'] or t['junk'] or t['over']>0 or t['nan']: bad.append((k,t))
        u=[]; [u.append(x) for x in bad if x not in u]
        print(f"{'PASS' if not u and not errs else 'FAIL'} round {r+1}: {w}x{h} {lo} {'touch' if touch else 'mouse'} {mode}, {len(steps)} actions",u[:5],list(dict.fromkeys(errs))[:3],flush=True); (u or errs) and fails.append(r+1); c.close()
    b.close()
print('ROUNDS FAILED',fails)
