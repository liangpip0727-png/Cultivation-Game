// One action for each arm. Palette order is core, rim and afterglow.
const signatures={
 sword:['凝霜反照',6,'格擋一秒，成功時斬出冰霜劍環。','#f5fcff','#64effe','#5f73ff'],
 bow:['流螢九箭',6,'九枚光箭依序追射準星指向的位置。','#fff3bc','#ffd042','#e98233'],
 book:['紫電天罰',8,'在落點連降三道雷柱。','#ffe8ff','#ae74ff','#46ecff'],
 pine:['穿竹三疊',5,'疾進三步，沿途最多連刺三次。','#ffffcf','#9affb2','#009d9f'],
 bolts:['蜂群破甲',6,'連射六枚蜂矢，命中使敵人易傷。','#fff3ad','#ffb33c','#fc5264'],
 wind:['千羽龍捲',7,'在落點捲起風柱，吸引小怪並持續切割。','#efffff','#46fff5','#3183ff'],
 sect:['斷雲十字',6,'十字劍罡貫穿前方敵人，近身追加橫斬。','#fffbf1','#74eeff','#5378ff'],
 town:['裂地九震',8,'敲碎身邊岩層，兩次震波重創架勢。','#ffed95','#ff902e','#e04428'],
 valley:['青蓮花界',10,'腳下開花，持續回復氣血並灼傷入侵者。','#ffbbde','#92ff97','#00bcc3'],
 forest:['焚尾流星',7,'狐火在落點炸開並燃燒三秒。','#fff558','#ff7833','#ec2952'],
 mountain:['迴天斬',7,'連續三次旋斬，移動時也能追擊。','#fff3c4','#ffca38','#e66536'],
 ruins:['月蝕雙舞',5,'雙月交錯四連擊，最後一擊回復靈力。','#fff5fe','#ff72ac','#7a76ff'],
 abyss:['萬蠱噬心',6,'刺出毒牙，立即引爆敵人身上的毒印。','#fbff87','#91ed49','#911ada'],
 thunder:['雷網天牢',7,'電弧跳躍四次，孤立目標會吃到回雷。','#fbfaff','#4cdaff','#9351ff'],
 sea:['逆潮歸海',7,'推出三層海潮，命中後扇形巨浪回湧。','#e1ffff','#0ed7ff','#244ff6'],
 secret:['星淵引力',9,'在落點聚攏小怪，星核坍縮後爆發。','#fff2ff','#ed52ff','#713aff'],
 snow:['寒晶絕徑',7,'穿透冰槍沿途長出寒晶，凍緩敵人。','#ebffff','#71dfff','#7058ff'],
 forbidden:['紅蓮貫日',9,'集束光柱貫穿敵群，重創架勢並填滿彈匣。','#fffaa8','#ff3566','#af2394'],
 heaven:['九曜墜天',10,'九顆流星依次轟擊準星落點。','#ffffe4','#ffd757','#ff6abc']
};
function armId(){return heldRelic()?.id||p.weapon}
function rangedArm(){const r=heldRelic();return r?!r.close:p.weapon!=='sword'}
function armRange(){return heldRelic()?.range||({sword:34,bow:174,book:145}[p.weapon])}
function rayProfile(id=armId()){
 const thick=id==='secret'?3:id==='bow'?1.25:1.35;
 return {width:thick,thick}
}
function muzzle(){return hunt.focus?{x:p.x,y:p.y,z:world3.feet(p)+20}:world3.point(p)}
function aimRay(reach,angle,pitch,shape=rayProfile()){
 const a=muzzle(),h=Math.cos(pitch)*reach;
 const b={x:a.x+h*Math.cos(angle),y:a.y+h*Math.sin(angle),z:a.z+reach*Math.sin(pitch)};
 const wall=world3.obstruction(a,b,Math.min(1.6,shape.thick));
 let first=wall,victim=null;
 for(const v of combatTargets()){
   if(v.hp<=0||!canHit(v)||Math.abs(v.x-a.x)>reach+16||Math.abs(v.y-a.y)>reach+16)continue;
   const t=world3.contact(a,b,v,shape.width,shape.thick);
   if(t<first){first=t;victim=v}
 }
 const fraction=Math.min(1,first);
 const point=world3.along(a,b,Math.max(0,fraction-(victim?0:wall<=1?1.9/reach:0)));
 return {a,b,point,angle,pitch,wall,victim,range:Math.round(fraction*reach)}
}
function sightLine(reach=armRange()){
 return aimRay(reach,-spatial.angle()-Math.PI/2,spatial.slope())
}
function launchPoint(m){
 if(hunt.focus)Object.assign(m,muzzle());
 return m
}
function armFX(id,shape,point,end=point,radius=10,life=.46){
 hunt.sparks.push({id,type:'art',shape,from:{x:point.x,y:point.y,z:point.z},
   to:{x:end.x,y:end.y,z:end.z},size:radius,total:life,life})
}
function weaponImpact(id,point,size=9){
 armFX(id,'hit',point,point,size,.31)
}
function arcPoint(a,angle,distance,height=0){
 return {x:a.x+Math.cos(angle)*distance,y:a.y+Math.sin(angle)*distance,z:a.z+height}
}
function canStrikeHere(range=armRange()){
 return p.dungeon||!zoneAt(p.x,p.y).safe||combatTargets().some(e=>canHit(e)&&dist(e,p)<=range+5)
}
// Stop a thrust short of the first reachable body, even on the third hit.
function dashLength(angle,length){
 let safe=length;
 for(const v of combatTargets()){
   if(v.hp<=0||!canHit(v)||!world3.melee(p,v,length+23,8)||Math.cos(targetAngle(v)-angle)<.65)continue;
   safe=Math.min(safe,Math.max(0,dist(v,p)-world3.body(v).r-6))
 }
 return safe
}
function useSignature(){
 if(!activeLife||paused||!p||p.hp<=0||attackLocked(p)||p.dungeon?.won)return false;
 const id=armId(),[name,cd]=signatures[id],h=p.hunt;
 if(h.arts[id]>0||hunt.actionTime>0||!equippedForms().some(a=>a.key==='sig_'+id))return false;
 if(!canStrikeHere()){say('安全區內無法施展 '+name);return false}
 const range=armRange(),r=heldRelic(),angle=hunt.focus?sightLine().angle:aimActive?aimAngle:tapBearing();
 const pitch=huntPitch(angle,range),ray=aimRay(range,angle,pitch);
 const power=r?relicPower(r):weaponDamage()*20/weapons[p.weapon].damage;
 h.arts[id]=cd;hunt.actionTime=.42;hunt.actionName=name;hunt.actionFlash=.95;
 endStealth('施展 '+name);clearQueuedArt();facing=slashAngle=angle;
 p.cd=Math.max(p.cd,.34);p.combatLock=5;hunt.recoil=.19;flash=.24;startArmMotion();
 playSfx(r?.close||id==='sword'?'sword':['thunder','book','heaven'].includes(id)?'thunder':'stepWind');
 const a=ray.a,v=ray.victim,end=v?world3.point(v):ray.point;
 const event={id,angle,pitch,a,end,power};
 function queue(n,gap,delay=0){
   for(let i=0;i<n;i++)hunt.actions.push({...event,i,n,delay:i*gap+delay})
 }
 switch(id){
   case 'sword':hunt.guard=1;armFX(id,'ward',a,a,19,1);break;
   case 'pine':queue(3,.115);break;
   case 'bolts':queue(6,.085);break;
   case 'bow':queue(9,.07);break;
   case 'wind':queue(6,.32);break;
   case 'book':queue(3,.36);break;
   case 'town':queue(2,.46);break;
   case 'mountain':case 'sea':queue(3,.25);break;
   case 'valley':queue(5,.78);break;
   case 'forest':queue(7,.5);break;
   case 'ruins':queue(4,.135);break;
   case 'secret':queue(6,.285);break;
   case 'heaven':queue(9,.17);break;
   case 'forbidden':h.clips[id]=r.cap;hunt.load=0;queue(1,0);break;
   default:queue(1,0)
 }
 stepSignatures(0);hud();persistLife();return true
}
function stepSignatures(dt){
 const h=p.hunt;
 for(const id in h.arts)h.arts[id]=Math.max(0,h.arts[id]-dt);
 for(const k of ['actionTime','actionFlash','guard','hitLife','noticeThreat'])hunt[k]=Math.max(0,hunt[k]-dt);
 for(const [e,time] of hunt.exposed){
   if(e.hp<=0||time<=dt)hunt.exposed.delete(e);else hunt.exposed.set(e,time-dt)
 }
 for(const job of hunt.actions){
   job.delay-=dt;
   if(job.delay<=0&&!p.dungeon?.won&&p.hp>0){signaturePulse(job);collectKills()}
 }
 hunt.actions=hunt.actions.filter(j=>j.delay>0)
}
function counterFrost(){
 if(!hunt.guard)return false;
 hunt.guard=0;
 signaturePulse({id:'sword',i:0,n:1,a:world3.point(p),angle:facing,power:weaponDamage()});
 collectKills();return true
}
function signaturePulse(job){
 const {id,i,n,angle,pitch,power,a,end}=job,last=i===n-1;
 const current=world3.point(p);
 const targets=combatTargets().filter(v=>v.hp>0&&canHit(v));
 function impact(v,m,extra=0){
   if(v.hp<=0)return;
   strike(v,power*m,{id,stagger:extra,art:true});
   if(v.hp>0)weaponImpact(id,world3.point(v),7)
 }
 function area(center,r,m,half=16,extra=0,cone=-1,fn=null){
   for(const v of targets){
     if(v.hp<=0||dist(center,v)>r||!world3.vertical(v,center.z,half)||!world3.clear(center,world3.point(v)))continue;
     if(Math.cos(Math.atan2(v.y-center.y,v.x-center.x)-angle)<cone)continue;
     if(fn)fn(v);impact(v,m,extra)
   }
 }
 function cut(center,shape,r,duration=.4){
   armFX(id,shape,center,arcPoint(center,angle,r),r,duration)
 }
 function pull(v){
   if(p.dungeon||v.caveGuard||v.relicUnit)return;
   const d=dist(v,end);if(d<=6)return;
   const k=Math.min(d-5,8)/d;
   moveEntity(v,(end.x-v.x)*k,(end.y-v.y)*k,v.zone)
 }
 function rayHits(reach,width){
   const d=reach*Math.cos(pitch),to=arcPoint(a,angle,d,reach*Math.sin(pitch));
   const wall=world3.obstruction(a,to,1.6),tip=world3.along(a,to,Math.min(wall,1));
   const hits=[];
   for(const v of targets){
     const at=world3.contact(a,to,v,width,width);
     if(at<wall&&world3.clear(world3.along(a,to,at),world3.point(v)))hits.push({at,v})
   }
   hits.sort((l,r)=>l.at-r.at);
   return {tip,hits}
 }
 if(job.move)return formPulse(job,{impact,area,rayHits,current});
 switch(id){
   case 'sword':cut(current,'frost',55);area(current,55,4.2,12,23,-1,v=>statusOf(v).frost=2);break;
   case 'pine':{
     const step=dashLength(angle,10),dx=Math.cos(angle)*step,dy=Math.sin(angle)*step;
     if(!p.flight.active){if(p.dungeon)arenaMove(p,dx,dy);else movePlayer(dx,dy)}
     cut(current,'lance',56,.23);area(current,56,1.35,9,4,.62);break
   }
   case 'town':case 'mountain':case 'ruins':{
     const heavy=id==='town',spin=id==='mountain',r=heavy?58+i*15:spin?55:45;
     cut(current,heavy?'quake':spin?'spin':'twin',r,heavy?.65:.32);
     area(current,r,heavy?2.6:spin?1.58:1.07,heavy?9:12,heavy?17:spin?7:2,heavy||spin?-1:-.2,
       v=>{if(last&&id==='ruins')p.spirit=Math.min(maxSpirit(),p.spirit+3)});
     break
   }
   case 'sect':case 'sea':case 'abyss':{
     const serpent=id==='abyss',sea=id==='sea';
     const {tip,hits}=rayHits(serpent?74:sea?125:160,sea?8:serpent?5:6);
     armFX(id,serpent?'fang':sea?'surf':'cross',a,tip,sea?12:8,.46);
     for(const {v} of hits){
       const poison=hunt.poisons.get(v);
       if(serpent&&poison)hunt.poisons.delete(v);
       impact(v,serpent?(poison?5.7:3.3):sea?1.18:3.4,serpent?12:4)
     }
     if(!serpent&&(!sea||last))area(a,62,1.35,11,4,.05);
     break
   }
   case 'bow':case 'bolts':{
     const bow=id==='bow',start=arcPoint(a,angle+Math.PI/2,(i%2?-1:1)*(bow?3:1),bow?3:0);
     const delta={x:end.x-start.x,y:end.y-start.y,z:end.z-start.z};
     const length=Math.hypot(delta.x,delta.y,delta.z)||1;
     if(!world3.clear(a,start))break;
     const shot={...start,id,kind:'bolt',thick:1.25,color:signatures[id][3],life:(bow?174:152)/325,
       vx:325*delta.x/length,vy:325*delta.y/length,vz:325*delta.z/length,
       origin:start,hit:new Set(),scene:sceneKey(),damage:power*(bow?.51:.59),special:true};
     hunt.shots.push(shot);break
   }
   case 'thunder':case 'forbidden':case 'snow':{
     const cannon=id==='forbidden',ice=id==='snow';
     const {tip,hits}=rayHits(cannon?245:ice?225:186,cannon?3:ice?2:1.35);
     if(cannon||ice){
       armFX(id,cannon?'plasma':'glacier',a,tip,8,.72);
       for(const {v} of hits){impact(v,cannon?6.25:4.35,cannon?31:11);if(ice)statusOf(v).frost=4}
     }else{
       const target=hits[0]?.v;
       armFX(id,'arc',a,target?world3.point(target):tip,6,.48);
       if(!target)break;
       impact(target,3.25,13);let prev=target;
       const visited=new Set([target]);
       for(let j=0;j<4;j++){
         const next=targets.filter(v=>!visited.has(v)&&v.hp>0&&world3.distance(v,prev)<68&&world3.los(prev,v))
           .sort((x,y)=>dist(prev,x)-dist(prev,y))[0];
         if(!next){if(j===0&&target.hp>0)impact(target,1.28);break}
         armFX(id,'arc',world3.point(prev),world3.point(next),5,.52);
         impact(next,1.8);visited.add(next);prev=next
       }
     }
     break
   }
   case 'valley':
     armFX(id,'bloom',a,a,49,.84);area(a,49,.81);
     if(dist(p,a)<49&&world3.clear(world3.point(p),a))p.hp=Math.min(maxhp(),p.hp+maxhp()*.042);
     break;
   case 'wind':case 'secret':case 'forest':case 'book':case 'heaven':{
     const vortex=id==='secret',wind=id==='wind',fire=id==='forest',star=id==='heaven';
     const radius=vortex?39:wind?28:fire?31:star?28:23;
     const mult=vortex?(last?3.8:.4):wind?.69:fire?(i===0?2.3:.43):star?.67:1.58;
     const shape=vortex?(last?'collapse':'void'):wind?'cyclone':fire?'ember':star?'meteor':'storm';
     armFX(id,shape,end,end,radius,star?.39:.54);
     area(end,radius,mult,20,vortex&&last?16:1,-1,vortex||wind?pull:null);
     break
   }
 }
}


