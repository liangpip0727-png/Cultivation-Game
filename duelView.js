// A separate perspective pass keeps sleeves and held equipment close to the
// camera without clipping the landscape or changing the world collision volume.
function makeHands({T,group,batch,weapon,lights,dispose,renderer}){
 const layer=new T.Scene(),eye=new T.PerspectiveCamera(56,1,.1,100);
 lights(layer);
 let rig,model,key,trim;
 function build(id,style){
   if(rig)dispose(rig);
   rig=group(layer);model=group(rig);
   const [, , ,core,rim,accent]=signatures[id],skin='#ffc890',gold='#fbc074';
   const bow=id==='bow'||id==='snow',gun=['forest','bolts','thunder','forbidden'].includes(id);
   const steel=group(model);weapon(steel,style);
   steel.rotation.y=Math.PI;
   if(gun)steel.rotation.set(-.035,Math.PI+.26,.025);
   else if(bow)steel.rotation.set(-.09,Math.PI+.24,-.26);
   else if(id==='book')steel.rotation.set(.54,.26,-.05);
   else if(id==='wind')steel.rotation.set(-.33,.3,-.46);
   else if(id==='valley')steel.rotation.set(-.6,.34,-.24);
   else steel.rotation.set(-.4,.24,-.08);
   const pole=['pine','sea','abyss'].includes(id);
   if(pole)steel.rotation.set(-1.13,.29,-.12);
   else if(!rangedArm())steel.rotation.set(-.57,.21,-.33);
   const k=pole?.42:id==='sect'?.32:id==='sword'?.34:gun?.51:bow?.44:id==='book'?.58:id==='valley'?.34:.4;
   steel.scale.setScalar(k);
   const hand=batch(model);
   // Segmented cuff, palm, wrapped fingers, thumb, embroidered sleeve.
   function sleeve(x,y,z,left){
     const d=left?-1:1;
     hand.box(x,y,z,1.03,.91,1.23,skin,.18,.12*d);
     for(let j=0;j<4;j++)hand.orb(x-.4*d,y+.29-j*.18,z-.32,.52,.24,.66,'#ffbf86');
     hand.orb(x+d*.36,y+.36,z-.43,.54,.76,.51,'#ffe0a5',.55);
     for(let j=0;j<8;j++){
       const w=1.24+j*.2;
       hand.part('rod',x+d*j*.21,y-.28-j*.33,z+.55+j*.39,w,.65,w,
          j===0||j===3?gold:j===2?rim:j===5?'#38516b':'#162538',-1.01,0,-d*.48)
     }
     hand.rock(x+.21*d,y+.23,z+1.06,.55,.32,.74,core,-.41)
   }
   sleeve(0,id==='book'?-.28:-.36,.1,false);
   if(gun)sleeve(-1.44,.02,-2.72,true);
   if(bow)sleeve(-.22,-.16,2.22,true);
   hand.done();
   trim=group(model,gun?0:bow?-1:0,gun?1.67:bow?1.25:id==='book'?1.62:2.75,gun?-1.22:-.25);
   const b=batch(trim);
   if(gun){
     for(const d of [-1,1]){
       b.box(d*.59,.08,0,.13,.72,.37,gold,0,0,-.44*d);
       b.box(d*.69,.36,0,.14,.24,.38,core,0,0,-.44*d);
       b.rock(d*.64,-.35,0,.33,.57,1.4,accent)
     }
     b.rock(0,.03,-.34,.21,.53,.27,rim)
   }else{
     for(let j=0;j<8;j++){
       const a=j*Math.PI/4;
       b.rock(Math.cos(a)*1.5,Math.sin(a)*1.5,0,.12,.38,.13,j%2?accent:core,0,0,a)
     }
   }
   b.done()
 }
 return function drawHands(aspect,t){
   const id=armId(),style=equippedStyle(),next=[id,style.lv,style.color].join('/');
   if(key!==next){build(id,style);key=next}
   const gun=['forest','bolts','thunder','forbidden'].includes(id);
   const load=hunt.load>0?Math.sin(Math.PI*hunt.load/heldRelic().fill):0;
   const kick=hunt.recoil/.19,swing=hunt.actionTime/.42;
   const sway=heroMoving?.118:0;
   const x=gun?2.6:id==='book'?3:3.55;
   model.position.set(x+Math.sin(t*7)*sway-.48*load, (gun?-3.45:-3.18)+.06*Math.sin(t*2.5)+sway*Math.sin(t*12)-1.2*load+.25*swing,-8.8+.54*kick);
   model.rotation.set(kick*.135+.24*load+Math.sin(swing*Math.PI)*.27,.32*load,-.56*load-.24*swing);
   if(!rangedArm()){
     const thrust=['pine','sea','abyss'].includes(id);
     const heavy=id==='town'||id==='mountain'||id==='sect';
     const phase=castStyle?Math.min(1,castStyle.time/(heavy?.5:thrust?.26:.32)):0;
     const sweep=Math.sin(phase*Math.PI),chop=Math.sin(phase*Math.PI*2);
     const side=hunt.combo===2?-1:1;
     if(thrust){
       model.position.x-=sweep*1.75;model.position.y+=sweep*1.65;
       model.position.z+=chop*.7-sweep*4.9;model.rotation.x-=sweep*.34
     }else{
       model.position.x-=sweep*(heavy?4.8:5.7);
       model.position.y+=chop*(heavy?1.85:.66)+sweep*.65;
       model.position.z-=sweep*(heavy?1.9:1.1);
       model.rotation.x-=sweep*(heavy?1.1:.46);
       model.rotation.y+=chop*.7*side;
       model.rotation.z+=sweep*(heavy?.81:1.27)*side
     }
     trim.visible=false
   }else if(!gun)trim.rotation.z=t*.91;
   eye.aspect=aspect;eye.updateProjectionMatrix();
   renderer.autoClear=false;renderer.clearDepth();renderer.render(layer,eye);renderer.autoClear=true
 }
}

