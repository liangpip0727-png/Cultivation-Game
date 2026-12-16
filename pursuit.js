// Ignore internal wilderness seams, but never route a wild creature through
// a sanctuary or into the outer mist. Patrols and quest actors keep their rules.
const WILD_NAV='wild-neighbours';
function withinNav(x,y,home){
 if(!home)return true;
 const z=zoneAt(x,y);
 return home===WILD_NAV?z!==BEYOND&&!z.safe:z.id===home
}
function sharesField(e,z){
 if(e.zone===z.id)return true;
 if(z.safe||z===BEYOND||e.caveGuard||e.practice||factionId(e)||dist(e,p)>180)return false;
 return withinNav(e.x,e.y,WILD_NAV)
}
function canEngage(e,z,d){
 return !z.safe&&d<=255&&sharesField(e,z)
}
// Walking uses the same disc as moveEntity. Sampling every six units used
// to miss the edge of a rock and repeatedly choose an impassable shortcut.
function walkSegment(a,b,home){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(!withinNav(b.x,b.y,home))return false;
 const steps=Math.ceil(Math.hypot(dx,dy)/32);
 for(let k=0;k<=steps;k++){
   const t=steps?k/steps:0,x=a.x+t*dx,y=a.y+t*dy;
   if(home===WILD_NAV&&!withinNav(x,y,home))return false;
   const ix=Math.floor(x/80),iy=Math.floor(y/80);
   for(let u=ix-1;u<=ix+1;u++)for(let v=iy-1;v<=iy+1;v++){
     const items=terrainIndex.get(u+','+v);if(!items)continue;
     for(const o of items)if(segmentDistance(o,a.x,a.y,b.x,b.y)<o.r+6)return false
   }
 }
 for(const o of buildings){
   const l=o.x-6,r=o.x+o.w+6,top=o.y-6,base=o.y+o.h+6;
   if(Math.min(a.x,b.x)>=r||Math.max(a.x,b.x)<=l||Math.min(a.y,b.y)>=base||Math.max(a.y,b.y)<=top)continue;
   if(!dx||!dy)return false;
   const x1=(l-a.x)/dx,x2=(r-a.x)/dx,y1=(top-a.y)/dy,y2=(base-a.y)/dy;
   if(Math.max(0,Math.min(x1,x2),Math.min(y1,y2))<Math.min(1,Math.max(x1,x2),Math.max(y1,y2)))return false
 }
 return true
}
function pursue(e,dt,speed,goal=p,home=null){
 const ox=e.x,oy=e.y;
 let s=chasePaths.get(e);
 if(!s||s.home!==home){
   s={home,target:{x:goal.x,y:goal.y},path:[],retry:0,stall:0,sight:0,direct:false};
   chasePaths.set(e,s)
 }
 const moved=dist(s.target,goal);
 s.retry-=dt;s.sight-=dt;
 if(s.sight<=0||moved>18||s.stall>.16){
   s.direct=dist(e,goal)<245&&walkSegment(e,goal,home);
   s.sight=.12
 }
 let target;
 if(s.direct){
   target=goal;s.path.length=0;s.retry=0;
   s.target={x:goal.x,y:goal.y}
 }else{
   // Reach corners before turning. Only trim a corner if the next leg clears.
   while(s.path.length&&(dist(e,s.path[0])<.12||
     s.path.length>1&&dist(e,s.path[0])<7&&walkSegment(e,s.path[1],home)))s.path.shift();
   if((!s.path.length||moved>26||s.stall>.16)&&pathBudget>0&&s.retry<=0){
     pathBudget--;
     let dest=goal;
     if(blocked(goal.x,goal.y)){
       // A flying target can be directly above an obstacle.
       const bearing=Math.atan2(oy-goal.y,ox-goal.x);
       outer:for(let r=10;r<=94;r+=12)for(let j=0;j<12;j++){
         const a=bearing+j*Math.PI/6,x=goal.x+r*Math.cos(a),y=goal.y+r*Math.sin(a);
         if(!blocked(x,y,7)&&withinNav(x,y,home)){dest={x,y};break outer}
       }
     }
     s.path=findPath(e,dest,home);s.target={x:goal.x,y:goal.y};
     s.retry=s.path.length?.23:.45;s.stall=0
   }
   target=s.path[0]
 }
 if(target){
   const d=dist(e,target),m=Math.min(d,speed*dt);
   if(d>.001)moveEntity(e,(target.x-ox)/d*m,(target.y-oy)/d*m,home)
 }
 const travel=Math.hypot(e.x-ox,e.y-oy);
 if(target&&travel<speed*dt*.12&&dist(e,target)>.15){
   s.stall+=dt;s.sight=0;
   if(s.stall>.15){s.direct=false;s.path=[];s.retry=0}
 }else s.stall=0;
 e.zone=zoneAt(e.x,e.y).id;animateMove(e,ox,oy)
}
// A ranged enemy needs an actual firing lane, including the launch angle,
// weapon range and radius. A clear line to the centre alone isn't enough.
function firingLane(e,t,a){
 const start=world3.point(e),z=world3.body(t).mid,d=dist(e,t);
 if(d>a.r)return false;
 const pitch=a.mode==='wave'?0:clamp(Math.atan2(z-start.z,Math.max(1,d)),-.36,.36);
 const r=a.mode==='arrow'?1.25:a.mode==='wave'?3.4:2.8;
 const end={x:t.x,y:t.y,z:start.z+Math.tan(pitch)*d};
 if(d/Math.cos(pitch)>a.r||!world3.vertical(t,end.z,r))return false;
 return world3.obstruction(start,end,Math.min(r,1.6))===Infinity
}
function npcMove(e,t,dt,ideal,speed,ready=true){
 const d=dist(e,t);if(d<.01)return;
 speed*=statusOf(e).frost>0?.65:1;
 const home=e.hunt||factionId(e)||e.state==='pursuit'?null:
   t===p&&!e.caveGuard&&e.zone!==zoneAt(t.x,t.y).id?WILD_NAV:e.zone;
 if(ideal>55&&d<ideal*.62&&ready){
   const dx=(e.x-t.x)/d*speed*dt,dy=(e.y-t.y)/d*speed*dt,x=e.x,y=e.y;
   if(p.dungeon)arenaMove(e,dx,dy,16);
   else if(walkSegment(e,{x:x+dx,y:y+dy},home))moveEntity(e,dx,dy,home);
   animateMove(e,x,y);return
 }
 if(d<=ideal&&ready)return;
 if(p.dungeon){
   const x=e.x,y=e.y;
   arenaMove(e,(t.x-x)/d*speed*dt,(t.y-y)/d*speed*dt,16);animateMove(e,x,y)
 }else pursue(e,dt,speed,t,home)
}
function updateHumanBattle(e,t,dt){
 const a=npcTimersTick(e,dt),w=npcWeapon(e);
 if(castTick(e,t,dt))return;
 const d=dist(e,t),diff=e.realm-t.realm,speed=Math.max(e.speed||32,e.hunt?76:0)*(diff>=2?1.6:1);
 const normal=NORMAL_ARTS[w];
 const reaches=v=>v.mode==='slash'?world3.melee(e,t,v.r,6):
   ['wave','arrow','bolt'].includes(v.mode)?firingLane(e,t,v):combatLOS(e,t);
 if(a.next<=0){
   const choices=HUMAN_ARTS[w].slice(0,e.realm).filter(v=>!a.cool[v.name]&&d<=Math.min(220,['target','multi'].includes(v.type)?125:v.r)&&reaches(v));
   if(choices.length){
     choices.sort((u,v)=>Math.abs(u.r-d)-Math.abs(v.r-d));
     startNPCCast(e,t,choices.find(v=>v.name!==a.previous)||choices[0]);a.previous=e.cast.name;return
   }
 }
 const ready=d<=normal.r*.88&&reaches(normal);
 if(e.cd<=0&&ready){
   startNPCCast(e,t,{...normal,isNormal:true,halfArc:w==='sword',cd:normal.cd/(diff>=2?1.5:1),wind:normal.wind*(diff>=2?.72:1)});return
 }
 if(!e.companion&&w!=='sword'&&ready&&e.cd>.26&&skirmish(e,t,dt,speed*.72,a,d<53?.94:0))return;
 npcMove(e,t,dt,w==='sword'?22:w==='bow'?96:85,speed,ready)
}

