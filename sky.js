// The two axes of the simulation map to X,Z. Heights and camera poses are in world units.
function createRealm3D(){
 const T=THREE, canvas=$('sky'),renderer=realmRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(54,1,1,5500),V=T.Vector3;
 const PI=Math.PI,TAU=2*PI,{sin,cos,abs,sqrt,min,max,floor}=Math,N=terrainNoise;
 const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const primitives=new Map(),colors=new Map();
 function color(c){if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}
 function group(parent,x=0,y=0,z=0){const b=new T.Group();b.position.set(x,y,z);parent.add(b);return b}
 const matrix=new T.Matrix4(),vec=new V(),scale=new V(),rot=new T.Quaternion(),euler=new T.Euler();
 // Bake rigid geometry in a single draw call per moving joint or scenery tile.
 function batch(parent,mat=stone){
  const v=[],rgb=[];
  function point(x,y,z,c){v.push(x,y,z);rgb.push(c.r,c.g,c.b)}
  function tri(a,b,d,c){const col=color(c);point(...a,col);point(...b,col);point(...d,col)}
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
  function part(k,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0){
    if(!primitives.has(k)){
      let geo=k==='box'?new T.BoxGeometry():k==='rock'?new T.IcosahedronGeometry(.55,0):k==='orb'?new T.SphereGeometry(.5,12,9):new T.CylinderGeometry(k==='cone'?0:k==='rod'?.5:k==='skirt'?.28:.43,.5,1,k==='cone'?7:10);
      if(geo.index)geo=geo.toNonIndexed();
      primitives.set(k,geo.attributes.position)
    }
    const pos=primitives.get(k),col=color(tint);
    matrix.compose(vec.set(x,y,z),rot.setFromEuler(euler.set(rx,ry,rz)),scale.set(w,h,d));
    for(let i=0;i<pos.count;i++){vec.fromBufferAttribute(pos,i).applyMatrix4(matrix);point(vec.x,vec.y,vec.z,col)}
  }
  const box=(...a)=>part('box',...a),rock=(...a)=>part('rock',...a),orb=(...a)=>part('orb',...a);
  function done(){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
    const obj=new T.Mesh(geo,mat);parent.add(obj);return obj
  }
  return {part,box,rock,orb,quad,tri,done}
 }
 function dispose(root){root.removeFromParent();root.traverse(m=>{if(m.isMesh&&!m.userData.shared)m.geometry.dispose()})}
 function lights(world){
   const a=new T.HemisphereLight(0xfff8ef,0xa8b4ce,1.83),b=new T.DirectionalLight(0xffe7c2,2.03),rim=new T.DirectionalLight(0xb2efff,1.1);
   b.position.set(160,280,190);rim.position.set(-160,50,-240);world.add(a,b,rim);return [a,b,rim]
 }
 const [ambient,sun,rim]=lights(scene);
 scene.fog=new T.FogExp2(0xffecd3,.00255);
 const dome=new T.Mesh(new T.SphereGeometry(4800,48,28),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},time:{value:0},mist:{value:new T.Color()}},
   vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 ray; uniform float night,time; uniform vec3 mist;
   float hash(vec2 p){return fract(sin(dot(p,vec2(45.3,41.7)))*2813.23);}
   float noise(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f); vec2 i=floor(p); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){
     vec3 r=normalize(ray); float h=max(.0,r.y);
     vec3 sky=mix(mist,mix(vec3(.10,.49,.75),vec3(.013,.027,.12),night),smoothstep(.0,.68,h));
     vec2 v=r.xz/(h+.04)*2.8+time*.02;
     float f=noise(v)*.6+noise(v*2.1)*.27+noise(v*5.)*.13;
     sky=mix(sky,mix(vec3(1.,.97,.90),vec3(.14,.19,.33),night),smoothstep(.51,.69,f)*smoothstep(0.,.20,h));
     float dist=length(r-normalize(vec3(-.38,.38,-1.)));
     sky+=vec3(1.,.68,.24)*.5*exp(-dist*6.)+vec3(1.,.91,.60)*(1.-smoothstep(.059,.063,dist));
     gl_FragColor=vec4(sky,1.);
   }`
 }));dome.renderOrder=-2;scene.add(dome);
 const landscape=group(scene),arena=group(scene),horizon=group(landscape);
 const {smooth,rivers,channel,wet,height,ground}=world3;
 function riverTile(x,z,size){
   const water=batch(landscape,light),end=z+size;
   for(let i=0;i<4;i++){
     if(rivers[i]<x-70||rivers[i]>x+size+70)continue;
     for(let j=z;j<end;j+=8){
       let a=channel(i,j),b=channel(i,j+8);
       if(a<x||a>=x+size)continue;
       for(const [left,right,col] of [[-28,-15,'#6bdecd'],[-15,15,'#309eb3'],[15,28,'#6bdecd']])
         water.quad([a+left,0,j],[b+left,0,j+8],[b+right,0,j+8],[a+right,0,j],col);
       const l=a+N(j,i)*31-15;water.box(l,.18,j,4+9*N(j,8),.09,.6,'#b1f7ec',0,.09)
     }
   }
   return water.done()
 }
 const colorsByZone={beyond:'#1a1026',sect:'#80b877',town:'#a8bf61',valley:'#95c967',forest:'#488470',abyss:'#723550',ruins:'#c37f47',secret:'#518680',snow:'#daeff7',sea:'#68ada5',thunder:'#6b77a0',forbidden:'#614763',heaven:'#98cbb6',mountain:'#6b9563'};
 const tileSize=240;
 function pagoda(b){
   const base=group(landscape,b.x+b.w/2,height(b.x+b.w/2,b.y+b.h/2),b.y+b.h/2);
   const m=batch(base),w=b.w,d=b.h,main=w>98,h=main?34:24;
   const wood='#883b34',vermilion='#cb4935',gold='#ffba54',eave='#233c55';
   m.box(0,-7,0,w+4,19,d+5,'#929592');
   for(let j=0;j<4;j++)m.box(0,j*.8, d/2+5-j*2,w*.51,1.5,3,'#dad3bc');
   m.box(0,h/2,0,w*.9,h,d*.82,'#ffdeac');
   for(let s of [-1,1]){
     for(let i=-2;i<=2;i++){
       let x=w*.181*i;
       m.box(x,h*.49,s*d*.417,w*.151,h*.72,1.6,wood);
       m.box(x,h*.6,s*d*.445,w*.12,h*.38,1,'#ffb75c');
       for(let j=-2;j<=2;j++)m.box(x+j*w*.023,h*.61,s*d*.46,.75,h*.43,1,wood)
     }
     for(let i=0;i<7;i++){
       const x=w*(i/6-.5);
       m.part('rod',x,h*.53,s*d*.49,3.6,h,3.6,vermilion);
       m.part('rod',x,4,s*d*.49,5,3,5,'#514753');
       m.part('rod',x,h-5,s*d*.49,4,1.5,4,gold)
     }
     for(let j=0;j<2;j++)m.box(0,h-3-j*3,s*d*.51,w+5,2,2,j?wood:gold);
     for(let x of [-w*.4,w*.4]){
       m.box(x,h-7,s*(d*.55),.55,12,.55,wood);
       m.orb(x,h-13,s*d*.55,6,8,6,'#ff432a');m.box(x,h-17,s*d*.55,4,1,4,gold);
       m.box(x,h-19,s*d*.55,.9,4,.9,'#e2301b')
     }
   }
   function roof(y,W,D,rise){
     for(let side of [-1,1])for(let i=0;i<28;i++){
       function pt(k,t){
         const a=k/14-1;
         return [a*W*(.38+.22*t),y+rise*(1-t)**1.65+Math.pow(abs(a),5)*(3+7*t),side*D*.62*t]
       }
       for(let j=0;j<5;j++){
         const a=pt(i,j/5),b=pt(i+1,j/5),c=pt(i+1,(j+1)/5),d=pt(i,(j+1)/5);
         m.quad(a,b,c,d,i%2?'#26485b':eave);
         if(j===4)m.quad(d,c,[c[0],c[1]-2,c[2]],[d[0],d[1]-2,d[2]],gold)
       }
     }
     m.box(0,y+rise,0,W*.81,2.8,3.7,'#bc7841');
     for(const k of [-1,1])m.rock(k*W*.39,y+rise+2,0,4,9,4,gold,0,0,-k*.55)
   }
   roof(h,w,d,main?17:14);
   if(main){
     m.box(0,h+18,0,w*.58,24,d*.58,wood);
     for(let i=-4;i<=4;i++)m.box(i*6,h+22,d*.3,4,10,1,'#ffc675');
     roof(h+28,w*.78,d*.87,18);m.part('cone',0,h+51,0,6,15,6,gold)
   }
   m.box(0,h-6,d*.54,w*.29,8,1,gold);m.box(0,h-6,d*.54+1,w*.27,7,1,'#18334a');
   m.done();return base
 }
 const halls=buildings.map(pagoda);
 function bridge(x,z){
   const top=group(landscape,x,0,z),b=batch(top);
   for(let j=-12;j<=12;j++){
     b.box(j*4,2.8,0,3.87,2,34,'#a26345');
     for(const sign of [-1,1]){
       if(j%3===0){b.box(j*4,9,sign*16,2.2,12,2.2,'#b8322b');b.rock(j*4,15,sign*16,3,4,3,'#ffbe56')}
       b.box(j*4,12,sign*16,4,1.6,1.6,'#ce4934')
     }
   }
   b.done()
 }
 for(let i=0;i<4;i++)for(const z of ROAD_Y)bridge(channel(i,z),z);


 // Fade foliage and pillars between the camera and the character.
 const leaves=stone.clone(),focus={value:100};
 leaves.onBeforeCompile=shader=>{
   shader.uniforms.focusDepth=focus;
   shader.fragmentShader='uniform float focusDepth;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
   #include <clipping_planes_fragment>
   float d=length(vViewPosition.xy);
   if(vViewPosition.z<focusDepth-6.0 && d<21.0 && mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),4.0)>d*.12)discard;
   `)
 };
 function vegetation(tx,tz){
   const b=batch(landscape,leaves),x=tx*tileSize,z=tz*tileSize;
   function tree(X,Y,Z,sz,pink){
     const leaf=pink?['#ea819a','#ffb1bc','#ffe1cd']:['#165550','#277060','#62a878'];
     b.part('skirt',X,Y+16*sz,Z,6*sz,39*sz,6*sz,'#5d3b39',.09,0,-.12);
     for(let i=0;i<5;i++){
       let dx=cos(i*2.4)*13*sz,dz=sin(i*2.4)*13*sz,h=Y+(27+4*i)*sz;
       b.box(X+dx*.55,h-6*sz,Z+dz*.5,2*sz,21*sz,2*sz,'#563838',dz/18/sz,0,-dx/17/sz);
       for(let j=0;j<3;j++)b.rock(X+dx+3*j,h+j*3*sz,Z+dz,(30-5*j)*sz,(16-j)*sz,26*sz,leaf[j],.07,i,.07*j)
     }
   }
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     for(const o of terrainIndex.get((tx*3+i)+','+(tz*3+j))||[]){
       const X=o.x,Z=o.y,Y=height(X,Z),a=N(X,Z),id=zoneAt(X,Z).id;
       if(o.kind==='tree')tree(X,Y,Z,.61+.55*a,['sect','town','valley'].includes(id)&&a>.28);
       else{
         if(o.low){
           b.rock(X,Y+2,Z,19,13,15,'#485366');b.rock(X,Y+5,Z,16,6,15,'#94a8a5');
           b.box(X,Y+5,Z,4,4,14,'#f7d589');continue
         }
         const scale=(id==='mountain'||id==='thunder'?2.2:1);
         b.rock(X,Y+5,Z,25,scale*(20+33*a),26,swatches[id][3],.14,a,.11);
         b.rock(X-4,Y+scale*(11+12*a),Z,21,scale*(7+17*a),23,swatches[id][2],.12,a,.2)
       }
     }
   }
   for(let X of [2792,2967])for(let Z of [1021,1121,1741,1841])if(X>=x&&X<x+240&&Z>=z&&Z<z+240)tree(X,height(X,Z),Z,1.22,true);
   for(let X of ROAD_X)for(let Z of ROAD_Y){
     if(X<x-45||X>=x+195||Z<z-42||Z>=z+198)continue;
     for(const i of [-1,1])for(const j of [-1,1]){
       const U=X+27*i,W=Z+29*j,H=height(U,W);
       b.box(U,H+7,W,1.5,16,1.5,'#642d28');b.box(U,H+1,W,5,4,5,'#564648');
       b.orb(U,H+16,W,5.5,7,5.5,'#fa4018');
       b.box(U,H+20,W,6,.9,6,'#4a3543');b.rock(U,H+21,W,2,2,2,'#fac85c')
     }
   }
   return b.done()
 }
 const vista=buildPanorama({T,landscape,horizon,arena,batch,light,stone,vegetation,riverTile,colorsByZone,tileSize,color});
 const plaza=batch(arena);
 plaza.box(160,-4,120,320,8,240,'#42666c');
 for(let i=0;i<=320;i+=20){
   plaza.box(i,.05,120,.27,.1,240,'#96b9a2');plaza.box(160,.05,i,320,.1,.3,'#96b9a2')
 }
 for(let i of [7,313])for(let j=15;j<240;j+=51){
   plaza.part('rod',i,21,j,10,46,10,'#923430');plaza.box(i,43,j,15,4,15,'#d3a44d');plaza.part('cone',i,51,j,16,15,16,'#335572')
 }
 const stoneFloor=plaza.done();
 stoneFloor.material=stone.clone();
 const chest=group(arena,160,0,115),casework=batch(chest);
 casework.box(0,7,0,29,14,19,'#9b4423');casework.box(0,15,0,31,4,21,'#ffcb5a');
 for(const i of [-1,1])casework.box(i*10,8,0,2.3,19,21.3,'#ffcb5a');
 casework.box(0,11,10,4,6,3,'#ffcb5a');casework.done();

 function chamber(d,t){
   const b=BOSSES[d.id],c=b.color||'#ffee9a';
   stoneFloor.material.color.set(ARENA_STYLES[d.id]?.[2]||c).lerp(color('#ffffff'),.35);
   chest.visible=d.room===1;
   for(let i=0;i<12;i++){
     const a=i*PI/6;
     const x=160+166*cos(a),z=120+126*sin(a);
     if(Math.hypot(x-cam.position.x,z-cam.position.z)<95)continue;
     const m=effect('glow',x,22+sin(t*2+i)*4,z,2,9,2,c,.72);
     m.rotation.y=t;
   }
   for(const r of [60,62,96])circle(160,1,120,r,c,.62);
   if(chest.visible)tag(160,26,115,ROOM_EVENTS[d.event].name,c,5);
 }
 function arenaTitle(d){
   const a=d.room===0?d.guard:d.boss;
   const k=min(1.25,fieldView.k*.91);
   g.save();g.translate(VIEW_W/2,fieldView.y);g.scale(k,k);g.translate(-VIEW_W/2,0);
   g.save();g.fillStyle='#081c2ccc';g.beginPath();g.roundRect(VIEW_W/2-105,4,210,60,10);g.fill();g.restore();
   outlineText(BOSSES[d.id].name+' · '+['精英守衛','機緣密室',BOSSES[d.id].boss][d.room],VIEW_W/2,21,'#ffdcad',14,true);
   const guide=d.room===1?(d.eventDone?'已探索 · 按互動前進':'按互動探索機緣'):d.room===0&&d.guardCleared?'守衛已敗 · 按互動前進':d.won?'秘境通關 · 按互動返回':'';
   if(guide)outlineText(guide,VIEW_W/2,42,'#fff1ce',13,true);
   else{
     const x=VIEW_W/2-94;
     g.fillStyle='#471820';g.fillRect(x,30,188,6);
     g.fillStyle='#ff6f52';g.fillRect(x,30,188*clamp(a.hp/a.max,0,1),6);
     if(d.room===2){
       g.fillStyle='#281f31';g.fillRect(x,38,188,4);
       g.fillStyle=a.broken>0?'#fadb78':'#7de2d2';g.fillRect(x,38,188*(a.broken>0?a.broken/2.15:(a.balance||0)/100),4);
       const msg=a.broken>0?'破勢 · 增傷 40%':a.cast?.name||'架勢 '+Math.round(a.balance||0)+'%';
       outlineText(msg,VIEW_W/2,58,a.cast?'#ff9d78':'#ffe4a0',12,true)
     }else if(a.cast)outlineText(a.cast.name||'閃避',VIEW_W/2,53,'#ff9d78',14,true)
   }
   g.restore()
 }
 // Characters face local +Z. Each articulated link has its own pivot.
 const ink='#242037',gold='#f7bc53',silkWhite='#fff6da';
 function joint(parent,x,y,z){const bone=new T.Bone();parent.add(bone);bone.position.set(x,y,z);return bone}
 function weapon(parent,style){
   const {weapon:w,color:c,power:n,lv}=style,b=batch(parent),L=11+2*lv+n*.7;
   if(style.relic){sculptRelic(b,style.relic,c,lv);return}
   if(w==='sword'){
     b.box(0,0,0,.65,5,.65,'#6c2829');b.box(0,2,0,4.2,.6,.9,gold);
     b.part('skirt',0,2+L/2,0,1.6+.17*n,L,.59,silkWhite);
     b.box(0,L*.5+2,.3,.4,L,.22,c);b.part('cone',0,L+3,0,1,2,.55,c);
     for(let i of [-1,1])b.rock(i*1.64,2.7,0,.9,lv*1.6,1,c,0,0,-i*.58);
     b.rock(0,-3,0,1.5,2,1.5,c)
   }else if(w==='bow'){
     for(let s of [-1,1]){
       const r=5+n;
       b.box(0,s*r*.46,-1,.85,r,1.1,gold,-s*.45);
       b.box(0,s*r,-2.5,.95,4,.7,c,s*.39);
       b.box(0,s*r*.54,-4,.12,r*1.13,.12,silkWhite,s*.19);
       b.rock(0,s*3,1,1.6,lv+2,2,c,.6*s)
     }
     b.box(0,0,1,.33,.33,14,'#ffe0a7');b.rock(0,0,8,.9,.9,3,c)
   }else{
     for(let i of [-1,1]){
       b.box(i*2.4,1,0,5,.8,7,c,0,0,.34*i);
       b.box(i*2.3,1.48,0,4.7,.4,6.8,silkWhite,0,0,.34*i);
       for(let j=-1;j<2;j++)b.box(i*2.5,1.8,j,3,.18,.27,ink,0,0,.34*i)
     }
     b.rock(0,4,0,2,3+lv,2,c)
   }
   b.done()
 }
 function person(parent,role,outfit={},style=null){
   const root=group(parent),body=joint(root,0,10,0),head=joint(body,0,9,0);
   const demon=/demon|blood|evil/.test(role),noble=/genius|elder|patriarch/.test(role);
   const colorsNPC={
     'npc-sect':['#23344b','#40768a','#eeeadd',gold], 'npc-food':['#4a2626','#bd654b','#fff2be',gold],
     'npc-weapon':['#342432','#924641','#ffc383',gold], 'npc-shop':['#302143','#774989','#ffd9e3',gold],
     'npc-manual':['#28435f','#6389ae','#c7fff2',gold], 'npc-business':['#322642','#ad793a','#ffd496',gold]
   };
   const [dark,mid,hi,trim]=garmentTints[outfit.armor]||colorsNPC[role]||(demon?['#291934','#882036','#fc5345',gold]:noble?['#183258','#d9ebf1','#fffdf5',gold]:['#153450','#168984','#92e4d4','#f7cf82']);
   const scarf=crestHue[outfit.attack]||(demon?'#ff5f44':'#ca2730'),hair=demon?'#371b30':'#151932',skin='#ffddbf';
   const b=batch(body);
   b.part('skirt',0,4,0,6.6,8,4.7,mid);b.part('skirt',0,-.7,0,8.2,7,6,dark);
   b.part('skirt',0,-.2,0,8.25,6.65,6.1,mid);
   b.part('rod',0,1.5,0,6.9,1.7,5,dark);b.box(0,1.6,2.5,2.2,1,.5,trim);
   b.part('rod',0,8,0,5.6,1.5,5,scarf);
   b.box(0,5,2.1,1.15,6,.47,hi,0,0,-.61);b.box(.5,5,2.26,.44,6,.44,trim,0,0,-.61);
   for(const i of [-1,1]){
     b.box(1.5*i,-.8,2.65,1.25,5,.4,hi,-.18,0,i*.21);
     b.box(1.33*i,5,-2.2,.36,6,.45,trim,0,0,-i*.52);
     if(outfit.armor){
       b.rock(i*3.1,6.7,0,4,3.3,5,trim,0,0,i*.3);
       b.rock(i*3.3,7,0,4,2.8,5.1,mid,0,0,i*.3)
     }
   }
   if(outfit.charm){b.rock(-3,0,2.1,2.1,3,2,jewelHue[outfit.charm]);b.box(-3,-2.2,2,.7,3,.6,scarf)}
   b.done();
   const h=batch(head);
   h.orb(0,2,0,7.2,8.5,6.7,skin);h.orb(0,3.35,-.72,8.1,8.3,7.4,hair);
   h.orb(.2,7.42,-1.6,4.6,4.25,4.5,hair);
   h.part('rod',0,6.7,-1.23,5.1,.78,5,trim);
   h.rock(0,7.8,1,1.2,2.8,1,scarf);
   h.box(.35,7.2,-1,8.5,.32,.32,trim,0,0,.13);
   for(const i of [-1,1]){
     h.orb(i*3.42,1,.1,1.1,1.9,1.1,skin);
     h.orb(i*1.34,1.61,3.1,1.39,1.92,.52,'#fff6e8');
     h.orb(i*1.32,1.62,3.31,1,1.59,.38,ink);
     h.orb(i*1.32,1.31,3.48,.8,.83,.23,demon?'#fa476b':'#2084a1');
     h.orb(i*1.14,1.94,3.51,.33,.36,.18,'#ffffff');
     h.box(i*1.39,2.43,3.26,1.86,.29,.23,hair,0,0,i*.15);
     h.orb(i*1.94,.68,2.88,.99,.32,.29,'#ffb49e');
     h.rock(i*3.28,1,.9,1.55,8,2.6,hair,0,0,.16*i);
     if(outfit.charm){h.rock(i*3.55,2,1.6,1.4,1.6,1.6,trim);h.rock(i*3.77,-.1,1.5,.82,3.2,.83,jewelHue[outfit.charm])}
     if(outfit.armor&&outfit.armor!=='coat')h.rock(i*3.7,5,0,2,4.5,1.5,hi,0,0,-i*.54)
   }
   h.box(0,.01,3.02,.71,.13,.22,'#ad4b52');
   for(let j=-3;j<=3;j++){
     h.rock(j*.92,4.66-abs(j)*.12,2.99-abs(j)*.22,2.35,4.8+(j%2)*.76,2,hair,.27,.12,j*.12-.29)
   }
   h.done();
   const tail=joint(head,0,6,-2.5),hairMesh=batch(tail);
   hairMesh.rock(0,-5,-1.5,4.65,15,3.1,hair,.21);
   hairMesh.rock(-.7,-7,-1.72,3,16.4,2.1,'#252944',.27,0,-.08);
   hairMesh.box(0,-.5,-.1,4.2,1.35,3.6,scarf);
   hairMesh.done();
   const cloth=joint(body,0,7,-2.7),m=batch(cloth);
   for(let i of [-1,1]){
     m.box(2.5*i,-6,-.3,2,13,.38,scarf,.1,0,i*.21);
     m.box(i*3.65,-11,-.94,2,.52,.51,trim,.1,0,.21*i)
   }
   m.done();
   const legs=[],arms=[],knees=[],hands=[];
   for(let i of [-1,1]){
     const leg=joint(body,i*1.65,-1,0),calf=joint(leg,0,-4.25,0),upper=batch(leg),boot=batch(calf);
     upper.part('rod',0,-2,0,2.6,4.7,2.8,dark);upper.done();
     boot.part('rod',0,-1.86,0,2.25,4.7,2.3,ink);boot.part('rod',0,-.45,0,2.4,.6,2.53,trim);boot.orb(0,-4,.65,2.66,1.8,4.3,ink);boot.done();
     const a=joint(body,i*3.17,6.5,0),f=joint(a,0,-3.6,0),s=batch(a),s2=batch(f);
     s.part('rod',0,-1.8,0,3.12,4.4,3.2,mid);s.done();
     s2.part('skirt',0,-1.1,0,4.12,4.7,4.2,hi);s2.part('rod',0,-3,0,4.28,.58,4.3,trim);
     s2.orb(0,-4.1,0,1.84,2.19,2.18,skin);s2.done();
     legs.push(leg);arms.push(a);knees.push(calf);hands.push(f)
   }
   const grip=joint(hands[0],0,-4,.3);
   if(style)weapon(grip,style);
   const twin=style?.relic==='ruins'?joint(hands[1],0,-4,.3):null;
   if(twin)sculptRelic(batch(twin),'ruins',style.color,style.lv,true);
   function pose(t,walk,u,fly,hit=0){
     const swing=u>=0&&u<1?sin(u*PI):0,w=walk?sin(t*10):0;
     body.position.y=10+(walk?abs(w)*1.08:sin(t*2)*.2);body.rotation.x=(walk?.15:0)+hit*.26;
     head.rotation.x=0;grip.visible=true;if(twin)twin.visible=true;
     body.rotation.y=swing*1.2;head.rotation.y=-body.rotation.y*.69+.07*sin(t);
     cloth.rotation.x=.25+(walk?.88:0)+(fly?.95:0)+sin(t*3)*.13;
     tail.rotation.x=.06+(walk?.55:0)+(fly?.58:0)+.08*cos(t*3);
     tail.rotation.z=sin(t*3)*.12;
     for(let i=0;i<2;i++){
       const k=i?1:-1,step=k*w;
       legs[i].rotation.x=step*.56-(fly?.22*k:0);
       knees[i].rotation.x=max(0,-step)*.79+(fly?.3:.04);
       arms[i].rotation.z=k*(.18+.08*sin(t*2)+(fly?.73:0));
       arms[i].rotation.x=-step*.51-.15-swing*(i?.46:1.61);
       hands[i].rotation.x=-.28-.16*abs(w);
     }
     if(style){
       grip.rotation.x=style.weapon==='sword'?1.41-.77*swing:style.weapon==='book'?.55:.72;
       grip.rotation.z=style.weapon==='sword'?.59-swing*1.92:0;
       if(style.weapon==='bow'){arms[0].rotation.x=-.76-swing*.58;arms[1].rotation.x=-swing*1.54}
       const id=style.relic;
       if(['bolts','forest','thunder','forbidden','snow'].includes(id)){
         body.rotation.y=-.26;head.rotation.y=.25;
         arms[0].rotation.x=-1.33-.18*swing;arms[1].rotation.x=-1.1;
         arms[1].rotation.z=-.39;hands[1].rotation.z=-.84;
         hands[0].rotation.x=-.34;grip.rotation.set(1.68+.28*swing,.26,.1);
       }else if(['pine','sea','abyss'].includes(id)){
         arms[0].rotation.x=-.52-swing*.96;grip.rotation.set(1.58+swing*1.65,-.15,.08)
       }else if(['secret','heaven','wind','valley'].includes(id)){
         grip.rotation.x=.91+.29*swing;grip.rotation.z=.35;
         grip.rotation.y=id==='heaven'||id==='secret'?t*2:.6
       }
       if(twin){twin.rotation.set(1.56,0,-.72+swing*1.8);arms[1].rotation.x-=swing*1.3}
     }
   }
   function roll(u){
     const k=sin(PI*u);
     body.rotation.y=0;body.rotation.x=u*PI*2;
     body.position.y+=k*5;head.rotation.x=.64*k;
     grip.visible=k<.18;if(twin)twin.visible=grip.visible;
     for(let j=0;j<2;j++){
       legs[j].rotation.x-=k*1.35;knees[j].rotation.x+=k*1.6;
       arms[j].rotation.x-=k*1.4;hands[j].rotation.x-=k*.8
     }
   }
   return {root,pose,grip,roll}
 }


 function animal(parent,kind,boss){
   const root=group(parent),body=joint(root,0,7,0),head=joint(body,0,2,6),legs=[];
   const fur=({snow:'#a5dcf6',secret:'#643190',mountain:'#84422a',thunder:'#283373',forest:'#b51f25',town:'#44505c',abyss:'#332347',sea:'#19798b'})[boss]||({tiger:'#fbfaf3',boar:'#8a6552',tortoise:'#29737c',dragon:'#36b393',phoenix:'#f54333',rabbit:'#fff1dd',bull:'#704448',wolf:'#486082',fox:'#e17535',deer:'#c48e56',bear:'#673a28',crow:'#202b46',snake:'#498b64'})[kind]||'#62416a';
   const b=batch(body),h=batch(head);
   if(boss){
     const c=BOSSES[boss].color;
     const crest=kind==='bear'||kind==='wolf',bird=kind==='crow';
     h.rock(0,2.6,4.38,2.35,3.2,1.06,gold);
     h.rock(0,2.76,4.92,1.35,2.1,.67,c);
     for(const side of [-1,1]){
       h.rock(side*2.74,1.65,4.75,4.7,1.23,1.1,ink,0,0,side*.28);
       h.rock(side*2.72,1.08,4.87,2.46,.61,.74,c,0,0,side*.28);
       if(crest||kind==='bull'||kind==='deer'){
         h.part('cone',side*5.3,4,-.8,3,12,2.7,gold,-.55,0,-side*.45);
         h.part('cone',side*7.2,7,-2,2.6,8,2.4,c,-.4,0,-side*.37)
       }
       if(kind==='fox')for(let j=0;j<4;j++){
         b.rock(side*(4+j*1.55),6,-9,4.7,7,18,'#fc6725',.8,side*(.36+j*.29));
         b.rock(side*(5+j*2),11,-15+j,3.7,5,9,'#ffcb54',.8,side*(.36+j*.29))
       }
       if(bird)for(let j=0;j<3;j++)h.rock(side*(2.1+j*.73),4.2-j,-1.5,1.4,9-j*1.2,2,j===1?gold:c,-.75,0,-side*(.21+j*.24));
       if(kind==='deer'||kind==='snake')h.rock(side*4.1,-1.7,4,1.08,5.2,1.2,'#fff2c2',.17);
       if(crest||kind==='bull')for(let j=0;j<5;j++){
         const x=side*(4.2+sin(j)*1.2);
         b.rock(x,5.18-j*.4,4-j*2.95,5.7,5,5.7,j%2?ink:gold);
         b.rock(x+side,7-j*.6,4-j*2.95,2.9,9-j,3.2,c,-.37,0,-side*.46)
       }
     }
   }
   if(kind==='crow'||kind==='phoenix'){
     const wings=[];
     b.rock(0,0,0,9,8,15,fur);
     h.rock(0,0,0,8,8,8,fur);h.rock(0,-1,4,3,3,6,gold);
     for(const i of [-1,1]){
       h.rock(i*2.7,.6,2.3,1.4,1.5,1.5,gold);
       const wing=joint(body,i*2,0,0),plumes=batch(wing);
       wings.push(wing);
       for(let j=0;j<5;j++){
         plumes.rock((9-j)*i,.4,-j*1.94+2,19-j*1.6,2.2,4.35,j%2?fur:kind==='phoenix'?'#ffae32':'#484374',0,i*.32,-i*.22);
         if(kind==='phoenix')b.rock(i*(j*.91),0,-11,1.8,2,22-j*3,j%2?gold:fur,.3,i*j*.055)
       }
       if(boss)for(let j=0;j<5;j++)plumes.rock((16-j*1.63)*i,.9,-j*1.98+1,8-j*.3,1.87,2.8,j%2?gold:BOSSES[boss].color,0,i*.4,-i*.24);
       plumes.done()
     }
     b.done();h.done();
     return {root,pose(t){body.position.y=16+2*cos(t*6);wings.forEach((a,j)=>a.rotation.z=(j?1:-1)*sin(t*6)*.58)}}
   }
   if(kind==='snake'||kind==='dragon'){
     const dragon=kind==='dragon',parts=[];
     for(let j=0;j<13;j++){
       const segment=joint(root,0,0,6-j*2.3),scales=batch(segment),r=7-j*.38;
       scales.rock(0,0,0,r,r,6,j%2?fur:dragon?'#68ccbc':'#554977');
       if(dragon)scales.part('cone',0,r*.63,0,1.7,4,1.7,gold,-.41);
       scales.done();parts.push(segment)
     }
     h.rock(0,0,1,10,7,11,fur);
     for(const i of [-1,1]){
       h.rock(i*3.1,1,4,1.6,1.8,1.7,gold);
       if(dragon)h.part('cone',i*3,4,0,2,10,2,gold,-.65,0,-i*.33)
     }
     h.done();
     return {root,pose(t){parts.forEach((a,j)=>{
       a.position.x=sin(t*4-j*.6)*3;a.position.y=dragon?13+sin(t*3-j*.64)*3:2+8*max(0,1-j/4)
     });head.position.copy(parts[0].position);head.position.y-=7}}
   }
   if(kind==='fox')for(let j=-1;j<2;j++)b.rock(3*j,5,-9,5,7,17,fur,.86,.3*j);
   if(kind==='tortoise')b.rock(0,2,-1,17,12,20,'#397168');
   if(kind==='tiger')for(let j=-2;j<=2;j++)b.rock(0,2,j*2.4,9,7,1.1,ink);
   if(kind==='bear')b.rock(0,.7,0,14,15,18,fur);
   if(kind==='boar')for(let i of [-1,1])h.part('cone',3*i,-1,5,2,5,2,'#feeac4',.7,0,-i*.31);
   b.rock(0,0,0,10,10,17,fur);b.rock(0,-1,1,8,9,14,'#d8c7af');
   b.rock(0,2,-8,4,5,10,fur,.65);b.done();
   h.rock(0,0,1,9,8,9,fur);h.rock(0,-1,5,5,4,4,'#f5dcbb');
   for(const i of [-1,1]){
     h.rock(i*2.6,.7,4.2,1.5,1.55,1.4,'#ff9744');
     h.part('cone',i*3.1,4,.3,3.8,kind==='rabbit'?11:5,3,fur,.1,0,-i*.28);
     if(kind==='bull'||kind==='deer')h.part('cone',i*5,3.2,2,3,9,3,'#ffe09b',.1,0,-i*.86);
     for(let j of [-1,1]){
       const foot=joint(body,i*2.7,-1,j*4),m=batch(foot);
       m.box(0,-2.5,0,2.6,6,2.5,fur);m.box(0,-5.1,.34,2.9,2,3.3,ink);m.done();legs.push(foot)
     }
   }
   h.done();
   return {root,pose(t,walk,u){body.position.y=7+(walk?abs(sin(t*10)):0);head.rotation.x=sin(t*4)*.08+(u>0&&u<1?.65:0);
     legs.forEach((l,i)=>l.rotation.x=walk?sin(t*10)*(i===0||i===3?.7:-.7):0)}}
 }
 // Effects are pooled independently of the simulation and its damage tests.
 const baseGeo={vapor:new T.IcosahedronGeometry(1,0),glow:new T.OctahedronGeometry(1),disk:new T.CircleGeometry(1,36),ring:new T.TorusGeometry(1,.024,5,48),bar:new T.BoxGeometry(1,1,1),ring2:new T.TorusGeometry(1,.06,5,24)};
 const fx=[],actors=new Map();let count=0,frame=0;
 function effect(k,x,y,z,sx,sy,sz,c,opacity=1){
   let m=fx[count++];
   if(!m){
     m=new T.Mesh(baseGeo[k],new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));
     scene.add(m);fx.push(m)
   }
   m.visible=true;m.geometry=baseGeo[k];m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(0,0,0);
   m.material.color.set(c);m.material.opacity=opacity;return m
 }
 function line(a,b,width,c,alpha=1){
   const l=a.distanceTo(b),m=effect('bar',(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,width,l,c,alpha);
   m.lookAt(b);return m
 }
 function circle(x,y,z,r,c,alpha=1,k='ring'){
   const f=effect(k,x,y,z,r,r,r,c,alpha);f.rotation.x=PI/2;return f
 }
 function ring(e,r,c,opacity=1,k='ring'){return circle(e.x,ground(e.x,e.y)+.7,e.y,r,c,opacity,k)}
 function bolt(x,z,shade,s){
   const y=ground(x,z);let a=new V(x,y,z);
   for(let i=0;i<7;i++){
     let b=new V(x+sin(i*74+s)*6,y+i*11+10,z+sin(i*28)*3);
     line(a,b,2.7,shade,.6);line(a,b,1,'#ffffff');a=b
   }
   circle(x,y+1,z,15,shade)
 }
 function pattern(q,c,fill=true){
   if(!q)return;
   const y=(q.floor??ground(q.x,q.y))+1;
   if(['wave','arrow','bolt'].includes(q.mode)&&q.z!=null){
     const n=q.count||1;
     for(let j=0;j<n;j++){
       const a=q.a+(n===1?0:(j/(n-1)-.5)*(q.spread||0)),side=n===3&&!q.spread?(j-1)*21:0;
       const from={x:q.ox-sin(a)*side,y:q.oy+cos(a)*side,z:q.z};
       const tilt=q.pitch||0,end={x:from.x+cos(a)*q.r*cos(tilt),y:from.y+sin(a)*q.r*cos(tilt),z:from.z+sin(tilt)*q.r};
       const b=world3.along(from,end,min(1,world3.obstruction(from,end,q.mode==='arrow'?1.25:1.6)));
       line(new V(from.x,from.z,from.y),new V(b.x,b.z,b.y),.7,c,.6);
       if(q.mode==='wave'){
         const w=n===3&&!q.spread?q.w-22:q.w;
         for(const k of [-1,1]){
           const x=sin(a)*w*k,z=-cos(a)*w*k;
           line(new V(from.x+x,from.z,from.y+z),new V(b.x+x,b.z,b.y+z),.45,c,.37)
         }
       }
       effect('glow',b.x,b.z,b.y,1.35,1.35,1.35,c,.9)
     }
     return
   }
   if(['line','charge','cross'].includes(q.type)){
     for(const side of q.type==='cross'?[0,PI/2,PI,PI*1.5]:[0]){
       const a=(q.a||0)+side,r=q.r;
       const bar=effect('bar',q.x+cos(a)*r*.5,y,q.y+sin(a)*r*.5,r,.55,(q.w||10)*2,c,.42);
       bar.rotation.y=-a
     }
   }else if(q.type==='fan'){
     for(let i=-6;i<7;i++){
       let a=q.a+i*(q.halfArc?PI/12:.20);
       const z=q.mode==='slash'?q.z??y+11:y;
       const b={x:q.x+cos(a)*q.r,y:q.y+sin(a)*q.r,z};
       line(new V(q.x,z,q.y),new V(b.x,z,b.y),1.2,c,.56)
     }
   }else for(const pt of q.type==='ring'?[q]:fxCenters(q)){
     ring(pt,q.r,c);if(fill&&!q.inner)ring(pt,q.r,c,.23,'disk');
     if(q.inner)ring(pt,q.inner,c)
   }
 }
 function magic(t){
   huntMagic(t);
   if(p.trial&&p.trial.phase!=='rest'){
     const a=p.trial;
     if(a.phase==='warning'){ring(a,a.radius,'#ff593d');ring(a,a.radius,'#ff3311',.34,'disk')}
     else bolt(a.x,a.y,'#b288ff',t*24)
   }
   for(const f of battleFields)if(f.remaining>0||f.pool)pattern(f.q,f.src===p?f.q.color:'#ff5143');
   for(const f of combatVisuals)pattern(f,f.color||'#ffe387');
   for(const v of [...arrows,...missiles]){
     if(!Number.isFinite(v.z))continue;
     const y=v.z,c=v.skin?.color||v.color||'#ffe284';
     const start=new V(v.x,y,v.y);
     const tail=18/max(1,Math.hypot(v.vx,v.vy,v.vz));
     line(start,new V(v.x-v.vx*tail,y-v.vz*tail,v.y-v.vy*tail),1.45,c);
     const floorY=ground(v.x,v.y);
     if(y-floorY>6)circle(v.x,floorY+.35,v.y,2.4,'#101024',.37,'disk');
     const r=v.thick||1.5;
     const h=effect('glow',v.x,y,v.y,r,r,4,c);
     h.lookAt(v.x+v.vx,y+v.vz,v.y+v.vy);
     if(v.mode==='wave')for(let i=-4;i<=4;i++){
       const off=world3.waveNode(v,i);
       effect('glow',v.x+off.x,y,v.y+off.y,3,4,3,c,.8)
     }
   }
   for(const f of battleBursts){
     const q=f.q,k=1-f.life/f.total,c=q.color||'#ffaa55';
     for(const pt of fxCenters(q)){
       const y=q.mode==='slash'&&q.z!=null?q.z-9:['roar','fire','shock','frost','poison','void'].includes(q.mode)&&q.floor!=null?q.floor:ground(pt.x,pt.y);
       circle(pt.x,y+2,pt.y,max(1,(q.r||22)*k),c,1-k);
       if(q.mode==='lightning')bolt(pt.x,pt.y,c,t*23);
       for(let i=0;i<8;i++){
         const a=i*2.4,r=(q.r||32)*.59;
         const M=effect('glow',pt.x+cos(a)*r,y+10+(f.fall?52*(1-k):12*k),pt.y+sin(a)*r,1.3,q.mode==='swords'?17:9,1.3,c,1-k*.68);
         M.rotation.z=q.mode==='rain'?.46:.1
       }
     }
   }
   if(lightning)bolt(lightning.x,lightning.y,lightning.skin?.color||'#a788ff',t*23);
   if(castStyle){
     const c=castStyle.style.color,a=castStyle.angle,v=castStyle.time/.29;
     if(castStyle.skill)circle(castStyle.x,castStyle.z-11,castStyle.y,19+v*8,c,1-v*.45);
     if(v<1&&castStyle.style.weapon==='sword'&&!castStyle.style.relic){
       for(let i=0;i<20;i++){
         const b=a-PI/2+PI*v-i*.09;
         if(b<a-PI/2)continue;
         const m=effect('glow',castStyle.x+30*cos(b),castStyle.z-sin(b-a)*6,castStyle.y+30*sin(b),5,2.6,3,i<3?'#ffffff':c,1-i/21);m.rotation.y=-b
       }
     }
   }
   for(const q of shadowStep.trail)effect('glow',q.x,q.z??ground(q.x,q.y)+10,q.y,4,11,4,'#9cf7ff',.28);
   const inHand=heldRelic();
   if(!hunt.focus&&(queuedArt||inHand&&!inHand.close&&aimActive||!inHand&&(aimActive||p.weapon==='bow'||aimMode===2))){
     const angle=aimActive?aimAngle:facing;
     const a=queuedArt&&WEAPON_SKILLS[p.weapon][queuedArt.index];
     if(a&&a.type!=='arrow'&&a.type!=='line')pattern(makePattern(a.type,p,artAimTarget(a,angle),a.r,a.w||16,a.inner||0),'#7efff4',false);
     if(a)tag(p.x,world3.feet(p)+34,p.y,a.name+' · 放開施放','#9efff6',8);
     if(a?.type==='arrow'||a?.type==='line'||!a&&(inHand||p.weapon==='bow')){
       const reach=a?.r||(a?176:inHand?.range||115),tilt=huntPitch(angle,reach);
       const from=world3.point(p),end={x:p.x+cos(angle)*reach*cos(tilt),y:p.y+sin(angle)*reach*cos(tilt),z:from.z+sin(tilt)*reach};
       const stop=world3.obstruction(from,end,a?.type==='line'?1.6:1.25),limit=min(1,stop);
       for(let j=1;j<=14;j++){
         const pt=world3.along(from,end,j*limit/14);
         effect('glow',pt.x,pt.z,pt.y,.62,.62,.62,'#91ffea',.75)
       }
       if(stop<=1){
         const hit=world3.along(from,end,stop);
         effect('glow',hit.x,hit.z,hit.y,1.35,1.35,1.35,'#ff926e')
       }
     }
   }
   for(const q of battleParticles.slice(-55))effect('glow',q.x,q.z??ground(q.x,q.y)+10,q.y,1.2,2,1.2,q.color||'#ffc564',.77)
 }
 const labels=[];
 function tag(x,y,z,text,col='#fff1ce',priority=0,hp=null){
   const v=new V(x,y,z).project(cam);
   if(v.z>1||v.z< -1||abs(v.x)>1||abs(v.y)>1)return;
   labels.push({x:(v.x+1)*VIEW_W/2,y:(1-v.y)*VIEW_H/2,text,col,priority,hp})
 }
 function drawTags(){
   labels.sort((a,b)=>b.priority-a.priority);
   const drawn=[];
   for(const a of labels){
     const {x,y,text,col,hp,priority}=a;
     const u=(x-fieldView.x)/fieldView.k,v=(y-fieldView.y)/fieldView.k;
     // Keep scenery names behind the controls out of the way of combat warnings.
     if(priority<=4&&(v<75||v<131&&(u<(touring?335:265)||u>fieldView.w-202)||
       priority<=2&&v>fieldView.h-190&&(u<210||u>fieldView.w-255)))continue;
     if(!text||y<15||y>VIEW_H-8||priority<3&&abs(x-VIEW_W/2)<39&&abs(y-VIEW_H/2)<56||drawn.some(b=>abs(x-b.x)<(b.text.length+text.length)*5+12&&abs(y-b.y)<20))continue;
     drawn.push(a);g.font='600 12px sans-serif';const width=g.measureText(text).width+12;
     g.fillStyle='#0b2237bf';g.beginPath();g.roundRect(x-width/2,y-13,width,18,4);g.fill();
     g.textAlign='center';g.fillStyle=col;g.fillText(text,x,y);
     if(hp!==null){g.fillStyle='#62251e';g.fillRect(x-22,y+5,44,3);g.fillStyle='#ff7962';g.fillRect(x-22,y+5,44*clamp(hp,0,1),3)}
   }
 }
 let yaw=0,pitch=.154,zoom=80,lift=0,up=0,firstPitch=0,wasFirst=false;
 const hands=makeHands({T,group,batch,weapon,lights,dispose,renderer});
 const paint=makeDuelPainter({T,effect,circle,line,ground});
 // The distinct drifting layers reveal the terrain when viewed from behind.
 const shroud=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   uniforms:{time:{value:0},inside:{value:0},focusDepth:focus},
   vertexShader:`varying vec2 flow;
    varying float depth;
    void main(){
      vec4 pt=modelViewMatrix*vec4(position,1.);
      depth=-pt.z;flow=position.xy;
      gl_Position=projectionMatrix*pt;
    }`,
   fragmentShader:`varying vec2 flow;
    varying float depth;
    uniform float focusDepth,time,inside;
    float rnd(vec2 p){return fract(sin(dot(p,vec2(72.31,39.22)))*3198.47);}
    float n(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(rnd(i),rnd(i+vec2(1,0)),u.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),u.x),u.y);
    }
    void main(){
      vec2 q=flow*vec2(.019,.013)+vec2(time*.13,-time*.18);
      float a=n(q*.72+time*.04);
      q+=vec2(a,n(q*.85-time*.14))*2.1;
      float v=n(q)*.52+.27*n(q*2.4+time*.14)+.14*n(q*5.)+.07*n(q*12.);
      float lit=pow(max(0.,1.-abs(v-.52)*16.),3.)*.37;
      vec3 col=mix(vec3(.012,.009,.035),vec3(.25,.15,.31),smoothstep(.31,.83,v))+lit*vec3(.55,.18,.44)*(1.-a);
      float nearFade=smoothstep(focusDepth-10.,focusDepth+14.,depth);
      float alpha=(.68+.32*a)*mix(.07,1.,nearFade)*(1.-.57*inside);
      gl_FragColor=vec4(col,alpha*(1.-smoothstep(350.,500.,flow.y+v*120.))*(1.-smoothstep(440.,750.,depth)));
    }`
 });

 const veils=[];
 for(const [x,z,angle,length] of [[WORLD_W/2,0,0,WORLD_W],[WORLD_W/2,WORLD_H,0,WORLD_W],[0,WORLD_H/2,PI/2,WORLD_H],[WORLD_W,WORLD_H/2,PI/2,WORLD_H]]){
   const mesh=new T.Mesh(new T.PlaneGeometry(length+90,1010),shroud);
   mesh.rotation.y=angle;mesh.position.set(x,240,z);mesh.renderOrder=1;landscape.add(mesh);veils.push(mesh)
 }
 function outerWind(t){
   const range=edgeRange(p.x,p.y),inside=zoneAt(p.x,p.y)===BEYOND;
   shroud.uniforms.time.value=t;shroud.uniforms.inside.value=inside?1:0;
   for(const veil of veils)veil.visible=range<730;
   const dark=inside?1:1-smooth(0,88,range);
   scene.fog.color.lerp(color('#190f25'),dark);
   scene.fog.density+=dark*.0052;
   if(range>180)return;
   // The low, drifting bank is a visible threshold even when flying above the road.
   for(let i=0;i<44;i++){
     const u=(t*.35+i*.618)%1,dx=sin(t*.54+i*8)*5;
     const r=i*7-145,side=range===p.x?0:range===p.y?1:range===WORLD_W-p.x?2:3;
     const off=Math.abs(dx)*2+u*3;
     const x=side===0?off:side===2?WORLD_W-off:p.x+r;
     const z=side===1?off:side===3?WORLD_H-off:p.y+r;
     const y=ground(x,z);
     const size=10+8*N(i,46);
     effect('vapor',x,y+u*size,z,size,1.43*size,size,'#160f25',.48*(1-u));
     effect('glow',x,y+1+u*5,z,1,3,1,'#ec78a8',.7*(1-u))
   }
   for(let j=0;j<38;j++){
     const x=p.x+N(j,0)*204-102,z=p.y+N(j,1)*204-102;
     if(!inside&&edgeRange(x,z)>7)continue;
     const y=ground(x,z)+(t*12+N(j,5)*102)%102+(p.flight.active?lift*.85:0);
     const m=effect('glow',x+sin(t+j)*5,y,z,.6,1.6,.64,j%3?'#ca598c':'#ce9ff5',.56);
     m.rotation.z=t+j
   }
 }


 // Wooden pagoda targets. Face the archer and swing back on contact.
 function practiceStand(){
   const root=group(scene),post=batch(root);
   post.part('rod',0,1,0,10,2,10,'#283d48');
   post.part('rod',0,2,0,9,1,9,gold);
   post.box(0,9,-1,1.6,17,2.4,'#86412b');
   for(const s of [-1,1])post.box(2.6*s,5,-1,1,8,1,'#c28650',0,0,.53*s);
   post.done();
   const target=joint(root,0,13,0),b=batch(target);
   b.box(0,.6,0,9,20,1.8,'#5e2532');
   b.box(0,.8,1,8.3,18,.64,'#fcdfaf');
   for(const s of [-1,1]){
     b.box(s*4.5,0,1,.64,21,.85,gold);
     b.box(s*2.9,11.5,0,7,.96,3.4,'#1d3a43',0,0,-s*.35);
     b.box(s*2.9,11.12,0,7,.42,3.6,gold,0,0,-s*.35);
     b.box(0,7.5*s,1.48,2.3,2.3,.3,'#ca4244',0,0,.785)
   }
   for(let i=0;i<5;i++)b.part('rod',0,0,1.64+i*.25,11-2.1*i,.43,11-2.1*i,['#693535','#ffdc89','#e04f39','#fff7df','#c31829'][i],PI/2);
   b.done();return {root,pose(t,w,u,f,hit){target.rotation.x=-hit*3}}
 }
 function actor(id,e,role,kind,hero=false,scale=1){
   const w=e.human||e.companion?npcWeapon(e):e.weapon;
   const set=hero?p.equipped:{},s=hero?equippedStyle():w&&isArm(w)?armStyle(w,{},Math.min(3,1+floor((e.realm||0)/3))):null;
   const boss=p.dungeon?.boss===e?p.dungeon.id:null;
   const key=[role,boss,e.rangeDummy,kind,dressKey(set),s?.weapon,s?.relic,s?.color,s?.lv,s?.power].join(':');
   let a=actors.get(id);
   if(!a||a.key!==key){
     if(a)dispose(a.root);
     a=e.rangeDummy?practiceStand():kind?animal(scene,kind,boss):person(scene,role,set,s);
     a.key=key;actors.set(id,a)
   }
   a.frame=frame;
   const y=ground(e.x,e.y),fly=hero&&p.flight.active,h=world3.feet(e)-y;
   const t=last*.001;
   const walking=hero?heroMoving:e.moving||a.x!=null&&Math.hypot(e.x-a.x,e.y-a.z)>.1;
   if(hero)a.angle=PI/2-facing;
   else if(e.rangeDummy)a.angle=Math.atan2(p.x-e.x,p.y-e.y);
   else if(walking&&a.x!=null)a.angle=Math.atan2(e.x-a.x,e.y-a.z);
   else if(!a.angle||dist(e,p)<80)a.angle=Math.atan2(p.x-e.x,p.y-e.y);
   a.root.rotation.y=a.angle||0;a.x=e.x;a.z=e.y;
   a.root.position.set(e.x,y+h,e.y);a.root.scale.setScalar(scale);
   a.pose(t,walking,hero&&castStyle?castStyle.time/.4:e.cast?.timer>0?.5:-1,(fly&&!p.flight.walk)||(hero&&jumpHeight()>2),hero?playerHit:e.hit||0);
   if(hero&&!still.matches&&!fly&&jumpHeight()<1&&shadowStep.time>0&&(shadowStep.x||shadowStep.y)){
     a.root.rotation.y=Math.atan2(shadowStep.x,shadowStep.y);
     a.roll(1-shadowStep.time/.30)
   }
   circle(e.x,y+.57,e.y,7*scale,'#071420',.34,'disk');
   if(hero){
     a.root.visible=!hunt.focus;if(hunt.focus)return;if(p.stealth)circle(e.x,y+2,e.y,16,'#9f8bff',.54);
     if(fly&&p.flight.walk){
       for(let j=0;j<4;j++){
         const u=(t*1.64+j*.25)%1,step=j%2?1:-1;
         const x=e.x-cos(facing)*u*(walking?39:0)+sin(facing)*step*2.1;
         const z=e.y-sin(facing)*u*(walking?39:0)-cos(facing)*step*2.1;
         circle(x,y+h-1-u*2,z,2+u*11,'#95ffeb',1-u);
         circle(x,y+h-1-u*2,z,2+u*8,'#c8fffb',.33*(1-u),'disk');
         for(let i=0;i<4;i++){
           const a=i*PI/2+t;
           effect('glow',x+cos(a)*u*9,y+h+u*5,z+sin(a)*u*9,.5,1.25,.5,'#e8ffed',1-u)
         }
       }
     }else if(fly){
       const blade=effect('glow',e.x,y+h-.5,e.y,27,1.5,3.6,s.color);blade.rotation.y=-facing;
       const back=l=>new V(e.x-l*cos(facing),y+h,e.y-l*sin(facing));
       line(back(-23),back(18),1,'#ffffff');line(back(18),back(27),2.2,'#b45a25');
       const handGuard=effect('bar',...back(18).toArray(),2,2,10,'#ffcb62');handGuard.rotation.y=-facing;
       for(let j=-1;j<=1;j+=2){
         let prev=back(15);
         for(let i=1;i<9;i++){
           const next=back(15+i*7);
           next.y-=i*.4+sin(i*.63+t*5);next.x+=sin(facing)*j*3;next.z-=cos(facing)*j*3;
           line(prev,next,1.7-i*.13,s.color,1-i*.11);prev=next
         }
       }
       line(new V(e.x,y+h,e.y),new V(e.x-43*cos(facing),y+h-3,e.y-43*sin(facing)),1.8,'#fff2ab',.75)
     }
     const hand=a.grip.getWorldPosition(new V());
     for(let i=0;i<s.power+2;i++)effect('glow',hand.x+cos(t*3+i*2)*3,hand.y+2+((i*2+t*6)%9),hand.z+sin(t*3+i*2)*3,.48,1.12,.48,s.color);
     if(set.attack||p.realm>=2||shadowStep.time>0){
       circle(e.x,y+h+1,e.y,12,s.color,.86);
       for(let i=0;i<3+floor(p.realm/2);i++)effect('glow',e.x+cos(t+i*2.4)*13,y+h+12+sin(t*2+i)*5,e.y+sin(t+i*2.4)*13,1,p.realm>=4?5:2,1,s.color)
     }
   }
 }
 function markers(){
   const near=o=>dist(o,p)<200;
   const story=storyNPC();
   if(story&&near(story)){
     actor('story',story,'elder',null,false,.94);tag(story.x,ground(story.x,story.y)+30,story.y,'！'+story.npc,'#ffe881',6)
   }
   for(const a of p.rivals.people)if(a.alive&&!a.mission&&p.rivals.companion!==a.id&&near(a)){
     actor(a,a,a.look,null,false,.88);if(dist(a,p)<88)tag(a.x,ground(a.x,a.y)+26,a.y,a.name,'#fae2ff',2)
   }
   for(const b of buildings){
     const x=b.x+b.w/2,z=b.y+b.h;
     if(NPC_NAMES[b.type]&&Math.hypot(x-p.x,z-p.y)<145){
       const npc={x:x+17,y:z+16};
       actor(b,npc,npcLook(b),null,false,.90);
       if(dist(npc,p)<65)tag(npc.x,ground(npc.x,npc.y)+28,npc.y,NPC_NAMES[b.type],'#fffac9',4)
     }
     if(Math.hypot(x-p.x,z-p.y)<207)tag(x,height(x,z)+46,z,b.name,'#ffdda1',1)
   }
   for(const o of herbs)if(near(o)){
     const y=ground(o.x,o.y);
     effect('glow',o.x,y+2,o.y,1.7,4,1.7,'#43aa48');
     effect('glow',o.x,y+5,o.y,1.4,2,1.4,'#fffca8')
   }
   function beacon(o,name,col,h=14){
     if(!near(o))return;
     const y=ground(o.x,o.y);
     effect('glow',o.x,y+h*.55,o.y,4,h*.6,4,col,.87).rotation.y=last*.002;
     ring(o,9,col);tag(o.x,y+h+6,o.y,name,col,2)
   }
   for(const [id,f] of Object.entries(FACTIONS))if(id!=='qing'&&liveFaction(id))beacon(f,f.name,f.color,28);
   for(const r of p.world.territories)if(near(r))beacon(r,r.name,FACTIONS[r.owner]?.color||'#ffe5b3',18);
   for(const a of bossPortals())if(near(a)){
     beacon(a,BOSSES[a.id].name,'#ffd775',28);
     effect('ring2',a.x,ground(a.x,a.y)+15,a.y,12,16,12,BOSSES[a.id].color).rotation.y=-yaw
   }
   for(const z of zones){const s=stoneAt(z.id);if(near(s))beacon(s,s.name,p.journey.stamps.includes(z.id)?'#9efdc6':'#ffd46f')}
   for(const o of p.caves)if(o.stage!=='claimed')beacon(o,'洞府','#dfafff');
   for(const o of p.secrets)if(!o.claimed&&dist(o,p)<75)beacon(o,'機緣','#ffff9d',7);
   if(p.anomaly.active)beacon(p.anomaly,'異寶','#ff82dd');
   if(p.craft.home.owned)beacon(HOME_POINT,'洞府','#6affb3');
   for(const o of SECT_SITES)if(o.id==='base'||p.ownSect.name)beacon(o,o.name,'#f5bb7a');
   const d=destination();
   if(d){
     let start=p,budget=130;
     for(const pt of guidedPath(d)){
       const len=dist(pt,start);
       for(let k=6;k<=min(len,budget);k+=7){
         const x=start.x+(pt.x-start.x)*k/len,z=start.y+(pt.y-start.y)*k/len;
         effect('glow',x,ground(x,z)+1.7,z,1.3,1,1.3,'#87ffe9')
       }
       budget-=len;if(budget<0)break;start=pt
     }
   }
 }


 function drag(x,y){
   const dx=fieldView.turn?y:x,dy=fieldView.turn?-x:y;
   if(hunt.focus){
     const rate=(hunt.zoom?.0018:.0038)/Math.max(.75,fieldView.k);
     yaw-=dx*rate;firstPitch=clamp(firstPitch-dy*rate,-1.43,1.34)
   }else{yaw-=dx*.008;pitch=clamp(pitch+dy*.006,-.1,1.31)}
 }
 function centerAim(){
   const e=p.dungeon&&(p.dungeon.room===2?p.dungeon.boss:p.dungeon.room===0?p.dungeon.guard:null);
   if(e&&e.hp>0){
     yaw=-targetAngle(e)-PI/2;
     firstPitch=Math.atan2(world3.body(e).mid-muzzle().z,Math.max(.1,dist(e,p)))
   }else firstPitch=-.084
 }
 const pointers=new Map();let span=0;
 c.addEventListener('pointerdown',e=>{
   if(paused)return;c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);span=0
 });
 c.addEventListener('pointermove',e=>{
   const v=pointers.get(e.pointerId);if(!v||paused)return;
   const mx=e.clientX-v[0],my=e.clientY-v[1],dx=fieldView.turn?my:mx,dy=fieldView.turn?-mx:my;
   v[0]=e.clientX;v[1]=e.clientY;
   if(pointers.size===1)drag(mx,my);
   else{
     const [a,b]=[...pointers.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1]);
     if(hunt.focus&&span&&abs(l-span)>3)hunt.zoom=l>span;else if(span)zoom=clamp(zoom*span/max(l,1),42,230);span=l
   }
 });
 for(let type of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(type,e=>pointers.delete(e.pointerId));
 c.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.09,42,230)},{passive:false});
 function stride(){up=0}
 for(const [id,k] of [['rise',1],['sink',-1]]){
   const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);up=k};
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>up=0
 }
 $('center3').onclick=()=>{if(hunt.focus){centerAim();return}yaw=-facing-PI/2;pitch=.31;zoom=97};
 window.addEventListener('keydown',e=>{
   if(paused)return;
   if(e.code==='KeyR')up=1;if(e.code==='KeyF')up=-1
 });
 window.addEventListener('keyup',e=>{if(['KeyR','KeyF'].includes(e.code))up=0});
 function orient(x,y){return [x*cos(yaw)+y*sin(yaw),y*cos(yaw)-x*sin(yaw)]}
 function reset(){wasFirst=false;firstPitch=0;pointers.clear();span=0;up=0;zoom=80;pitch=.154;yaw=0;lift=54;castStyle=null}
 function move(dt){
   world3.altitude(up,dt)
 }
 function draw(){
   const W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
   const dpr=min(window.devicePixelRatio||1.2,config.quality==='fast'?1:1.65);
   if(canvas.width!==floor(W*dpr)||canvas.height!==floor(H*dpr)){
     renderer.setSize(floor(W*dpr),floor(H*dpr),false)
   }
   VIEW_W=W;VIEW_H=H;
   if(c.width!==W*2||c.height!==H*2){c.width=W*2;c.height=H*2}
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);
   count=0;frame++;labels.length=0;
   const t=last*.001,zone=zoneAt(p.x,p.y),d=p.dungeon,fly=p.flight.active;
   landscape.visible=!d;arena.visible=!!d;
   document.querySelector('.world-frame').classList.toggle('flying',!!fly);
   if(d)vista.banners.material.color.set(BOSSES[d.id].color);
   const h=ground(p.x,p.y);
   lift=world3.feet(p)-h;
   const alt=fly?lift:jumpHeight()*.76;
   const R=zoom*(config.wideView?1.34:1)*(d?1.18:1),el=fly?max(pitch,.29):pitch;
   const off=d?21:7;
   const dx=R*cos(el)*sin(yaw),dz=R*cos(el)*cos(yaw);
   const tx=p.x+dx+cos(yaw)*off,tz=p.y+dz-sin(yaw)*off,Y=h+alt+18;
   let cy=Y+sin(el)*R;
   if(!d&&!hunt.focus)for(let i=1;i<=10;i++){
     const u=i/10;
     cy=max(cy,Y+(height(p.x+dx*u,p.y+dz*u)+5-(Y-15)*(1-u)-Y*u)/u)
   }
   cam.aspect=W/H;
   if(hunt.focus){
     if(!wasFirst)centerAim();
     const eye=muzzle(),a=-yaw-PI/2;
     cam.position.set(eye.x,eye.z,eye.y);
     cam.fov=hunt.zoom?40:68;
     cam.lookAt(eye.x+cos(a)*cos(firstPitch),eye.z+sin(firstPitch),eye.y+sin(a)*cos(firstPitch));
     focus.value=0;
     hunt.reticle=sightLine();hunt.mark=hunt.reticle.victim;
     facing=a
   }else{
     focus.value=Math.hypot(dx,cy-Y,dz);cam.position.set(tx,cy,tz);
     cam.fov=H<330?62:56;
     cam.lookAt(p.x+cos(yaw)*off,Y+4+hunt.recoil*5,p.y-sin(yaw)*off);
     hunt.mark=hunt.reticle=null
   }
   if(wasFirst!==hunt.focus)fieldHUD();
   wasFirst=hunt.focus;cam.updateProjectionMatrix();cam.updateMatrixWorld();huntReadout();
   for(const [i,m] of halls.entries()){
     const b=buildings[i];let hide=false;
     for(let j=1;!hunt.focus&&j<=14;j++){
       const u=j/14,x=p.x+dx*u,z=p.y+dz*u;
       if(x>b.x-7&&x<b.x+b.w+7&&z>b.y-8&&z<b.y+b.h+8&&Y+u*(cy-Y)<m.position.y+(b.w>98?88:47)){hide=true;break}
     }
     m.visible=!hide
   }
   const night=dayPhase(p).dark/.23,weather=p.weather.kind;
   scene.fog.color.set(d?'#6b7997':'#ffedce').lerp(color('#22334a'),night);
   scene.fog.density=d?.00225:weather==='mist'?.00165:fly?.00052:.00080;
   if(!d)outerWind(t);
   dome.position.copy(cam.position);const u=dome.material.uniforms;
   u.mist.value.copy(scene.fog.color).convertLinearToSRGB();u.night.value=!d&&zone===BEYOND?1:night;u.time.value=t;
   ambient.intensity=1.9-night;sun.intensity=2.1-1.7*night;rim.intensity=1-.36*night;
   if(!d)markers();else chamber(d,t);
   actor('self',p,p.route,null,true);
   if(petActor&&activePet())actor('pet',petActor,'',activePet().species,false,.62);
   if(companionActor&&activeCompanion())actor('ally',companionActor,activeCompanion().look,null,false,.91);
   for(const a of combatTargets()){
     if(!a||a.hp<=0||!d&&dist(p,a)>320)continue;
     const size=world3.scale(a);
     actor(a,a,a.look||(a.evil?'demon':'wanderer'),a.human?null:a.species||'wolf',false,size);
     const name=d?(d.room===2?BOSSES[d.id].boss:'守衛'):a.name||a.kind||realms[a.realm];
     if(a.hover)circle(a.x,world3.feet(a),a.y,10,'#66f4ed',.8);
     if(a!==hunt.mark&&(dist(a,p)<110||a.cast||d))tag(a.x,world3.feet(a)+(a.human?30:22)*size,a.y,a.cast?.name||name+' · '+(realms[a.realm]||''),a.cast?(a.practice?a.cast.color:'#ff9763'):'#ffe1ac',a.cast?5:3,a.hp/(a.maxHp||a.maxhp||a.max||a.hp));
     if(a.cast){
       pattern(a.cast,a.practice?a.cast.color:'#ff4d36');
       if(!a.practice&&a.cast.mode==='arrow'&&a.cast.count===1&&abs(a.cast.pitch)>.05){
         const deg=Math.round(abs(a.cast.pitch)*180/PI);
         tag(a.x,world3.feet(a)+30*size,a.y,a.cast.name+' · '+(a.cast.pitch<0?'俯射 ':'仰射 ')+deg+'°','#ffbf96',5,a.hp/(a.maxHp||a.maxhp||a.max||a.hp))
       }
     }
     if(a.wind>0)ring(a,a.range||18,'#ff412c')
   }
   for(const [k,a] of actors)if(a.frame!==frame){dispose(a.root);actors.delete(k)}
   magic(t);
   for(let i=count;i<fx.length;i++)fx[i].visible=false;
   renderer.render(scene,cam);
   if(hunt.focus)hands(cam.aspect,t);
   drawTags();
   if(config.damageNumbers)for(const f of damageTexts){
     const a=new V(f.x,(f.z??ground(f.x,f.y)+25)+(1-f.life)*10,hunt.focus?f.y:f.y+12).project(cam);
     if(a.z<1)outlineText(f.text,(a.x+1)*W/2+(hunt.focus?30:0),(1-a.y)*H/2-(hunt.focus?12:0),f.color,14,true)
   }
   if(config.weatherEffects&&['snow','rain','storm','ash','wind'].includes(weather)){
     for(let i=0;i<75;i++){
       const rain=weather==='rain'||weather==='storm';
       const x=(N(i,2)*W+t*18)%W,y=(N(i,5)*H+t*(rain?310:35))%H;
       g.fillStyle=weather==='ash'?'#ff9d53':'#fff9e99d';g.fillRect(x,y,rain?1:2.7,rain?10:3)
     }
   }
   if(d)arenaTitle(d);
   else{
     fieldCompass(yaw);fieldMini();
     const dest=destination();if(dest){
       const a=Math.atan2(dest.y-p.y,dest.x-p.x)+yaw;
       g.save();g.translate(W/2+cos(a)*59,H/2+sin(a)*55);g.rotate(a);polygon(g,'#59fed8',9,0,-6,-6,-3,0,-6,6);g.restore();
       outlineText(dest.name+' · '+Math.ceil(dist(dest,p))+' 步',W/2,fieldView.y+78*fieldView.k,'#9affe7',12,true)
     }
   }
   if(fly||jumpHeight()>.4)outlineText((fly?(p.flight.walk?'踏空 ':'御劍 '):'跳躍 ')+Math.round(lift),W/2,fieldView.y+(d?65:92)*fieldView.k,'#ffdfa6',13,true);
   if(!hunt.focus&&aimMode===2&&!$('aimHeight').hidden)outlineText('射角 '+Math.round(aimPitch()*180/PI)+'°',W-fieldView.x-93*fieldView.k,fieldView.y+139*fieldView.k,'#8bffee',13,true);
   const archer=touring&&!d&&enemies.find(e=>e.practice&&!e.rangeDummy&&dist(e,p)<170);
   if(archer){
     const aligned=world3.vertical(p,world3.body(archer).mid,1.25);
     const diff=Math.round(world3.feet(archer)-world3.feet(p));
     const wait=archer.hill?(archer.tracking?'定點瞄準':'坡頂平射')+'　高差 '+diff:
       archer.hover?(aligned?'高箭 48　降落或升高':'高箭 48　站立即可避開'):(aligned?'低箭 13　跳躍或踏空':'低箭 13　保持高度');
     const warning=archer.cast?arrowWarning(archer.cast):wait;
     const txt=!archer.hill&&!archer.hover&&warning.startsWith('射線')?'射線交會　跳躍或踏空':warning;
     const col=archer.cast?(txt.startsWith('射線')?'#ffad91':'#86fff2'):'#f9e6bf';
     const y=H-94*fieldView.k;
     g.fillStyle='#091d29dc';g.beginPath();g.roundRect(W/2-92,y-15,184,28,7);g.fill();
     g.fillStyle=col;g.font='bold 13px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,y-1);
     if(archer.cast)g.fillRect(W/2-85,y+9,170*(1-archer.cast.timer/archer.cast.total),2)
   }
   const st=statusOf(p),status=[];
   for(const [k,n] of [['stun','暈眩'],['poison','中毒'],['burn','燃燒'],['frost','冰霜'],['paralyze','麻痺']])if(st[k]>0)status.push(n+' '+Math.ceil(st[k])+'s');
   if(p.trial)status.push('渡劫 '+(p.trial.done+1)+' / '+p.trial.total);
   if(status.length)outlineText(status.join(' · '),W/2,H-78*fieldView.k,'#ffe992',13,true);
   drawSceneCue();mistWarning(yaw);combatAlert(yaw)
 }

 // Render the same rig as the player in the wardrobe and mirror encounter.
 let studio;
 function portrait(role,outfit,style,t,angle,progress){
   if(!studio){
     const r=realmRenderer({antialias:true,alpha:true}),world=new T.Scene(),cam=new T.PerspectiveCamera(36,1,1,120);
     r.setSize(288,288);lights(world);cam.position.set(0,17,56);cam.lookAt(0,14,0);
     studio={r,world,cam,models:new Map()}
   }
   const {r,world,cam,models}=studio;
   const key=[role,dressKey(outfit),style.weapon,style.relic,style.color,style.lv,style.power].join('/');
   if(!models.has(key)){
     if(models.size>=4){const first=models.keys().next().value;dispose(models.get(first).root);models.delete(first)}
     models.set(key,person(world,role,outfit,style))
   }
   const model=models.get(key);
   for(const m of models.values())m.root.visible=m===model;
   model.root.rotation.y=angle;model.pose(t,false,progress,false);
   r.render(world,cam);
   return r.domElement
 }
 function huntMagic(t){
   const vector=a=>new V(a.x,a.z,a.y);
   const target=hunt.capture||hunt.mark;
   if(target){
     const c=target===hunt.capture?'#aaffd6':'#ffcd75';
     ring(target,world3.body(target).r+5,c,.92,'ring2');
     const y=world3.body(target).top+3;
     for(let i of [-1,1])line(new V(target.x+i*3,y+3,target.y),new V(target.x,y,target.y),.8,c)
   }
   if(hunt.seal){
     const {from,v,time}=hunt.seal,k=time/.42,o=world3.along(from,world3.point(v),k);
     const y=o.z+18*sin(k*PI);
     effect('glow',o.x,y,o.y,2.6,3.5,2.6,'#a4ffdf').rotation.y=t*12;
     circle(o.x,y,o.y,4,'#e2ff96',.92);ring(v,25*(1-k)+5,'#86f9e6')
   }
   if(hunt.assist&&activePet())ring(hunt.assist,11,'#8dfff0',.6);
   for(const m of hunt.shots){
     if(m.kind==='fall'){
       const {x,y,z}=m.origin;effect('glow',x,z+56*m.life,y,3,10,3,m.color);circle(x,ground(x,y)+1,y,25,m.color,.69);
       continue
     }
     paint.missile(m,t)
   }
   for(const s of hunt.sparks){
     if(s.type==="art"){paint.burst(s,t);continue}
     const k=1-s.life/s.total,a=s.from,b=s.to,tint=s.color;
     if(s.type==='spark'||s.type==='thrust'){
       const v=vector(a),u=vector(b);
       if(s.type==='thrust'){u.lerp(v,1-Math.sin(PI*k));v.lerp(u,.32)}
       line(v,u,s.size*(s.type==='spark'?1:.04),tint,1-k);
       line(v,u,s.size*(s.type==='spark'?.35:.014),'#ffffe2',1-k)
     }else if(s.type==='cut'){
       const A=Math.atan2(b.y-a.y,b.x-a.x);
       for(let j=0;j<15;j++){
         const angle=A-1.6+k*3.2-j*.072;
         const m=effect('glow',a.x+cos(angle)*s.size*.87,a.z+4*sin(angle-A),a.y+sin(angle)*s.size*.87,1,.7,5,tint,(1-k)*.8);
         m.rotation.y=-angle
       }
     }else{
       circle(a.x,a.z-4,a.y,s.size*k,tint,(1-k)*.9,'ring2');
       circle(a.x,a.z-5,a.y,s.size*k*.76,'#fff4dd',1-k);
       for(let j=0;j<12;j++){
         const r=k*s.size,angle=j*PI/6;
         effect('glow',a.x+r*cos(angle),a.z+sin(k*PI)*(5+j%4),a.y+r*sin(angle),1,3+3*k,1,tint,1-k)
       }
     }
   }
   const boss=p.dungeon?.room===2?p.dungeon.boss:null;
   if(boss?.phaseTwo&&boss.hp>0){
     for(let j=0;j<12;j++){
       const u=(t*1.12+j*.41)%1,ang=t*.95+j*PI/6;
       const py=world3.body(boss).bottom;
       const flame=effect('glow',boss.x+cos(ang)*15,py+u*25,boss.y+sin(ang)*15,1.1,4,1.1,j%2?'#ff4f56':'#ffbf49',1-u);
       flame.rotation.z=cos(ang)*.44
     }
   }
   if(boss?.broken>0)for(let j=0;j<4;j++)effect('glow',boss.x+9*cos(t*5+j*1.57),world3.body(boss).top+2,boss.y+9*sin(t*5+j*1.57),1.25,2,1.25,'#ffdf67');
 }
 function relicPreview(r,level,angle){
   if(!studio)portrait(p.route,p.equipped,armStyle(),0,0,-1);
   const {r:renderer,world,cam,models}=studio;
   const key='relic/'+r.id+'/'+level;
   if(!models.has(key)){
     if(models.size>=4){const f=models.keys().next().value;dispose(models.get(f).root);models.delete(f)}
     const root=group(world,0,14,0),piece=group(root);
     sculptRelic(batch(piece),r.id,r.color,level);
     piece.rotation.y=['forest','thunder','bolts','forbidden'].includes(r.id)?1.31:0;
     piece.rotation.z=['wind','heaven','secret'].includes(r.id)?-.25:-.61;
     root.updateMatrixWorld(true);
     const bounds=new T.Box3().setFromObject(piece),size=bounds.getSize(new V()),center=bounds.getCenter(new V());
     piece.position.set(-center.x,14-center.y,-center.z);root.scale.setScalar(31/max(size.x,size.y,size.z));
     models.set(key,{root})
   }
   const model=models.get(key);for(const m of models.values())m.root.visible=m===model;
   model.root.rotation.y=angle;renderer.render(world,cam);return renderer.domElement
 }
 function aimPitch(){return clamp((.22-pitch)*1.75,-1.25,.60)}
 return {vista,relicPreview,portrait,draw,orient,drag,centerAim,slope:()=>firstPitch,reset,move,stride,aimPitch,hop:jumpNow,angle:()=>yaw,renderer,scene,cam,actors,height,ground}
}