// Projectiles, contact bursts and the weapon arts all use the world axes.
function makeDuelPainter({T,effect,circle,line,ground}){
 const {PI,sin,cos}=Math,V=T.Vector3,turn=PI*2;
 const vec=p=>new V(p.x,p.z,p.y);
 function jewel(p,r,h,c,alpha=1,kind='glow'){
   return effect(kind,p.x,p.y,p.z,r,h,r,c,alpha)
 }
 function edge(a,b,size,c,alpha){
   line(a,b,size,c,alpha);line(a,b,size*.38,'#fffbe4',alpha)
 }
 function at(a,r,q,h=0){return new V(a.x+r*cos(q),a.y+h,a.z+r*sin(q))}
 function arc(a,b,r,t,c1,c2,alpha){
   let prev=a;
   for(let j=1;j<=12;j++){
     const pt=a.clone().lerp(b,j/12);
     if(j<12){pt.x+=sin(37*j+t)*r;pt.y+=cos(67*j-t)*r;pt.z+=cos(19*j+t)*r}
     edge(prev,pt,1.4,j%2?c1:c2,alpha);prev=pt
   }
 }
 function missile(m,t){
   const [,,,hot,mid,dark]=signatures[m.id];
   const end=vec(m),dir=new V(m.vx,m.vz,m.vy).normalize(),travel=end.distanceTo(vec(m.origin));
   const tail=n=>end.clone().addScaledVector(dir,-Math.min(n,travel*.93));
   const phase=t*16,side=new V(dir.z,0,-dir.x).normalize();
   const up=new V().crossVectors(side,dir);
   const jewelTip=(r,h,color)=>{const mesh=jewel(end,r,r,color);mesh.scale.z=h;mesh.lookAt(tail(1))};
   if(m.id==='forest'){
     jewelTip(1.2,2.4,hot);
     for(let j=0;j<6;j++)jewel(tail(j*1.9).addScaledVector(up,j*.35),2-j*.23,2.4-j*.25,j<2?mid:dark,.83-j*.09,'vapor')
   }else if(m.id==='thunder'){
     arc(end,tail(24),1.85,phase,mid,dark,.97);jewelTip(2,3.6,hot)
   }else if(m.id==='snow'||m.id==='bow'||m.id==='bolts'){
     const ice=m.id==='snow';
     jewelTip(ice?1.65:.96,ice?5:2.9,hot);edge(end,tail(18),.74,mid,1);
     for(const d of [-1,1]){
       edge(tail(9),tail(15).addScaledVector(side,d*2),.93,d===1?mid:dark,.87);
       if(ice)for(let j=1;j<5;j++)jewel(tail(j*5).addScaledVector(side,sin(j+phase)*d*j),.56,1.36,mid,.86-j*.12)
     }
   }else if(m.id==='wind'||m.kind==='wave'){
     const width=m.kind==='wave'?8:5;
     for(let j=-5;j<=5;j++){
       const a=tail(j*j*.26).addScaledVector(side,j*width*.2).addScaledVector(up,j*sin(phase)*.42);
       edge(a,a.clone().addScaledVector(dir,-3),1.2,j%2===0?hot:mid,.87);
       if(Math.abs(j)>2)jewel(a.clone().addScaledVector(dir,-4),.58,1.15,dark)
     }
   }else if(m.id==='valley'||m.id==='heaven'){
     jewelTip(2,2,hot);
     for(let j=0;j<9;j++){
       const q=phase+j*1.4;
       const o=tail(j*1.7).addScaledVector(side,cos(q)*3).addScaledVector(up,sin(q)*3);
       jewel(o,.74,1.8,j%2?mid:dark,1-j*.08).rotation.z=q
     }
   }else{
     circle(end.x,end.y,end.z,4,mid,1,'ring2').rotation.x=1.25;
     for(let i=0;i<6;i++)jewel(at(end,4,phase+i*PI/3,sin(phase+i)),1,1.5,i%2?hot:dark);
     jewelTip(1.6,2.5,dark)
   }
 }
 const spellColors={
   heavenHand:['#fff6c8','#ffcc60','#f38639'],mist:['#f4fcff','#74e7ff','#887ff8'],
   spring:['#eaffd6','#85ffc4','#57b694'],sun:['#fff2a7','#ff8542','#cc376c']
 };
 function burst(s,t){
   const a=vec(s.from),b=vec(s.to),k=1-s.life/s.total;
   const [hot,mid,dark]=spellColors[s.shape]||signatures[s.id].slice(3);
   const r=s.size,phi=Math.atan2(b.z-a.z,b.x-a.x),fade=1-k,groundY=ground(a.x,a.z)+1;
   const br=(radius,color,y=a.y,alpha=fade)=>circle(a.x,y,a.z,radius,color,alpha,'ring2');
   const kind=({mist:'frost',spring:'bloom',sun:'ember'})[s.shape]||s.shape;
   if(kind==='heavenHand'){
     // The descending finger and palm are scaled in world space. The ring
     // reaches the spell radius at the impact frame, 380 ms after casting.
     const fall=Math.min(1,k*.75/.38),drop=67*(1-fall*fall);
     const contact=groundY+Math.max(1,a.y-groundY-7);
     const y=contact+drop,alpha=Math.min(1,fade*3);
     br(r,mid,groundY+.6,alpha);br(r*.84,dark,groundY+1.3,alpha);
     br(10+fall*9,hot,y+2,alpha);
     for(let j=0;j<12;j++){
       const q=j*turn/12+k*.35;
       const pos=at(a,r*.91,q);pos.y=groundY+1;
       const top=pos.clone();top.y+=3+fall*7;
       edge(pos,top,.93,j%2?mid:hot,alpha);
       if(fall===1){
         const spark=at(a,r*(1.4-fade),q,Math.sin(k*PI*2-PI)*12);
         jewel(spark,.76,3.8,mid,alpha)
       }
     }
     for(let j=0;j<3;j++){
       const digit=new V(a.x+j*.8,y+4+j*7.4,a.z);
       jewel(digit,4.2+j*.4,9.5,j===0?hot:mid,alpha);
       br(4.6+j*.28,dark,digit.y+3,alpha)
     }
     jewel(new V(a.x+6,y+30,a.z),14,16,mid,.81*alpha);
     for(let j=0;j<3;j++){
       const x=a.x+7+j*4.8;const pos=new V(x,y+21+j*1.2,a.z+1.8);
       jewel(pos,4.8,10,j%2?dark:mid,alpha);
       jewel(pos.clone().add(new V(-.6,-3,2)),3.2,4.8,hot,.85*alpha)
     }
     jewel(new V(a.x+1,y+28,a.z+5),5,12,hot,alpha).rotation.z=-.83
   }else if(kind==='hit'){
     for(let i=0;i<8;i++){
       const ang=turn*i/8+sin(i),d=r*(.18+k);
       const v=at(a,d,ang,d*sin(2*i)-k*k*4);
       line(a.clone().lerp(v,.5+k*.32),v,1.16*fade+.21,i%3===0?hot:i%3===1?mid:dark,fade);
       if(i%3===0)jewel(v,.65,1.15,hot,fade)
     }
   }else if(kind==='arc'||kind==='storm'){
     // Only the light trail starts at the rendered hand. Collision remains
     // centred on the view ray, including when the muzzle is near a wall.
     const near=kind==='arc'&&hunt.focus&&a.distanceTo(vec(muzzle()))<7;
     if(near){
       const front=b.clone().sub(a).normalize(),right=new V(-front.z,0,front.x).normalize();
       a.addScaledVector(front,11).addScaledVector(right,2.9);a.y-=2
     }
     const top=kind==='storm'?a.clone().add(new V(0,75,0)):b;
     arc(a,top,3.4,Math.floor(t*21),mid,dark,fade);
     arc(a,top,2.1,Math.floor(t*17)+5,hot,mid,fade*.67);
     if(!near){br(r*k,mid);br(r*.77,dark,a.y+3)}
   }else if(['cross','plasma','glacier','surf','fang','lance'].includes(kind)){
     const axis=b.clone().sub(a).normalize(),side=new V(-axis.z,0,axis.x).normalize();
     const up=new V().crossVectors(axis,side);
     const start=a.clone().lerp(b,.085);
     if(kind==='plasma'){
       const origin=start.clone().addScaledVector(side,2.6).addScaledVector(up,-2.5);
       edge(origin,b,2.8*fade,mid,fade*.93);
       for(let i=1;i<8;i++){
         const center=origin.clone().lerp(b,i/8);
         const ring=circle(center.x,center.y,center.z,1.5+4*k,dark,fade*.73);
         ring.lookAt(b)
       }
     }else for(let j=1;j<=14;j++){
       const m=a.clone().lerp(b,j/14);
       if(kind==='glacier'){
         m.y=ground(m.x,m.z);const h=4+(7+sin(j*13)*3)*sin(PI*k);
         const spike=jewel(m,3.5,h,j%2?mid:hot,fade);spike.rotation.z=.36*sin(j);
         jewel(m.clone().addScaledVector(side,3.2),1.4,h*.76,dark,fade)
       }else{
         const q=j*.6+k*5,spread=kind==='cross'?0:kind==='lance'?1.96:5;
         for(const sign of [-1,1]){
           const point=m.clone().addScaledVector(side,sign*spread*cos(q)).addScaledVector(up,sign*spread*sin(q));
           line(point,point.clone().addScaledVector(axis,-4),1.48,sign===1?mid:hot,fade)
         }
       }
     }
     if(kind==='cross'||kind==='surf'){
       const m=a.clone().lerp(b,k),u=side.clone().add(up).normalize(),v=side.clone().sub(up).normalize();
       for(const dir of [u,v])edge(m.clone().addScaledVector(dir,-15),m.clone().addScaledVector(dir,15),2,mid,fade)
     }
   }else if(['twin','spin','ward','frost','quake'].includes(kind)){
     const quake=kind==='quake',ice=kind==='frost',ward=kind==='ward';
     const rad=ward?r:quake||ice?r*(1-fade*fade):r*.76;
     if(quake||ice||ward){br(rad,mid,groundY);br(rad*.74,dark,groundY+.7)}
     for(let j=0;j<22;j++){
       const q=phi+turn*j/22+k*(quake?0:5),h=sin(q*2+k*3);
       const pos=at(a,rad,q,h*(ward?10:4));
       if(quake||ice){
         pos.y=groundY+7*sin(k*PI)+h*3;
         jewel(pos,2,ice?8:3,j%2?mid:hot,fade,ice?'glow':'vapor').rotation.z=sin(j)
       }else{
         const tip=at(a,rad,q+.32,4*sin((q+.32)*2+k*3));
         edge(pos,tip,ward?.89:1.8,j<11?mid:dark,fade);
         if(kind==='twin')line(at(a,rad*.64,q,-h*7),at(a,rad*.64,q+.32,-h*7+2),1.8,hot,fade)
       }
     }
   }else{
     const vortex=kind==='void'||kind==='cyclone',fire=kind==='ember',flower=kind==='bloom';
     if(kind==='meteor'){
       const top=at(a,18,t*3,52);
       edge(top.clone().lerp(a,k),a,2.8,mid,fade);
       jewel(a,4,6,hot,fade)
     }
     br(r*(.5+.5*k),mid,groundY);br(r*(1-k*.68),dark,groundY+1);
     if(kind==='collapse')jewel(a,13*fade,13*fade,hot,fade,'vapor');
     for(let j=0;j<18;j++){
       const q=turn*j/18+t*2.4;
       const rad=vortex?r*(1-k)*(.7+.26*sin(j*3)):flower?r*(.32+j%2*.47):r*(.3+.67*k);
       const m=at(a,rad,q);
       m.y=vortex?a.y-9+28*(j/18):fire?groundY+4+k*13+sin(11*j)*3:flower?groundY+4+sin(k*PI)*5:a.y+sin(q*3)*3+k*8;
       const obj=jewel(m,flower?2.1:fire?2.6:1.38,flower?7:fire?5:2.7,j%3===0?hot:j%3===1?mid:dark,.94*fade,fire?'vapor':'glow');
       obj.rotation.z=flower?q:sin(q)*.61
     }
   }
 }
 return {missile,burst}
}
