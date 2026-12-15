// Original silhouettes for the field buttons and miniature forge catalogue.
const relicGlyphs={
 pine:'M3 29 23 9M18 11 21 14M20 10 23 6 30 2 26 10 22 12M16 12Q10 10 8 17L17 14',
 bolts:'M4 25 21 8 24 11 7 28ZM8 4Q6 16 19 19T28 24M6 6 27 26M19 5 29 3 27 13',
 wind:'M15 27 2 11Q13 -4 30 9L19 27ZM15 24 9 7M17 24 16 4M19 24 24 6M13 29 20 26',
 sect:'M3 29 10 22M4 16 16 28M7 18 21 4 29 3 28 11 14 25M11 21 26 6M9 10 22 23',
 town:'M4 28 17 15M9 6 14 2 30 17 23 24 7 9ZM11 11 18 5M19 20 26 14',
 valley:'M5 28 19 14M15 17Q4 9 16 4M16 16Q28 25 29 12M20 6 26 3 26 10 20 12ZM8 25 3 22',
 forest:'M3 23 12 15 16 19 7 28ZM11 13 20 5 28 13 19 22ZM15 10 23 18M24 8 28 4M26 12 31 9M21 6 22 1',
 mountain:'M4 29 27 5M8 3 17 9 24 16 29 24Q22 30 12 23L16 16 9 11 3 16Q0 9 8 3Z',
 ruins:'M5 28 11 21M3 18 13 28M6 20Q6 9 23 2L11 23M27 28 21 21M19 28 29 18M21 23 9 2Q26 9 26 20',
 abyss:'M4 29 19 14Q25 16 26 9L29 2 21 6Q15 11 19 14M13 12Q8 22 19 21T14 28M11 18 19 21',
 thunder:'M3 24 18 9 23 14 8 29ZM12 12 20 20M22 3 19 10 27 8 23 16M7 5 14 6 12 10',
 sea:'M3 29 25 7M12 11 13 18 21 19M13 17 12 10 18 4 18 9M15 19 23 19 29 13 24 13M21 7 28 4 26 11',
 secret:'M3 17A13 13 0 1 1 29 17 13 13 0 0 1 3 17M7 17A9 9 0 1 0 25 17 9 9 0 1 0 7 17M16 11 20 17 16 22 12 17Z',
 snow:'M2 3Q21 3 29 29L2 3M4 28 29 3M15 4V16M11 9 19 12M10 12 19 8M18 3 29 3 29 12',
 forbidden:'M3 22 15 10 22 17 11 29ZM13 7 20 2 30 12 24 19ZM8 16 17 25M18 9 24 15M21 8 26 3',
 heaven:'M16 2 19 12 29 16 19 20 16 30 13 20 3 16 13 12ZM5 10A12 12 0 0 1 11 5M21 5A12 12 0 0 1 27 10M5 22 10 27M22 27 27 22'
};
function sculptRelic(b,id,c,lv,offhand=false){
 const gold='#ffce71',dark='#232a44',metal='#e3f4ff',wood='#794033',red='#ce4452';
 const {box,rock,part,orb}=b;
 const rod=(x,y,z,d,l,col,axis=0)=>part('rod',x,y,z,d,l,d,col,axis);
 const edge=(x,y,w,h,a=0,tint=c)=>rock(x,y,0,w,h,w*.48,tint,0,0,a);
 function pole(y=3,l=20,d=.86){
   rod(0,y,0,d,l,dark);for(const s of [-1,1])rod(0,y+s*(l/2-.65),0,d*1.56,1.5,gold);
   rod(0,0,0,d*1.11,4,wood);
   rock(0,y-l/2-1,0,d*1.42,3,d*1.4,c)
 }
 function rim(y,r,thick,tint,tilt=0){
   for(let i=0;i<20;i++){
     const a=i*Math.PI/10,x=Math.cos(a)*r;
     box(x*Math.cos(tilt),y+r*Math.sin(a),-x*Math.sin(tilt),thick,r*.339,thick,tint,0,tilt,a)
   }
 }
 if(id==='pine'||id==='abyss'||id==='sea'){
   pole(3,24);edge(0,19,2.3,11,0,metal);box(0,19,.42,.56,8,.2,c);
   for(const s of [-1,1]){
     if(id==='pine'){box(s*1.2,11,0,1.1,6,1,red,0,0,s*.31);edge(s*.85,15,1,4,-s*.48,gold)}
     if(id==='sea'){box(s*2,15,0,1,5.4,1,gold,0,0,-s*.79);edge(s*3.6,19,2.2,8,-s*.12);edge(s*1.5,14,1.4,4,-s*.45)}
     if(id==='abyss'){
       for(let i=0;i<10;i++)rock(s*Math.cos(i*.79)*1.35,7+i,Math.sin(i*.79)*s,1.3,2.3,1.1,i%3?c:gold,0,0,s*Math.sin(i*.79)*.62);
       edge(s*2,16,1.35,8,s*.33)
     }
   }
 }else if(id==='town'||id==='mountain'){
   pole(2,16,1.12);
   box(0,10,0,3.6,5.5,4.5,gold);rock(0,10,2.6,2.3,3,1.3,c);
   for(const s of [-1,1]){
     if(id==='town'){
       box(s*3.1,10,0,3.7,5.9,5,dark);box(s*5.1,10,0,1.3,6.7,5.8,gold);
       box(s*5.95,10,0,.6,5.6,5.1,c);box(s*3,10,0,.6,6.1,5.3,c)
     }else{
       edge(s*4.25,10,6.7,9,-.24*s,dark);
       for(const k of [-1,1])edge(s*6.3,10+k*2.6,2.2,8,-s*k*.43,k===1?metal:c);
       box(s*3.4,10,.9,5,.81,.4,gold,0,0,s*.26)
     }
   }
 }else if(id==='sect'||id==='ruins'){
   const l=id==='sect'?20:10;
   pole(-.15,6);box(0,2,0,7,.95,1.4,gold);
   part('skirt',0,2+l/2,0,4.9,l,1.5,dark);edge(0,2+l,2.5,6,0,metal);
   for(const s of [-1,1]){
     edge(s*1.65,2+l*.49,1.21,l*1.15,s*.06,metal);
     edge(s*2.46,3,1.65,6,-s*.58,gold);
     box(0,2+l*.44,s*.61,.57,l,.27,offhand?gold:c)
   }
 }else if(id==='bolts'||id==='forest'||id==='thunder'||id==='forbidden'){
   const heavy=id==='forbidden',r=heavy?4.4:id==='forest'?3.25:1.92;
   box(0,.6,-2,2.3,2.3,9,wood);box(0,0,0,1.45,5,1.7,dark,.23);
   rod(0,1.95,4,r,14,dark,Math.PI/2);
   for(const v of [-2,1,8,11])rod(0,1.95,v,r+1.03,.8,v===8?c:gold,Math.PI/2);
   rod(0,1.95,11.55,r*.81,.5,c,Math.PI/2);
   for(const s of [-1,1]){
     if(id==='bolts'){
       box(s*4.2,2,6,.78,1,9.5,gold,0,s*1.17);
       box(s*4,2,1.52,.15,.15,9.65,metal,0,s*.94);
       box(0,3,4,.3,.38,18,c);rock(0,3,13,1.4,.9,3,metal)
     }else if(id==='forest'){
       rod(s*1.21,2.33,7,1.8,11,wood,Math.PI/2);rod(s*1.21,2.33,12.6,1.38,.36,c,Math.PI/2);
       rock(s*1.1,4,1,1.7,3,6,c,-.6)
     }else{
       rock(s*r*.6,2,6,1.28,r,14,c,.1);
       box(s*r*.7,2,5,.68,r*.7,6,gold,0,-s*.29);
       if(heavy)rock(s*r*.7,2,10,1.5,2.2,10,metal,0,s*.26);
       else rock(s*1.45,3.3,4,1.2,4.8,4,c,-.65)
     }
   }
   if(heavy){orb(0,4,4,3.6,3.6,3.6,c);rod(0,2,7,5.7,1.4,gold,Math.PI/2)}
 }else if(id==='wind'){
   for(let i=-5;i<=5;i++){
     const a=i*.239,pt=(d)=>[Math.sin(a)*d,Math.cos(a)*d,0];
     b.tri([0,0,0],pt(12),[Math.sin(a+.25)*12,Math.cos(a+.25)*12,.1],i%2?metal:c);
     box(Math.sin(a)*6,Math.cos(a)*6,0,.3,15,.48,gold,0,0,-a);
     edge(Math.sin(a)*13,Math.cos(a)*13,1.7,4.4,-a)
   }
   orb(0,0,0,2,2,2,gold)
 }else if(id==='snow'){
   for(const s of [-1,1]){
     box(0,s*6,-1.6,1.2,13,1.1,metal,-s*.28);
     rock(0,s*11,-4,2,9,3,c,-s*.39);
     box(0,s*6,-5,.16,14,.16,gold,-s*.14);
     rock(0,s*6,1,2.3,5,4,c,.5*s)
   }
   rod(0,0,2,.38,20,gold,Math.PI/2);rock(0,0,12,1.5,1.5,4,c)
 }else if(id==='valley'){
   pole(2,17);
   rim(14,4.2,.68,gold);orb(0,14,0,4.2,5.3,4.2,c);
   for(let i=-1;i<=1;i++)edge(4*i,17,1.8,8,-i*.55)
 }else{
   const ring=id==='secret',y=ring?6:8;
   rim(y,ring?7:6,.75,gold);rim(y,5,.45,c,ring?0:1.3);
   orb(0,y,0,ring?3:6,ring?3:6,ring?3:6,c);
   for(let i=0;i<8;i++){
     const a=i*Math.PI*.25;
     edge(7*Math.cos(a),y+7*Math.sin(a),1.7,ring?6:4,a+(ring?.3:1.57),i%2?c:metal)
   }
 }
 if(lv>1)for(const s of [-1,1])rock(s*1.18,-2,0,1.1,lv+.6,1.1,c);
 b.done()
}
