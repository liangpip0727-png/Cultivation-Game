// The 3 slots and the input dispatcher share one list of permitted arts.
// Keys are globally stable. The two weapon techniques belong to a single arm,
// whereas learned skills and universal spells keep their cooldown across arms.
const followUps={
 sword:['掠影劍',5,'slash','掠過前方扇面，再斬出一道劍風。','cut'],
 bow:['追月矢',6,'arrows','月光貫穿一線，對第一個目標造成重擊。','pierce'],
 book:['紫霄印',7,'bolt','在準星處降下一道雷印，震傷周圍敵人。','storm'],
 pine:['回馬點星',5,'pine','槍尖連點兩次，第二擊重創架勢。','lunge'],
 bolts:['穿甲機關',6,'bolts','貫穿直線上的敵人，命中後補回三發。','carom'],
 wind:['千葉回風',7,'fan','將身側敵人捲入旋風，緩速兩秒。','whirl'],
 sect:['斷嶽拔劍',7,'slash','橫掃面前敵人，對破勢的首領追加傷害。','execute'],
 town:['巨靈鎮岳',8,'town','震碎腳下岩盤，大幅削減周圍敵人的架勢。','quake'],
 valley:['靈藤汲露',8,'valley','靈藤纏繞準星附近的敵人，命中時回復氣血。','drain'],
 forest:['炎狐散華',6,'forest','扇形烈火連燒兩次，近身命中更強。','blaze'],
 mountain:['開山墜',7,'mountain','向前劈落，引發兩道依次擴大的震波。','fault'],
 ruins:['弦月回斬',5,'ruins','旋刃環斬兩次，命中回復靈力。','moon'],
 abyss:['青鱗吐信',6,'abyss','向前刺出蛇影，留下可由萬蠱噬心引爆的毒印。','venom'],
 thunder:['九霄霹靂',6,'bolt','雷光貫穿直線，命中者在三秒內易傷。','spark'],
 sea:['定海潮音',7,'sea','推開身側浪牆，再以潮汐凍緩敵人。','tide'],
 secret:['隕星蝕',8,'secret','在落點引爆星核，兩次爆發逐次擴大。','nova'],
 snow:['雪落無聲',7,'rain','沿途升起寒晶，命中凍緩敵人三秒。','ice'],
 forbidden:['緋紅天幕',8,'forbidden','在準星處引爆紅蓮，命中時立刻完成填裝。','flare'],
 heaven:['星軌輪轉',8,'heaven','三次星落環繞落點，依次轟擊敵群。','stars']
};
const freeForms={
 seal:['大荒囚天指',12,'sealPalm','金指從天而降，鎮住落點周圍的敵人並削減架勢。','#ffcd73'],
 spring:['青木回春訣',21,'springBloom','回復自身 16% 氣血，氣血全滿時不消耗。','#97eabc'],
 mist:['玄霜結界',10,'mistStar','在身邊爆開霜環，凍緩附近敵人三秒。','#8eeaff'],
 sun:['焚陽印',9,'sunMark','在準星落點留下烈陽印，連續灼燒三次。','#ff9873']
};
Object.assign(fieldIcons,{
 sealPalm:'M9 16V6a2 2 0 0 1 4 0v10-2a2 2 0 0 1 4 0v2-1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5l-4 7H12L4 18Q3 14 9 19ZM17 4H29M19 8H27',
 springBloom:'M16 29C4 23 3 13 3 13Q10 13 16 22Q22 13 29 13S28 23 16 29ZM11 13Q10 9 16 3 22 9 21 13L16 19Z',
 mistStar:'M16 2V30M4 9 28 23M4 23 28 9M12 5 16 9 20 5M12 27 16 23 20 27M4 14 10 12 9 7M23 25 22 20 28 18M4 18 10 20 9 25M23 7 22 12 28 14',
 sunMark:'M16 2Q28 15 23 23 19 30 11 27 2 23 8 12L11 16Q17 10 16 2ZM12 25Q11 21 16 16 22 23 17 27M26 5V11M23 8H29'
});
function formFamily(id){
 if(id==='sword'||id==='sect')return 'sword';
 if(id==='bow'||id==='snow')return 'bow';
 if(id==='book'||id==='heaven')return 'book';
 return null
}
function formOptions(id=armId()){
 const [name,cd,desc,,,accent]=signatures[id],f=followUps[id];
 const opts=[
   {key:'sig_'+id,name,cd,desc,icon:id,color:signatures[id][4],tag:'專屬絕技',price:0},
   {key:'move_'+id,name:f[0],cd:f[1],icon:f[2],desc:f[3],move:f[4],color:accent,tag:'武器招式',price:0}
 ];
 for(const [key,[name,cd,icon,desc,color]] of Object.entries(freeForms)){
   opts.push({key,name,cd,icon,desc,color,tag:'通用神通',price:0,move:key})
 }
 const family=formFamily(id);
 if(family)WEAPON_SKILLS[family].forEach((a,i)=>{
   const key=family+i,price=artMana(a,key),known=knowsArt(family,i);
   const locked=p.realm<a.rank?realms[a.rank]+'解鎖':known?'':'功法店研習';
   const icon={arrow:'arrows',fan:'fan',multi:'rain',line:'slash',target:'burst',circle:'mistStar',cross:'bolt'}[a.type]||family;
   const shape={arrow:'朝準星射出 '+a.count+' 支箭',fan:'前方扇形',line:'向前直線',circle:'周身範圍',target:'準星落點',multi:'多處落點',cross:'十字範圍'}[a.type];
   opts.push({key,family,i,icon,locked,price,tag:weapons[family].name+'修武技',color:'#96dcff',
     name:a.name,cd:a.cd,desc:shape+' · '+masteryLabel(key)+' · 靈力 '+price})
 });
 return opts
}
function defaultForms(id=armId()){return ['sig_'+id,'move_'+id,'seal']}
function validFormKeys(keys,opts,id=armId()){
 const pool=new Set(opts.filter(a=>!a.locked).map(a=>a.key)),out=[];
 const fallback=defaultForms(id);
 for(let i=0;i<3;i++){
   const k=keys?.[i];
   out.push(pool.has(k)&&!out.includes(k)?k:null)
 }
 for(let i=0;i<3;i++)if(!out[i])out[i]=fallback.find(a=>!out.includes(a));
 return out
}
function equippedForms(){
 const id=armId(),opts=formOptions(id),keys=validFormKeys(p.hunt.forms?.[id],opts,id);
 return keys.map(k=>opts.find(a=>a.key===k))
}
function formTime(a){
 return a.key==='sig_'+armId()?p.hunt.arts[armId()]:(p.skillCd[a.key]||0)
}
function formReady(a){
 return !!(a&&!a.locked&&!formTime(a)&&p.hp>0&&!p.dungeon?.won&&!attackLocked(p)&&
   !(hunt.actionTime>0)&&p.spirit>=a.price)
}
function castSlot(slot,expected){
 if(!activeLife||!p||paused||!Number.isInteger(slot)||slot<0||slot>2)return false;
 const a=equippedForms()[slot];
 if(!formReady(a)||expected&&expected!==a.key)return false;
 if(a.family)return castWeaponSkill(a.i,hunt.focus?huntBearing():facing);
 if(!a.move)return useSignature();
 return castForm(a)
}
function paintSlots(){
 if(!p?.hunt)return;
 const slots=equippedForms();
 slots.forEach((a,i)=>{
   const b=$('skill'+i),cd=formTime(a),drag=artDrag?.moved&&artDrag.index===i;
   const label=cd>0?(cd<1?cd.toFixed(1):Math.ceil(cd))+'s':drag?'放開施展':p.spirit<a.price?'缺靈力':a.name;
   b.disabled=!formReady(a);
   if(b.dataset.label!==label)b.dataset.label=label;
   const info=a.name+(cd>0?' 冷卻 '+label:a.price?' 靈力 '+a.price:'');
   if(b.getAttribute('aria-label')!==info)b.setAttribute('aria-label',info);
   b.classList.toggle('skill-selected',!!drag);
   b.removeAttribute('aria-pressed');
   b.classList.toggle('cool',cd>0);
   b.style.setProperty('--ink',a.color);
   b.style.setProperty('--wait',Math.round(cd/a.cd*360)+'deg');
   b.dataset.form=a.key;
   rune(b,a.icon)
 })
}
function formSummary(){
 return '<h3>'+relicName(p.hunt.held)+' · 當前配招</h3>'+equippedForms().map((a,i)=>'<p>'+(i+1)+'　'+a.name+' · '+a.cd+' 秒<br><small>'+a.desc+'</small></p>').join('')
}
function formRange(form){
 if(form?.move==='seal'||form?.move==='sun')return 168;
 if(form?.family){
   const a=WEAPON_SKILLS[form.family][form.i];
   return ['target','multi'].includes(a.type)?135:a.r||176
 }
 return armRange()
}
function castForm(form){
 const id=armId(),move=form.move,heal=move==='spring';
 if(heal&&p.hp>=maxhp()){hunt.notice=1.2;hunt.loot='氣血已滿';return false}
 const reach=formRange(form);
 if(!heal&&!canStrikeHere(reach)){say('安全區內無法施展 '+form.name);return false}
 const angle=hunt.focus?huntBearing():facing,pitch=huntPitch(angle,reach);
 const ray=aimRay(reach,angle,pitch),a=ray.a,v=ray.victim,end=v?world3.point(v):ray.point;
 const power=heldRelic()?relicPower(heldRelic()):weaponDamage()*20/weapons[p.weapon].damage;
 p.skillCd[form.key]=form.cd;hunt.actionTime=.32;hunt.actionName=form.name;hunt.actionFlash=.9;
 if(!heal){p.combatLock=5;endStealth('施展 '+form.name)}
 clearQueuedArt();facing=slashAngle=angle;flash=.22;startArmMotion();p.cd=Math.max(.28,p.cd);
 hunt.recoil=.15;playSfx(heal?'reward':move==='seal'||move==='spark'?'thunder':rangedArm()?'stepWind':'sword');
 const [n,gap]=({stars:[3,.24],sun:[3,.54],fault:[2,.36],blaze:[2,.21],nova:[2,.44],lunge:[2,.14],moon:[2,.18]})[move]||[1,0];
 if(move==='seal')armFX(id,'heavenHand',end,end,32,.75);
 for(let i=0;i<n;i++)hunt.actions.push({id,move,reach,angle,pitch,a,end,power,i,n,delay:move==='seal'?.38:i*gap});
 stepSignatures(0);hud();persistLife();return true
}
function formPulse(job,tools){
 const {move,id,power,reach,a,end,i,angle}=job;
 const {impact,area,rayHits,current}=tools;
 function fx(shape,pt,r,time=.48){armFX(id,shape,pt,pt,r,time)}
 const chill=v=>{if(!v.practice)statusOf(v).frost=3};
 switch(move){
   case 'seal':
     area(end,32,4.1,26,21,-1,v=>{
       if(v.practice)return;
       statusOf(v).frost=2.2;
       if(!p.dungeon&&!v.caveGuard&&!v.relicUnit)applyStatus(v,'stun',p,power,end)
     });break;
   case 'spring':
     p.hp=Math.min(maxhp(),p.hp+maxhp()*.16);fx('spring',current,28,.95);break;
   case 'mist':fx('mist',current,48);area(current,48,1.95,15,7,-1,chill);break;
   case 'sun':fx('sun',end,27);area(end,27,1.05,19,2);break;
   case 'cut':
     fx('twin',current,35);area(current,35,1.61,13,5,-.1);
     {const {tip,hits}=rayHits(78,4);armFX(id,'cross',a,tip,7,.41);for(const {v} of hits)impact(v,1.13)}
     break;
   case 'whirl':fx('cyclone',current,47,.68);area(current,47,2.55,18,6,-1,v=>statusOf(v).frost=2);break;
   case 'execute':
     fx('spin',current,48);area(current,48,3.12,17,8,-.04,v=>{if(v.broken>0)impact(v,.8)});break;
   case 'quake':fx('quake',current,47);area(current,47,2.45,12,27);break;
   case 'drain':{
     let hit=false;fx('bloom',end,31,.68);
     area(end,31,2.32,19,4,-1,()=>hit=true);
     if(hit)p.hp=Math.min(maxhp(),p.hp+maxhp()*.09);break
   }
   case 'blaze':{
     const pt=arcPoint(current,angle,25);fx('ember',pt,27);
     area(current,59,1.03,17,3,.47,v=>{if(dist(v,p)<32)impact(v,.52)});break
   }
   case 'fault':fx('quake',current,37+i*21);area(current,37+i*21,1.64,14,8,.06);break;
   case 'moon':fx('twin',current,38);area(current,38,1.14,14,3,-1,()=>p.spirit=Math.min(maxSpirit(),p.spirit+3));break;
   case 'tide':fx('frost',current,55);area(current,55,2.94,16,6,-1,chill);break;
   case 'nova':fx(i?'collapse':'void',end,24+14*i);area(end,24+14*i,i?2.5:1.07,20,6);break;
   case 'flare':case 'stars':{
     const pt=move==='flare'?end:arcPoint(end,i*2.094,8);
     if(!world3.clear(end,pt))break;
     fx(i||move==='stars'?'meteor':'ember',pt,29,.63);
     area(pt,29,move==='stars'?1.17:3.12,20,4,-1,()=>{
       if(id==='forbidden'){p.hunt.clips[id]=RELICS[id].cap;if(hunt.loadId===id)hunt.load=0}
     });break
   }
   default:{
     const [shape,m,w,extra]={
       pierce:['lance',2,3,5],carom:['fang',2.43,3,6],lunge:['lance',1.28,5,i?15:2],
       venom:['fang',1.97,5,4],spark:['arc',2.31,4,5],ice:['glacier',2.65,4,6],
       storm:['storm',2.8,0,8]
     }[move];
     if(move==='storm'){fx(shape,end,31);area(end,31,m,20,extra);break}
     const {tip,hits}=rayHits(reach,w);armFX(id,shape,a,tip,9,.47);
     if(move==='carom'&&hits.length)p.hunt.clips[id]=Math.min(RELICS[id].cap,p.hunt.clips[id]+3);
     for(const {v} of hits){
       impact(v,m+(move==='pierce'&&v===hits[0].v?1:0),extra);
       if(move==='ice')chill(v);
       if(move==='spark')hunt.exposed.set(v,3);
       if(move==='venom'&&!v.practice)hunt.poisons.set(v,{ticks:4,cd:.52,damage:power*.19})
     }
   }
 }
}