// Prioritise the soonest incoming cast. Rear and side warnings remain visible in first person.
function combatAlert(yaw){
 let urgent=null,nearest=Infinity;
 for(const e of combatTargets()){
   if(!e.cast||e.hp<=0||!threat(e)&&!p.dungeon||dist(e,p)>244)continue;
   if(e.cast.timer<nearest){urgent=e;nearest=e.cast.timer}
 }
 if(!urgent&&!hunt.noticeThreat)return;
 const angle=(urgent?targetAngle(urgent):hunt.incoming)+yaw+Math.PI/2;
 const x=VIEW_W*.5,y=VIEW_H*.5;
 const front=Math.cos(angle)>.72;
 const warn=urgent?.cast;
 const ink=warn&&nearest>.4?'#ffc961':'#ff695a';
 g.save();
 if(!front||!warn){
   g.translate(x,y);g.rotate(angle);g.translate(0,-Math.min(66,y*.37));
   g.fillStyle=ink;g.strokeStyle='#341622';g.lineWidth=2;
   g.beginPath();g.moveTo(-12,6);g.lineTo(0,-6);g.lineTo(12,6);g.lineTo(0,2);g.closePath();g.stroke();g.fill()
 }
 g.restore();
 if(!warn||!hunt.focus&&front)return;
 const where=front?'':Math.cos(angle)<-.63?'身後 · ':Math.sin(angle)>0?'右側 · ':'左側 · ';
 const cy=fieldView.y+fieldView.k*83;
 g.save();g.font='bold 13px sans-serif';g.textAlign='center';
 const msg=where+warn.name+'  '+Math.max(.1,nearest).toFixed(1)+'s';
 const w=g.measureText(msg).width+20;
 g.fillStyle='#201425e3';g.fillRect(x-w*.5,cy-14,w,23);
 g.fillStyle=ink;g.fillRect(x-w*.5,cy+7,w*(1-clamp(nearest/warn.total,0,1)),3);
 g.fillText(msg,x,cy+2);g.restore()
}

