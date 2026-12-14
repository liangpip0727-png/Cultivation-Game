"""Run with python tests/journey.py (requires Playwright and Chromium)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from os import getenv
import subprocess
from tempfile import TemporaryDirectory
import shutil

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def js(code):
        assert not errors,errors
        return page.evaluate(code)
    # Use the same URL across upgrades, even when running from a file.
    path=Path(tmp)/'index.html'
    shutil.copytree(root/'assets',path.parent/'assets')
    old=subprocess.check_output(['git','show','8b00ab2:index.html'],cwd=root)
    path.write_bytes(old)
    page.goto(path.as_uri())
    js("start('common');showWorldMap()")
    state=js("[p.money,p.realm,p.x,p.y,Object.keys(p.fog).length]")
    shutil.copyfile(root/'index.html',path)
    page.reload()
    page.get_by_text('讀取存檔',exact=True).tap()
    js('showWorldMap()')
    assert js('[p.money,p.realm,p.x,p.y,Object.keys(p.fog).length]')==state
    assert js('p.journey.stamps.length')==0
    print('V0.9.1 save loaded',state)
    page.get_by_text('所在區域詳圖').tap()
    bounds=page.locator('.atlas svg').bounding_box()
    page.locator('.atlas svg').tap(position={'x':bounds['width']*.20,'y':bounds['height']*.35})
    assert js('Math.abs(p.journey.target.x-128)<5 && Math.abs(p.journey.target.y-972)<5')
    assert js("p.journey.target.kind==='pin' && zoneAt(destination().x,destination().y).id==='town' && !paused")
    js('showWorldMap()')
    page.get_by_text('取消指引',exact=False).tap()
    assert js('!p.journey.target')
    js('showWorldMap()')
    page.get_by_text('尋碑 · 歸客碑').tap()
    assert js("destination().name==='歸客碑'")
    js('showWorldMap()')
    page.get_by_text('行旅錄 · 0/13').tap()
    page.get_by_text('指引',exact=True).first.tap()
    js('mainMenu();loadLife()')
    assert js("destination().name==='歸客碑'")
    js('keys.left=true')
    page.wait_for_function("p.journey.stamps.length===1",timeout=15000)
    js('keys={};showWorldMap()')
    assert js('p.money')==state[0]+12 and js('!p.journey.target')
    print('walked to first stone')
    js('mainMenu();loadLife();showWorldMap()')
    assert js('p.journey.stamps.length===1')
    for route in ['common','genius','demon']:
        js(f"start('{route}');showWorldMap()")
        page.locator('.atlas button').filter(has_text='主線').tap()
        assert js("destination().x===storyNPC().x")
        js("showWorldMap();p.realm=1;p.hunger=90")
        before=js('[p.money,hungerRate(),movementSpeed(),maxSpirit()]')
        assert js("""()=>{for(const z of zones){
            const s=stoneAt(z.id);
            if(blocked(s.x,s.y,8)||zoneAt(s.x,s.y).id!==z.id)return false;
            p.x=s.x;p.y=s.y;revealFog();tickJourney();tickJourney();draw();
        }return true}""")
        assert js("p.journey.stamps.length===13")
        after=js('[p.money,hungerRate(),movementSpeed(),maxSpirit()]')
        assert after==[before[0]+156,before[1]*.9,before[2]*1.08,before[3]+30],(before,after)
        js('showWorldMap();journeyBook()')
        assert js("document.querySelectorAll('.seal-row').length===13")
        print(route,after)
    js('mainMenu();loadLife();showWorldMap()')
    assert js('p.journey.stamps.length===13 && maxSpirit()===155')
    js('p.hp=0;revive();showWorldMap()')
    assert js('p.journey.stamps.length===0 && !p.journey.target')
    assert not errors,errors
    browser.close()
