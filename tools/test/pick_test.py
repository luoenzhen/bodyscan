import json,sys; from playwright.sync_api import sync_playwright; from shoot import serve,ARGS
base=serve(); R=[]; ok=lambda n,c,x='':(R.append(bool(c)),print(('PASS ' if c else 'FAIL ')+n,x if not c or x else '',flush=True))
SWEEP="""async([mode,lay,step])=>{const b=__body;b.setMode(mode);b.reduce=true;await Promise.all(Object.keys(b.loading).map(k=>b.loading[k]));const top={},deep={},all=new Set(),skip=[];
 for(const m of Object.values(b.layers[lay].parts))if(!m.userData.group.startsWith('fine'))for(const p of m.userData.parts)all.add(m.userData.group+'/'+p.name);
 const views=[];for(let i=0;i<8;i++)views.push({yaw:i*Math.PI/4,y:.857,fit:1.86});
 for(const [y,x,f] of [[1.6,0,.42],[1.45,0,.4],[1.25,0,.6],[1.0,0,.6],[.85,0,.5],[.55,0,.7],[.2,0,.5],[.06,0,.32],[.82,.24,.3],[.82,-.24,.3]])for(let i=0;i<8;i++)views.push({yaw:i*Math.PI/4,y,x,fit:f});views.push({yaw:0,pitch:-.7,y:.85,fit:.4},{yaw:Math.PI,pitch:-.7,y:.05,fit:.3},{yaw:0,pitch:.9,y:1.6,fit:.4},{yaw:0,pitch:-.7,y:1.48,fit:.3});
 for(const v of views){b.aim(v);Object.assign(b.cam,b.to);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));for(let y=0;y<b.hgt;y+=step)for(let x=0;x<b.w;x+=step){const h=b.pick(x,y);if(!h)continue;const k=h.group+'/'+h.part.name;if(h.layer===lay&&!top[k])top[k]=[v,x,y];for(const a of h.all)if(a.layer===lay)deep[a.group+'/'+a.part.name]=1}}
 return{total:all.size,top,noTop:[...all].filter(k=>!top[k]),never:[...all].filter(k=>!top[k]&&!deep[k])}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); errs=[]
    for touch in((False,True) if len(sys.argv)<2 else (sys.argv[1]=='touch',)):
        c=b.new_context(viewport=dict(width=390,height=760) if touch else dict(width=1100,height=760),reduced_motion='reduce',has_touch=touch,is_mobile=touch,service_workers='block'); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
        g.goto(base+'#/body/muscles'); g.wait_for_function("window.__body&&__body.layers.muscle&&__body.layers.bone&&__body.layers.skin",timeout=90000); g.wait_for_timeout(800); g.evaluate('()=>{__body.r.render=()=>{}}')
        kinds=[('muscles','muscle','muscle')] if touch else [('muscles','muscle','muscle'),('bones','bone','bone'),('organs','organ','organ')]
        if len(sys.argv)>2: kinds=[k for k in kinds if k[0] in sys.argv[2].split(',')]
        for mode,lay,route in kinds:
            print(' pick ms',g.evaluate("()=>{const b=__body,t=performance.now();for(let i=0;i<200;i++)b.pick((i*37)%b.w,(i*53)%b.hgt);return (performance.now()-t)/200}"),flush=True)
            r=g.evaluate(SWEEP,[mode,lay,22 if touch else 15]); 
            r['never']=[k for k in r['never'] if not k.startswith('lymph/')]; print(f"{'touch' if touch else 'mouse'} {mode}: {r['total']} structures, {len(r['top'])} reached by the first tap, {len(r['noTop'])-len(r['never'])} more by tapping through; never:",r['never'][:40])
            byg={}; 
            for k,v in r['top'].items(): byg.setdefault(k.split('/')[0],(k.split('/',1)[1],v))
            groups=g.evaluate("(l)=>Object.keys(__body.layers[l].parts).filter(x=>!x.startsWith('fine')&&!['lymph'].includes(x))",lay); miss=[x for x in groups if x not in byg and x!='adrenals']; print('  groups with no first tap:',miss); bad=[]
            for grp,(name,(v,x,y)) in byg.items():
                g.evaluate("(m)=>{location.hash='#/'}",mode); g.wait_for_timeout(60); g.evaluate(f"location.hash='#/body/{mode}'"); g.wait_for_timeout(400)
                g.evaluate("(v)=>{const b=__body;b.aim(v);Object.assign(b.cam,b.to);b.poke()}",v); g.wait_for_timeout(120)
                q=g.evaluate("""([grp,lay,X,Y,TT])=>{const b=__body,c=b.canvas.getBoundingClientRect();const T=(x,y)=>{if(document.elementFromPoint(c.left+x,c.top+y)!==b.canvas)return;const h=b.pick(x,y,TT);if(h&&h.layer===lay&&h.group===grp)return[c.left+x,c.top+y,h.part.name]};let r=T(X,Y);if(r)return r;for(let d=4;d<900;d+=d<60?8:22)for(let i=0;i<24;i++){r=T(X+d*Math.cos(i*.2618),Y+d*Math.sin(i*.2618));if(r)return r}return null}""",[grp,lay,x,y,touch])
                if not q: bad.append((grp,'covered by the page',v,x,y,g.evaluate('__body.mode'))); continue
                (g.touchscreen.tap if touch else g.mouse.click)(q[0],q[1]); g.wait_for_timeout(260); h=g.evaluate('location.hash'); 
                if h!=f'#/{route}/{grp}': bad.append((grp,h,q))
                elif lay=='muscle':
                    g.wait_for_timeout(120); o=g.evaluate("document.querySelector('.anat details[open] strong')?.textContent"); o or bad.append((grp,'no row open',q[2]))
            ok(f"{'touch' if touch else 'mouse'}: a real tap opens the guide for every {lay} group ({len(byg)}/{len(groups)})",not bad and not miss,bad or '')
        if not touch:
            # from an open guide, the faded neighbours answer too
            g.evaluate("location.hash='#/muscle/quads'"); g.wait_for_timeout(900); r=g.evaluate("""()=>{const b=__body,s=new Set();for(let y=0;y<b.hgt;y+=8)for(let x=0;x<b.w;x+=8){const h=b.pick(x,y);h&&s.add(h.group)}return[...s]}"""); ok('muscles next to an open one can be tapped',len(r)>4,r)
            g.evaluate("location.hash='#/muscle/hipflexors'"); g.wait_for_timeout(900); r=g.evaluate("""()=>{const b=__body,s=new Set();for(let y=0;y<b.hgt;y+=8)for(let x=0;x<b.w;x+=8){const h=b.pick(x,y);if(h)for(const a of h.all)s.add(a.group)}return[...s]}"""); ok('glass muscles can be tapped','abs' in r and 'obliques' in r,r)
            # tapping again goes deeper
            g.evaluate("location.hash='#/body/muscles'"); g.wait_for_timeout(600); g.evaluate("()=>{const b=__body;b.aim({yaw:Math.PI,y:1.3,fit:.7});Object.assign(b.cam,b.to);b.poke()}"); g.wait_for_timeout(300); q=g.evaluate("""()=>{const b=__body,c=b.canvas.getBoundingClientRect();for(let y=100;y<b.hgt-100;y+=9)for(let x=380;x<600;x+=9){const h=b.pick(x,y);if(h&&h.group==='traps'&&h.all.some(a=>a.group==='midback')&&document.elementFromPoint(c.left+x,c.top+y)===b.canvas)return[c.left+x,c.top+y]}}"""); seen=[]
            g.mouse.click(*q); g.wait_for_timeout(500); seen.append(g.evaluate('__body.spot?.part?.name'))
            q=g.evaluate("""()=>{const b=__body,c=b.canvas.getBoundingClientRect(),n=b.spot.part;for(let y=60;y<b.hgt-60;y+=6)for(let x=20;x<b.w-20;x+=6){if(document.elementFromPoint(c.left+x,c.top+y)!==b.canvas)continue;const h=b.pick(x,y);if(h&&h.all[0].part===n&&h.all.length>3)return[c.left+x,c.top+y]}}"""); print('  now at',q)
            for _ in range(4): g.mouse.click(*q); g.wait_for_timeout(450); seen.append(g.evaluate('__body.spot?.part?.name')+' '+g.evaluate('location.hash'))
            ok('tapping the same place goes one layer deeper',len(set(seen))>2,seen)
        c.close()
    ok('no page errors',not errs,errs[:4]); b.close()
print('RESULT',sum(R),'of',len(R)); sys.exit(0 if all(R) else 1)
