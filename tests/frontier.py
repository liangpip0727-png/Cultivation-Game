"""Exercise the 3D frontier and legacy save conversion in a browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root = Path(__file__).resolve().parents[1]
errors = []

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
                           args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text[:200]) if msg.type=='error' else None)
    js = page.evaluate
    url = (root/'index.html').as_uri()
    old = os.environ.get('OLD_3D')
    if old:
        page.goto(Path(old).resolve().as_uri())
        saves = [js("""r=>{start(r);persistLife();return localStorage.getItem(SAVE_KEY)}""",r)
                 for r in ['genius','common','demon']]
    page.goto(url)
    if old:
        for data in saves:
            assert js("""s=>{
              localStorage.setItem(SAVE_KEY,s);loadLife();paused=true;
              const birth=births[p.route];
              if(dist(p,birth)>1||dist(checkpoint,birth)>1||dist(storyNPC(),birth)>52)return false;
              if(!p.fog[Math.floor(p.y/80)*FOG_W+Math.floor(p.x/80)])return false;
              persistLife();loadLife();paused=true;
              return dist(p,birth)<1 && dist(p.world.territories[0],births.genius)<1
            }""",data)
        print("Saved characters, checkpoints, quest contacts and territory positions migrated")
    assert js("""()=>{
      for(let x=40;x<WORLD_W;x+=80)for(let y=40;y<WORLD_H;y+=80){
        if(zones.filter(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h).length!==1)throw Error('Region at '+x+','+y)
      }
      for(const s of zones){
        const a=stoneAt(s.id),b=bossPortals().find(b=>b.id===s.id);
        if(zoneAt(a.x,a.y)!==s||zoneAt(b.x,b.y)!==s||blocked(b.x,b.y,8))throw Error('Landmarks for '+s.name)
      }
      for(const [r,x,y] of [['genius',2880,1080],['common',2880,1800],['demon',960,1080]]){
        start(r);draw();
        if(p.x!==x||p.y!==y||blocked(x,y)||dist(storyNPC(),p)>52)throw Error('Start '+r);
        if(!$('stride').hidden)throw Error('Stride unlocked early')
      }
      mainMenu();return true
    }""")
    page.locator("button.tour").click()
    page.locator('#roam').click()
    page.get_by_text("黑霧邊陲",exact=True).click()
    assert js("p.y===86")
    assert js("""()=>{
      p.x=2852;movePlayer(0,-40);
      if(p.y<73)throw Error('Walk through stone');
      p.y=86;const takeoff=world3.ground(p.x,p.y);jumpNow();
      for(let i=0;i<72;i++){advanceJump(1/60);movePlayer(0,-68/60)}
      // At 1.2 s, we are back at takeoff elevation. The ground here is lower.
      const drop=takeoff-world3.ground(p.x,p.y);
      if(drop<=0||Math.abs(jumpHeight()-drop)>.001)throw Error('Downhill jump '+jumpHeight());
      for(let j=0;j<5;j++)advanceJump(1/60);
      if(p.y>=44||jumpHeight()>.001||blocked(p.x,p.y))throw Error('Jump ended '+p.y);
      p.x=2880;p.y=86;p.flight.learned=false;hud();return true
    }""")
    page.locator('#stride').click()
    assert js("p.flight.active && p.flight.walk && !p.flight.learned")
    page.locator('#flightQuick').click()
    assert js("!p.flight.active")
    print("Births, portals, jump and air walking OK",flush=True)
    assert js("""()=>{
      for(const [x,y,dx,dy] of [[10,1080,-40,0],[WORLD_W-10,1080,40,0],[2880,10,0,-40],[2880,WORLD_H-10,0,40]]){
        for(const mode of ['walk','sword','stride','jump']){
          resetAir();p.x=x;p.y=y;p.hp=maxhp();p.flight.active=false;
          if(mode==='jump')jumpNow();
          if(mode==='stride')airStride();
          if(mode==='sword'){p.flight.learned=true;toggleFlight()}
          movePlayer(dx,dy);
          if(zoneAt(p.x,p.y)!==BEYOND||p.x!==x+dx||p.y!==y+dy)throw Error('Blocked at '+x+' '+y);
          for(let i=0;i<20;i++)blackMist(.05);
          if(Math.abs(p.hp/maxhp()-.75)>.0001)throw Error('Hazard rate '+p.hp);
          tickJourney();revealFog();if(mode==='walk')draw();
          movePlayer(-dx,-dy);
          blackMist(.5);
          if(Math.abs(p.hp/maxhp()-.75)>.0001)throw Error('Damage after returning');
        }
      }
      tourEdge();p.y=-16;showWorldMap();
      return $('panel').textContent.includes('身在域外之地')&&$('panel').querySelector('svg').textContent.includes('域外之地')
    }""")
    assert js("""()=>{resumeGame();p.hp=maxhp();for(let j=0;j<16;j++)blackMist(.25);
      return p.hp===0&&paused&&$('panel').textContent.includes('身死道消')}""")
    assert js("!!spatial&&!skyFailed")
    b.close()
    assert not errors,errors[:3]
    print('Four edges × four movement modes, return, map and death OK')
