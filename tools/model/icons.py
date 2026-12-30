from playwright.sync_api import sync_playwright
import re
O='/home/claude/bodyscan/icons/'
G='''<g fill="#0d2b23"><circle cx="16" cy="7.6" r="3.4"/><path d="M8.5 12.2h15a1.8 1.8 0 0 1 1.8 1.8v.8H6.700V14a1.8 1.8 0 0 1 1.800-1.800ZM11 19h10v8.200a1.300 1.300 0 0 1-1.300 1.300h-1.500a1.300 1.300 0 0 1-1.300-1.300V24h-1.800v3.200a1.300 1.300 0 0 1-1.300 1.300h-1.500a1.300 1.300 0 0 1-1.300-1.300Z"/></g><path fill="#c2362b" d="M3 15.400h26v3H3z"/>'''
svg=lambda r,inner,vb='0 0 32 32':f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><rect width="32" height="32" rx="{r}" fill="#a9cfbf"/>{inner}</svg>'
open(O+'icon.svg','w').write(svg(7,G))
mask=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#a9cfbf"/><path fill="#c2362b" d="M0 15.560h32v2.160H0z"/><g transform="translate(4.500 4.500) scale(.72)">{G}</g></svg>'
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,s,size,bg in(('icon-192.png',svg(7,G),192,True),('icon-512.png',svg(7,G),512,True),('maskable-512.png',mask,512,False),('maskable-192.png',mask,192,False),('apple-touch-icon.png',svg(0,G),180,False)):
        pg=b.new_page(viewport=dict(width=size,height=size)); pg.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{size}px;height:{size}px}}</style>'+s); pg.screenshot(path=O+name,omit_background=bg); pg.close()
    b.close()
