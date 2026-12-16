"""Combat, inventory, hunting and persistent landscape regressions."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
        args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    page = browser.new_page(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    page.goto((root / 'index.html').as_uri())
    js = page.evaluate
    page.set_default_timeout(25000)
    js("""()=>{
      start('genius','bow');draw();
      if(!spatial||skyFailed)throw Error("WebGL not running");
      window.check=(ok,msg)=>{if(!ok)throw Error(msg)};
      window.tileIDs=spatial.vista.tiles.map(t=>t.geometry.uuid);
      check(tileIDs.length===288,'terrain coverage');
      persistLife();
      const old=JSON.parse(localStorage.getItem(SAVE_KEY));
      delete old.player.hunt;delete old.checkpoint.hunt;
      localStorage.setItem(SAVE_KEY,JSON.stringify(old));
      loadLife();check(p.hunt.ore===2&&!heldRelic()&&p.bound==='bow','migration')
    }""")
    page.locator('#forgeKey').tap()
    page.locator('[data-recipe="bolts"]').tap()
    page.locator('[data-forge="craft"]').tap()
    page.locator('[data-forge="back"]').tap()
    assert js("heldRelic()?.id==='bolts' && !p.hunt.ore && p.bound==='bow' && !canCraft('bolts')")
    page.locator('#swapKey').tap()
    assert js("!heldRelic() && p.hunt.other==='bolts'")
    page.locator('#swapKey').tap()
    js("""()=>{
      persistLife();loadLife();check(heldRelic()?.id==='bolts','load');
      huntTrophyTarget('sect');check(destination().name===BOSSES.sect.name,'track');
      mainMenu();window.beforeTour=localStorage.getItem(SAVE_KEY)
    }""")
    print("Pre-hunt save migration, crafting, swapping and tracking OK",flush=True)
    page.locator("button.tour").tap()
    page.locator("#forgeKey").tap()
    page.locator('[data-recipe="thunder"]').tap()
    assert js("""()=>{
      const c=$('relicView'),data=c.getContext('2d').getImageData(40,50,208,188).data;
      return data.some((v,i)=>i%4===3&&v>0)
    }""")
    page.locator('[data-forge="track"]').tap()
    assert js("p.dungeon.id==='thunder'&&p.dungeon.room===2&&heldRelic()?.id==='thunder'")
    page.wait_for_function("hunt.focus&&hunt.mark===p.dungeon.boss")
    js("()=>{for(let i=0;i<8;i++)spatial.move(.04);draw();check(hunt.mark===p.dungeon.boss,'first-person target');p.cd=0}")
    page.locator('#attackJoy').tap()
    js("""()=>{
      const b=p.dungeon.boss;
      for(let j=0;j<25;j++)advanceHunt(.04);
      check(b.hp<b.max,'first-person shot missed');
      orderBeast();check(hunt.assist===b,'order');
      const clockBefore=last;last=0;
      let jumped=false;
      for(let j=0;j<60;j++){
        updateHunt(.04);updatePet(.04);jumped||=petActor.hover>10
      }
      check(jumped&&p.hunt.buddyCD>0,'beast leap and skill');
      check(!petActor.hover,'landing');
      b.hover=55;check(!petCanReach(petActor,b)&&!petActor.leap,'out of reach');b.hover=0;
      last=clockBefore;
      orderBeast();check(p.hunt.passive&&!hunt.assist,'recall');
      b.cast={timer:.5};bossBreak(b,100);
      check(b.broken>2&&!b.cast,'interrupt');b.broken=0;
      check(hunt.focus,'first person');
      keys.right=true;evade();keys.right=false;
      tickStep(.14);draw();
      check(!spatial.actors.get('self').grip.visible||still.matches,'evasion pose');
      tickStep(.2);draw();check(spatial.actors.get('self').grip.visible,'stance recovery');
      paused=true
    }""")
    print("First-person aim, actual touch hit, pet rush, recall and stagger OK",flush=True)
    js("""()=>{
      paused=false;
      // The raven flaps across the edge of melee reach. Test both poses,
      // then use the grounded bull for the damage matrix.
      const raven=p.dungeon.boss,time=last;
      raven.x=p.x;raven.y=p.y-24;
      swapRelic('pine');p.cd=0;last=0;
      const hp=raven.hp;attack(-Math.PI/2);
      check(raven.hp===hp&&hunt.missCD>0,'high raven');
      last=Math.PI/.006;check(world3.melee(p,raven,48,7),'low raven');
      last=time;exitDungeon();arenaTrial('town');const b=p.dungeon.boss;
      const seen=new Set();
      for(const id of relicKeys){
        resetHunt();swapRelic(id);p.cd=0;
        const r=RELICS[id];b.hp=b.max=1e8;b.x=p.x;b.y=p.y-(r.close?24:77);
        b.broken=0;b.balance=0;
        if(r.cap)p.hunt.clips[id]=r.cap;
        const before=b.hp;
        draw();if(hunt.focus)spatial.centerAim();attack(-Math.PI/2);
        const model=spatial.actors.get('self');
        check(model.key.includes(id),id+' model');seen.add(model.key);
        for(let i=0;i<35;i++){advanceHunt(.04);updateHunt(.04)}
        check(b.hp<before&&Number.isFinite(b.hp),id+' damage '+b.hp);
        if(r.cap){
          p.hunt.clips[id]=1;p.cd=0;attack(-Math.PI/2);
          check(hunt.load>0&&!p.hunt.clips[id],id+' empty');
          updateHunt(2);check(p.hunt.clips[id]===r.cap,id+' reload')
        }
        if(id==='snow')check(statusOf(b).frost>0,'frost');
        if(r.close){
          resetHunt();p.cd=0;const hp=b.hp;b.hover=60;attack(-Math.PI/2);
          check(b.hp===hp,id+' vertical miss');b.hover=0
        }
      }
      check(seen.size===16,'model count');
      exitDungeon();paused=true
    }""")
    print("16 weapon models, damage, reloads and height checks OK",flush=True)
    js("""()=>{
      for(const id of Object.keys(BOSSES)){
        arenaTrial(id);const d=p.dungeon,h=p.hunt;
        check(d.id===id,id+' entry');d.boss.hp=0;
        finishRoom();finishRoom();
        check(d.won&&h.cores[id]===1,id+' trophy');
        h.made[id]=0;h.held='base';
        check(forgeRelic(id)&&h.cores[id]===0&&heldRelic().id===id,id+' recipe');
        check(!forgeRelic(id),id+' double spend');
        exitDungeon()
      }
      tourWarp('forest');p.x=960;p.y=1080;p.realm=3;p.hunt.passive=true;
      const foe={...BEASTS.wolf,x:960,y:1050,species:'wolf',hp:100,max:100,realm:1,atk:1,
        zone:'forest',origin:'forest',state:'hostile',interval:1,cd:50,hit:0};
      enemies=[foe];const cost=p.hunt.bone;const count=p.pets.length;
      traceBeast();check(hunt.capture===foe,'mark');
      strike(foe,1e7);collectKills();check(foe.hp===1,'nonlethal');
      traceBeast();for(let i=0;i<12;i++)updateHunt(.04);
      check(!enemies.includes(foe)&&p.pets.length===count+1&&p.hunt.bone===cost-1,'capture');
      const ore=p.hunt.ore;enemies=[{...foe,hp:0}];collectKills();
      check(p.hunt.bone===cost&&p.hunt.ore===ore+1,'wild drops');
      tourWarp('heaven');draw();tourWarp('abyss');draw();
      check(spatial.vista.tiles.every((t,i)=>t.geometry.uuid===tileIDs[i]),'rebuilt terrain');
      mainMenu();check(beforeTour===localStorage.getItem(SAVE_KEY),'tour wrote to save')
    }""")
    print("13 boss drops and recipes, capture, fixed world geometry, save isolation OK",flush=True)
    js("""()=>{
      tourStart();rangePractice(true);
      const e=enemies.find(v=>v.practice);
      p.x=e.x=3016;e.y=546;p.y=650;
      check(!world3.los(p,e)&&canHit(e),'ridge fixture');
      aimMode=0;hunt.mark=null;
      for(const id of ['bolts','snow','forbidden']){
        swapRelic(id);p.cd=0;e.hit=0;draw();
        const pitch=Math.atan2(world3.body(e).mid-muzzle().z,104);
        spatial.drag(0,(spatial.slope()-pitch)*fieldView.k/.0038);draw();
        check(sightLine().wall<=1,'ridge shot fixture');attack(-Math.PI/2);
        check(hunt.shots.length===1,'no shot '+id);
        for(let j=0;j<30;j++)advanceHunt(.04);
        check(!e.hit,'pierced ridge '+id)
      }
      check(hunt.focus,'first person');
      tourWarp('town');arenaTrial('town');swapRelic('bolts');draw();orderBeast();
      const d=p.dungeon,b=d.boss;
      let broken=false,loaded=false;
      for(let i=0;i<800&&!d.won&&p.hp>0;i++){
        spatial.centerAim();if(p.cd<=0)attack(targetAngle(b));
        if(b.cast?.timer<.17&&p.stepCD<=0)evade();
        if(p.hp<maxhp()*.36&&p.healCd<=0)useHeal();
        tickDungeon(.04);last+=40;
        broken||=b.broken>0;loaded||=hunt.load>0
      }
      check(d.won&&b.phaseTwo&&broken&&loaded&&p.hp>0,'complete fight');
      check(p.hunt.cores.town===1&&forgeRelic('town')&&p.hunt.made.town===2,'refine');
      mainMenu();check(beforeTour===localStorage.getItem(SAVE_KEY),'fight leaked')
    }""")
    print("Ridge cover, two-phase boss battle, trophy and refinement OK",flush=True)
    assert not errors,errors[:4]
    browser.close()
