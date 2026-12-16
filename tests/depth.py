"""End-to-end 3D combat checks on mobile Chromium, no save modifications."""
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
    page.locator("#roam").tap()
    page.get_by_text("高低試射", exact=True).tap()
    page.locator("#aimHeight").tap()
    assert js("hunt.zoom && !!spatial && !skyFailed")
    page.locator("#aimHeight").tap()
    assert js("!hunt.zoom")
    # Run each scenario with a fixed simulation clock.
    js("""()=>{
      paused=true;
      window.check3=(ok,msg)=>{if(!ok)throw Error(msg)};
      window.reset3=()=>{rangePractice();paused=false;return enemies.find(e=>e.practice)};
      for(const [name,lift,high,hit] of [
        ['stand high',0,true,false],['stand low',0,false,true],
        ['jump low',1,false,false],['stride low',2,false,false],['stride high',2,true,true]]){
        const e=reset3();e.hover=high?35:0;e.cd=0;
        practiceTick(e,.01);
        if(lift===1){jumpNow();advanceJump(.6)}
        if(lift===2)airStride();
        practiceTick(e,1.3);
        const m=missiles[0],hp=p.hp;
        check3(m.vz===0&&Math.round(m.z-32)===(high?48:13),name+' pitch');
        for(let j=0;j<16;j++)stepBattleFX(.04);
        check3(m.hits.has(p)===hit&&(p.hp<hp)===hit,name+' '+p.hp);
        check3(lift!==2||p.flight.active,'hit cancelled flight')
      }
      paused=true
    }""")
    print("High and low shots, jump, airborne hit and miss OK", flush=True)
    js("""()=>{
      for(const [height,mode,fly,hit] of [[35,1,false,false],[35,0,false,true],
        [0,1,false,true],[0,1,true,false],[0,0,true,true]]){
        const e=reset3();e.hover=height;aimMode=mode;
        if(fly)airStride();
        draw();const tilt=mode===1?0:Math.atan2(world3.body(e).mid-muzzle().z,dist(p,e));
        spatial.drag(0,(spatial.slope()-tilt)*Math.max(.75,fieldView.k)/.0038);
        attack(-Math.PI/2);
        check3(arrows.length===1,'player unable to shoot');
        const m=arrows[0],z=m.z;
        advanceArrows3D(.6);
        check3((e.hit>0)===hit,'player shot '+[height,mode,fly,m.vz,e.hit]);
        if(mode===1)check3(Math.abs(m.z-z)<.0001,'flat shot changed elevation')
      }
      const e=reset3();e.y=p.y-12;e.hover=0;
      for(const flying of [false,true]){
        if(flying)airStride();
        const test=mode=>patternHits(world3.stamp({type:'circle',mode,r:40,x:e.x,y:e.y},e,p),p);
        check3(test('shock')===!flying,'shock');
        check3(test('slash')===!flying,'slash');
        check3(test('lightning'),'falling lightning');
        check3(inSlash(e,-Math.PI/2)===!flying,'sword');
        check3(chargeContact(e,p,{a:Math.PI/2,w:9},e.x,e.y-10)===!flying,'charge')
      }
      paused=true
    }""")
    print("Player aiming, melee, shock, charge and lightning OK", flush=True)
    js("""()=>{
      const e=reset3();e.hover=0;
      for(const [lift,hit] of [[0,true],[35,false]]){
        e.hover=lift;
        const q=world3.stamp({type:'line',mode:'wave',a:Math.PI/2,w:18,r:135,color:'#aaffff'},e,p);
        q.pitch=0;launchArt(e,q,100,null,p);
        const m=missiles.at(-1);
        stepBattleFX(.38);
        check3(!m.hits.has(p),'wave width extended forward');
        stepBattleFX(.15);
        check3(m.hits.has(p)===hit,'wave height');
        resetBattleFX()
      }
      e.hover=0;
      const q=prepareCast(e,p,NORMAL_ARTS.bow);
      airStride();launchArt(e,q,100,null,p);
      const hp=p.hp;
      stepBattleFX(.6);
      check3(p.hp===hp,'projectile followed the target');
      const a={x:2790,y:980,z:45},b={x:2970,y:980,z:45};
      check3(!world3.clear(a,b),'hall wall');
      a.z=b.z=200;
      check3(world3.clear(a,b),'over the hall');
      check3(!world3.clear({x:2880,y:579,z:45},{x:2880,y:510,z:20}),'ground');
      const z=world3.feet(p);
      world3.fly(0,-22);check3(world3.feet(p)===z&&p.y===557,'flight drift');
      world3.altitude(1,.2);check3(world3.feet(p)===z+15,'climb');
      const front={x:p.x,y:p.y-100,z:45},back={x:p.x,y:p.y+100,z:45};
      check3(!isFinite(world3.contact(front,back,p,1,1)),'hit underneath');
      front.z=back.z=world3.body(p).mid;
      check3(isFinite(world3.contact(front,back,p,1,1)),'tunneling');
      front.z=45;back.z=120;
      check3(isFinite(world3.contact(front,back,p,1,1)),'diagonal hit');
      back.z=210;
      check3(!isFinite(world3.contact(front,back,p,1,1)),'disjoint vertical and horizontal times');
      tourWarp('town');check3(!enemies.some(e=>e.practice),'practice leak');
      paused=true
    }""")
    js("resumeGame()")
    page.locator("#roam").tap()
    page.get_by_text("山坡對射", exact=True).tap()
    js("""()=>{
      const e=enemies.find(e=>e.practice);
      check3(e.hill&&e.hover===0&&aimMode===0,'wrong range');
      check3(world3.feet(e)-world3.feet(p)>34,'slope');
      const hp=p.hp;
      function wind(tracking){
        e.cast=null;e.cd=0;e.switchAt=null;e.tracking=tracking;
        practiceTick(e,.01);
        return e.cast
      }
      function fire(){
        practiceTick(e,1.26);
        const m=missiles.at(-1);
        for(let i=0;i<15;i++)stepBattleFX(.04);
        return m.hits.has(p)
      }
      const flat=wind(false);
      check3(flat.pitch===0&&arrowWarning(flat).startsWith('掠過頭頂'),'level warning');
      check3(!fire()&&p.hp===hp,'level arrow hit downhill');
      const down=wind(true);
      check3(down.pitch<-.30&&arrowWarning(down).startsWith('射線交會'),'downhill warning');
      check3(fire()&&p.hp<hp,'downhill arrow missed');
      const after=p.hp,locked=wind(true);
      movePlayer(-17,0);
      check3(arrowWarning(locked)==='已移出射線','side step warning');
      check3(!fire()&&p.hp===after,'late re-aim');
      p.x=3048;p.cd=0;draw();
      const tilt=Math.atan2(world3.body(e).mid-muzzle().z,dist(p,e));
      spatial.drag(0,(spatial.slope()-tilt)*Math.max(.75,fieldView.k)/.0038);
      attack(-Math.PI/2);
      check3(arrows[0].vz>0,'uphill pitch');
      advanceArrows3D(.64);check3(e.hit>0,'uphill shot missed');
      p.x=e.x=3016;e.y=546;p.y=650;
      const ridge=wind(true);
      check3(!world3.los(e,p)&&arrowWarning(ridge)==='地形遮擋','ridge warning');
      check3(!fire()&&p.hp===after,'ridge penetration');
      paused=true
    }""")
    print("Real slope, flat shot, downhill aim, sidestep, uphill return and ridge cover OK")
    assert not errors, errors
    print("Wave volume, pitch lock, terrain, walls, flight, swept collision and scene reset OK")
    browser.close()