function weaponRange(){
 if(!touring)tourStart();
 if(p.dungeon||p.trial)return;
 rangePractice();const target=enemies.find(v=>v.practice);
 if(!target)return;
 // All three targets are in a safe training lane. They never fire or drop loot.
 enemies=enemies.filter(e=>!e.practice);
 for(const [i,dx,dy,h] of [[1,-34,-54,0],[2,0,-90,0],[3,46,-106,16]]){
   const pos={x:p.x+dx,y:p.y+dy};
   enemies.push({...target,...pos,hover:h,name:['','近靶','中靶','高靶'][i],rangeDummy:true,hits:0})
 }
 swapRelic('bolts');swapRelic('thunder');p.hunt.passive=true;
 for(const id in p.hunt.arts)p.hunt.arts[id]=0;
 for(const id in p.hunt.clips)p.hunt.clips[id]=RELICS[id].cap;
 hunt.load=0;aimMode=0;
 hunt.lesson=8;sceneCue=null;hud();renderDirty=true
}
function rangeHit(e,base){
 hunt.flash=.15;
 if(!e.rangeDummy)return;
 e.hits++;hunt.lesson=0;hunt.notice=2.3;hunt.loot=e.name+' · 命中 '+e.hits+' 次';
 damageTexts.push({...world3.point(e),z:world3.body(e).top+3,text:Math.round(base)+'',color:'#ffdf71',life:.76})
}
