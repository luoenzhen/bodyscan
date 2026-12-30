import sys; from playwright.sync_api import sync_playwright; from shoot import serve,ARGS
base=serve(); res=[]; ok=lambda n,c,x='':(res.append(bool(c)),(not c or '-v' in sys.argv) and print(('PASS ' if c else 'FAIL ')+n,x if not c else '',flush=True))
OVER="""()=>{const vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>1&&b.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&b.right>0&&b.left<innerWidth&&b.bottom>0&&b.top<innerHeight?b:null};
 const G={head:'#head>*',peel:'.peel button',tools:'.stage-tools button',rows:'.home .regions, .index-home .mers, .index-home .sy, .rowsw',tabs:'#tabs a',sub:'.index-home .subtabs',pop:'.pop,.is-quiz .panel',bar:'.banner>*'};const L=[];for(const g in G)for(const e of document.querySelectorAll('body '+G[g])){if(e.closest('[hidden]'))continue;const b=vis(e);b&&L.push([g,(e.className||e.tagName)+':'+(e.textContent||'').slice(0,14),b.left,b.top,b.right,b.bottom])}
 const bad=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],w=Math.min(a[4],b[4])-Math.max(a[2],b[2]),h=Math.min(a[5],b[5])-Math.max(a[3],b[3]);if(w>3&&h>3)bad.push([a[0]+' '+a[1],b[0]+' '+b[1],Math.round(w)+'x'+Math.round(h)])}
 const small=L.filter(x=>['head','peel','tools','tabs'].includes(x[0])&&(x[5]-x[3]<33||x[4]-x[2]<36)).map(x=>[x[1],Math.round(x[4]-x[2]),Math.round(x[5]-x[3])]);
 return{bad,small,wide:document.documentElement.scrollWidth-innerWidth,h1:!!document.querySelector('.view h1,.panel h1')}}"""
