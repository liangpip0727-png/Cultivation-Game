// One persistent, world-space landscape. Partitioning is for frustum culling
// only. Neither walking, flying nor teleporting triggers a terrain rebuild.
function buildPanorama({T,landscape,horizon,arena,batch,light,stone,vegetation,riverTile,colorsByZone,tileSize,color}){
 const {smooth,height,wet}=world3, N=terrainNoise,{sin,cos,PI}=Math;
 const tiles=[];
 const groundMat=stone.clone();
 groundMat.flatShading=false;
 const n=tileSize/8,side=n+1;
 const indices=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const v=i*side+j;
   indices.push(v,v+1,v+1+side,v,v+1+side,v+side)
 }
 function terrainTile(tx,tz){
   const x=tx*tileSize,z=tz*tileSize;
   const geo=new T.BufferGeometry(),pos=[],rgb=[],meadow=batch(landscape);
   const c=new T.Color();
   for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
     const u=x+i*8,v=z+j*8,h=height(u,v),zone=zoneAt(u,v).id,d=wet(u,v),a=N(u,v);
     const track=road(u,v),village=zone==='sect'||zone==='town';
     const tint=track?(village?'#e0cbb0':'#c69e71'):d<38?'#e0c8a4':colorsByZone[zone];
     // Broad bands of light and patches of bloom keep the road readable in flight.
     const patch=sin(.048*u+sin(v*.021))*cos(.058*v);
     c.copy(color(tint)).lerp(color('#261a2f'),.93*(1-smooth(0,50,edgeRange(u,v))));
     c.multiplyScalar(.84+.13*a+.11*patch+.08*sin(v*.11+u*.1));
     pos.push(u,h,v);rgb.push(c.r,c.g,c.b);
     if(i===n||j===n)continue;
     if(zone==='sea'&&h<1)meadow.quad([u,0,v],[u,0,v+8],[u+8,0,v+8],[u+8,0,v],'#3699ae');
     if(track||zone==='beyond'||h<1||a<.66)continue;
     const grass=zone==='snow'?'#ecfdff':zone==='ruins'?'#d6965a':zone==='abyss'?'#bb6382':patch>0?'#afcf6f':'#58915f';
     for(let k=0;k<3;k++){
       const off=(k-1)*1.1;
       meadow.tri([u+off-1,h-.45,v],[u+off+.35,h-.45,v+.6],[u+off*1.72,h+1.3+N(u+k,v)*2,v-.6],grass)
     }
     if(a>.946&&patch>.14)meadow.rock(u,h+2,v,2.6,1.7,2,a>.973?'#ff92ae':'#ffe58e')
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
   const ground=new T.Mesh(geo,groundMat);
   ground.name='terrain:'+tx+':'+tz;landscape.add(ground);
   tiles.push(ground);meadow.done();riverTile(x,z,tileSize);vegetation(tx,tz)
 }
 for(let i=0;i<WORLD_W/tileSize;i++)for(let j=0;j<WORLD_H/tileSize;j++)terrainTile(i,j);
 const outer=batch(landscape);
 outer.box(WORLD_W/2,-10,WORLD_H/2,WORLD_W+4800,6,WORLD_H+4800,'#21182c');outer.done();
 // Fixed limestone spires beyond the mist. Irregular ledges and snow lines
 // provide parallax even at the edge of the map.
 const peaks=batch(horizon);
 for(let side=0;side<4;side++)for(let i=0;i<84;i++){
   const along=(N(i,side+1)*1.36-.18)*(side<2?WORLD_W:WORLD_H);
   const depth=230+N(i,side+5)*1180;
   const x=side<2?along:side===2?-depth:WORLD_W+depth;
   const z=side<2?(side===0?-depth:WORLD_H+depth):along;
   const h=160+N(i,side+12)**2*640+depth*.12,r=110+N(i,side+30)*220;
   const dx=(N(i,3)-.5)*r;
   peaks.part('skirt',x,h*.24,z,r*2,h*1.25,r*1.5,'#405976',.05,i,dx/h*.25);
   peaks.rock(x+dx*.2,h*.76,z,r*1.43,h*.7,r*1.33,'#477777',0,i,-.08);
   peaks.rock(x+dx*.3,h*.95,z,r*1.03,h*.35,r*.94,h>560?'#e7f1ed':'#53807a',0,i,-.1);
 }
 peaks.done();
 // Sky gardens, wind chimes, gilded roofs and thin waterfalls are navigational landmarks.
 const falls=[];
 function garden(x,y,z,r,hue,levels){
   const b=batch(horizon),gold='#ffc967';
   b.part('cone',x,y-r*.57,z,r*1.89,r*1.4,r*1.85,'#455068',PI,0,.1);
   for(let i=0;i<13;i++){
     const a=i*2*PI/13,X=x+cos(a)*r*.75,Z=z+sin(a)*r*.75;
     b.rock(X,y-r*.21,Z,r*.61,r*(.71+N(x,i)),r*.67,i%2?'#476e76':'#345466',.11,i);
     b.rock(X,y+r*.16,Z,r*.6,r*.17,r*.53,hue,.02,i,.04);
     if(i%3===1){
       b.box(X,y+r*.32,Z,r*.035,r*.36,r*.034,'#50282c',.1);
       for(let k=0;k<3;k++)b.rock(X,y+r*(.42+.065*k),Z,r*(.41-.08*k),r*.16,r*.34,i%2?hue:'#318273')
     }
   }
   b.part('rod',x,y+.12*r,z,1.7*r,.24*r,1.7*r,hue);
   for(let j=0;j<levels;j++){
     const s=r*(1-.125*j),Y=y+r*(.28+.33*j);
     b.box(x,Y+.13*r,z,s*.68,.33*r,s*.68,'#ab4941');
     b.box(x,Y+.12*r,z,s*.71,.14*r,s*.71,'#ffce74');
     b.part('cone',x,Y+.43*r,z,1.43*s,.32*r,1.43*s,'#193d54');
     b.part('rod',x,Y+.285*r,z,1.43*s,.03*r,1.43*s,gold)
   }
   b.part('cone',x,y+r*(.6+.33*levels),z,r*.08,r*.6,r*.08,gold);
   b.done();
   const ribbons=batch(horizon,light);
   for(let j=0;j<4;j++){
     const l=r*(1.25+.22*j);
     ribbons.box(x+r*(.06+.036*j),y-l*.5,z+r*1.02,r*.026,l,1,j%2?'#b5fbf3':'#71c9d7',-.04)
   }
   falls.push(ribbons.done())
 }
 for(const point of [[2690,263,519,78,'#e0a2b8',4],[3140,318,1507,75,'#78ae82',2],
    [1100,285,427,102,'#f6c18d',3],[2020,393,953,126,'#bf9e77',3],[332,272,1620,76,'#e66e66',2],
    [3480,350,739,95,'#99a0e1',3],[4340,282,923,88,'#a4e0de',2],[4902,394,2330,120,'#eac67c',5],
    [4160,370,1950,91,'#d8efff',3],[1454,295,2104,84,'#e78754',2],[2560,310,2490,96,'#dda6c5',3],
    [3570,315,2015,72,'#8db7ac',3],[5100,330,775,105,'#b685c2',4]])garden(...point);
 // A separate ring of peaks and banners frames dungeon encounters.
 const back=batch(arena),silk=batch(arena);
 for(let i=0;i<38;i++){
   const a=i*PI/19,x=160+cos(a)*(335+N(i,9)*220),z=120+sin(a)*(325+N(i,3)*245),h=65+N(i,1)*210;
   back.part('skirt',x,h*.18,z,165,h*1.32,175,'#395271',.08,i);
   back.rock(x,h*.8,z,130,h*.56,110,'#83abbd',0,i,.16);
   if(i%3)continue;
   const X=160+cos(a)*210,Z=120+sin(a)*193;
   back.part('rod',X,5,Z,6,150,6,'#442a3e');
   back.rock(X,84,Z,9,17,9,'#ffd579');
   back.box(X,68,Z,36,3,4,'#a66f42',0,-a+PI/2);
   silk.box(X,43,Z,25,49,1,'#ffffff',0,-a+PI/2)
 }
 back.done();
 const banners=silk.done();banners.material=stone.clone();
 return {tiles,horizon,banners,falls}
}
