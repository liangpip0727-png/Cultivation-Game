// Weapon techniques and crafted armaments are independent. The original path
// continues to own arts, proficiency and the character's bound cultivation weapon.
const RELICS={
 pine:['青竹長槍','長兵','刺擊','直線連刺，第三擊向前突進。','#84efd4',.36,48,1.01,0,0,2,0],
 bolts:['機簧連弩','連弩','速射','連射十二枚弩矢，射空後自動填裝。','#ffd894',.13,152,.645,12,1.3,2,0],
 wind:['雲紋羽扇','靈扇','風刃','三枚風刃呈扇形展開，近身可以全部命中。','#90daff',.55,146,1.39,0,0,2,0],
 sect:['斷雲重劍','重劍','劍罡','揮砍同時釋放一道可貫穿敵群的劍罡。','#73fff5',.62,41,1.24,0,0,2,1,'劍靈殘鋒'],
 town:['撼岳銅錘','戰錘','崩山','原地震地，重創附近敵人的架勢。三擊後大震。','#ffb364',.91,46,2.64,0,0,2,1,'石牛角'],
 valley:['長生靈杖','靈杖','回春','靈種擊中敵人時，回復 1.2% 最大氣血。','#a3ff8b',.5,158,1.3,0,0,3,1,'千年鹿角'],
 forest:['流火獵銃','靈銃','霰火','噴出五道狐火，貼身集火威力最高。','#ff845c',.63,108,.74,5,1.48,3,1,'赤焰尾'],
 mountain:['裂山巨斧','重斧','旋斬','橫掃身側，第三擊旋身斬擊一整圈並破勢。','#ffd278',.68,43,2.01,0,0,4,1,'裂山熊爪'],
 ruins:['雙星月刃','雙刃','連舞','左右交替快攻，第三擊同時向前斬出兩道月光。','#ffb69a',.225,32,.55,0,0,4,1,'戰魂銅片'],
 abyss:['蝕骨蛇矛','長兵','蝕毒','每擊留下毒印，短時間內持續侵蝕氣血。','#c3ff74',.43,55,1.26,0,0,4,1,'黑蟒毒牙'],
 thunder:['九霄雷銃','靈銃','連鎖','雷丸命中後彈向視線內另外兩名敵人。','#a6bcff',.35,186,1.53,8,1.28,4,1,'神鴉雷羽'],
 sea:['覆海三叉戟','戰戟','潮湧','近身刺擊，第三擊掀起三道水浪。','#4ce5ff',.46,50,1.03,0,0,4,1,'滄海蛟鱗'],
 secret:['吞星環','星輪','星爆','投出旋轉法環，接觸敵人或地面後爆開。','#c795ff',.72,170,2.95,4,1.14,5,1,'虛空晶核'],
 snow:['凜冬長弓','重弓','冰川','冰矢穿透沿途敵人，凍緩腳步。','#96f8ff',.73,225,2.11,0,0,5,1,'冰魄晶簇'],
 forbidden:['寂滅玄炮','靈炮','貫日','瞬發貫穿光束，能打斷首領的蓄勢。','#ff739c',.94,245,4.52,3,1.84,6,1,'禁天魔瞳'],
 heaven:['天河星儀','法器','星落','星光命中後，在落點上方喚出三輪星雨。','#fff09e',.96,201,1.64,0,0,6,1,'九天帝璽']
};
const relicKeys=Object.keys(RELICS);
for(const [id,row] of Object.entries(RELICS)){
 const [name,type,action,desc,color,cd,range,m,cap,fill,ore,coreCount,core]=row;
 RELICS[id]={id,name,type,action,desc,color,cd,range,m,cap,fill,ore,coreCount,core,
   close:['pine','sect','town','mountain','ruins','abyss','sea'].includes(id)}
}
function ensureHunt(v){
 const a=v.hunt||{},qty=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,99999):0;
 const made={},cores={},clips={};
 for(const id of relicKeys){
   made[id]=Math.min(3,qty(a.made?.[id]));cores[id]=qty(a.cores?.[id]);
   const cap=RELICS[id].cap;
   if(cap)clips[id]=a.clips?.[id]==null?cap:Math.min(cap,qty(a.clips[id]))
 }
 const held=made[a.held]?a.held:'base',other=made[a.other]&&a.other!==held?a.other:'base';
 const arts={};
 for(const [id,def] of Object.entries(signatures))arts[id]=Math.min(def[1],Math.max(0,Number(a.arts?.[id])||0));
 const forms={};
 for(const id of Object.keys(signatures)){
   const keys=a.forms?.[id];
   if(Array.isArray(keys))forms[id]=keys.slice(0,3).map(k=>typeof k==='string'&&k.length<=24?k:null)
 }
 v.hunt={held,other,made,cores,clips,arts,forms,ore:a.ore==null?2:qty(a.ore),bone:qty(a.bone),passive:!!a.passive,
   buddyCD:Math.min(10,Math.max(0,+a.buddyCD||0)),marked:RELICS[a.marked]?.core?a.marked:null}
}
function heldRelic(){return RELICS[p?.hunt?.held]||null}
function relicStyle(r,lv=1){
 const weapon=r?.close?'sword':['wind','valley','secret','heaven'].includes(r?.id)?'book':'bow';
 return {weapon,lv,grade:lv,power:2+lv,color:r.color,edge:'#fff1be',relic:r.id}
}
function equippedStyle(){const r=heldRelic();return r?relicStyle(r,p.hunt.made[r.id]):armStyle()}
function relicName(id){return RELICS[id]?.name||itemTitle(p.weapon)}
let hunt;
function resetHunt(){
 hunt={zoom:false,actions:[],exposed:new Map(),guard:0,actionTime:0,actionFlash:0,hitLife:0,noticeThreat:0,
   get focus(){return !!(spatial&&p)},
   mark:null,assist:null,capture:null,combo:0,until:0,load:0,loadId:null,
   recoil:0,missCD:0,flash:0,red:0,sparks:[],shots:[],poisons:new Map(),reticle:null,orders:0,notice:0,seal:null}
}
resetHunt();
// Interrupt an unfinished weapon combo on a swap. Already released
// projectiles, ground fields and independent spells retain their source.
function finishGrip(){
 resetAttackJoy();clearQueuedArt();castStyle=null;flash=0;
 hunt.guard=hunt.combo=hunt.until=hunt.recoil=0;
 hunt.actions=hunt.actions.filter(j=>j.move?!!freeForms[j.move]||['stars','nova','fault'].includes(j.move):
   ['forest','wind','heaven','secret','book','valley','town'].includes(j.id))
}
function swapRelic(id){
 if(!p?.hunt||!activeLife||p.hp<=0)return false;
 const h=p.hunt;
 if(id!=='base'&&!h.made[id])return false;
 if(h.held===id)return true;
 h.other=h.held;h.held=id;hunt.zoom=false;hunt.mark=hunt.reticle=null;
 finishGrip();
 hunt.load=0;hunt.loadId=null;p.cd=Math.max(.18,p.cd||0);
 if(heldRelic()?.cap&&!h.clips[id])beginReload();
 updateCombatBar();renderDirty=true;persistLife();return true
}
function quickSwap(){
 if(paused||!activeLife)return;
 if(p.hunt.other===p.hunt.held){forgeMenu();return}
 if(swapRelic(p.hunt.other)){playSfx('stepWind');say('切換 · '+relicName(p.hunt.held))}
}
function beginReload(){
 const r=heldRelic();
 if(!r?.cap||p.hunt.clips[r.id]>=r.cap||hunt.load>0)return;
 hunt.loadId=r.id;hunt.load=r.fill;renderDirty=true
}
function craftCost(id){
 const h=p.hunt,r=RELICS[id],lv=h.made[id];
 return {ore:r.ore+lv*2,bone:r.core?0:lv*2,core:r.coreCount}
}
function canCraft(id){
 const h=p.hunt,c=craftCost(id);
 return h.made[id]<3&&h.ore>=c.ore&&h.bone>=c.bone&&h.cores[id]>=c.core
}
function forgeRelic(id){
 if(!activeLife||p.hp<=0||!Object.hasOwn(RELICS,id)||!canCraft(id))return false;
 const h=p.hunt,c=craftCost(id);
 h.ore-=c.ore;h.bone-=c.bone;h.cores[id]-=c.core;h.made[id]++;
 if(h.marked===id)h.marked=null;
 swapRelic(id);persistLife();playSfx('reward');renderDirty=true;return true
}
function receiveTrophy(id){
 const h=p.hunt,r=RELICS[id];if(!r?.core)return '';
 h.ore+=r.ore;h.cores[id]++;
 return r.core+' ×1 · 靈晶 +'+r.ore
}
function huntDrop(e){
 if(e.practice||e.faction||e.sect)return;
 p.hunt.ore++;if(!e.human)p.hunt.bone++;
 hunt.notice=2.5;hunt.loot='靈晶 +1'+(e.human?'':'   獸骨 +1')
}
function bestWild(radius,allowHuman=true){
 const base=spatial?-spatial.angle()-Math.PI/2:facing;
 let best=null,score=Infinity;
 for(const e of combatTargets()){
   if(!e||e.hp<=0||!canHit(e)||!allowHuman&&(e.human||e.caveGuard||e.relicUnit||!PET_TYPES[e.species])||
       allowHuman&&!p.dungeon&&e.human&&!threat(e)&&!e.practice)continue;
   const d=world3.distance(p,e);if(d>radius)continue;
   const a=Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-base);
   const value=d*(1+.85*(1-a));
   if(d>46&&a<.45||value>=score||!world3.los(p,e))continue;
   best=e;score=value
 }
 return best
}
function targetAngle(t){return Math.atan2(t.y-p.y,t.x-p.x)}
function huntBearing(){
 const r=heldRelic();
 if(hunt.focus)return -spatial.angle()-Math.PI/2;
 if(r&&!queuedArt){
   const t=bestWild(r.range);
   if(t&&(aimMode===0||r.close))return targetAngle(t);
   return spatial?-spatial.angle()-Math.PI/2:facing
 }
 return null
}
function huntPitch(angle,range){
 if(hunt.focus)return spatial.slope();
 return world3.aim(angle,range)
}
function updateHunt(dt){
 const h=p.hunt;stepSignatures(dt);
 for(const k of ['until','flash','red','notice','recoil','orders','missCD'])hunt[k]=Math.max(0,hunt[k]-dt);
 h.buddyCD=Math.max(0,h.buddyCD-dt);if(hunt.lesson>0)hunt.lesson-=dt;
 if(hunt.load>0){
   hunt.load=Math.max(0,hunt.load-dt);
   if(!hunt.load&&hunt.loadId===h.held)h.clips[h.held]=RELICS[h.held].cap
 }else if(heldRelic()?.cap&&!h.clips[h.held])beginReload();
 if(hunt.focus&&!aimActive)facing=huntBearing();
 if(hunt.assist&&(!hunt.assist.hp||hunt.assist.hp<0||!combatTargets().includes(hunt.assist)))hunt.assist=null;
 if(hunt.capture&&(!combatTargets().includes(hunt.capture)||hunt.capture.hp<=0||dist(p,hunt.capture)>158))hunt.capture=null;
 for(const f of hunt.sparks)f.life-=dt;
 hunt.sparks=hunt.sparks.filter(f=>f.life>0);
 const b=p.dungeon?.room===2?p.dungeon.boss:null;
 if(b){
   b.breakLock=Math.max(0,(b.breakLock||0)-dt);
   b.broken=Math.max(0,(b.broken||0)-dt);
   if(!b.broken)b.balance=Math.max(0,(b.balance||0)-dt*2)
 }
 if(hunt.seal){
   const s=hunt.seal;s.time+=dt;
   if(s.time>=.42){hunt.seal=null;claimBeast(s.v)}
 }
}
function huntEffect(type,from,to,color,size=1,duration=.36){
 hunt.sparks.push({type,from:{...from},to:{...to},color,size,life:duration,total:duration})
}
function bossBreak(v,n){
 if(!p.dungeon||p.dungeon.room!==2||v!==p.dungeon.boss||v.hp<=0||v.broken>0||v.breakLock>0)return;
 v.balance=Math.min(100,(v.balance||0)+n);
 if(v.balance>=100){
   v.balance=0;v.broken=2.15;v.breakLock=4.4;v.cast=null;v.cd=.75;dashStates.delete(v);
   huntEffect('nova',world3.point(v),world3.point(v),'#ffe5a2',43);
   say('破勢！首領硬直，趁現在集中攻擊。');playSfx('reward')
 }
}
function markHit(v,amount,source={}){
 if(v===hunt.capture&&v.hp<1)v.hp=1;
 hunt.flash=.15;hunt.hitLife=.28;
 if(!p.dungeon)return;
 const id=source.id||p.weapon;
 const impact=source.art?source.stagger||1:({town:19,forbidden:16,mountain:12,bolts:1,forest:.9,ruins:2.2,wind:1.7,thunder:3.8})[id]||5;
 bossBreak(v,Math.min(14,amount*85/v.max)+impact)
}
function relapse(v,r){
 if(!v||v.practice||v.hp<=0)return;
 if(r.id==='valley')p.hp=Math.min(maxhp(),p.hp+maxhp()*.012);
 if(r.id==='snow')statusOf(v).frost=2.4;
 if(r.id==='abyss')hunt.poisons.set(v,{ticks:4,cd:.52,damage:relicPower(r)*.19});
}
function relicPower(r,level=p.hunt.made[r.id]){
 // Normalize bound paths. Equipment, training and relic grade still contribute.
 const family=weapons[p.weapon].damage,training=weaponDamage()/(POWER[p.realm]*family);
 return POWER[p.realm]*20*(1+.66*(training-1))*(1+.13*(level-1))
}
function comboStep(){
 hunt.combo=hunt.until>0?hunt.combo%3+1:1;
 hunt.until=1.24;return hunt.combo
}
function fireRelic(r,angle){
 const h=p.hunt;
 if(r.cap&&(hunt.load>0||!h.clips[r.id])){beginReload();return}
 const id=r.id,seq=comboStep(),end=seq===3,base=relicPower(r)*r.m;
 if(r.cap&&!--h.clips[id])beginReload();
 p.combatLock=5;p.cd=r.cd;facing=slashAngle=angle;flash=.2;hunt.recoil=.13;
 playSfx(r.close?'sword':r.cap?'bow':'book');startArmMotion();castStyle.chain=seq;
 if(r.close){
   const sweep=id==='town'||id==='mountain'&&end;
   const thrust=['pine','sea','abyss'].includes(id);
   if(id==='pine'&&end&&!p.flight.active){
     const step=dashLength(angle,13),dx=Math.cos(angle)*step,dy=Math.sin(angle)*step;
     if(p.dungeon)arenaMove(p,dx,dy);else movePlayer(dx,dy)
   }
   const reach=r.range+(sweep&&end?11:0);
   const here=world3.point(p);
   const tip=arcPoint(here,angle,reach);
   if(thrust)armFX(id,id==='pine'?'lance':id==='sea'?'surf':'fang',here,tip,reach,.25);
   else if(id==='town')armFX(id,'quake',here,tip,reach,end?.57:.36);
   else if(sweep)armFX(id,'spin',here,tip,reach,.44);
   else if(id==='ruins'){
     const side=seq%2?-1:1;
     huntEffect('cut',here,arcPoint(here,angle+.37*side,reach),side>0?'#ff759e':'#a196ff',reach,.21)
   }else huntEffect('cut',here,tip,r.color,reach,.31);
   for(const v of combatTargets()){
     if(v.hp<=0||!canHit(v)||dist(p,v)>reach)continue;
     const side=Math.cos(targetAngle(v)-angle);
     if(!sweep&&side<(thrust?.86:id==='mountain'?-.42:.06))continue;
     if(!world3.melee(p,v,reach,7)){
       if(!world3.vertical(v,here.z,7)&&!hunt.missCD&&world3.los(p,v)){
         hunt.missCD=1.35;
         const text=world3.body(v).bottom>here.z?'目標在高處 · 跳起或換遠程':'目標在下方 · 降低高度';
         damageTexts.push({x:v.x,y:v.y,z:world3.body(v).top+4,text,color:'#fff4c5',life:.95})
       }
       continue
     }
     strike(v,base*(end?1.34:1),{id});weaponImpact(id,world3.point(v));relapse(v,r)
   }
   if(id==='sect'||end&&['sea','ruins'].includes(id))
     salvo(r,angle,id==='sect'?1:id==='sea'?3:2,154,base*.46,.18,'wave')
 }else{
   const count=id==='wind'?3:id==='forest'?5:1;
   salvo(r,angle,count,r.range,base,id==='wind'?.17:.094,id==='forbidden'?'beam':id==='secret'?'disc':'bolt')
 }
 collectKills();hud()
}
function salvo(r,angle,count,reach,damage,spread,kind){
 const pitch=huntPitch(angle,reach);
 for(let j=0;j<count;j++){
   const a=angle+(j-(count-1)/2)*spread,speed=kind==='beam'?4000:kind==='disc'?146:kind==='wave'?174:r.id==='snow'?385:265;
   const v=launchPoint(world3.shot(p,a,pitch,speed,kind));
   v.thick=kind==='disc'?3:kind==='wave'?2.8:1.35;
   Object.assign(v,{kind,id:r.id,color:r.color,life:reach/speed,damage:r.id==="wind"&&j!==1?damage*.33:damage,hit:new Set(),scene:sceneKey(),origin:muzzle()});
   hunt.shots.push(v)
 }
}
function explodeRelic(m,pt){
 huntEffect('nova',pt,pt,m.color,30,.42);
 for(const e of combatTargets()){
   if(e.hp>0&&canHit(e)&&dist(e,pt)<=30&&world3.vertical(e,pt.z,20)&&world3.clear(pt,world3.point(e)))strike(e,m.damage,{id:m.id})
 }
}
function chainRelic(m,v){
 let prev=v;
 for(let i=0;i<2;i++){
   const e=combatTargets().filter(t=>t.hp>0&&canHit(t)&&!m.hit.has(t)&&world3.distance(t,prev)<49&&world3.los(prev,t)).sort((a,b)=>dist(a,prev)-dist(b,prev))[0];
   if(!e)break;
   huntEffect('spark',world3.point(prev),world3.point(e),m.color,1);
   armFX(m.id,'arc',world3.point(prev),world3.point(e),5,.27);strike(e,m.damage*.58,{id:m.id});m.hit.add(e);prev=e
 }
}
function advanceHunt(dt){
 for(const [v,d] of hunt.poisons){
   if(v.hp<=0||!combatTargets().includes(v)||!canHit(v)){hunt.poisons.delete(v);continue}
   d.cd-=dt;
   if(d.cd<=0){
     strike(v,d.damage,{id:"abyss",art:true});d.cd=.52;
     if(--d.ticks===0)hunt.poisons.delete(v);
     collectKills()
   }
 }
 for(const m of hunt.shots){
   if(m.scene!==sceneKey()){m.life=0;continue}
   if(m.kind==='fall'){
     m.life-=dt;if(m.life>0)continue;
     const a=m.origin,b={...a,z:a.z+49};
     huntEffect('spark',b,a,m.color,1.8);explodeRelic(m,a);collectKills();continue
   }
   const path=world3.travel(m,m.kind==='beam'?m.life:dt),{a,b,wall}=path,hits=[];
   for(const v of combatTargets()){
     if(v.hp<=0||m.hit.has(v)||!canHit(v))continue;
     const hit=world3.contact(a,b,v,m.kind==='wave'?5:m.thick,m.thick);
     if(hit<wall)hits.push({v,hit})
   }
   let stop=wall;
   for(const {v,hit} of hits.sort((a,b)=>a.hit-b.hit)){
     m.hit.add(v);
     weaponImpact(m.id,world3.along(a,b,hit),m.special?6:9);
     if(m.special&&m.id==='bolts')hunt.exposed.set(v,3);
     if(m.kind!=='disc'){strike(v,m.damage,{id:m.id,art:m.special});if(!m.special)relapse(v,RELICS[m.id])}
     if(m.id==='thunder')chainRelic(m,v);
     if(m.id==='heaven'){
       const o=world3.point(v);
       for(let j=0;j<3;j++)hunt.shots.push({kind:'fall',id:m.id,color:m.color,life:.27+j*.28,damage:m.damage*.43,origin:o,scene:m.scene})
     }
     if(m.kind!=='wave'&&m.kind!=='beam'&&m.id!=='snow'){stop=hit;break}
   }
   world3.finish(m,path,stop);
   if(m.kind==='beam')armFX('forbidden','plasma',a,m,4,.22);
   if(stop===wall&&wall<=1)weaponImpact(m.id,m,6);
   if(m.kind==='disc'&&m.life<=0)explodeRelic(m,world3.along(a,b,Math.max(0,Math.min(stop,1)-.05)));
   if(hits.length||m.kind==='disc'&&m.life<=0)collectKills()
 }
 hunt.shots=hunt.shots.filter(m=>m.life>0)
}

