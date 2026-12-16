// The same Three.js meshes, view matrices and depth test are used if the
// browser has no WebGL context. No second camera or 2D gameplay simulation.
function realmRenderer(options){
 const canvas=options.canvas||document.createElement('canvas');
 const gl=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
 if(gl)return new THREE.WebGLRenderer({...options,canvas,context:gl});
 const ctx=canvas.getContext('2d',{alpha:options.alpha}),T=THREE;
 const clip=new T.Matrix4(),matrix=new T.Matrix4(),frustum=new T.Frustum();
 const lut=Uint8Array.from({length:2048},(_,i)=>Math.min(255,Math.round(255*(i<4?i/1024*12.92:1.055*(i/1024)**(1/2.4)-.055))));
 const srgb=c=>lut[Math.min(2047,Math.max(0,c*1024|0))];
 let pixels,color,z,w,h,W,H,near,rgba,alpha,depthWrite;
 const blend=(a,b,k)=>((a*(1-k)+b*k)|0);
 const pack=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r;
 const renderer={domElement:canvas,software:true,autoClear:true,info:{render:{triangles:0,calls:0}},
   setSize(width,height){
     if(!options.alpha){
       const scale=Math.min(1,Math.sqrt(330000/(width*height)));
       width=Math.round(width*scale);height=Math.round(height*scale)
     }
     if(w===width&&h===height)return;
     w=canvas.width=width;h=canvas.height=height;W=w*.5;H=h*.5;
     pixels=ctx.createImageData(w,h);color=new Uint32Array(pixels.data.buffer);z=new Float32Array(w*h)
   },clearDepth(){z.fill(0)},render};
 function triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2){
   const l=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),r=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)));
   const t=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),b=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)));
   if(r<l||b<t)return;
   const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<.014)return;
   const du=(y2-y0)/area,dv=(y0-y1)/area,uY=(x0-x2)/area,vY=(x1-x0)/area;
   for(let j=t;j<=b;j++){
     let u=(l-x0)*du+(j-y0)*uY,v=(l-x0)*dv+(j-y0)*vY,idx=w*j+l;
     for(let i=l;i<=r;i++,idx++,u+=du,v+=dv){
       if(u<-.00001||v<-.00001||u+v>1.00001)continue;
       const inv=z0+u*(z1-z0)+v*(z2-z0);if(inv<=z[idx])continue;
       if(depthWrite)z[idx]=inv;
       if(alpha>=.995)color[idx]=rgba;
       else{
         const old=color[idx];
         color[idx]=pack(blend(old&255,rgba&255,alpha),blend(old>>8&255,rgba>>8&255,alpha),blend(old>>16&255,rgba>>16&255,alpha))
       }
     }
   }
 }
 // Only triangles cut by the near plane need a polygon clip.
 function clipped(x,y,d,X,Y,D,a,b,c){
   const v=[[x,y,d],[X,Y,D],[a,b,c]],out=[];
   for(let i=0;i<3;i++){
     const f=v[i],g=v[(i+1)%3];
     if(f[2]>=near)out.push(f);
     if((g[2]>=near)!==(f[2]>=near)){
       const k=(near-f[2])/(g[2]-f[2]);
       out.push([f[0]+k*(g[0]-f[0]),f[1]+k*(g[1]-f[1]),near])
     }
   }
   for(const p of out){p[2]=1/p[2];p[0]=W*(1+p[0]*p[2]);p[1]=H*(1-p[1]*p[2])}
   for(let i=2;i<out.length;i++)triangle(...out[0],...out[i-1],...out[i])
 }
 function mesh(m,fog,light){
   const geo=m.geometry,mat=m.material,pos=geo.attributes.position.array,index=geo.index?.array;
   const rgb=geo.attributes.color?.array,norm=geo.attributes.normal?.array;
   const M=matrix.multiplyMatrices(clip,m.matrixWorld).elements,B=m.matrixWorld.elements;
   const n=index?index.length:pos.length/3,lit=mat.isMeshLambertMaterial;
   const stats=renderer.info.render;stats.calls++;stats.triangles+=n/3;
   alpha=mat.opacity;depthWrite=mat.depthWrite;
   const base=mat.color;
   for(let i=0;i<n;i+=3){
     const u=index?index[i]*3:i*3,v=index?index[i+1]*3:u+3,q=index?index[i+2]*3:u+6;
     const ax=pos[u],ay=pos[u+1],az=pos[u+2],bx=pos[v],by=pos[v+1],bz=pos[v+2],cx=pos[q],cy=pos[q+1],cz=pos[q+2];
     const d=ax*M[3]+ay*M[7]+az*M[11]+M[15],D=bx*M[3]+by*M[7]+bz*M[11]+M[15],c=cx*M[3]+cy*M[7]+cz*M[11]+M[15];
     if(d<near&&D<near&&c<near)continue;
     const x=ax*M[0]+ay*M[4]+az*M[8]+M[12],X=bx*M[0]+by*M[4]+bz*M[8]+M[12],a=cx*M[0]+cy*M[4]+cz*M[8]+M[12];
     if(x>d&&X>D&&a>c||x< -d&&X< -D&&a< -c)continue;
     const y=ax*M[1]+ay*M[5]+az*M[9]+M[13],Y=bx*M[1]+by*M[5]+bz*M[9]+M[13],b=cx*M[1]+cy*M[5]+cz*M[9]+M[13];
     if(y>d&&Y>D&&b>c||y< -d&&Y< -D&&b< -c)continue;
     let shade=1;
     if(lit&&norm){
       const nx=norm[u],ny=norm[u+1],nz=norm[u+2];
       const sun=nx*(B[1]-.44*B[0]+.32*B[2])+ny*(B[5]-.44*B[4]+.32*B[6])+nz*(B[9]-.44*B[8]+.32*B[10]);
       shade=light*Math.max(.44,Math.min(1.39,.8+.4*sun))
     }
     const mix=fog?1-Math.exp(-(((d+D+c)/3*fog.density)**2)):0,fac=shade*(1-mix);
     rgba=pack(srgb((rgb?rgb[u]:1)*base.r*fac+(fog?fog.color.r*mix:0)),
       srgb((rgb?rgb[u+1]:1)*base.g*fac+(fog?fog.color.g*mix:0)),
       srgb((rgb?rgb[u+2]:1)*base.b*fac+(fog?fog.color.b*mix:0)));
     if(d<near||D<near||c<near)clipped(x,y,d,X,Y,D,a,b,c);
     else triangle(W*(1+x/d),H*(1-y/d),1/d,W*(1+X/D),H*(1-Y/D),1/D,W*(1+a/c),H*(1-b/c),1/c)
   }
 }
 function render(scene,cam){
   if(!pixels)renderer.setSize(canvas.width,canvas.height);
   scene.updateMatrixWorld();cam.updateMatrixWorld();
   clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   frustum.setFromProjectionMatrix(clip);near=cam.near;
   const fog=scene.fog,night=scene.children.find(m=>m.material?.uniforms?.night)?.material.uniforms.night.value||0;
   if(renderer.autoClear){
     renderer.info.render={calls:0,triangles:0};z.fill(0);
     if(options.alpha)color.fill(0);
     else for(let y=0;y<h;y++){
       const k=Math.min(1,y/H),day=1-night*.83;
       color.fill(pack(day*(82+166*k)|0,day*(157+68*k)|0,day*(214-31*k)|0),w*y,w*y+w)
     }
   }
   const late=[];
   scene.traverseVisible(m=>{
     if(!m.isMesh||m.material.isShaderMaterial||!m.material.visible||!frustum.intersectsObject(m))return;
     if(m.material.transparent)late.push(m);else mesh(m,fog,1-night*.61)
   });
   for(const m of late)mesh(m,null,1);
   ctx.putImageData(pixels,0,0)
 }
 return renderer
}
