import asyncio,os,mimetypes,sys
from playwright.async_api import async_playwright
ROOT='/home/claude/work/ui';ORI='https://sp.local'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':430,'height':900})
        errs=[]
        pg.on('console',lambda m:errs.append(m.text[:140]) if m.type=='error' else None)
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)[:200]))
        async def h(route):
            u=route.request.url.split('?')[0].replace(ORI,'') or '/index.html'
            if u=='/':u='/index.html'
            f=ROOT+u
            if os.path.isfile(f):await route.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
            else:await route.fulfill(status=404,body='')
        await pg.route(ORI+'/**',h)
        await pg.goto(ORI+'/index.html');await pg.wait_for_timeout(6000)
        await pg.screenshot(path='/tmp/ui1.png')
        await pg.click('#bPre');await pg.wait_for_timeout(1500)
        await (await pg.query_selector('#mbox button')).click()
        await pg.wait_for_timeout(15000)
        await pg.screenshot(path='/tmp/ui2.png')
        print(errs[:8])
        await b.close()
asyncio.run(main())