function traceBeast(){
 if(paused||hunt.seal)return;
 if(p.dungeon||p.trial||p.stealth||p.realm<1){say('練氣後現身，在野外用契印收服妖獸。');return}
 if(p.pets.length>=3){say('靈寵苑已滿，最多三隻。');return}
 let v=hunt.capture;
 if(v&&v.hp>v.max*.3){hunt.capture=null;say('已解除留手。');return}
 if(!v){
   v=hunt.focus?sightLine(95).victim:bestWild(95,false);
   if(v&&(v.human||v.relicUnit||v.caveGuard||!PET_TYPES[v.species]))v=null
 }
 if(!v){say('面向 95 步內的野生妖獸，再按契印。');return}
 if(v.realm>p.realm){say('境界不足，無法收服。');return}
 if(!p.hunt.bone){say('需獸骨 ×1，擊敗一隻野獸即可取得。');return}
 hunt.capture=v;hunt.assist=petTarget=null;
 if(v.hp>v.max*.3){say('已留手 · 壓至三成氣血再按契印。');return}
 if(!world3.los(p,v)||world3.distance(p,v)>95){say('靠近目標，確保沒有遮擋。');return}
 hunt.seal={from:world3.point(p),v,time:0};playSfx('stepWind')
}
function claimBeast(v){
 if(!v||p.dungeon||p.trial||v!==hunt.capture||p.pets.length>=3||!p.hunt.bone||
    !enemies.includes(v)||v.hp<=0||v.hp>v.max*.3||!world3.los(p,v)||dist(p,v)>108){
   say('契印消散，獸骨未消耗。');return
 }
 p.hunt.bone--;enemies.splice(enemies.indexOf(v),1);
 const a={id:'pet-'+(++p.petSerial),species:v.species,rank:v.realm,exp:0};
 ensurePetStats(a,true);p.pets.push(a);p.activePet=a.id;p.hunt.passive=false;
 hunt.capture=hunt.mark=null;resetPetActor();huntEffect('nova',world3.point(v),world3.point(v),'#93ffcc',19);
 hud();persistLife();playSfx('reward');showSceneCue('靈契已成',petTitle(a)+' · 已出戰','#adffed',2.4)
}
function orderBeast(){
 if(paused)return;
 if(!activePet()){traceBeast();return}
 const h=p.hunt;
 if(hunt.assist||petTarget&&!h.passive&&h.buddyCD>0){
   h.passive=true;hunt.assist=petTarget=null;hunt.orders=0;say('靈獸已召回，暫停攻擊。')
 }else{
   const v=hunt.focus?sightLine(158).victim:bestWild(157);
   if(!v||v===hunt.capture||p.stealth||p.trial){h.passive=!h.passive;say(h.passive?'靈獸待命':'靈獸協戰');return}
   h.passive=false;hunt.assist=petTarget=v;hunt.orders=7;playSfx('stepWind');
   say('靈獸出擊 · 再按召回。')
 }
 fieldHUD()
}
function petHasRange(species){
 return ['fox','crow','phoenix','deer','dragon','snake'].includes(species)
}
function stepPetLeap(e,dt){
 e.leap=Math.max(0,(e.leap||0)-dt);
 e.hover=e.leap?Math.sin(Math.PI*e.leap/.48)*16:0
}
function petCanReach(e,t){
 if(!world3.los(e,t))return false;
 if(petHasRange(e.species))return world3.distance(e,t)<=85;
 if(dist(e,t)>30)return false;
 if(world3.melee(e,t,30,7))return true;
 // A pet physically leaps to bite a low flier. It cannot hit across a cliff.
 const gap=world3.body(t).bottom-world3.point(e).z;
 if(!e.leap&&gap>7&&gap<=23)e.leap=.48;
 return false
}
function huntPetGoal(actor){
 const t=hunt.assist||petTarget;
 if(!hunt.orders)hunt.assist=null;
 if(!t||p.hunt.passive||p.stealth||p.trial||t===hunt.capture||!canHit(t)||t.hp<=0||
    !combatTargets().includes(t)||dist(p,t)>158)return null;
 const a=Math.atan2(p.y-t.y,p.x-t.x);
 const r=petHasRange(actor.species)?41:10;
 const goal={x:t.x+r*Math.cos(a+.42),y:t.y+r*Math.sin(a+.42)};
 if(combatBlocked(goal.x,goal.y))return {x:t.x,y:t.y};
 return goal
}
function battlePet(a,e,t){
 if(t===hunt.capture||p.hunt.passive)return;
 if(t===hunt.assist&&p.hunt.buddyCD<=0&&!t.practice){
   p.hunt.buddyCD=8;
   const shade=LEGEND_PETS[a.species]?.color||'#7fffea';
   huntEffect('spark',world3.point(e),world3.point(t),shade,1.65);
   huntEffect('nova',world3.point(t),world3.point(t),shade,28);
   const amount=POWER[a.rank]*21*PET_MULT[a.rarity]*pressure(t.realm-a.rank);
   t.hp-=amount;t.hit=.15;bossBreak(t,35);
   damageTexts.push({x:t.x,y:t.y,z:world3.body(t).top+4,text:petSkillName(a)+' '+Math.round(amount),color:shade,life:.86});
   if(['rabbit','deer','tortoise'].includes(a.species))p.hp=Math.min(maxhp(),p.hp+maxhp()*.07);
   if(['wolf','bear','bull','tiger'].includes(a.species))statusOf(t).frost=2;
   a.skillCount=2;if(t.hp<=0){collectKills();return}
 }
 petAttack(a,e,t)
}
function huntTrophyTarget(id){
 const b=bossPortals().find(v=>v.id===id);if(!b||p.dungeon||p.trial)return;
 p.hunt.marked=id;p.journey.target={kind:'pin',x:b.x,y:b.y};
 resumeGame();persistLife();say('追蹤 '+b.name+' · '+RELICS[id].core)
}
function arenaTrial(id){
 if(!touring||p.dungeon||!BOSSES[id])return;
 const b=bossPortals().find(v=>v.id===id);
 if(!b)return;
 const r=RELICS[id],rank=BOSSES[id].realm;
 p.trial=null;p.flight.active=false;p.flight.walk=false;
 p.realm=rank;p.x=b.x;p.y=b.y;p.hp=maxhp();p.spirit=maxSpirit();p.stepCD=0;p.cd=0;
 enemies=enemies.filter(e=>!e.practice&&!(e.state==='pursuit'&&dist(p,e)<240));
 if(!enterDungeon(id))return;
 p.dungeon.room=2;p.dungeon.guardCleared=true;p.dungeon.eventDone=true;p.dungeon.practice=true;
 // Trial characters have fully trained techniques and a complete set of gear.
 const foe=p.dungeon.boss;
 foe.hp=foe.max=Math.round((2150+rank*185)*POWER[rank]);
 p.skillCd={};p.hunt.buddyCD=0;
 for(const key of Object.keys(signatures))p.hunt.arts[key]=0;
 for(const key of relicKeys)if(RELICS[key].cap)p.hunt.clips[key]=RELICS[key].cap;
 if(!activePet()){const a={id:'pet-'+(++p.petSerial),species:'wolf',rank,exp:0};ensurePetStats(a,true);p.pets.push(a);p.activePet=a.id}
 const pet=activePet();pet.rank=rank;pet.hp=petMaxHP(pet);
 resetPetActor();hud();showSceneCue('狩獵試境',BOSSES[id].boss+' · 目標素材 '+r.core,r.color,1.8)
}