FREE="""(ys)=>{const b=__body,c=b.canvas.getBoundingClientRect();const P=b.camera.position.clone();return ys.map(y=>{P.set(b.cam.x,y,0);const q=b.project(P),X=c.left+q[0],Y=c.top+q[1];const e=X>0&&Y>0&&X<innerWidth&&Y<innerHeight?document.elementFromPoint(X,Y):null;return [Math.round(X),Math.round(Y),e===b.canvas]})}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for w,h,lo in((390,664,'en-AU'),(320,568,'zh-CN'),(360,640,'en-AU'),(412,839,'zh-CN'),(320,568,'en-AU'),(768,1024,'en-AU'),(844,390,'en-AU'),(667,375,'zh-CN')):
        flat=w>h; T=f'{w}x{h} {lo[:2]}: '; errs=[]
        c=b.new_context(viewport=dict(width=w,height=h),locale=lo,has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block'); g=c.new_page(); g.set_default_timeout(9000); g.on('pageerror',lambda e:errs.append(str(e)[:200])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:200]))
        g.goto(base); g.wait_for_function("window.__body&&__body.layers.skin&&__body.layers.organ",timeout=90000); g.evaluate('()=>{__body.r.render=()=>{}}'); go=lambda r:(g.evaluate(f"location.hash='#/{r}'"),g.wait_for_timeout(420)); cd=c.new_cdp_session(g)
        def swipe(x,y,dy,n=8,ms=14):
            cd.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
            for i in range(1,n+1): cd.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=x,y=y+dy*i/n)])); g.wait_for_timeout(ms)
            g.wait_for_timeout(120); cd.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[])); g.wait_for_timeout(420)
        for r in['','body/skin','body/muscles','tcm','muscle/quads','muscle/neck','organ/heart','bone/handbones','pain/knee','pain/lowerback','tcm/p/ST36','tcm/m/LU','quiz','guides','move','move/squat','aid','aid/cpr','me','me/numbers','me/card','me/settings','about','tcm/theory','tcm/types']:
            go(r); v=g.evaluate(OVER); ok(T+(r or 'home')+' nothing overlaps',not v['bad'],v['bad'][:4]); ok(T+(r or 'home')+' targets big enough',not v['small'],v['small'][:4]); ok(T+(r or 'home')+' fits the width, has a title',v['wide']<=0 and v['h1'],v['wide'])
        for r in('','body/muscles','tcm'): go(r); f=g.evaluate(FREE,[1.68,1.2,.5,.06]); ok(T+(r or 'home')+' whole body in view',all(x[2] for x in f),f)
        for r,y in(('muscle/quads',.64),('organ/heart',1.27),('pain/knee',.45),('muscle/face',1.59),('bone/femur',.6),('tcm/p/ST36',.42)): go(r); f=g.evaluate(FREE,[y]); ok(T+r+' the part stays in view',f[0][2] or r.startswith('tcm') and 40<f[0][1]<h*.6,f)
        # region sheet
        go('body/muscles'); g.tap('.regions button:nth-child(2)'); g.wait_for_timeout(500); ok(T+'region sheet opens with its name',g.is_visible('.home .pop h2')); g.tap('.pop-x'); g.wait_for_timeout(400); ok(T+'region sheet closes',not g.is_visible('.home .pop'))
        go(''); g.locator('.regions a >> nth=1').scroll_into_view_if_needed(); g.locator('.regions a >> nth=1').tap(); g.wait_for_timeout(300); ok(T+'quiz reachable from the body',g.evaluate('location.hash')=='#/quiz'); go('body/muscles')
        # layers and turning
        g.tap('.peel button:nth-child(7)'); g.wait_for_timeout(400); ok(T+'layer rail works',g.evaluate("__body.mode")=='bones'); y0=g.evaluate("__body.to.yaw"); g.tap('.turn:not(.reset)'); g.wait_for_timeout(200); ok(T+'turn button turns',abs(g.evaluate("__body.to.yaw")-y0)>.5)
        # language there and back
        a=g.evaluate("document.documentElement.lang"); g.tap('.lang button:visible'); g.wait_for_timeout(300); m=g.evaluate("document.documentElement.lang"); g.tap('.lang button:visible'); g.wait_for_timeout(300); ok(T+'one-tap language switch',m!=a and g.evaluate("document.documentElement.lang")==a)
        go('tcm/p/ST36'); ok(T+'active layer is marked on a point page',g.evaluate("getComputedStyle(document.querySelector('.peel button[aria-pressed=true]')).backgroundColor")=='rgb(233, 243, 238)')
        go('body/muscles'); v=g.evaluate("[...document.querySelectorAll('.peel button')].every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&e.scrollWidth<=e.clientWidth+1})"); ok(T+'all seven layers visible without scrolling',v)
        # TCM row swap
        go('tcm'); one=g.is_visible('.mers'); g.tap('.rowsw'); g.wait_for_timeout(200); ok(T+'meridian and complaint rows swap',one and not g.is_visible('.mers') and g.is_visible('.sy')); g.tap('.sy button >> nth=0'); g.wait_for_timeout(200); ok(T+'complaint shows its points',g.is_visible('.pts.row .pt')); v=g.evaluate("()=>{const a=document.querySelector('.pts.row').getBoundingClientRect(),b=document.querySelector('.sy').getBoundingClientRect();return[a.bottom,b.top,b.height]}"); ok(T+'points sit above a single row',v[0]<=v[1]+8 and v[2]<62,v)
        # sheet
        go('muscle/neck'); st=lambda:g.evaluate("document.querySelector('.bodyview').dataset.pop"); top=lambda:g.evaluate("document.querySelector('.pop').getBoundingClientRect().top")
        if not flat:
            swipe(w/2,top()+8,-h*.4); ok(T+'drag up makes it tall',st()=='tall',st()); swipe(w/2,top()+8,h*.42); ok(T+'drag down halves it',st()=='open',st()); swipe(w/2,top()+8,h*.38); ok(T+'drag down again leaves a strip',st()=='peek',st())
            v=g.evaluate(OVER); ok(T+'strip state has no overlaps',not v['bad'],v['bad']); swipe(w/2,top()+8,-h*.32); ok(T+'drag up reopens it',st()=='open',st()); g.touchscreen.tap(w/2,top()+8); g.wait_for_timeout(350); ok(T+'tap on the handle makes it tall',st()=='tall',st())
            g.evaluate("document.querySelector('.pop-in').scrollTop=0"); swipe(w*.5,top()+150,h*.4); ok(T+'pulling the text down lowers it',st()=='open',st())
            swipe(w*.5,h-90 if h<700 else h-160,-120); ok(T+'text scrolls inside the sheet',g.evaluate("document.querySelector('.pop-in').scrollTop")>30 and st()=='open',(g.evaluate("document.querySelector('.pop-in').scrollTop"),st()))
        n=g.locator('.pop-jump button').count(); g.evaluate("document.querySelector('.pop-in').scrollTop=0"); g.locator('.pop-jump button').nth(n-2).scroll_into_view_if_needed(); g.locator('.pop-jump button').nth(n-2).tap(); g.wait_for_timeout(700); ok(T+'section tabs jump',n>3 and g.evaluate("document.querySelector('.pop-in').scrollTop")>100,n)
        g.evaluate("document.querySelector('.pop-in').scrollTop=0;document.querySelector('.bodyview').dataset.pop!=='open'&&document.querySelector('.pop').set('tall')"); 
        if not flat: g.evaluate("document.querySelector('.pop').set('tall')")
        g.wait_for_timeout(300); g.locator('.anat summary').nth(2).tap(); g.wait_for_timeout(400); ok(T+'opening a muscle shows the body again',st()=='open' and g.evaluate("!!__body.spot?.re"),st())
        # tap the body in a guide
        q=g.evaluate("""()=>{const b=__body,c=b.canvas.getBoundingClientRect();for(let y=70;y<c.height;y+=9)for(let x=60;x<c.width-60;x+=9){if(document.elementFromPoint(c.left+x,c.top+y)!==b.canvas)continue;const k=b.pick(x,y,true);if(k&&k.layer==='muscle'&&k.group!=='neck')return[c.left+x,c.top+y,k.group]}}"""); g.touchscreen.tap(q[0],q[1]); g.wait_for_timeout(600); ok(T+'tapping another muscle opens its guide',g.evaluate('location.hash')=='#/muscle/'+q[2],(q,g.evaluate('location.hash'))); ok(T+'and its row is open',g.locator('.anat details[open]').count()==1)
        g.tap('.banner .backlink'); g.wait_for_timeout(400); ok(T+'back returns to the body',g.evaluate('location.hash')=='#/')
        # quiz
        go('quiz'); g.tap('.quiz .btn'); g.wait_for_timeout(400); f=g.evaluate(FREE,[1.6,.9,.3]); ok(T+'quiz keeps the body in view',all(x[2] for x in f),f)
        ok(T+'no errors',not errs,errs[:3]); c.close(); print(T,'done',flush=True)
    b.close()
print('RESULT',sum(res),'of',len(res))
