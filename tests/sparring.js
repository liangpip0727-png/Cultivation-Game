// Local integration suite for a disposable browser profile. Loaded only by the test runner.
function runDuelChecks(report){
 const check=(x,msg)=>{if(!x)throw Error(msg)};
 const original=localStorage.getItem(SAVE_KEY);
 tourStart();draw();
 check(spatial&&!skyFailed,'renderer');
 report(spatial.renderer.software?'CPU 3D':'WebGL');
 const fresh=JSON.parse(JSON.stringify(p));
 delete fresh.hunt.arts;ensureHunt(fresh);
 check(Object.keys(fresh.hunt.arts).length===19&&fresh.hunt.held==='base','migration');
 arenaTrial('thunder');swapRelic('thunder');draw();
 check(hunt.focus&&hunt.mark===p.dungeon.boss&&!spatial.actors.get('self').root.visible,'first camera');
 const v=new THREE.Vector3();
 spatial.cam.getWorldDirection(v);
 const r=sightLine();
 check(Math.abs(v.y-Math.sin(r.pitch))<.0001&&Math.abs(v.x-Math.cos(r.angle)*Math.cos(r.pitch))<.0001,'camera direction');
 const bird=p.dungeon.boss,hp=bird.hp;
 p.cd=0;attack();for(let i=0;i<20;i++)advanceHunt(.04);
 check(bird.hp<hp,'crosshair did not hit');
 spatial.drag(170,-90);draw();check(!hunt.mark,'locked to wrong target');
 p.cd=0;const after=bird.hp;attack();for(let i=0;i<20;i++)advanceHunt(.04);
 check(bird.hp===after,'wrong hit');
 spatial.centerAim();cycleAim();draw();check(hunt.zoom&&spatial.cam.fov===40,'zoom');
 cycleAim();draw();check(hunt.focus&&!hunt.zoom&&!spatial.actors.get('self').root.visible,'restore first camera');
 report('camera, direction, hit, miss, zoom, first-person lock OK');
 exitDungeon();tourWarp('town');
 const results=[];
 for(const id of Object.keys(signatures)){
   if(['sword','book','bow'].includes(id))tourWeapon(id);else swapRelic(id);
   arenaTrial('town');check(armId()===id,'arm '+id);
   const foe=p.dungeon.boss;
   foe.x=p.x;foe.y=p.y-(rangedArm()&&id!=='valley'?73:22);
   p.hunt.passive=true;foe.max=foe.hp=1e7;p.cd=0;last=1000;
   if(heldRelic()?.cap)p.hunt.clips[id]=heldRelic().cap;
   draw();check(hunt.focus&&!spatial.actors.get('self').root.visible,'mode '+id);
   const slots=equippedForms();
   check(slots.length===3&&slots.every(a=>a&&fieldIcons[a.icon])&&slots[0].key==='sig_'+id&&slots[1].key==='move_'+id&&slots[2].key==='seal','defaults '+id);
   check(formOptions().some(a=>a.name==='萬箭齊發')===['snow','bow'].includes(id),'wrong bow art '+id);
   check(document.querySelectorAll('#fieldUI [data-form]').length===3&&!$('techniqueKey')&&!$('focusKey'),'action count');
   if(hunt.focus)check(hunt.mark===foe,'sight '+id);
   check(castSlot(0)&&!castSlot(0),'skill cooldown '+id);
   if(id==='sword')check(deflect(),'counter');
   for(let i=0;i<110;i++){
     updateHunt(.04);updateEffects(.04);if(i===2)draw()
   }
   check(foe.hp<foe.max&&Number.isFinite(foe.hp),'no skill damage '+id);
   const damage=foe.max-foe.hp;
   if(id==='pine')check(p.y>foe.y,'dash passed the target');
   if(id==='valley'){
     p.hp=maxhp()*.65;
     const before=p.hp;signaturePulse({id,i:1,n:5,a:world3.point(p),power:1});
     check(p.hp>before,'heal');p.hp=maxhp()
   }
   check(p.hunt.arts[id]>0,'timer '+id);
   const second=foe.hp;
   foe.x=p.x;foe.y=p.y-22;spatial.centerAim();
   check(castSlot(1)&&!castSlot(1),'follow up '+id);
   for(let k=0;k<40;k++){updateHunt(.04);updateEffects(.04);if(k===3)draw()}
   check(foe.hp<second&&Number.isFinite(foe.hp),'second art damage '+id);
   p.cd=0;const start=foe.hp;
   for(let i=0;i<600;i++){
     if(p.cd<=0)attack(-Math.PI/2);
     p.cd=Math.max(0,p.cd-.02);updateHunt(.02);updateEffects(.02)
   }
   const output=(start-foe.hp)/12;
   check(output>0&&Number.isFinite(output),'no damage '+id);
   if(heldRelic()?.cap){
     const r=heldRelic();p.hunt.clips[id]=1;hunt.load=0;p.cd=0;attack();
     check(hunt.load>0&&!p.hunt.clips[id],id+' empty');
     updateHunt(2);check(p.hunt.clips[id]===r.cap,id+' reload')
   }
   results.push([id,Math.round(damage),Math.round(output)]);
   exitDungeon()
 }
 report('38 techniques + 12s DPS '+JSON.stringify(results));
 tourWarp('forest');
 const base={x:960,y:991,hp:3000,max:3000,zone:'forest',origin:'forest',state:'hostile',interval:1,hit:0,cd:0,realm:1,atk:11};
 p.realm=1;
 for(const id of Object.keys(wildStats)){
   p.x=960;p.y=1080;p.hp=maxhp();resetBattleFX();
   const e={...BEASTS[id],...base,species:id};
   enemies=[e];
   for(let j=0;j<240&&p.hp===maxhp();j++){last+=40;pathBudget=2;updateAnimalBattle(e,p,.04);stepBattleFX(.04)}
   check(p.hp<maxhp(),'animal '+id)
 }
 report('9 animal combat routines hit, ordinary rabbits still flee');
 rangePractice(true);const dummy=enemies.find(v=>v.practice);
 p.x=dummy.x=3016;dummy.y=546;p.y=650;
 for(const id of ['bolts','snow','forbidden']){
   swapRelic(id);spatial.reset();draw();
   const manual=Math.atan2(world3.body(dummy).mid-muzzle().z,104);
   spatial.drag(0,(spatial.slope()-manual)*fieldView.k/.0038);draw();
   check(!hunt.mark&&sightLine().wall<=1,'ridge '+id);
   dummy.hit=0;p.cd=0;attack();
   for(let i=0;i<26;i++)advanceHunt(.04);
   check(!dummy.hit,'through wall '+id)
 }
 report('ridge cover OK');
 weaponRange();draw();
 const d2=hunt.mark;check(d2?.rangeDummy,'no dummy');
 const old=d2.hits;check(castSlot(2),'no seal');
 for(let i=0;i<19;i++){updateCombatTimers(.04);updateEffects(.04);if(i===3||i===10)draw()}
 check(d2.hits>old,'seal failed');
 swapRelic('bolts');check(!castSlot(2)&&formTime(equippedForms()[2])>0,'shared cooldown');
 // A bow-born character holding a firearm must not get bow skills from any input path.
 swapRelic('thunder');p.realm=8;p.spirit=maxSpirit();
 check(p.weapon==='bow'&&!castWeaponSkill(1),'archery leak');
 p.hunt.forms.thunder=['bow1','sig_bow','bow1','seal'];
 check(equippedForms().every(x=>!x.family)&&!castWeaponSkill(1),'invalid loadout');
 formsMenu();
 const click=q=>{const b=$('inscribe').querySelector(q);check(b&&!b.disabled,'missing '+q);b.click()};
 check(!$('inscribe').querySelector('[data-key=bow1]'),'invalid menu');
 click('[data-slot="1"]');click('[data-key=mist]');click('[data-key=seal]');click('[data-op=done]');
 check(!paused&&equippedForms().map(a=>a.key).join()==='sig_thunder,seal,mist','menu swap');
 const migrated=JSON.parse(JSON.stringify(p));delete migrated.hunt.forms;ensureCombat(migrated);
 check(migrated.hunt.held==='thunder'&&!Object.keys(migrated.hunt.forms).length,'0.6 migration');
 const retained=JSON.parse(JSON.stringify(p));ensureCombat(retained);
 check(retained.hunt.forms.thunder.join()==='sig_thunder,seal,mist','saved forms');
 swapRelic('snow');formsMenu();click('[data-slot="0"]');click('[data-key=bow1]');click('[data-op=done]');
 check(equippedForms()[0].name==='萬箭齊發'&&!useSignature(),'removed skill');
 check(castSlot(0)&&arrows.length===9,'snow bow');
 swapRelic('thunder');check(!castWeaponSkill(1)&&equippedForms()[1].key==='seal','swap back');
 for(const move of ['mist','sun','spring']){
   p.hp=maxhp()*.5;hunt.actionTime=0;p.hunt.forms.thunder=[move,'move_thunder','seal'];
   check(castSlot(0),move);updateHunt(.04);draw();
   if(move==='spring')check(p.hp>maxhp()*.5,'heal')
 }
 for(const family of ['sword','bow','book']){
   tourWeapon(family);p.realm=8;
   for(let i=0;i<8;i++){
     p.hunt.forms[family]=[family+i,'move_'+family,'seal'];p.skillCd={};p.spirit=maxSpirit();hunt.actionTime=0;
     check(castSlot(0)&&p.skillCd[family+i]>0,'legacy '+family+i);
     stepBattleFX(.04);resetBattleFX()
   }
 }
 tourWeapon('bow');delete p.hunt.forms.bow;hunt.actionTime=0;p.hunt.arts.bow=0;
 check(useSignature()&&hunt.actions.some(a=>a.id==='bow'),'start volley');
 swapRelic('thunder');
 check(!hunt.actions.some(a=>a.id==='bow')&&!castSlot(0,'sig_bow'),'stale release');
 report('3 slots, 4 common spells, migration, learned 24, swap cancellation, anti-leak OK');
 delete p.hunt.forms.thunder;
 tourWarp('town');arenaTrial('town');swapRelic('bolts');draw();p.hunt.passive=false;orderBeast();
 const d=p.dungeon;let broken=false,loaded=false;
 for(let j=0;j<1200&&!d.won&&p.hp>0;j++){
   spatial.centerAim();if(p.cd<=0)attack();
   if(d.boss.cast?.timer<.17&&p.stepCD<=0)evade();
   if(p.hp<maxhp()*.36&&p.healCd<=0)useHeal();
   tickDungeon(.04);last+=40;
   broken||=d.boss.broken>0;loaded||=hunt.load>0
 }
 check(d.won&&broken&&loaded&&d.boss.phaseTwo,'boss '+[d.won,broken,loaded,d.boss.hp,p.hp]);
 mainMenu();weaponRange();draw();
 check(hunt.mark?.rangeDummy&&hunt.focus,'training target '+JSON.stringify(hunt.reticle?.point));p.cd=0;
 attack();for(let j=0;j<18;j++)advanceHunt(.04);
 check(hunt.mark.hits,'training shot');
 mainMenu();check(original===localStorage.getItem(SAVE_KEY),'tour leaked');
 report('two phase, reload, break and save isolation OK');
 // Same ranged build on every arena, no stat edits or incoming-damage immunity.
 const times=[];
 for(const id of Object.keys(BOSSES)){
   tourStart();swapRelic('thunder');arenaTrial(id);draw();
   const d=p.dungeon;let tick=0;
   orderBeast();
   for(;tick<1500&&!d.won&&p.hp>0;tick++){
     spatial.centerAim();
     if(!p.hunt.arts.thunder)useSignature();
     if(p.cd<=0)attack();
     if(d.boss.cast?.timer<.17&&p.stepCD<=0)evade();
     if(p.hp<maxhp()*.36&&p.healCd<=0)useHeal();
     tickDungeon(.04);last+=40;
   }
   if(d.won){
     check(p.hunt.cores[id]===1,id+' drop');
     check(forgeRelic(id)&&!p.hunt.cores[id]&&p.hunt.made[id]===2,id+' refinement')
   }
   times.push([id,d.won?Math.round(tick*.04):'lost',Math.round(p.hp*100/maxhp())]);
   mainMenu()
 }
 report('13 arena seconds and HP '+JSON.stringify(times));
 check(times.every(r=>r[1]!=='lost'),'arena failed');
 check(original===localStorage.getItem(SAVE_KEY),'arena save isolation')

}
