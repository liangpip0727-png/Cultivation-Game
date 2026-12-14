"""Touch, layout, arena and upgrade checks. Run with Python Playwright and Chromium."""
from os import getenv
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('requestfailed',lambda r: errors.append(r.url[:140]))
    def js(code):
        assert not errors, errors
        return page.evaluate(code)
    def tap(selector):
        page.locator(selector).tap()
        page.wait_for_timeout(60)
        assert not errors, errors
    path=Path(tmp)/'index.html'
    shutil.copytree(root/'assets',path.parent/'assets')
    path.write_bytes(subprocess.check_output(['git','show','b0a04e9:index.html'],cwd=root))
    page.goto(path.as_uri())
    js("start('common');p.money=201;p.journey.stamps.push('town');mainMenu()")
    shutil.copyfile(root/'index.html',path)
    page.reload()
    tap('.begin')
    assert js("activeLife&&p.journey.stamps[0]==='town'&&p.money===201")
    print('V0.10.0 upgraded')
    js("abandonLife()")
    tap('.begin')
    tap('button.genius')
    tap('.origin >> nth=0')
    assert js("activeLife&&p.route==='genius'&&p.weapon==='sword'")
    tap('#artIndex')
    assert 'undefined' not in page.locator('#panel').inner_text()
    tap('.exit-top')
    tap('#objective')
    assert js("p.journey.target.kind==='story'")
    cdp=page.context.new_cdp_session(page)
    def touch(kind,points):
        cdp.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
    def stick(selector,idx,dx,dy):
        r=page.locator(selector).bounding_box()
        return dict(x=r['x']+r['width']*(.5+dx),y=r['y']+r['height']*(.5+dy),id=idx)
    left=stick('#joystick',1,0,.39)
    right=stick('#attackJoy',2,.39,0)
    touch('touchStart',[left])
    touch('touchStart',[left,right])
    assert js("aimActive&&joyId!==null")
    page.wait_for_function('p.y>=379')
    touch('touchEnd',[])
    assert js("!aimActive&&joyId===null")
    tap('#interact')
    assert '謝玄' in page.locator('#panel').inner_text()
    tap('.story-choice >> nth=0')
    assert js('p.story.chapter===1')
    js('resumeGame()')
    print('New life, combat sticks, dialogue')
    for selector in ['#gearMenu','#mapQuick','#petQuick','#moreQuick','#log','#storyQuick','#face']:
        tap(selector)
        assert js('paused'),selector
        tap('.exit-top')
    tap('#mapQuick')
    tap('.lens')
    assert js('config.wideView&&VIEW_W>320')
    js("enemies=[];p.x=960;p.y=360;p.realm=3;p.hp=maxhp();p.learnedArts.sword0=true;p.spirit=maxSpirit();save();hud()")
    tap('#skill0')
    assert js('queuedArt.index===0')
    touch('touchStart',[right])
    touch('touchEnd',[])
    assert js('!queuedArt&&p.spirit<maxSpirit()')
    tap('#skillPage')
    assert js('p.skillPage===1')
    print('Navigation and aiming')
    for w,h in [(320,568),(360,740),(390,844),(412,915),(844,390),(768,1024),(1366,768),(667,375),(568,320)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_timeout(220)
        problems=js("""() => {
            const errors=[],controls=layoutIds.map(id=>$(id));
            for(const el of [...controls,...document.querySelectorAll('.game-nav button,.combat-dock button,.gauge')]){
                const a=el.getBoundingClientRect();
                if(!a.width)continue;
                if(a.left<-.1||a.top<0||a.bottom>innerHeight+.5||a.right>innerWidth+.5)errors.push(el.id+' offscreen');
                if(el.clientWidth<el.scrollWidth-2)errors.push(el.id+' overflow');
                if(!el.disabled && el.tagName==='BUTTON'&&!el.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)))errors.push(el.id+' covered');
            }
            for(let i=0;i<controls.length;i++)for(let j=0;j<i;j++){
                const a=controls[i].getBoundingClientRect(),b=controls[j].getBoundingClientRect();
                if(a.right>b.left&&b.right>a.left&&a.bottom>b.top&&b.bottom>a.top)errors.push([controls[i].id,controls[j].id]);
            }
            if($('cv').clientHeight<130)errors.push('world too small');
            return errors;
        }""")
        assert not problems,(w,h,problems)
        print(w,h,'OK')
    js("paused=true;enemies=[]")
    count=js("""()=>{
        for(const z of zones){
            const s=stoneAt(z.id);p.x=s.x;p.y=s.y;revealFog();draw();
            const portal=bossPortals().find(a=>a.id===z.id);
            p.x=portal.x;p.y=portal.y;
            if(!enterDungeon(z.id))throw Error(z.id);
            for(const room of [0,1,2]){p.dungeon.room=room;draw()}
            exitDungeon();
        }return zones.length}""")
    assert count==13
    print('13 zones and 39 room renders')
    assert not errors, errors
    browser.close()
