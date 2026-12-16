// Gameplay uses one logical landscape. Convert the two sticks and the free
// camera from viewport coordinates even when Android keeps portrait lock.
const fieldView={w:844,h:390,k:1,turn:false,x:0,y:0};
const fieldIcons={
 sword:'M5 26 11 20 M6 16 16 26 M10 19 24 4 29 3 28 8 14 22 M14 18 25 7 M4 25 7 28 4 30 2 28Z',
 bow:'M4 4Q20 1 24 11T28 28L4 4ZM3 29 28 4M21 5 28 4 27 11M9 23 4 23 2 27M9 23 9 28 5 30',
 book:'M16 10Q10 5 3 7V25Q10 23 16 28 22 23 29 25V7Q23 5 19 8 M16 28V20M19 2 12 13H18L14 21 23 10H17Z',
 hop:'M18 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M6 5 12 11 18 12 27 9M16 12 12 18 20 19 23 25M13 17 9 24 3 24 M3 29H14 M5 15V9M2 12 5 9 8 12',
 evade:'M18 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M9 15 16 11 21 16 28 13 M16 12 12 19 20 21 18 28 M12 19 9 24 3 26 M2 10H9M3 16H6M1 20H7',
 interact:'M10 19 7 15Q3 12 3 16L10 27Q12 30 21 28L27 22V13Q25 10 23 13V16 11Q21 8 19 11V15 9Q17 6 15 9V15 5Q12 1 10 5ZM3 6 6 8M22 3 20 6',
 stride:'M4 23Q12 23 14 17C8 16 10 11 14 12 16 5 24 6 24 13 32 12 32 21 25 21H11M19 15H24M4 28H20 M7 16H3 M9 7 6 4',
 rise:'M6 20 16 10 26 20 M9 26 16 19 23 26M8 5H24',
 sink:'M6 12 16 22 26 12 M9 6 16 13 23 6M8 27H24',
 flightQuick:'M3 22 22 10 30 9 23 16 3 22ZM8 14 14 23M7 26 22 22M19 27 26 25 M13 5Q21 7 14 10H4',
 land:'M16 3V20M9 14 16 21 23 14 M4 26Q10 23 16 26T28 26',
 stealthQuick:'M3 16Q16 0 29 16Q16 32 3 16ZM11 16a5 5 0 1 0 10 0 5 5 0 1 0-10 0M5 28 27 4',
 dashQuick:'M3 11H17C26 11 23 1 17 6M1 16H26C33 16 30 7 26 10M7 21H19C26 21 24 30 18 27',
 center3:'M5 12V5H12M20 5H27V12M5 20V27H12M20 27H27V20M10 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0M16 15V17',
 aimHeight:'M4 24 25 6M17 6H26V15 M4 24H29M14 24Q15 19 11 18M4 18V24',
 fullView:'M4 13V5H13M19 5H28V13M4 19V27H13M19 27H28V19',
 moreQuick:'M4 6H28M4 16H28M4 26H28M10 3V9M23 13V19M13 23V29',
 petQuick:'M8 26Q5 23 11 18Q16 10 21 18T24 26C21 29 19 25 16 25S10 29 8 26ZM3 14a2 3 0 1 0 4 0 2 3 0 1 0-4 0M10 8a2 3 0 1 0 4 0 2 3 0 1 0-4 0M18 8a2 3 0 1 0 4 0 2 3 0 1 0-4 0M25 14a2 3 0 1 0 4 0 2 3 0 1 0-4 0',
 gearMenu:'M6 13Q6 7 11 7H21Q26 7 26 13V27H6ZM11 7V4H21V7M6 14Q16 20 26 14M13 16V21H19V16M5 16H3V25H6M27 16H29V25H26',
 storyQuick:'M5 6Q5 3 8 3H25Q29 3 27 9H23M23 7V26Q23 29 19 29H6Q2 29 3 23H19Q18 29 21 29M6 22V7M11 10H19M11 16H16',
 roam:'M2 25 12 10 17 17 22 7 30 25ZM8 25 14 18 20 25M3 6H8M22 3V6',
 cultivate:'M16 4Q6 15 16 24 26 15 16 4ZM10 14 3 11Q3 23 16 25 29 23 29 11L22 14M6 28H26',
 breakthrough:'M16 2 24 14 16 25 8 14ZM16 7V19M5 16 2 20 11 29 M27 16 30 20 21 29',
 food:'M4 17H28Q27 25 16 26 5 25 4 17ZM11 29H21M9 13C4 8 13 9 9 5M16 13C11 7 20 9 16 3M23 13C18 8 27 9 23 5',
 healQuick:'M11 3H21V7H11ZM13 7V12Q4 15 6 24Q8 29 16 29 24 29 26 24 28 15 19 12V7M12 21H20M16 17V25',
 slash:'M3 25Q9 9 28 4 16 10 11 22L16 18Q13 23 6 28L8 22ZM17 25 26 16M20 27 29 20',
 fan:'M3 23 5 10 10 15 16 3 22 15 27 10 29 23Q16 14 3 23ZM9 26Q16 21 23 26M14 28H18',
 burst:'M16 2 20 11 30 16 20 20 16 30 12 20 2 16 12 11ZM6 6 9 9M23 9 26 6M6 26 9 23M23 23 26 26',
 bolt:'M19 2 6 18H14L11 30 27 12H18ZM4 8 8 10M26 23 29 25',
 arrows:'M4 13 7 6 12 12M7 7 11 27 M12 9 16 3 20 9M16 4V27 M20 12 25 6 28 13M25 7 21 27',
 rain:'M3 25Q15 18 29 25M10 4V18L6 14M10 18 13 14M22 4V18L18 14M22 18 26 14M16 8V21',
 skillPage:'M4 11 16 4 28 11 16 18ZM4 17 16 24 28 17M7 24 16 29 25 24'
};
const runeCache=new Map();
function rune(el,id){
 if(el.dataset.rune===id)return;
 if(!runeCache.has(id)){
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="'+fieldIcons[id]+'" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" fill="none"/></svg>';
   runeCache.set(id,'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")')
 }
 el.style.setProperty('--rune',runeCache.get(id));el.dataset.rune=id
}
const fieldKeys={
 techniqueKey:'武器絕技',joystick:'移動',attackJoy:'攻擊',hop:'跳躍',evade:'踏影',interact:'互動',
 skill0:'武技一',skill1:'武技二',skill2:'武技三',skillPage:'翻頁',healQuick:'回春丹',
 food:'進食',cultivate:'修煉',breakthrough:'突破',stride:'踏空',flightQuick:'御劍',
 stealthQuick:'隱息',dashQuick:'疾步'
};
function locations(w,h){
 const bar=(w-490)/2+210;
 return {
 joystick:[99,h-90,120],attackJoy:[w-99,h-85,88],hop:[w-41,h-154,54],
 evade:[w-177,h-45,54],interact:[w-36,h-36,50],
 techniqueKey:[w-248,h-151,61],skill0:[w-239,h-78,57],skill1:[w-181,h-132,57],skill2:[w-116,h-171,57],
 skillPage:[w-243,h-23,40],healQuick:[bar+81,h-38,49],food:[bar+27,h-38,49],
 cultivate:[bar-81,h-38,49],breakthrough:[bar-27,h-38,49],
 stride:[182,h-127,48],flightQuick:[187,h-63,48],stealthQuick:[46,h-180,46],dashQuick:[110,h-184,46],
 rise:[w-41,h-154,54],sink:[w-177,h-45,54],center3:[w-200,91,40],aimHeight:[w-93,102,46],
 moreQuick:[w-110,33,42],gearMenu:[w-160,33,42],petQuick:[w-210,33,42],storyQuick:[w-260,33,42],
 forgeKey:[document.body.classList.contains('touring')?166:95,101,148,42],
 swapKey:[document.body.classList.contains('touring')?267:196,101,43],
 focusKey:[w-40,95,43],sealKey:[w-40,h-208,43],orderKey:[176,h-188,47],
 fullView:[w-150,96,40],roam:[49,99,68,36],mapQuick:[w-48,42,74]
 }
}
function fieldSpot(id,w,h,config){
 let [x,y,d,l=d]=locations(w,h)[id];
 const pos=config.landKeys?.[id];
 if(pos){x=pos[0]*w;y=pos[1]*h}
 const k=fieldKeys[id]?config.size/100:1;
 if(id==='sink')return fieldSpot('evade',w,h,config);
 if(id==='rise')return fieldSpot('hop',w,h,config);
 d*=k;l*=k;
 return [clamp(x,d/2+1,w-d/2-1),clamp(y,l/2+1,h-l/2-1),d,l]
}
function fieldPlace(el,id,w,h,cfg,scale=1){
 const [x,y,d,l]=fieldSpot(id,w,h,cfg);
 Object.assign(el.style,{left:x*scale+'px',top:y*scale+'px',width:d*scale+'px',height:l*scale+'px',opacity:fieldKeys[id]?cfg.opacity/100:1})
}
function fieldResize(){
 const ui=$('fieldUI');if(!ui)return;
 const game=$('game'),v=fieldView;
 const ww=document.documentElement.clientWidth,hh=window.innerHeight;
 const turn=hh>ww;
 const width=turn?hh:ww,height=turn?ww:hh;
 const changed=v.turn!==turn||v.width!==width||v.height!==height;
 Object.assign(v,{turn,width,height});
 game.classList.toggle('sideways',turn);
 Object.assign(game.style,{width:width+'px',height:height+'px',transform:turn?'translateX('+ww+'px) rotate(90deg)':'none'});
 const safe=getComputedStyle($('safeArea'));
 const insets=['Top','Right','Bottom','Left'].map(s=>parseFloat(safe['padding'+s])||0);
 const [t,r,b,l]=turn?[insets[1],insets[2],insets[3],insets[0]]:insets;
 v.x=l;v.y=t;v.k=Math.min(1.5,(width-l-r)/748,(height-t-b)/350);
 v.w=(width-l-r)/v.k;v.h=(height-t-b)/v.k;
 Object.assign(ui.style,{width:v.w+'px',height:v.h+'px',left:l+'px',top:t+'px',transform:'scale('+v.k+')'});
 for(const id in locations(v.w,v.h))fieldPlace($(id),id,v.w,v.h,config);
 if(changed){resetJoy();resetAttackJoy();renderDirty=true;if(settingsDraft)fieldPreview()}
}
function stickInput(e,pad,knob,origin=null){
 const b=pad.getBoundingClientRect(),v=fieldView;
 // The attack thumb can land anywhere on the icon. Only subsequent travel
 // indicates an intended direction. The walking stick stays fixed at centre.
 const x=e.clientX-(origin?.x??b.left+b.width/2),y=e.clientY-(origin?.y??b.top+b.height/2);
 const dx=(v.turn?y:x)/v.k,dy=(v.turn?-x:y)/v.k;
 const len=Math.hypot(dx,dy),radius=Math.max(6,(pad.offsetWidth-knob.offsetWidth)/2-3);
 const s=Math.min(1,radius/Math.max(1,len));
 knob.style.transform='translate('+dx*s+'px,'+dy*s+'px)';
 return {dx,dy,len,radius}
}
function fieldPreview(){
 const host=$('layoutPreview');if(!host)return;
 const {w,h}=fieldView;host.style.aspectRatio=w+'/'+h;
 for(const el of host.querySelectorAll('[data-control]')){
   const id=el.dataset.control;
   fieldPlace(el,id,w,h,settingsDraft,host.clientWidth/w);el.classList.toggle('selected',id===selectedControl)
 }
}
async function fullGame(){
 try{
   if(document.fullscreenElement){await document.exitFullscreen();return}
   await document.documentElement.requestFullscreen?.({navigationUI:'hide'});
   if(document.fullscreenElement)await screen.orientation?.lock?.('landscape')
 }catch{say('可橫放手機遊玩，若鎖定直向，遊戲也會自動轉成橫版。')}
 finally{fieldResize()}
}
function setupField(){
 const game=$('game');
 game.insertAdjacentHTML('beforeend','<div id="safeArea"></div><div id="fieldUI"><div id="bearing"><div id="rose"></div><b id="landName"></b><span id="climate"></span></div><button id="fullView">全螢幕</button><div id="dot"></div></div>');
 const ui=$('fieldUI');mountHunt(ui);
 for(const id of ['hud','log','objective',...Object.keys(locations(800,390))]){
   const el=$(id);ui.append(el);
   if(id==='hud'||id==='log'||id==='objective')continue;
   if(id==='joystick')continue;
   if(id==='attackJoy'){el.setAttribute('role','button');continue}
   const title=fieldKeys[id]||el.textContent;
   el.title=title;el.setAttribute('aria-label',title);
   el.classList.add('disc');
   if(fieldIcons[id])rune(el,id);
   if(!['mapQuick','skill0','skill1','skill2','evade','hop','sink','rise'].includes(id))el.dataset.label=title
 }
 $('forgeKey').insertAdjacentHTML('beforeend','<span></span>');
 $('fullView').onclick=fullGame;
 for(const id of ['hop','stride','aimHeight','roam','center3'])bindIndependentButton(id);
 $('mapQuick').replaceChildren();$('mapQuick').setAttribute('aria-label','天下輿圖');
 window.addEventListener('orientationchange',()=>requestAnimationFrame(fieldResize));
 document.addEventListener('fullscreenchange',fieldResize);
 window.visualViewport?.addEventListener('resize',fieldResize);
 fieldResize()
}
function fieldHUD(){
 const ui=$('fieldUI');if(!ui||!p)return;
 ui.classList.toggle('airborne',p.flight.active);
 ui.classList.toggle('ready',p.xp>=need());
 ui.classList.toggle('hungry',p.realm<4&&p.hunger<20);
 const w=p.weapon,zone=zoneAt(p.x,p.y);
 rune(attackStick,queuedArt?'burst':heldRelic()?.id||w);
 rune($('flightQuick'),p.flight.active?'land':'flightQuick');
 const set=(id,label)=>{const el=$(id);if(el.dataset.label!==label)el.dataset.label=label};
 set('flightQuick',p.flight.active?'降落':'御劍');
 set('cultivate',$('cultivate').textContent);
 set('aimHeight',['自動','平射','視角'][aimMode]);
 set('healQuick',p.healCd>0?Math.ceil(p.healCd)+'s':'丹 ×'+p.healStock);
 set('stealthQuick',p.stealth?'解除':p.stealthCd>0?Math.ceil(p.stealthCd)+'s':'隱息');
 set('dashQuick',p.hasteTime>0?'疾行':p.hasteCd>0?Math.ceil(p.hasteCd)+'s':'疾步');
 set('skillPage',(p.skillPage+1)+'/3');
 for(let i=0;i<3;i++){
   const b=$('skill'+i),idx=p.skillPage*3+i,a=WEAPON_SKILLS[w][idx],cd=p.skillCd[w+idx];
   rune(b,({sword:['slash','fan','sword'],bow:['bow','arrows','rain'],book:['bolt','burst','rain']})[w][i]);
   b.hidden=!a;
   set(b.id,!a?'':cd>0?Math.ceil(cd)+'s':p.realm<a.rank?realms[a.rank]:!knowsArt(w,idx)?'未習得':a.name);
   b.classList.toggle('cool',cd>0)
 }
 huntHUD();hudText('landName',zone.name);
 hudText('climate',(zone===BEYOND?'黑霧':zone.safe&&!sectHostileHere()?'安全':'野外')+' · '+dayPhase(p).name+' · '+weatherName(p.weather.kind)+(config.showFPS?' '+Math.round(displayFPS)+' FPS':''));
 function sectHostileHere(){return zone.id==='sect'&&(p.route==='demon'||p.sectWanted)}
}
function fieldCompass(yaw){
 const deg=Math.round((360-yaw*180/Math.PI%360)%360);
 hudText('rose',['北','東北','東','東南','南','西南','西','西北'][Math.round(deg/45)%8]+' '+String(deg%360).padStart(3,'0')+'°');
}
function tapBearing(){
 const assisted=huntBearing();if(assisted!=null)return assisted;
 const base=spatial?-spatial.angle()-Math.PI/2:facing;
 if(!p||p.weapon!=='sword'&&aimMode!==0)return base;
 let best=Infinity,aim=base;
 const r=queuedArt?160:p.weapon==='sword'?34:112;
 for(const v of combatTargets()){
   if(v.hp<=0||!canHit(v)||!p.dungeon&&!threat(v)&&!v.practice&&v.human)continue;
   const d=dist(p,v);if(d>r)continue;
   const angle=Math.atan2(v.y-p.y,v.x-p.x),alignment=Math.cos(angle-base);
   if(d>34&&alignment<.55)continue;
   const score=d*(1+.4*(1-alignment));
   if(score>=best||!world3.los(p,v))continue;
   if(r===34&&!world3.melee(p,v,r,6))continue;
   best=score;aim=angle
 }
 return aim
}
let pressTime=0,pressOrigin=null;
function fieldAttack(){
 if(queuedArt||p.cd>0)return;
 if(attackId===null){if(keys.attack)attack(hunt.focus?tapBearing():facing);return}
 if(pressTime&&performance.now()-pressTime<85)return;
 pressTime=0;attack(aimActive?aimAngle:tapBearing())
}
function fieldMini(){
 const v=fieldView;
 g.save();g.translate(v.x+(v.w-48)*v.k,v.y+42*v.k);g.scale(1.15*v.k,1.15*v.k);
 g.translate(36-VIEW_W,-36);drawMiniMap();g.restore()
}

