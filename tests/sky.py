"""Smoke-test the standalone 3D game using Python Playwright and WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:500]) if m.type == 'error' else None)
    page.goto((root / "index.html").as_uri())
    js = page.evaluate
    js("start('genius','bow')")
    page.wait_for_function("!!spatial || skyFailed")
    assert js("!!spatial && !skyFailed && spatial.renderer.info.render.triangles>5000"), errors
    js("persistLife(); mainMenu(); window.oldLife=localStorage.getItem(SAVE_KEY)")
    assert js("oldLife && readLife().player.bound==='bow'")
    page.locator("button.tour").click()
    assert js("touring && p.realm===4 && p.flight.learned")
    page.locator("#flightQuick").click()
    assert js("p.flight.active")
    js("draw();window.y0=spatial.actors.get('self').root.position.y")
    page.keyboard.down("r")
    page.wait_for_function("spatial.actors.get('self').root.position.y>y0+1")
    page.keyboard.up("r")
    page.locator("#flightQuick").click()
    assert not js("p.flight.active")
    page.locator("#roam").click()
    page.get_by_text("逐日神弓", exact=True).first.click()
    assert js("!paused && p.weapon==='bow'")
    page.locator("#roam").click()
    page.get_by_text("御劍觀河", exact=True).click()
    assert js("p.flight.active && p.x===605")
    page.locator("#roam").click()
    page.get_by_text("切換至準帝", exact=True).click()
    assert js("p.realm===8")
    js("tourRank();tourWarp('sect')")
    js("gearMenu()")
    page.locator('[data-fit=turn]').click()
    page.locator('[data-fit=skill]').click()
    assert js("!!dressing.demo && dressing.dir===1")
    js("resumeGame();window.verify=()=>{draw();spatial.scene.traverseVisible(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(o.type+' has invalid matrix')})}")
    ids = js("zones.map(z=>z.id)")
    assert len(ids) == 13
    for id in ids:
        assert js("""id=>{tourWarp(id);verify();return zoneAt(p.x,p.y).id}""", id) == id, id
    print('13 areas rendered', flush=True)
    js("enemies=[];tourWarp('valley')")
    for w in ["sword", "bow", "book"]:
        assert js("""w=>{p.spirit=maxSpirit();p.cd=0;switchArm(w);attack(0);verify();
          if(!castStyle||castStyle.style.weapon!==w)return false;
          p.hunt.forms[w]=[w+0];hunt.actionTime=0;const ok=castSlot(0);verify();return ok}""", w), w
    js("""()=>{p.realm=8;for (const w of Object.keys(armsNames)){switchArm(w); for (const [i,a] of WEAPON_SKILLS[w].entries()){
      p.spirit=maxSpirit();p.skillCd={};resetBattleFX();arrows=[];
      p.hunt.forms[w]=[w+i];hunt.actionTime=0;if(!castSlot(0))throw Error(a.name);verify();stepBattleFX(.04);verify()
    }} p.realm=4}""")
    js("p.trial={phase:'warning',x:p.x,y:p.y,radius:27,done:0,total:3};verify();p.trial=null")
    assert js("Object.keys(BOSSES).length===13 && Object.values(WEAPON_SKILLS).flat().length===24")
    for id in js("Object.keys(BOSSES)"):
        assert js("""id=>{
          p.dungeon=null; const a=bossPortals().find(o=>o.id===id);
          p.x=a.x;p.y=a.y;enemies=[];p.hp=maxhp();
          if(!enterDungeon(id))return false;
          for(const room of [0,1,2]){p.dungeon.room=room;verify()}
          return true}""", id), id
    print("Dungeon chambers rendered", flush=True)
    js("mainMenu()")
    assert js("localStorage.getItem(SAVE_KEY)===oldLife")
    js("loadLife();verify()")
    assert js("!touring && p.bound==='bow' && p.route==='genius'")
    for route in ("common", "demon"):
        js("route=>{start(route);verify()}", route)
    browser.close()
    assert not errors, errors[:5]
    print('WebGL, gear, flight, skills, save isolation and origins OK')
