// Map x,y are horizontal. z is world elevation, translated to Three.js Y only at render time.
const world3=(()=>{
 const {sin,cos,abs,min,max,floor,hypot,sqrt,atan2}=Math;
 function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
 const rivers=[612,1820,3820,5010];
 function channel(i,z){return rivers[i]+sin(z*.012+i)*21+sin(z*.004)*22}
 function wet(x,z){let d=999;for(let i=0;i<4;i++)if(abs(x-rivers[i])<140)d=min(d,abs(x-channel(i,z)));return d}
 function height(x,z){
   const plain=1-smooth(115,255,Math.hypot(x-births.genius.x,z-births.genius.y));
   const village=1-smooth(132,260,Math.hypot(x-births.common.x,z-births.common.y));
   const camp=1-smooth(130,220,Math.hypot(x-960,z-1080));
   const ridge=smooth(1220,1540,x)*(1-smooth(1600,2000,x));
   const coast=smooth(3840,4010,x)*(1-smooth(4620,4800,x))*(1-smooth(1330,1510,z));
   let h=17+12*sin(x*.019+sin(z*.012))+10*cos(z*.021)+7*sin(x*.041+z*.018)+
      49*ridge*(1+sin(z*.017))+(x>2180?47*sin((x-2180)*.006)**2*(1+cos(z*.012)):0);
   h+=102*smooth(300,40,z)+50*smooth(195,0,x);
   h=h*(1-plain-village-camp)+plain*32+village*14+camp*11;
   h=h*(1-coast)+coast*(6+17*sin(x*.018)*sin(z*.019));
   const yard=1-smooth(104,165,Math.hypot(x-2880,z-535));
   h=h*(1-yard)+yard*32;
   const d=wet(x,z);
   const approach=smooth(45,340,edgeRange(x,z));
   return (h*approach+9*(1-approach))*smooth(20,92,d)-5*(1-smooth(17,29,d))
 }
 // Sample the very same pair of triangles as the terrain mesh.
 const samples=new Map();
 function vertex(i,j){
   const key=i*100000+j;
   if(!samples.has(key)){
     if(samples.size>65000)samples.clear();
     samples.set(key,height(i*8,j*8))
   }
   return samples.get(key)
 }
 function ground(x,y){
   if(p?.dungeon)return 0;
   const i=floor(x/8),j=floor(y/8),a=x/8-i,b=y/8-j;
   const h=(1-max(a,b))*vertex(i,j)+min(a,b)*vertex(i+1,j+1)+
     (a>b?(a-b)*vertex(i+1,j):(b-a)*vertex(i,j+1));
   return max(h,wet(x,y)<49&&ROAD_Y.some(v=>abs(v-y)<17)?3.8:-1.5)
 }
 // Static solids have finite height. A high shot can go over an obstacle.
 function top(x,y,r=0){
   if(p?.dungeon)return 0;
   let z=ground(x,y);
   for(const b of buildings){
     const u=x-b.x-b.w/2,v=y-b.y-b.h/2;
     if(abs(u)>b.w/2+r+3||abs(v)>b.h/2+r+3)continue;
     const main=b.w>98,base=height(b.x+b.w/2,b.y+b.h/2);
     const roof=main&&abs(u)<b.w*.34+r&&abs(v)<b.h*.4+r?82:main?51:38;
     z=max(z,base+roof)
   }
   const ix=floor(x/80),iy=floor(y/80);
   for(let i=ix-1;i<=ix+1;i++)for(let j=iy-1;j<=iy+1;j++){
     const all=terrainIndex.get(i+','+j);if(!all)continue;
     for(const o of all){
       const w=(o.kind==='tree'?4:o.r)+r;
       if((x-o.x)**2+(y-o.y)**2>w*w)continue;
       const h=o.kind==='tree'?42*(.61+.55*terrainNoise(o.x,o.y)):rockTop(o);
       z=max(z,height(o.x,o.y)+h)
     }
   }
   return z
 }
 function scale(e){
   if(e===p)return 1;
   if(e===petActor)return .62;
   if(e.companion)return .91;
   if(p.dungeon&&(e===p.dungeon.guard||e===p.dungeon.boss))return e===p.dungeon.guard?1.21:1.65;
   return e.species==='rabbit'?.52:.98
 }
 function feet(e){
   if(e===p){
     if(!p.dungeon&&p.flight?.active)return p.flight.z??ground(p.x,p.y)+(p.flight.walk?34:54);
     return ground(e.x,e.y)+jumpHeight()
   }
   return ground(e.x,e.y)+(e.hover||0)
 }
 function body(e){
   const k=scale(e),species=e===petActor?activePet()?.species:e.species;
   const human=e===p||e.human||e.companion||species==='human';
   const bird=['crow','phoenix'].includes(species);
   const bottom=feet(e)+(bird?(11+2*cos(last*.006))*k:0);
   const h=(human?26:bird?10:species==='bear'?17:14)*k;
   return {bottom,top:bottom+h,r:(human?4.5:6.3)*k,mid:bottom+h*.5}
 }
 function point(e){return {x:e.x,y:e.y,z:body(e).mid}}
 function distance(a,b){return hypot(a.x-b.x,a.y-b.y,body(a).mid-body(b).mid)}
 // Earliest contact time on a swept segment. Horizontal and vertical
 // intersections must overlap in time, even on a steeply pitched shot.
 function contact(a,b,target,width,thick){
   const shape=body(target),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   const x=a.x-target.x,y=a.y-target.y,r=shape.r+width;
   let lo=0,hi=1;
   const A=dx*dx+dy*dy,B=x*dx+y*dy,C=x*x+y*y-r*r;
   if(A<1e-10){if(C>0)return Infinity}
   else{
     const det=B*B-A*C;if(det<0)return Infinity;
     lo=max(lo,(-B-sqrt(det))/A);hi=min(hi,(-B+sqrt(det))/A)
   }
   const minZ=shape.bottom-thick,maxZ=shape.top+thick;
   if(abs(dz)<1e-9){if(a.z<minZ||a.z>maxZ)return Infinity}
   else{
     const t1=(minZ-a.z)/dz,t2=(maxZ-a.z)/dz;
     lo=max(lo,min(t1,t2));hi=min(hi,max(t1,t2))
   }
   return hi>=lo?lo:Infinity
 }
 // The crescent is a row of small swept volumes, matching the visible arc.
 // Its width extends to the sides, never in front of the leading edge.
 function waveNode(m,i){
   const norm=max(1,hypot(m.vx,m.vy)),u=m.vx/norm,v=m.vy/norm;
   const side=i*m.width*.24,lag=i*i*.43;
   return {x:-v*side-u*lag,y:u*side-v*lag}
 }
 function waveHit(a,b,m,target,wall){
   let t=wall,spot=null;
   for(let i=-4;i<=4;i++){
     const off=waveNode(m,i);
     const from={x:a.x+off.x,y:a.y+off.y,z:a.z},to={x:b.x+off.x,y:b.y+off.y,z:b.z};
     const f=contact(from,to,target,3,m.thick);
     if(f>=t)continue;
     const point=along(from,to,f);
     if(!clear(along(a,b,f),point)||!clear(point,{x:target.x,y:target.y,z:point.z}))continue;
     t=f;spot=point
   }
   return spot?{t,spot}:null
 }
 function along(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}}
 function obstruction(a,b,r=0){
   const steps=max(1,Math.ceil(hypot(b.x-a.x,b.y-a.y,b.z-a.z)/2));
   for(let j=1;j<=steps;j++){
     const t=j/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
     if(p.dungeon?(z<=r||combatBlocked(x,y,r)):z<=top(x,y,r)+r)return t
   }
   return Infinity
 }
 function clear(a,b){return obstruction(a,b)===Infinity}
 function los(a,b){return clear(point(a),point(b))}
 function vertical(v,z,band){const b=body(v);return b.bottom<=z+band&&b.top>=z-band}
 function melee(src,v,r,half=5){
   const a=point(src),b=body(v),d=hypot(src.x-v.x,src.y-v.y);
   if(d>r||!vertical(v,a.z,half))return false;
   return clear(a,{x:v.x,y:v.y,z:clamp(a.z,b.bottom+.5,b.top-.5)})
 }
 function stamp(q,o,t){
   const a=point(o);
   q.ox=a.x;q.oy=a.y;q.z=a.z;q.floor=feet(o);
   q.pitch=0;
   if(o!==p&&t&&Number.isFinite(t.x)){
     // Only direct ranged shots may be aimed up or down. Pitch is locked at wind-up.
     q.pitch=clamp(atan2(body(t).mid-a.z,max(1,dist(o,t))),-.36,.36)
   }
   return q
 }
 const falls=new Set(['lightning','swords','rain','rock']);
 function span(q){
   if(falls.has(q.mode))return [0,q.mode==='lightning'?87:65];
   if(q.mode==='slash')return [7,19];
   if(q.mode==='fire'||q.mode==='void')return [0,18];
   if(q.mode==='poison')return [0,9];
   return [0,6]
 }
 function field(q,v){
   const origin={x:q.ox??q.x,y:q.oy??q.y,z:q.z??ground(q.x,q.y)+12};
   const at=q.type==='multi'?q.circles.find(c=>dist(c,v)<=q.r):q;
   if(!at)return false;
   const groundZ=ground(at.x,at.y),base=falls.has(q.mode)?groundZ:q.floor??groundZ;
   const b=body(v),[low,high]=span(q);
   if(q.mode==='slash'){
     if(!vertical(v,origin.z,6))return false;
     return clear(origin,{x:v.x,y:v.y,z:clamp(origin.z,b.bottom+1,b.top-1)})
   }
   if(q.mode==='charge')return vertical(v,origin.z,8)&&clear(origin,point(v));
   if(b.bottom>base+high||b.top<base+low)return false;
   if(falls.has(q.mode)){
     const hit={x:v.x,y:v.y,z:clamp(b.mid,base+1,base+high)};
     return clear({x:v.x,y:v.y,z:base+high},hit)&&clear({x:at.x,y:at.y,z:hit.z},hit)
   }
   const h=clamp(b.mid,base+1,base+high);
   return clear({x:at.x,y:at.y,z:h},{x:v.x,y:v.y,z:h})
 }
 function aim(angle,range=150){
   const from=point(p);
   if(aimMode===1)return 0;
   if(aimMode===2)return spatial?.aimPitch()||0;
   let best=null,score=Infinity;
   for(const e of combatTargets()){
     if(!canHit(e)||e.hp<=0)continue;
     const dx=e.x-p.x,dy=e.y-p.y,d=hypot(dx,dy),a=Math.cos(atan2(dy,dx)-angle);
     if(d<1||a<.971||d>range)continue;
     const value=d*(1+8*(1-a));if(value>=score||!los(p,e))continue;
     best=e;score=value
   }
   return best?clamp(atan2(body(best).mid-from.z,dist(best,p)),-1.23,1.23):0
 }
 function shot(src,ang,pitch,speed,mode){
   const v=cos(pitch)*speed;
   return {...point(src),vx:cos(ang)*v,vy:sin(ang)*v,vz:sin(pitch)*speed,thick:mode==='wave'?3.4:mode==='bolt'?2.8:1.25}
 }
 function travel(m,dt){
   const step=min(dt,max(m.life,0));m.life-=dt;
   const a={x:m.x,y:m.y,z:m.z};
   const b={x:a.x+m.vx*step,y:a.y+m.vy*step,z:a.z+m.vz*step};
   const wall=obstruction(a,b,min(m.thick,1.6));
   return {a,b,wall}
 }
 function finish(m,path,t=Infinity){
   const stop=min(t,path.wall);
   Object.assign(m,along(path.a,path.b,min(1,stop)));
   if(stop<=1)m.life=0;
   if(path.wall<=1&&path.wall<=t)impactFX(m.x,m.y,'#fbe3b2',5,m.z)
 }
 function fly(dx,dy){
   const f=p.flight,n=max(1,Math.ceil(hypot(dx,dy)/3)),ox=p.x,oy=p.y;
   f.z??=feet(p);
   const open=(x,y)=>top(x,y,4)<f.z-.4;
   let ix=0,iy=0;
   for(let j=0;j<n;j++){
     const x=ox+dx*((ix+1)/n),y=oy+dy*((iy+1)/n);
     if(open(x,p.y)){p.x=x;ix++}
     if(open(p.x,y)){p.y=y;iy++}
   }
   if(!blocked(p.x,p.y,8)){f.lastX=p.x;f.lastY=p.y}
 }
 function altitude(dir,dt){
   const f=p.flight;
   if(!f.active)return;
   const base=ground(p.x,p.y),bottom=max(base+2,top(p.x,p.y,4)+.6);
   f.z=clamp(feet(p)+dir*dt*75,bottom,max(bottom,base+215))
 }
 return {smooth,channel,wet,height,ground,rivers,top,scale,feet,body,point,distance,contact,waveNode,waveHit,along,obstruction,clear,los,vertical,melee,stamp,span,field,aim,shot,travel,finish,fly,altitude}
})();
let aimMode=0;


