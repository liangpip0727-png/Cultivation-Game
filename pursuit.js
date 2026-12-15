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
 return !z.safe&&d<=230&&sharesField(e,z)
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
   if(choices.length){startNPCCast(e,t,choices[Math.floor(Math.random()*choices.length)]);return}
 }
 const ready=d<=normal.r*.88&&reaches(normal);
 if(e.cd<=0&&ready){
   startNPCCast(e,t,{...normal,isNormal:true,halfArc:w==='sword',cd:normal.cd/(diff>=2?1.5:1),wind:normal.wind*(diff>=2?.72:1)});return
 }
 npcMove(e,t,dt,w==='sword'?22:w==='bow'?96:85,speed,ready)
}
function updateAnimalBattle(e,t,dt){
 const a=npcTimersTick(e,dt);
 if(castTick(e,t,dt))return;
 const d=dist(e,t),diff=e.realm-t.realm,speed=(e.speed||30)*(diff>=2?1.85:1);
 if(a.next<=0&&d<=160){
   const skills=(ANIMAL_ARTS[e.species]||ANIMAL_ARTS.wolf).slice(0,Math.min(3,Math.ceil(e.realm/2)))
     .filter(v=>!a.cool[v.name]&&d<=(['target','multi'].includes(v.type)?120:v.r+5)&&
       (v.mode==='slash'?world3.melee(e,t,v.r,6):v.mode==='bolt'?firingLane(e,t,v):combatLOS(e,t)));
   if(skills.length){startNPCCast(e,t,skills[Math.floor(Math.random()*skills.length)]);return}
 }
 const range=(e.range||20)+(diff>=2?10:0),ready=world3.melee(e,t,range,6);
 if(e.cd<=0&&ready){
   startNPCCast(e,t,art(e.species==='snake'?'毒牙':'爪擊／角擊','slash','fan',range+4,10,diff>=2?.25:.45,e.interval||1,1,{status:e.species==='snake'?'poison':null,color:'#e9bb90',isNormal:true}));return
 }
 npcMove(e,t,dt,Math.max(8,range*.68),speed,ready)
}
