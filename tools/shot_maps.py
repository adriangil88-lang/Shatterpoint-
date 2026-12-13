import sys,asyncio,os,mimetypes,json
from playwright.async_api import async_playwright
ROOT='/home/claude/work/ui';ORI='https://sp.local'
ids=[int(x) for x in sys.argv[1:]] or [0]
OUT='/home/claude/work/prev'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':640,'height':480})
        errs=[]
        pg.on('console',lambda m:errs.append(m.text) if m.type in('error','warning') else None)
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
        async def h(route):
            u=route.request.url.split('?')[0].replace(ORI,'') or '/index.html'
            f=ROOT+u
            if os.path.isfile(f):await route.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
            else:await route.fulfill(status=404,body='')
        await pg.route(ORI+'/**',h)
        for i in ids:
            errs.clear()
            await pg.goto(f'{ORI}/viewer_map.html?m={i}&nobg=1')
            try:await pg.wait_for_function('window.__done',timeout=90000)
            except Exception as e:print(i,'TIMEOUT',errs[:3]);continue
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'{OUT}/m{i:03d}.png')
            print(i,'ok',[e[:90] for e in errs[:3]])
        await b.close()
asyncio.run(main())