function shootArrow3D(angle,speed,life,damage,extra={}){
 const pitch=huntPitch(angle,speed*life);
 arrows.push({...launchPoint(world3.shot(p,angle,pitch,speed,'arrow')),skin:castStyle.style,life,damage,zone:combatZone(),...extra})
}
function advanceArrows3D(dt){
 for(let i=arrows.length-1;i>=0;i--){
   const m=arrows[i];
   // Discard an old in-flight arrow from a pre-3D save instead of guessing its height.
   if(!Number.isFinite(m.z)||combatZone()!==m.zone){arrows.splice(i,1);continue}
   const path=world3.travel(m,dt);
   let victim=null,first=path.wall;
   for(const e of combatTargets()){
     if(!canHit(e)||e.hp<=0)continue;
     const t=world3.contact(path.a,path.b,e,1.25,m.thick);
     if(t<first){victim=e;first=t}
   }
   world3.finish(m,path,first);
   if(victim){
     if(m.artKey)creditArt(m.artKey,m.artSerial);
     weaponImpact("bow",m);strike(victim,m.damage,{id:"bow"});collectKills();hud()
   }
   if(m.life<=0)arrows.splice(i,1)
 }
}
function advanceMissiles3D(dt,scene){
 for(const m of [...missiles]){
   if(m.scene!==scene||!validSource(m.src)){m.life=0;continue}
   const path=world3.travel(m,dt),{a,b,wall}=path;
   const width=m.mode==='wave'?m.width:m.thick;
   const targets=artVictims(m.src,m.chosen,b.x,b.y,Math.hypot(b.x-a.x,b.y-a.y)+width+20);
   if(m.src!==p&&petActor&&activePet()&&!m.petHit&&validVictim(m.src,p,m.chosen))targets.push(petActor);
   const hits=[];
   for(const v of targets){
     if(m.hits.has(v))continue;
     if(m.mode==='wave'){
       const hit=world3.waveHit(a,b,m,v,wall);
       if(hit)hits.push({...hit,v});
       continue
     }
     const t=world3.contact(a,b,v,width,m.thick);
     if(t>=wall||!Number.isFinite(t))continue;
     const spot=world3.along(a,b,t);
     hits.push({t,v,spot})
   }
   hits.sort((a,b)=>a.t-b.t);
   let end=Infinity;
   for(const {t,v,spot} of hits){
     m.hits.add(v);
     if(v===petActor){m.petHit=true;petDamage(m.base,m.src.realm)}
     else battleHit(m.src,v,m.base,{...m.q,...spot},m.chosen,m.credit);
     impactFX(spot.x,spot.y,m.color,16,spot.z);
     if(p.hp<=0)return false;
     if(!m.pierce){end=t;break}
   }
   world3.finish(m,path,end);
   m.trail-=dt;
   if(m.trail<=0){m.trail=.05;impactFX(m.x,m.y,m.color,2,m.z)}
 }
 missiles=missiles.filter(m=>m.life>0);
 return true
}
function chargeContact(e,v,q,x,y){
 const k=world3.scale(e),height=world3.body(e).mid-world3.feet(e);
 const front={x:e.x+Math.cos(q.a)*15*k,y:e.y+Math.sin(q.a)*15*k,z:world3.body(e).mid};
 const start={x,y,z:world3.ground(x,y)+(e.hover||0)+height};
 return world3.contact(start,front,v,q.w,height)<Infinity&&world3.los(e,v)
}
function rangePractice(hill=false){
 if(!touring||p.trial||p.dungeon)return;
 tourWarp('sect');tourWeapon('bow');hunt.focus=false;
 p.x=hill?3048:2880;p.y=hill?634:579;facing=-Math.PI/2;p.cd=0;aimMode=hill?0:1;aimLabel();
 const dummy={human:true,zone:'sect',origin:'sect',realm:4,state:'pursuit',name:'試射傀儡',kind:'試射傀儡',look:'elder',
   npcWeapon:'bow',practice:true,hill,tracking:false,x:p.x,y:hill?530:489,hp:100000,max:100000,atk:1,cd:1,hover:hill?0:35,cast:null,wind:0,hit:0};
 enemies.push(dummy);revealFog();hud();
 say(hill?'第一箭沿坡頂平射，第二箭鎖定你的位置。紅線出現後向左右走。':'站著躲高箭，跳起躲低箭。點「平射」切換瞄準方式。')
}
function practiceTick(e,dt){
 if(!touring||dist(p,e)>200){e.cast=null;return}
 if(e.cast){
   e.cast.timer-=dt;
   if(e.cast.timer<=0){
     launchArt(e,e.cast,maxhp()*.05,null,p);
     e.cast=null;e.cd=1.35;e.switchAt=.68;playSfx('bow')
   }
 }else{
   e.cd-=dt;
   if(e.switchAt!=null&&e.cd<e.switchAt){if(e.hill)e.tracking=!e.tracking;else e.hover=e.hover?0:35;e.switchAt=null}
   if(e.cd<=0){
     const flat=e.hill?!e.tracking:!!e.hover;
     const name=e.hill?(flat?'坡頂平射':'定點瞄準'):(flat?'高箭 · 離地 48':'低箭 · 離地 13');
     const q=prepareCast(e,p,{...NORMAL_ARTS.bow,wind:1.25,name});
     if(!e.hill||flat)q.pitch=0;
     else q.name+=' · '+Math.round(q.pitch*180/Math.PI)+'°';
     q.color=flat?'#63ffe5':'#ff7661';q.r=152;e.cast=q
   }
 }
}
function aimLabel(){
 const el=$('aimHeight');el.textContent=['自動','平射','視角'][aimMode];el.dataset.mode=aimMode;
}
function cycleAim(){
 if(hunt.focus){hunt.zoom=!hunt.zoom;fieldHUD();return}
 if(paused||!activeLife)return;
 aimMode=(aimMode+1)%3;aimLabel();
 say(['自動 · 朝準星附近的目標調整射角','平射 · 沿出手高度直射','視角 · 上下拖曳鏡頭，調整仰角或俯角'][aimMode])
}

// Predict a stationary player's exposure using the same swept shape as combat.
// This reads the locked launch angle, never re-aims after the telegraph.
function arrowWarning(q){
 const a={x:q.ox,y:q.oy,z:q.z},r=q.r*Math.cos(q.pitch);
 const dx=Math.cos(q.a),dy=Math.sin(q.a);
 const b={x:a.x+r*dx,y:a.y+r*dy,z:a.z+q.r*Math.sin(q.pitch)};
 const along=(p.x-a.x)*dx+(p.y-a.y)*dy;
 const lateral=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx);
 const t=world3.contact(a,b,p,1.25,1.25);
 const stop=world3.obstruction(a,b,1.25);
 if(t<stop)return '射線交會　向左右閃避';
 if(along<0||lateral>world3.body(p).r+1.25)return '已移出射線';
 if(along>r)return '在射程之外';
 if(stop*r<along)return '地形遮擋';
 const h=a.z+along*Math.tan(q.pitch),body=world3.body(p);
 return h>body.top?'掠過頭頂　高出 '+Math.round(h-body.top):'從腳下穿過　低於 '+Math.round(body.bottom-h)
}
