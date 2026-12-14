"""Browser checks for the mirror, legacy saves, duels, shadow step and reunion."""
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(5500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def js(code):
        assert not errors, errors
        return page.evaluate(code)
    def tap(selector):
        page.locator(selector).first.tap()
        assert not errors, errors
    def action(name):
        tap('button[data-action="'+name+'"]')

    path = Path(tmp)/'index.html'
    shutil.copytree(root/'assets',path.parent/'assets')
    path.write_bytes(subprocess.check_output(['git','show','a4b7026:index.html'],cwd=root))
    page.goto(path.as_uri())
    js("""start('common');p.rivals.people[0].relation='弟子';die();settle();
          selectFate(0);start('genius','book');p.money=246;mainMenu()""")
    shutil.copyfile(root/'index.html',path)
    page.reload()
    tap('.begin')
    assert js("p.money===246&&lineage.count===1&&previousPupil().id==='lin'&&p.weapon==='book'")
    tap('#moreQuick')
    action("trackJourney('pupil')")
    assert js("destination().name==='林玄策'")
    js('mainMenu()')
    page.reload()
    tap('.begin')
    assert js("destination().name==='林玄策'&&p.journey.target.kind==='pupil'")
    js('p.x=previousPupil().x;p.y=previousPupil().y;interact()')
    action('resolveReunion(1)')
    assert js("resolveReunion(2);p.reunion===1&&p.xp===20&&p.herb===3&&previousPupil().bond===50")
    print('V0.12 lineage, live tracking, one-time reunion')

    tap('#mirrorQuick')
    action('beginMirror()')
    before = js('[p.hp,p.ageDays,p.money,p.hunger]')
    for i in range(6):
        page.wait_for_function("reflection.phase==='open'")
        if i % 2:
            page.keyboard.press(str(js('reflection.form+1')))
        else:
            tap('#signs .ready')
        assert js('reflection.hits.at(-1)===true')
    page.wait_for_function("reflection.type==='won'")
    assert js('[p.hp,p.ageDays,p.money,p.hunger]')==before
    action('claimSeal(0)')
    assert js("claimSeal(1);p.seal===0&&p.hp===138&&maxhp()===138&&!paused&&!reflection")
    page.reload()
    tap('.begin')
    assert js("p.seal===0&&p.reunion===1&&p.hp===138")
    print('Six real-time parries, touch and keyboard, pause, seal and saved rewards')

    # Advance only the mirror clock in edge cases, without shortening the live timings.
    js('mirrorMenu();beginMirror()')
    assert js("""()=>{
      for(let i=0;i<6;i++){
        const d=reflection;
        if(i%3===0){answerMirror(d.form);answerMirror(d.form)}
        if(i%3===1){stepMirror(d,2);answerMirror((d.form+1)%3)}
        if(i%3===2){stepMirror(d,2);stepMirror(d,1)}
        if(d.hits.length!==i+1||d.hits[i])return false;
        stepMirror(d,1)
      }
      return reflection.type==='lost'&&p.hp===138&&!reflection.canClaim
    }""")
    action('beginMirror()')
    for w,h in [(320,568),(360,740),(412,915),(844,390),(768,1024),(1366,768),(667,375),(568,320)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(90)
        assert js("""()=>{
          const els=document.querySelectorAll('#duel button,#moon');
          return els.length===5&&Array.from(els).every(el=>{
            const b=el.getBoundingClientRect();
            return b.left>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&b.top>=0&&
              el.contains(document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5))
          })
        }"""),(w,h)
    js("""for(let i=0;i<6;i++){
      const d=reflection;if(d.phase==='wait')stepMirror(d,2);
      if(d.phase==='open')answerMirror(d.form);stepMirror(d,1);
      if(reflection.type==='won')break
    }""")
    assert js("reflection.type==='won'&&!reflection.canClaim")
    action('resumeGame()')
    page.set_viewport_size({'width':390,'height':844})
    print('Wrong sign, early, timeout, duplicate input, retry, no farming, 8 extra sizes')

    js("start('common');sceneCue=null")
    tap('#evade')
    assert js("p.stepCD>0")
    assert js("""()=>{
      clearStep();p.stepCD=0;evade();
      const e={realm:0,x:p.x+1,y:p.y,hp:100};
      battleHit(e,p,20,{status:'stun'},p);
      if(p.hp!==100||statusOf(p).stun>0||shadowStep.riposte<=0)return false;
      strike(e,10);if(e.hp!==85||shadowStep.riposte!==0)return false;
      hurt(3,0,true);if(p.hp!==97)return false;
      tickStep(.4);evade();hurt(10,0);
      return p.hp===87&&shadowStep.time===0
    }""")
    assert js("""()=>{
      p.stepCD=0;keys.right=true;const ox=p.x;evade();tickStep(.18);keys={};
      if(p.x<=ox+30||blocked(p.x,p.y))return false;
      const portal=bossPortals().find(a=>a.id==='town');
      p.x=portal.x;p.y=portal.y;enemies=[];
      if(!enterDungeon('town'))return false;
      clearStep();p.stepCD=0;p.x=295;keys.right=true;evade();tickStep(.2);keys={};
      return p.x===300
    }""")
    print('Perfect counter, status immunity, damage over time, cooldown, world and arena movement')

    js("start('common');p.seal=2;cultivate();p.actionCd=0;cultivate()")
    assert js("p.xp===6")
    assert js("""()=>{
      p.xp=250;p.trial={done:3,total:3,hit:0};completeTribulation();
      if(p.xp!==60||p.realm!==1)return false;
      p.realm=8;p.xp=need();p.trial={done:9,total:9,hit:0};completeTribulation();
      return p.realm===9&&reflection.type==='emperor'
    }""")
    action('settle()')
    assert js("lineage.records[0].seal===2&&lineage.records[0].weapon==='sword'&&!reflection")
    js("localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,ended:true,lineage:{records:[null,{}],choices:['bad'],level:[999]}}))")
    page.reload()
    action('wheel()')
    assert js("lineage.records.length===0&&lineage.choices.length===0&&lineage.level.join(',')==='5,0,0'")
    assert not errors,errors
    print('Fractional training, carry cap, emperor, settlement, damaged lineage')
    for route in ['common','demon','genius']:
        output = page.evaluate("""route=>{
         start(route);paused=true;let logs=[],max=0,tests=0;
         for(let z of zones){
           const pt=births[route];p.x=pt.x;p.y=pt.y;
           p.journey.target={kind:'stone',id:z.id};
           const d=destination();let n=0;
           while(dist(p,d)>d.radius&&n++<2400){
             const t=performance.now(),dst=guidedPath(d)[0];max=Math.max(max,performance.now()-t);
             const len=dist(p,dst),a=Math.min(1,5/Math.max(len,.001));
             moveEntity(p,(dst.x-p.x)*a,(dst.y-p.y)*a);
             last+=73
           }
           if(n>=2400)logs.push([z.id,p.x,p.y,d.x,d.y,compassCache.points[0]]);
           tests++
         }return {tests,max,logs}
        }""",route)
        assert output["tests"]==13 and not output["logs"], (route,output)
    print('39 routes from the three starting points to the 13 steles')
    browser.close()