function formsMenu(){
 if(!activeLife||!p?.hunt||p.hp<=0)return;
 const id=armId(),opts=formOptions(id),name=relicName(p.hunt.held);
 let draft=equippedForms().map(a=>a.key),index=0;
 modal('<section id="inscribe" aria-label="配置技能"><header><strong>配招</strong><span>'+name+'</span><button data-op="cancel" aria-label="關閉配招">×</button></header>'+
 '<div class="bind-grid"><section class="bind-left"><h3>選擇欄位</h3><div id="bindSlots"></div><small id="bindTip" role="status">每把武器各自記住三招</small></section>'+
 '<section class="bind-right"><div class="bind-top"><h3 id="bindTitle"></h3><span>點招式裝入</span></div><div id="formBook"></div></section></div>'+
 '<footer><button data-op="reset">恢復預設</button><span>選到已裝招式會互換位置</span><button data-op="done">套用配招</button></footer></section><button onclick="resumeGame()">返回遊戲</button>');
 const root=$('inscribe'),book=$('formBook');
 const symbol=a=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+fieldIcons[a.icon]+'"/></svg>';
 const numbers=['一','二','三'];
 function paint(){
   $('bindTitle').textContent='第'+numbers[index]+'格';
   $('bindSlots').innerHTML=draft.map((key,i)=>{
     const a=opts.find(o=>o.key===key);
     return '<button data-slot="'+i+'" aria-pressed="'+(i===index)+'" style="--ink:'+a.color+'"><em>'+numbers[i]+'</em>'+symbol(a)+'<span><b>'+a.name+'</b><small>'+a.tag+' · '+a.cd+' 秒</small></span></button>'
   }).join('');
   const top=book.scrollTop;
   book.innerHTML=opts.map(a=>{
     const pos=draft.indexOf(a.key);
     const flag=a.locked||(pos<0?a.tag:'第'+numbers[pos]+'格');
     return '<button data-key="'+a.key+'" aria-pressed="'+(pos===index)+'" '+(a.locked?'disabled':'')+' style="--ink:'+a.color+'">'+symbol(a)+'<span><b>'+a.name+'<small>'+a.cd+' 秒</small></b><small>'+a.desc+'</small></span><em class="'+(pos>=0?'bound':'')+'">'+flag+'</em></button>'
   }).join('');
   book.scrollTop=top
 }
 function choose(b){
   if(!b||b.disabled||!paused||!root.isConnected||armId()!==id)return;
   const {slot,key,op}=b.dataset;
   if(op==='cancel'){resumeGame();return}
   if(op==='done'){
     p.hunt.forms[id]=validFormKeys(draft,formOptions(),id);
     clearQueuedArt();updateCombatBar();persistLife();resumeGame();return
   }
   if(op==='reset'){draft=defaultForms();index=0;hudText('bindTip','已恢復預設，套用後生效')}
   if(slot!=null)index=Number(slot);
   if(key){
     const a=opts.find(v=>v.key===key&&!v.locked);if(!a)return;
     const from=draft.indexOf(key);
     if(from>=0)draft[from]=draft[index];
     draft[index]=key;
     hudText('bindTip','第'+numbers[index]+'格 · '+a.name)
   }
   paint()
 }
 root.onclick=e=>choose(e.target.closest('button'));touchActions(root,choose);paint()
}
