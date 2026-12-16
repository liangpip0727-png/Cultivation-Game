"""Check phone layouts and native multi-touch input in a temporary profile."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
        args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    page.goto((root / 'index.html').as_uri())
    js = page.evaluate
    page.locator("button.tour").tap()
    page.set_default_timeout(18000)
    session = page.context.new_cdp_session(page)

    def touch(event, *points):
        session.send("Input.dispatchTouchEvent", {"type": "touch" + event, "touchPoints": [
            {"id": i, "x": x, "y": y} for i, x, y in points]})

    for w,h in [(844,390),(740,360),(667,320),(932,430),(568,320),(390,844)]:
        page.set_viewport_size({"width":w, "height":h})
        page.wait_for_function(f"fieldView.width==={max(w,h)} && fieldView.height==={min(w,h)} && fieldView.turn==={str(w<h).lower()}")
        rects = js("""()=>{
          const out={};
          for(const id of Object.keys(locations(800,390))){
            if(['sink','rise'].includes(id))continue;
            const el=$(id),r=el.getBoundingClientRect();
            const x=r.left+r.width/2,y=r.top+r.height/2;
            const hit=document.elementFromPoint(x,y);
            if(!el.contains(hit)||r.left<-.25||r.top<-.25||r.right>innerWidth+.25||r.bottom>innerHeight+.25)
              throw Error(id+' covered by '+hit?.id+' '+JSON.stringify(r));
            out[id]=[x,y]
          }
          const world=$('cv').getBoundingClientRect();
          if(Math.abs(world.width-innerWidth)>1||Math.abs(world.height-innerHeight)>1)
             throw Error(JSON.stringify(world));
          return out
        }""")
        print("Controls visible and reachable", w,h,flush=True)
        if w not in (844,390):
            continue
        # Test actual simultaneous touches in both screen orientations.
        x,y=rects["joystick"]
        left=(1,x,y)
        moving=(1,x+(36 if w>h else 0),y+(36 if h>w else 0))
        right=(2,*rects["attackJoy"])
        touch("Start", left)
        touch("Move", moving)
        touch("Start", moving, right)
        assert js("joy.x>.7 && Math.abs(joy.y)<.1 && attackId!==null")
        touch("Start", moving,right,(3,*rects["hop"]))
        touch("End",(3,*rects["hop"]))
        assert js("(air.v>0||air.z>0)&&joyId!==null && attackId!==null")
        touch("End")
        assert js("joyId===null && attackId===null && joy.x===0 && joy.y===0")
        js("resetAir()")
    page.set_viewport_size({"width":844,"height":390})
    page.wait_for_function("!fieldView.turn")
    page.locator("#moreQuick").tap()
    page.get_by_text("技能配招",exact=True).tap()
    assert '配招' in page.locator('#inscribe header').inner_text()
    page.locator('#inscribe [data-op=cancel]').tap()
    js("""()=>{
        tourWarp('mountain');p.x=1700;p.y=1100;
        p.cd=0;p.weapon='sword';facing=1.5;
        for(let i=0;i<12;i++){
          const angle=-Math.PI/2+i*Math.PI/6;
          const v={...BEASTS.wolf,x:p.x+21*Math.cos(angle),y:p.y+21*Math.sin(angle),
                 species:'wolf',hp:1e6,max:1e6,realm:4,atk:1,zone:'mountain',
                 origin:'mountain',state:'hostile',interval:1,cd:50,hit:0};
          if(!blocked(v.x,v.y,7)&&world3.melee(p,v,34,6)){
            enemies=[v];spatial.drag((angle+Math.PI/2)*fieldView.k/.0038,0);break
          }
        }
        if(enemies.length!==1)throw Error('no target');
        hud();draw()
    }""")
    page.locator("#attackJoy").tap(position={"x":53,"y":72})
    assert js("enemies[0].hp<1e6")
    page.locator("#skill0").tap()
    assert js("!queuedArt && p.hunt.arts.sword>0")
    page.wait_for_function("hunt.actionTime<=0")
    x,y=js("()=>{const r=$('skill1').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    for cancel in [True, False]:
        touch("Start",(1,x,y))
        touch("Move",(1,x,y-61))
        assert js("queuedArt?.index===1&&aimActive")
        if cancel:
            touch("Move",(1,x,y))
        touch("End")
        assert js("!queuedArt && !aimActive && !artDrag")
        assert js("!!p.skillCd.move_sword") != cancel
    # A second tap, drag and hold must also work away from the exact centre.
    x,y=js("()=>{const r=$('attackJoy').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    js("p.cd=0")
    touch("Start",(1,x+19,y+19))
    assert js("!aimActive")
    touch("Move",(1,x+19,y-32))
    assert js("!aimActive&&Math.abs(facing+Math.PI/2+spatial.angle())<.05")
    touch("Cancel")
    page.wait_for_function("!aimActive&&attackId===null")
    page.locator("#moreQuick").tap()
    page.get_by_text("按鍵配置",exact=True).tap()
    key=page.locator('[data-control="hop"]').bounding_box()
    px=key["x"]+key["width"]/2
    py=key["y"]+key["height"]/2
    touch("Start",(1,px,py))
    touch("Move",(1,px-15,py-12))
    page.wait_for_function("!!settingsDraft?.landKeys.hop",timeout=2500)
    touch("End")
    page.get_by_text("儲存設定",exact=True).tap()
    page.wait_for_function("!paused && !!config.landKeys.hop && !!loadConfig().landKeys.hop")
    assert not errors,errors
    print("Move, attack, jump, archive, close-range tap, select, drag, cancel and cast OK")
    browser.close()
