import sys,functools,http.server,threading,json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def translate_path(self,p): return super().translate_path(p.replace('/bodyscan/','/',1) if p.startswith('/bodyscan/') else p)
Q.extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript','.webmanifest':'application/manifest+json','.bin':'application/octet-stream'}
def serve():
    sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/claude/bodyscan')); threading.Thread(target=sv.serve_forever,daemon=True).start(); return f'http://127.0.0.1:{sv.server_port}/bodyscan/'
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def run(jobs,out='/home/claude/build/raw/'):
    base=serve()
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS)
        for name,route,w,hh,opt in jobs:
            c=b.new_context(viewport=dict(width=w,height=hh),service_workers='block',locale=opt.get('locale','en-AU'),timezone_id='Australia/Brisbane',color_scheme=opt.get('scheme','light'),has_touch=w<600,is_mobile=w<600,device_scale_factor=opt.get('dpr',1))
            g=c.new_page(); g.on('pageerror',lambda e:print(name,'ERR',e)); g.on('console',lambda m:m.type in('error',) and print(name,'console',m.text))
            if opt.get('store'): g.add_init_script("localStorage.setItem('bodyscan.v1',%s)"%json.dumps(json.dumps(opt['store'])))
            g.goto(base+opt.get('q','')+'#'+route); g.wait_for_timeout(opt.get('wait',5000))
            for js in opt.get('js',[]): g.evaluate(js); g.wait_for_timeout(1200)
            g.screenshot(path=out+name+'.png',full_page=opt.get('full',False)); c.close()
        b.close()
if __name__=='__main__': run([tuple(j) for j in json.loads(sys.argv[1])])
