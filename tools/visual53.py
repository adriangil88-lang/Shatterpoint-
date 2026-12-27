import asyncio,os,mimetypes,sys,json,re
from playwright.async_api import async_playwright
ROOT='/home/claude/work/ui';ORI='https://sp.local'
SEL=['#top','#ask','#info','#log','#bar','#coach','#dice','#mbox','#toasts','#menu']
JS="""(sels)=>{const W=innerWidth,H=innerHeight,out=[];for(const s of sels){const e=document.querySelector(s);if(!e)continue;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||e.classList.contains('hide'))continue;
 const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;out.push({s,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),fuera:r.x<-1||r.y<-1||r.right>W+1||r.bottom>H+1,scrollX:e.scrollWidth>e.clientWidth+2&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll',drag:!!(e.querySelector('[data-drag],.drag,.grip')||e.dataset.drag||e.classList.contains('drag')||e.style.touchAction)});}return out}"""
async def run(p,W,H,tag):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=await b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True,device_scale_factor=1)
    pg=await ctx.new_page();errs=[];seen={};dice=0;maxfuera=[]
    pg.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)[:200]))
    async def h(route):
        u=route.request.url.split('?')[0].replace(ORI,'') or '/index.html'
        if u=='/':u='/index.html'
        f=ROOT+u
        if os.path.isfile(f):await route.fulfill(path=f,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
        else:await route.fulfill(status=404,body='')
    await pg.route(ORI+'/**',h)
    await pg.goto(ORI+'/index.html');await pg.wait_for_timeout(5000)
    await pg.screenshot(path=f'/tmp/v53_{tag}_menu.png')
    m=await pg.evaluate(JS,SEL)
    for x in m:
        if x['fuera']:maxfuera.append(('menu',x))
    await pg.click('#bQuick');await pg.wait_for_timeout(4000)
    prio=[r'Combate|Atac|Disparo|Cuerpo',r'Activar|Revelar|Aceptar|OK|Continuar|Elegir|Sí',r'.']
    shot=False
    for it in range(int(os.environ.get("ITER","70"))):
        m=await pg.evaluate(JS,SEL)
        for x in m:
            seen[x['s']]=seen.get(x['s'],0)+1
            if x['fuera']:maxfuera.append((it,x))
        if any(x['s']=='#dice' for x in m):
            dice+=1
            if not shot: await pg.screenshot(path=f'/tmp/v53_{tag}_dice.png');shot=True
        btns=await pg.query_selector_all('#mbox button,#ask button,#bar button,#coach button')
        vis=[]
        for bt in btns:
            if await bt.is_visible():
                t=(await bt.inner_text()).strip()
                if t and t not in ('✕','↩'):vis.append((bt,t))
        if not vis:
            await pg.wait_for_timeout(700);continue
        pick=None
        for pat in prio:
            for bt,t in vis:
                if re.search(pat,t):pick=bt;break
            if pick:break
        try:await pick.click(timeout=2000)
        except Exception as e:pass
        await pg.wait_for_timeout(450)
        if it==35:await pg.screenshot(path=f'/tmp/v53_{tag}_mid.png')
    await pg.screenshot(path=f'/tmp/v53_{tag}_end.png')
    res={'viewport':f'{W}x{H}','paneles_vistos':seen,'iteraciones_con_dados_visibles':dice,'paneles_fuera_de_pantalla':[(a,x['s'],x['x'],x['y'],x['w'],x['h']) for a,x in maxfuera][:12],'n_fuera':len(maxfuera),'errores_consola':sorted(set(errs))[:8]}
    await b.close();return res
async def main():
    async with async_playwright() as p:
        out=[]
        W,H,t=(int(sys.argv[1]),int(sys.argv[2]),sys.argv[3])
        print(json.dumps(await run(p,W,H,t),ensure_ascii=False,indent=1))
asyncio.run(main())
