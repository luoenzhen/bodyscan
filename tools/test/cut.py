from playwright.sync_api import sync_playwright; from shoot import serve,ARGS
base=serve()
JS="""()=>{const out=[];for(const e of document.querySelectorAll('main *, nav *, #head *')){if(!e.offsetParent)continue;const s=getComputedStyle(e);if(/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+2){const r=e.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight*3)out.push([e.className||e.tagName,e.scrollWidth-e.clientWidth])}if(s.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1)out.push(['ELLIPSIS '+e.textContent.slice(0,30),e.scrollWidth-e.clientWidth])}return out}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for w,h,lo in((390,780,'en-AU'),(320,568,'en-AU'),(320,568,'zh-CN'),(360,640,'en-AU'),(390,780,'zh-CN'),(844,390,'en-AU'),(667,375,'en-AU')):
        c=b.new_context(viewport=dict(width=w,height=h),has_touch=True,is_mobile=True,locale=lo,reduced_motion='reduce',service_workers='block'); g=c.new_page(); g.goto(base); g.wait_for_function("window.__body&&__body.layers.skin",timeout=90000); g.evaluate('()=>{__body.r.render=()=>{}}')
        for r in['','body/muscles','quiz','guides','move','move/squat','aid','aid/cpr','me','me/numbers','me/card','me/settings','about','tcm','tcm/theory','tcm/types','tcm/p/ST36','tcm/m/LI','muscle/quads','pain/knee','pain/lowerback','organ/heart','bone/handbones']:
            g.evaluate(f"location.hash='#/{r}'"); g.wait_for_timeout(350); v=g.evaluate(JS); v and print(w,lo[:2],r or 'home',v)
        c.close()
    b.close()