// Tap to arm an art, or aim directly from its button. Capture belongs to
// one pointer only. A pause, rotation or cancelled touch must not cast.
let artDrag=null;
function cancelArtDrag(){
 const a=artDrag;if(!a)return;
 artDrag=null;a.b.classList.remove('pointer-held');
 if(a.b.hasPointerCapture(a.id))a.b.releasePointerCapture(a.id);
 if(a.moved){aimActive=false;clearQueuedArt();renderDirty=true}
}
function bindArtButton(id){
 const b=$(id),slot=Number(id.at(-1));
 b.addEventListener('pointerdown',e=>{
   if(b.disabled||paused||!activeLife||artDrag||attackId!==null||e.button!==0)return;
   e.preventDefault();
   artDrag={b,id:e.pointerId,x:e.clientX,y:e.clientY,weapon:p.weapon,index:p.skillPage*3+slot,moved:false};
   b.classList.add('pointer-held');b.setPointerCapture(e.pointerId)
 });
 function aim(e){
   const a=artDrag;if(!a||a.id!==e.pointerId)return;
   if(paused||b.disabled||p.weapon!==a.weapon||a.index!==p.skillPage*3+slot){cancelArtDrag();return}
   const x=e.clientX-a.x,y=e.clientY-a.y;
   const pointing=Math.hypot(x,y)>12*fieldView.k;
   if(!a.moved&&!pointing)return;
   if(!a.moved){
     a.moved=true;queuedArt={weapon:a.weapon,index:a.index};updateCombatBar()
   }
   aimActive=pointing;
   if(pointing){
     if(hunt.focus){
       spatial.drag(e.clientX-(a.mx??a.x),e.clientY-(a.my??a.y));a.mx=e.clientX;a.my=e.clientY;
       aimAngle=huntBearing()
     }else aimAngle=(fieldView.turn?Math.atan2(-x,y):Math.atan2(y,x))-(spatial?.angle()||0);
     facing=aimAngle
   }
   renderDirty=true
 }
 b.addEventListener('pointermove',aim);
 b.addEventListener('pointerup',e=>{
   aim(e);
   const a=artDrag;if(!a||a.id!==e.pointerId)return;
   const fire=a.moved&&aimActive,angle=aimAngle;
   cancelArtDrag();
   if(fire)castWeaponSkill(a.index,angle);
   else if(!a.moved)selectWeaponArt(a.index)
 });
 for(const type of ['pointercancel','lostpointercapture'])b.addEventListener(type,e=>{
   if(artDrag?.id===e.pointerId)cancelArtDrag()
 });
 b.addEventListener('click',e=>{
   if(e.detail>0||e.pointerType){e.preventDefault();e.stopImmediatePropagation()}
 },true)
}
