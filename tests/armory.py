"""Exercise the armory on a clean browser and a previous-version save."""
from pathlib import Path
from tempfile import TemporaryDirectory
from os import getenv
from playwright.sync_api import sync_playwright
import subprocess
import shutil

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(executable_path=getenv('CHROMIUM'))
    tab = browser.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
    tab.set_default_timeout(4000)
    errors=[]
    tab.on('pageerror',lambda exc:errors.append(str(exc)))
    def js(code):
        assert not errors,errors
        return tab.evaluate(code)
    def tap(selector):
        tab.locator(selector).first.tap()
        assert not errors,errors
    def action(k):
        tap('[data-fit="'+k+'"]')
    def item(k):
        tap('#packGrid [data-item="'+k+'"]')
    def slot(k):
        tap('.fit-area [data-slot="'+k+'"]')
    def close():
        tap('.exit-top')
        assert js('!paused&&!dressing&&!closetFrame')

    path = Path(tmp)/'index.html'
    shutil.copytree(root/'assets',path.parent/'assets')
    path.write_bytes(subprocess.check_output(['git','show','478db2e:index.html'],cwd=root))
    tab.goto(path.as_uri())
    js("""start('common');p.realm=6;p.weaponLevels.bow=2;p.weaponLevels.book=3;
       p.gear={sect:3,town:4,thunder:5,snow:3,forbidden:5};p.gearLevels.town=2;
       p.equipped={attack:'sect',armor:'town',charm:'thunder'};
       p.hp=maxhp();p.money=3000;p.refineOre=20;save();mainMenu()""")
    shutil.copyfile(root/'index.html',path)
    tab.reload()
    tap('.begin')
    tap('#gearMenu')
    assert js("owned('town')===4&&p.gearLevels.town===2&&p.equipped.armor==='town'&&p.gear.coat===1")
    before = js('JSON.stringify(p)')
    item('forbidden')
    assert js("dressing.trial&&dressing.outfit.attack==='forbidden'&&document.querySelector('[data-fit=equip]').disabled")
    action('atlas')
    assert js("document.querySelectorAll('#packGrid .pack-tile').length===16")
    item('heaven')
    for name in ['turn','attack','skill']:
        action(name)
        tab.wait_for_timeout(380)
    assert js('JSON.stringify(p)')==before
    assert js("""()=>{
        let frames=new Set();
        for(const id of Object.keys(GEAR)){
          const slot=GEAR[id].slot;
          frames.add(paintFigure('common','down',0,true,{[slot]:id}).toDataURL())
        }
        return frames.size
    }""")==16
    print('V0.13 save, 16 distinct wearables, previews leave stats and inventory untouched')
    action('bag')
    item('bow')
    action('level')
    assert js("dressing.lv===3&&p.weaponLevels.bow===2&&!wearing('bow')")
    item('bow')
    action('equip')
    assert js("p.weapon==='bow'&&p.weaponLevels.bow===2")
    item('snow')
    action('equip')
    assert js("wearing('snow')&&owned('town')===4")
    slot('charm')
    action('remove')
    assert js("!p.equipped.charm&&p.hp<=maxhp()")
    close()
    tab.reload()
    tap('.begin')
    assert js("p.equipped.armor==='snow'&&!p.equipped.charm&&p.weapon==='bow'")
    print('Equip, swap, remove, reload, weapon level preview')
    js("start('common')")
    tap('#gearMenu')
    cdp=tab.context.new_cdp_session(tab)
    def drag(a,b):
        def center(selector):
            r=tab.locator(selector).first.bounding_box()
            return (r['x']+r['width']/2,r['y']+r['height']/2)
        x,y=center(a)
        X,Y=center(b)
        for i in range(9):
            cdp.send('Input.dispatchTouchEvent',dict(type='touchStart' if i==0 else 'touchMove',
                     touchPoints=[dict(id=1,x=x+(X-x)*i/8,y=y+(Y-y)*i/8)]))
        cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        tab.wait_for_timeout(80)
    drag('[data-item=coat]','[data-slot=charm]')
    assert js("!p.equipped.armor")
    drag('[data-item=coat]','[data-slot=armor]')
    assert js("wearing('coat')")
    drag('[data-slot=armor]','#packGrid')
    assert js("!p.equipped.armor")
    item('spark')
    action('equip')
    assert js("wearing('spark')&&gearBonus('damage')===1&&maxhp()===100")
    print('Touch drag, wrong slot rejection, bag return, cosmetic stats')
    action('atlas')
    for w,h in [(320,568),(360,740),(390,844),(412,915),(844,390),(768,1024),(1366,768),(667,375),(568,320)]:
        tab.set_viewport_size(dict(width=w,height=h))
        tab.wait_for_timeout(130)
        problems=js("""()=>{
          const out=[],box=$('panel');
          if(box.scrollWidth>box.clientWidth+2)out.push('overflow');
          for(const a of document.querySelectorAll('#closet button, #modelView')){
            const r=a.getBoundingClientRect();
            if(r.x<0||r.right>innerWidth||r.width<28||r.height<27)out.push(a.outerHTML.slice(0,35));
          }
          return out
        }""")
        assert not problems,(w,h,problems)
    tab.set_viewport_size(dict(width=390,height=844))
    close()
    print('Nine inventory viewports')
    js("start('genius','book');gearMenu()")
    item('sword')
    assert js("document.querySelector('[data-fit=equip]').disabled&&!switchArm('sword')&&p.weapon==='book'")
    js("""start('common');p.realm=8;p.gear.town=3;p.money=3000;p.refineOre=18;
          const b=buildings.find(b=>b.type==='weapon'&&zoneAt(b.x,b.y).id==='town');
          p.x=b.x+b.w/2;p.y=b.y+b.h+11;gearMenu()""")
    js("weaponShop()")
    tap(".smith-stock:nth-of-type(2) .golden")
    assert js("p.weapon==='bow'&&p.weaponLevels.bow===1&&p.money===2940")
    tap(".smith-stock:nth-of-type(2) button")
    assert js("dressing.id==='bow'")
    tap(".back-shop")
    tap("button[data-action='gearMenu()']")
    item('town')
    action('refine')
    assert js("p.gearLevels.town===1&&p.refineOre===17&&p.money<3000")
    close()
    assert js("""()=>{
      enemies=[];const portal=bossPortals().find(z=>z.id==='town');
      p.x=portal.x;p.y=portal.y;
      if(!enterDungeon('town'))return false;
      gearMenu();pickFit('town');
      return document.querySelector('[data-fit=equip]').disabled&&!equipGear('town')&&!switchArm('sword')
    }""")
    close()
    js('exitDungeon()')
    print('Bound weapon, blacksmith, dungeon restrictions')
    result=js("""()=>{
      start('demon');enemies=[];sceneCue=null;p.realm=8;p.artifact='emperor';
      p.weaponLevels={sword:3,bow:3,book:3};p.gear.forest=4;p.equipped.attack='forest';
      let total=0;
      for(const w of Object.keys(armsNames)){
        switchArm(w);p.cd=0;attack(.35);
        if(!castStyle||castStyle.style.weapon!==w||castStyle.style.color!==crestHue.forest)throw Error('No attack '+w);
        for(const dt of [.05,.08,.12]){updateEffects(dt);draw()}
        for(let i=0;i<WEAPON_SKILLS[w].length;i++){
          resetBattleFX();p.spirit=maxSpirit();p.learnedArts[w+i]=true;
          if(!castWeaponSkill(i,.3)||!castStyle.skill)throw Error('No cast '+w+i);
          for(let j=0;j<12;j++){updateEffects(.045);stepBattleFX(.045);draw()}
          total++
        }
      }
      return total
    }""")
    assert result==24,result
    assert not errors,errors
    print('Three live attacks and 24 skill casts with animation frames')
    browser.close()
