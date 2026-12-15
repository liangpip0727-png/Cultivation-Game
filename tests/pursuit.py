"""Check that NPCs navigate and deal damage on real slopes, without changing saves."""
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
    results = js("""()=>{
      const report=[];
      for(const [zone,kind,count] of [['mountain','wolf',350],['forest','wolf',160],
                 ['mountain','sword',120],['mountain','bow',120],['mountain','book',120]]){
        tourWarp(zone);p.realm=1;
        const mountain=zone==='mountain',animal=kind==='wolf';
        let total=0,indirect=0,miss=[];
        for(let i=0;i<count;i++){
          const x=mountain?1360+i*97%1060:670+i*97%540;
          const y=mountain?130+i*59%1250:831+i*59%563;
          if(blocked(x,y,7)||blocked(x,y-90,7))continue;
          p.x=x;p.y=y;p.hp=maxhp();resetBattleFX();
          const v={...(animal?BEASTS.wolf:{human:true,npcWeapon:kind,speed:40}),
             x,y:y-90,species:animal?'wolf':null,hp:2000,max:2000,realm:0,atk:10,
             zone,origin:zone,state:'hostile',interval:1,cd:0,hit:0};
          enemies=[v];total++;
          if(!walkSegment(v,p,zone))indirect++;
          for(let j=0;j<225;j++){
            last+=40;pathBudget=2;
            if(animal)updateAnimalBattle(v,p,.04);
            else updateHumanBattle(v,p,.04);
            stepBattleFX(.04);
            if(blocked(v.x,v.y))throw Error('walked inside an obstacle');
            if(p.hp<maxhp())break
          }
          if(p.hp===maxhp())miss.push([x,y,dist(v,p)])
        }
        report.push({zone,kind,total,indirect,miss})
      }
      // The forest and the valley meet at y=720. The road crosses this seam.
      tourWarp('forest');p.x=960;p.y=760;p.realm=1;p.hp=maxhp();resetBattleFX();
      const wolf={...BEASTS.wolf,x:960,y:680,species:'wolf',hp:500,max:500,
         realm:0,atk:10,zone:'valley',origin:'valley',state:'hostile',interval:1,cd:0,hit:0};
      enemies=[wolf];
      if(!canHit(wolf)||!validVictim(wolf,p,p))throw Error('one-way seam');
      for(let j=0;j<225&&p.hp===maxhp();j++){
        if(!canEngage(wolf,zoneAt(p.x,p.y),dist(wolf,p)))throw Error('stopped pursuit');
        last+=40;pathBudget=2;updateAnimalBattle(wolf,p,.04);stepBattleFX(.04)
      }
      if(p.hp===maxhp()||wolf.zone!=='forest')throw Error('did not follow into forest');
      for(const [x,y] of [[2565,1080],[2565,1800],[-5,720]]){
        p.x=x;p.y=y;wolf.x=x<0?10:2545;wolf.y=y;
        wolf.zone=zoneAt(wolf.x,wolf.y).id;
        if(canEngage(wolf,zoneAt(x,y),dist(wolf,p))||canHit(wolf)||validVictim(wolf,p,p)
            ||walkSegment(wolf,p,WILD_NAV))throw Error('escaped wilderness')
      }
      paused=true;return report
    }""")
    for row in results:
        print(row)
        assert row['total'] >= 60 and row['indirect'] > 0 and not row['miss'], row
    assert not errors, errors
    browser.close()
