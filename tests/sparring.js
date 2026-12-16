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
 toggleFocus();draw();check(!hunt.focus&&spatial.actors.get('self').root.visible,'third camera');
 report('camera, direction, hit, miss, zoom, view switch OK');
 exitDungeon();tourWarp('town');
 const results=[];
 for(const id of Object.keys(signatures)){
   if(['sword','book','bow'].includes(id))tourWeapon(id);else swapRelic(id);
   arenaTrial('town');check(armId()===id,'arm '+id);
   const foe=p.dungeon.boss;
   foe.x=p.x;foe.y=p.y-(rangedArm()&&id!=='valley'?73:22);
   p.hunt.passive=true;foe.max=foe.hp=1e7;p.cd=0;last=1000;
   if(heldRelic()?.cap)p.hunt.clips[id]=heldRelic().cap;
   draw();check(hunt.focus===rangedArm(),'mode '+id);
   if(hunt.focus)check(hunt.mark===foe,'sight '+id);
   check(useSignature()&&!useSignature(),'skill cooldown '+id);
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
   const start=foe.hp;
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
 report('19 arts + 12s DPS '+JSON.stringify(results));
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
   swapRelic(id);hunt.focus=true;spatial.reset();draw();
   const manual=Math.atan2(world3.body(dummy).mid-muzzle().z,104);
   spatial.drag(0,(spatial.slope()-manual)*fieldView.k/.0038);draw();
   check(!hunt.mark&&sightLine().wall<=1,'ridge '+id);
   dummy.hit=0;p.cd=0;attack();
   for(let i=0;i<26;i++)advanceHunt(.04);
   check(!dummy.hit,'through wall '+id)
 }
 report('ridge cover OK');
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
