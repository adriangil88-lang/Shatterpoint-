import asyncio,os,mimetypes,re,shutil
from playwright.async_api import async_playwright
ROOT='/home/claude/work/ui';ORI='https://sp.local'
async def main():
    sw0=open(ROOT+'/sw.js').read()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-certificate-errors'])
        cx=await b.new_context(viewport={'width':430,'height':900},ignore_https_errors=True)
        sw=[sw0]
        async def h(route):
            u=route.request.url.split('?')[0].replace(ORI,'')
            if u in('','/'):u='/index.html'
            if u=='/sw.js':await route.fulfill(body=sw[0],content_type='text/javascript');return
            f=ROOT+u
            if os.path.isfile(f):await route.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
            else:await route.fulfill(status=404,body='')
        await cx.route(ORI+'/**',h)
        pg=await cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:150]))
        await pg.goto(ORI+'/index.html');await pg.wait_for_timeout(5000)
        print('ctl1',await pg.evaluate('!!navigator.serviceWorker.controller'))
        await pg.reload();await pg.wait_for_timeout(5000)
        print('ctl2',await pg.evaluate('!!navigator.serviceWorker.controller'))
        await pg.evaluate("navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))");await pg.wait_for_timeout(500)
        print('updBar',await pg.evaluate("document.getElementById('updBar')?.innerText"),errs)
        await pg.screenshot(path='/tmp/upd.png')
        await b.close()
asyncio.run(main())
