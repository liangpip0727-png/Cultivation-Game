// Field UI, recipe book and turntable share the same weapon definitions.
Object.assign(fieldIcons,relicGlyphs,{
 forgeKey:'M4 12H28L25 17H19L18 22 24 26H8L14 22 13 18H8ZM9 8 13 3 19 8M17 7 24 14',
 swapKey:'M4 10H27L21 4M27 22H4L10 28',
 focusKey:'M4 16H10M22 16H28M16 4V10M16 22V28M7 16A9 9 0 1 1 25 16 9 9 0 1 1 7 16M15 16H17',
 sealKey:'M3 16 16 3 29 16 16 29ZM9 16 16 9 23 16 16 23ZM6 6H2V10M26 26H30V22',
 orderKey:'M5 3 13 8 20 8 27 3 26 20 16 29 6 20ZM10 13 13 16M22 13 19 16M14 21H18L16 23Z'
});
function mountHunt(ui){
 for(const [id,title] of Object.entries({techniqueKey:'武器絕技',forgeKey:'武庫',swapKey:'換武器',focusKey:'切換視角',sealKey:'契印收服',orderKey:'靈獸指令'})){
   const el=document.createElement('button');el.id=id;el.textContent=title;ui.append(el)
 }
 $('techniqueKey').onclick=useSignature;
 $('forgeKey').onclick=()=>forgeMenu();$('swapKey').onclick=quickSwap;$('focusKey').onclick=toggleFocus;
 $('sealKey').onclick=traceBeast;$('orderKey').onclick=orderBeast;
 for(const id of ['techniqueKey','forgeKey','swapKey','focusKey','sealKey','orderKey'])bindIndependentButton(id);
 ui.insertAdjacentHTML('beforeend','<div id="huntNotice"></div><div id="sightHint" hidden>滑動瞄準 · 紅色可命中 · 橙色有遮擋<br>長按攻擊 · 菱形鍵施放絕技</div><div id="targetRead"></div><div id="sight"><em></em><i></i><i></i><i></i><i></i><span></span></div>');
 window.addEventListener('keydown',ev=>{
   if(paused||ev.repeat||!activeLife||actionFor(ev.code))return;
   const fn={KeyL:useSignature,KeyZ:quickSwap,KeyV:toggleFocus,KeyB:()=>forgeMenu(),KeyC:traceBeast,KeyN:orderBeast,KeyX:beginReload}[ev.code];
   if(fn){ev.preventDefault();fn()}
 })
}
function huntHUD(){
 if(!p?.hunt||!$('forgeKey'))return;
 const r=heldRelic(),h=p.hunt,pet=activePet(),ui=$('fieldUI');
 ui.classList.toggle('scoped',hunt.focus);
 const key=$('forgeKey');
 rune(key,r?.id||p.weapon);key.style.setProperty('--blade',r?.color||'#ffd898');
 key.dataset.label=relicName(h.held);key.setAttribute('aria-label','武庫 · '+key.dataset.label);
 $('swapKey').dataset.label=h.other===h.held?'鍛造':'切換';
 $('focusKey').hidden=!rangedArm()||skyFailed;
 $('focusKey').dataset.label=hunt.focus?'第三人稱':'第一人稱';
 $('aimHeight').dataset.label=hunt.focus?(hunt.zoom?'還原':'放大'):['自動','平射','視角'][aimMode];
 const q=$('techniqueKey'),id=armId(),sig=signatures[id];
 rune(q,id);q.style.setProperty('--aura',sig[4]);q.setAttribute('aria-label','絕技 · '+sig[0]);
 $('sealKey').dataset.label=hunt.capture?(hunt.capture.hp<=hunt.capture.max*.3?'收服':'留手'):'契印';
 $('sealKey').classList.toggle('lit',!!hunt.capture);
 $('orderKey').dataset.label=!pet?'收服':hunt.assist?'召回':h.passive?'出擊':h.buddyCD>0?Math.ceil(h.buddyCD)+'s':'協戰';
 $('orderKey').classList.toggle('lit',!!hunt.assist);
 $('orderKey').hidden=!pet;
 $('sealKey').hidden=!!p.dungeon||p.realm<1;
 if(r&&!queuedArt)rune(attackStick,r.id);
 $('attackJoy').setAttribute('aria-label',queuedArt?'瞄準，放開施放':relicName(h.held)+' · 按住攻擊');
 $('aimHeight').hidden=r?r.close&&!['sect','sea','ruins'].includes(r.id):p.weapon==='book'||p.weapon==='sword'&&p.realm<1;
 huntReadout()
}
function huntReadout(){
 const r=heldRelic(),h=p.hunt;
 if(!h)return;
 const key=$('forgeKey'),val=hunt.load>0?'填裝 '+hunt.load.toFixed(1)+'s':r?.cap?'武庫   '+h.clips[r.id]+' / '+r.cap:'武庫  ·  '+(r?.action||'本命');
 if(key.dataset.info!==val){key.dataset.info=val;key.firstElementChild.dataset.info=val}
 const s=$('sight'),ray=hunt.reticle,m=ray?.victim,q=$('techniqueKey');
 const id=armId(),sig=signatures[id],cd=h.arts[id]||0;
 q.disabled=!!p.dungeon?.won||cd>0||attackLocked(p)||hunt.actionTime>0;
 const label=cd>0?cd.toFixed(1)+'s':sig[0];
 if(q.dataset.label!==label)q.dataset.label=label;
 q.style.setProperty('--cool',(cd/sig[1]*360).toFixed(0)+'deg');
 $('log').classList.toggle('quiet',!!sceneCue||hunt.focus||!!p.dungeon&&!!hunt.assist);
 s.classList.toggle('locked',!!m);
 s.classList.toggle('blocked',!!ray&&!m&&ray.wall<=1);
 s.classList.toggle('confirm',hunt.flash>0);
 s.classList.toggle('visible',hunt.focus);
 if(hunt.focus){
   const u=(VIEW_W*.5-fieldView.x)/fieldView.k+'px',v=(VIEW_H*.5-fieldView.y)/fieldView.k+'px';
   if(s.style.left!==u||s.style.top!==v){
     s.style.left=u;s.style.top=v;
     $('targetRead').style.left=u;$('targetRead').style.top='calc('+v+' + 25px)'
   }
 }
 const read=$('targetRead');
 read.hidden=!hunt.focus||!ray;
 if(!read.hidden){
   const info=m?.rangeDummy?m.name+' · '+m.hits+' 擊':m?(m===p.dungeon?.boss?BOSSES[p.dungeon.id].boss:m.name||m.kind||'目標')+'  ·  '+Math.ceil(m.hp/(m.max||m.maxhp||m.maxHp||m.hp)*100)+'%':ray.wall<=1?'地形遮擋':'射程';
   hudText('targetRead',info+'  '+ray.range+' 步');
   read.dataset.kind=m?'target':ray.wall<=1?'wall':'free'
 }
 $('fieldUI').classList.toggle('wounded',hunt.red>0);
 const notice=hunt.actionFlash>0?'✦ '+hunt.actionName:hunt.notice>0?hunt.loot:'';
 hudText('huntNotice',notice);
 const intro=$('sightHint');
 intro.hidden=!hunt.focus||!(hunt.lesson>0)
}
function forgeMenu(initial){
 if(!p?.hunt||!activeLife||p.hp<=0)return;
 const h=p.hunt;
 let selected=typeof initial==='string'&&RELICS[initial]?initial:
   p.dungeon?.won?p.dungeon.id:h.marked||relicKeys.find(i=>h.cores[i]&&!h.made[i])||(h.held!=='base'?h.held:'bolts');
 modal('<section id="forge"><div class="anvilLeft"><header><b>百鍊武庫</b><span id="stock"></span></header><div id="blueprints"></div><button id="nativeArm"></button></div><div class="anvilRight"><div id="forgeDetail"></div><div id="forgeActions"></div></div></section><button onclick="resumeGame()">返回遊戲</button>');
 const root=$('forge');
 function paint(message=''){
   const r=RELICS[selected],lv=h.made[selected],b=BOSSES[selected],own=h.held===selected,cost=craftCost(selected);
   root.style.setProperty('--tint',r.color);
   hudText('stock','靈晶 '+h.ore+'　獸骨 '+h.bone);
   $('blueprints').innerHTML=relicKeys.map(id=>{
     const v=RELICS[id],rank=h.made[id];
     const state=h.held===id?'手持':h.other===id?'備用':rank?'◆'.repeat(rank):canCraft(id)?'可造':'';
     return '<button data-recipe="'+id+'" aria-pressed="'+(id===selected)+'" style="--hue:'+v.color+'"><svg viewBox="0 0 32 32"><path d="'+relicGlyphs[id]+'"/></svg><span>'+v.name+'</span><small>'+state+'</small></button>'
   }).join('');
   hudText('nativeArm',itemTitle(p.weapon)+' · '+signatures[p.weapon][0]+'　'+(h.held==='base'?'使用中':'切回本命'));
   const stat=label=>'<span>'+label+'</span>';
   const material=(label,have,need)=>'<span class="'+(have>=need?'enough':'need')+'">'+label+' '+have+'/'+need+'</span>';
   const recipe=lv===3?'已達精鍊上限':material('靈晶',h.ore,cost.ore)+(cost.bone?material('獸骨',h.bone,cost.bone):'')+(r.core?material(r.core,h.cores[selected],1):'');
   $('forgeDetail').innerHTML='<div class="turntable"><canvas id="relicView" width="288" height="288"></canvas><div><small>'+r.type+'　／　'+r.action+'</small><b>'+r.name+'</b><em>'+(lv?'◆'.repeat(lv):'未鍛造')+'</em></div></div>'+
     '<div class="relicStats">'+stat('每擊 '+Math.round(relicPower(r,lv||1)*r.m))+stat('間隔 '+r.cd+' 秒')+stat('射程 '+r.range)+(r.cap?stat('裝填 '+r.cap):'')+'</div>'+
     '<p class="moveText"><strong>'+signatures[selected][0]+' · '+signatures[selected][1]+' 秒</strong> '+signatures[selected][2]+'</p><div class="materials">'+recipe+'</div><p class="source">'+(message||(b?b.boss+' · '+r.desc:r.desc))+'</p>';
   const btn=(id,label,muted)=>'<button data-forge="'+id+'" '+(muted?'disabled':'')+'>'+label+'</button>';
   $('forgeActions').innerHTML=(lv?btn('wear',own?'手持中':'裝備',own):'')+(lv<3?btn('craft',lv?'精鍊':'鍛造並裝備',!canCraft(selected)):'')+
     (b&&!p.dungeon&&!p.trial?btn('track',touring?'挑戰首領':'追蹤首領'):'')+btn('back','返回');
   const canvas=$('relicView');let turn=.45,drag=null;
   const render=()=>{
     if(!spatial&&!skyFailed)draw();
     if(!spatial)return;
     const img=spatial.relicPreview(r,lv||1,turn),ctx=canvas.getContext('2d');
     ctx.clearRect(0,0,288,288);ctx.drawImage(img,0,0,288,288)
   };
   canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
   canvas.onpointermove=e=>{if(drag==null)return;turn+=(e.clientX-drag)*.023;drag=e.clientX;render()};
   canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;render()
 }
 function operate(el){
   if(!el||el.disabled)return;
   const {recipe,forge}=el.dataset;
   if(recipe){selected=recipe;paint();return}
   if(el.id==='nativeArm'){swapRelic('base');resumeGame();return}
   if(forge==='craft'){if(forgeRelic(selected))paint('鍛造完成 · 已裝備 '+RELICS[selected].name+'，按切換可換回上一把。');return}
   if(forge==='wear'){swapRelic(selected);resumeGame();return}
   if(forge==='track'){
     if(touring){swapRelic(selected);arenaTrial(selected)}else huntTrophyTarget(selected);
     return
   }
   if(forge==='back')resumeGame()
 }
 root.onclick=e=>operate(e.target.closest('button'));
 touchActions(root,operate);paint()
}

// Android may omit the synthesized click immediately after dragging a key
// or the turntable. Keep keyboard clicks and mouse gestures native.
function touchActions(root,action){
 let held=null;
 root.addEventListener('pointerdown',ev=>{
   const b=ev.target.closest('button');
   if(ev.pointerType!=='touch'||!b||b.disabled||held)return;
   held={id:ev.pointerId,b,x:ev.clientX,y:ev.clientY}
 });
 root.addEventListener('pointerup',ev=>{
   if(held?.id!==ev.pointerId)return;
   const {b,x,y}=held;held=null;
   if(!root.isConnected||b.disabled||!paused||Math.hypot(x-ev.clientX,y-ev.clientY)>14)return;
   if(!b.contains(document.elementFromPoint(ev.clientX,ev.clientY)))return;
   ev.preventDefault();panelPressed=false;action(b)
 });
 root.addEventListener('pointercancel',e=>{if(held?.id===e.pointerId)held=null});
 root.addEventListener('click',e=>{
   if(e.pointerType==='touch'&&e.target.closest('button')){e.preventDefault();e.stopImmediatePropagation()}
 },true)
}