// HP and damage are defined per POWER unit. Wild rabbits flee without attacking.
const wildStats={
 rabbit:[32,0,43,1.2,14],boar:[94,10.8,37,1.32,20],wolf:[112,8.4,53,1,21],
 fox:[91,9.1,47,1.42,23],bull:[169,12,38,1.53,26],bear:[202,13.4,35,1.6,30],
 crow:[96,8.5,54,1.34,20],deer:[132,9.4,49,1.39,24],snake:[148,9.9,44,1.24,28]
};
function tuneWildlife(){
 for(const [id,[hp,atk,speed,cd,range]] of Object.entries(wildStats)){
   const b=BEASTS[id];Object.assign(b,{hp:Math.round(hp*POWER[b.realm]),atk:atk*POWER[b.realm],speed,cd,range})
 }
 BEASTS.bear.def=.92
}
function skirmish(e,t,dt,speed,a,away){
 const distTo=Math.max(.1,dist(e,t)),ox=e.x,oy=e.y;
 const dx=(ox-t.x)/distTo,dy=(oy-t.y)/distTo;
 const side=a.side??(a.side=(Math.floor(ox+oy)%2===0?1:-1));
 const s=speed*dt*(statusOf(e).frost>0?.58:1);
 const x=(dx*away-dy*side*(1-Math.abs(away)*.7))*s;
 const y=(dy*away+dx*side*(1-Math.abs(away)*.7))*s;
 const home=e.caveGuard?e.zone:WILD_NAV;
 if(p.dungeon)arenaMove(e,x,y,16);
 else if(walkSegment(e,{x:ox+x,y:oy+y},home))moveEntity(e,x,y,home);
 if(dist({x:ox,y:oy},e)<.01){a.side=-side;return false}
 if(!p.dungeon)e.zone=zoneAt(e.x,e.y).id;
 animateMove(e,ox,oy);return true
}
const wildShots={
 fox:{name:'狐燈',mode:'bolt',r:114,ideal:77,color:'#ff8148'},
 crow:{name:'疾羽',mode:'arrow',r:134,ideal:88,color:'#99cbff'},
 deer:{name:'碧雷',mode:'bolt',r:129,ideal:84,color:'#88ffbf'}
};
function updateAnimalBattle(e,t,dt){
 const a=npcTimersTick(e,dt),kind=e.species;
 if(castTick(e,t,dt))return;
 const d=dist(e,t),diff=e.realm-t.realm,speed=(e.speed||30)*(diff>=2?1.33:1);
 const ranged=wildShots[kind],strong=e.hp<e.max*.42;
 const canCast=v=>d<=(['target','multi'].includes(v.type)?125:v.r)&&
   (v.mode==='slash'?world3.melee(e,t,v.r,6):['bolt','arrow'].includes(v.mode)?firingLane(e,t,v):combatLOS(e,t));
 if(a.next<=0&&d<=160){
   const list=ANIMAL_ARTS[kind]||ANIMAL_ARTS.wolf;
   for(let j=0;j<list.length;j++){
     const i=((a.turn||0)+j)%list.length,v=list[i];
     if(a.cool[v.name]||!canCast(v)||v.mode==='charge'&&d<32&&list.length>1)continue;
     a.turn=i+1;a.side=-(a.side||1);startNPCCast(e,t,v);return
   }
 }
 if(ranged&&firingLane(e,t,ranged)){
   if(e.cd<=0){
     const q=art(ranged.name,ranged.mode,'line',ranged.r,6,kind==='deer'?.76:.59,e.interval||1.4,.9,{color:ranged.color,isNormal:true});
     startNPCCast(e,t,q);return
   }
   if(d<ranged.ideal*.69||kind==='crow'||kind==='fox'&&strong){
     if(skirmish(e,t,dt,speed*.8,a,d<ranged.ideal*.69?.91:0))return
   }
   npcMove(e,t,dt,ranged.ideal,speed);return
 }
 const reach=e.range||20,ready=world3.melee(e,t,reach,6);
 if(e.cd<=0&&ready){
   const label=({wolf:'側身撕咬',bear:'熊掌重拍',bull:'挑角',boar:'獠牙橫掃',snake:'毒牙'})[kind]||'爪擊';
   startNPCCast(e,t,art(label,'slash','fan',reach+4,10,kind==='bear'?.68:kind==='wolf'?.36:.49,
     e.interval||1,1,{status:kind==='snake'?'poison':null,color:'#ffd28d',isNormal:true}));return
 }
 if(e.cd>.12&&d<reach*1.4&&(kind==='wolf'||kind==='snake')&&combatLOS(e,t)){
   if(skirmish(e,t,dt,speed*.88,a,kind==='snake'?.72:.24))return
 }
 npcMove(e,t,dt,Math.max(8,reach*.66),speed*(strong&&kind==='bear'?1.36:1),ready)
}
