import * as T from './three.module.min.js';
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js';
// Download the modules in parallel, but keep GPU setup and procedural
// material generation out of the opening burst. Deep links start immediately.
const hero=document.querySelector('#top');
const opening=document.documentElement.classList.contains('starting')||hero.classList.contains('forming');
if(opening){
 await new Promise(resolve=>hero.addEventListener('intro-complete',resolve,{once:true}));
}
// A tap can move a handheld into the dialog before this module downloads.
// Keep the renderer bound to its original model, independent of DOM order.
const models=[],views=[];
for(const canvas of document.querySelectorAll('.turn[data-model] .machine3d')){
 views[Number(canvas.closest('.turn').dataset.model)]=canvas;
}
const rgb=['#77b5ea','#b2a2e5','#f37c3c'];
const titles=['HEXA POND','MOBILE GAME','PC GAME'];
const cream='#fff8e7',ash='#dfd8c7',ink='#292730',iron='#4b4744';
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
renderer.setClearColor(0,0);renderer.setPixelRatio(1);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(21,1,5,80);
cam.position.set(0,0,34.8);
const fill=new T.HemisphereLight(0xfffaff,0xe2c5af,1.68);
scene.add(fill);
function sun(col,i,x,y,z){let a=new T.DirectionalLight(col,i);a.position.set(x,y,z);scene.add(a);return a}
sun(0xffebce,2.12,-5,8,6);
sun(0xc0dfff,.8,5,2,3);
sun(0xffcd90,2.4,1,3,-5);
sun(0xc8d9ff,.72,-2,-3,-4);
const mats=new Map(),geo=new Map();
function material(c,s=16){
 if(c.isMaterial)return c;
 const key=c+' '+s;
 if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color:c,specular:0x282323,shininess:s}));
 return mats.get(key);
}
const materialsToPaint=[];
function tex(W,H,paint){
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 materialsToPaint.push(()=>{
   paint(cv.getContext('2d'),W,H);
   if(opening)renderer.initTexture(map);
 });
 return map;
}
function rect(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function text(c,str,x,y,size,col='#353342',weight=820,font='Figtree'){
 c.font=weight+' '+size+'px '+font+',sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y);
}
function vignette(c,x,y,w,h,r,opacity=.82){
 c.save();c.shadowColor='rgba(30,17,8,'+opacity+')';c.shadowBlur=16;c.shadowOffsetX=5;c.shadowOffsetY=10;
 rect(c,x,y,w,h,r,'#231e2a');c.restore();
}
function grain(c,w,h,f=7){
 const d=c.getImageData(0,0,w,h);let s=157;
 for(let j=0;j<d.data.length;j+=4){
  s=(s*16807)%2147483647;const g=(s/2147483647-.5)*f;
  d.data[j]+=g;d.data[j+1]+=g;d.data[j+2]+=g;
 }
 c.putImageData(d,0,0);
}
function wear(c,w,h){
 let seed=56;
 function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let j=0;j<125;j++){
   let x=rnd()*w,y=rnd()*h;c.strokeStyle=j%2?'#ffffff51':'#18131733';
   c.lineWidth=.3+rnd()*1.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*14,y+rnd()*5);c.stroke();
 }
}
function label(map,luminous=false){
 return luminous?new T.MeshBasicMaterial({map,transparent:true}):new T.MeshPhongMaterial({map,transparent:true,shininess:19,specular:0x202020});
}
function memo(key,fn){if(!geo.has(key))geo.set(key,fn());return geo.get(key)}
// Use a single timeline for both halves of a portrait recording.
function gameplay(c,w,h,k,source){
 const scaleX=(source.videoWidth||source.naturalWidth)/1080,scaleY=(source.videoHeight||source.naturalHeight)/1920;
 const draw=(x,y,W,H,...dest)=>c.drawImage(source,x*scaleX,y*scaleY,W*scaleX,H*scaleY,...dest);
 // Use the board scale for every foreground element on both displays.
 const header=153,boardTop=398,split=1164,trayEnd=1704;
 const scale=(h-header)/(split-boardTop),margin=(w-1080*scale)/2;
 function strip(y,height,top,displayHeight=height*scale){
   draw(0,y,48,height,0,top,margin+1,displayHeight);
   draw(1032,y,48,height,w-margin-1,top,margin+1,displayHeight);
   draw(0,y,1080,height,margin,top,1080*scale,displayHeight);
 }
 if(k===0){
   strip(0,header/scale,0);
   strip(boardTop,split-boardTop,header);
 }else{
   const barSource=1920-trayEnd,barHeight=barSource*scale,barTop=h-barHeight;
   const top=(barTop-(trayEnd-split)*scale)/2;
   strip(split,4,0,top+1);
   strip(trayEnd-4,4,barTop-top-1,top+1);
   strip(split,trayEnd-split,top);
   // Move the blue rail's rounded ends to the bezel. Extend only plain fill.
   const edge=24*scale;
   const rail=(x,width,left,size=width*scale)=>draw(x,trayEnd,width,barSource,left,barTop,size,barHeight);
   rail(0,24,0);
   rail(24,16,edge,margin+1);
   rail(1040,16,w-margin-edge-1,margin+1);
   rail(1056,24,w-edge);
   rail(24,1032,margin+edge);
 }
}
const clipURL=views[0].parentNode.dataset.gameplay;
const clip=clipURL?document.createElement('video'):null;
if(clip){
 clip.muted=true;clip.playsInline=true;clip.loop=true;clip.preload='none';clip.src=clipURL;
}
function make(id,pic,nlogo,board){
  const root=new T.Group();scene.add(root);root.visible=false;
 function add(g,c,x,y,z,group=root){
   const mesh=new T.Mesh(g,material(c));mesh.position.set(x,y,z);group.add(mesh);return mesh;
 }
 function box(x,y,z,w,h,d,r,c,group){
   return add(memo([w,h,d,r].join(':'),()=>new RoundedBoxGeometry(w,h,d,3,r)),c,x,y,z,group);
 }
 function plane(x,y,z,w,h,c,group){
   return add(memo('p'+w+','+h,()=>new T.PlaneGeometry(w,h)),c,x,y,z,group);
 }
 function disc(x,y,z,r,d,c,group=root){
   const m=add(memo('disc'+r+' '+d,()=>new T.CylinderGeometry(r,r,d,44)),c,x,y,z,group);m.rotation.x=Math.PI*.5;return m;
 }
 function fillet(x,y,z,r,thick,col,group=root){
   return add(memo('ring'+r+' '+thick,()=>new T.TorusGeometry(r,thick,10,48)),col,x,y,z,group);
 }
 function screw(x,y,z,group=root){
   disc(x,y,z,.128,.016,'#645f57',group);disc(x,y,z+.014,.091,.017,'#b4b0a2',group);
   for(let r of [.48,2.05])box(x,y,z+.025,.118,.022,.012,.004,'#433d39',group).rotation.z=r;
 }
 const shell=rgb[id],deep=['#4276a9','#76609a','#b54e20'][id];
 const base=new T.Group(),lid=new T.Group(),pivot=new T.Group();
 root.add(pivot);pivot.add(base,lid);
 base.position.y=-3.05;
 const upper=new T.Group();lid.add(upper);upper.position.y=3.05;
 // Two independently moulded trays. Interior faces point to +Z when flat.
 function frame(w,h,b,d,color,z,group,x=0,y=0){
   const g=memo('frame'+[w,h,b,d],()=>{
     function loop(path,W,H,r){
       const a=W/2,e=H/2;
       path.moveTo(-a+r,-e);path.lineTo(a-r,-e);path.quadraticCurveTo(a,-e,a,-e+r);
       path.lineTo(a,e-r);path.quadraticCurveTo(a,e,a-r,e);path.lineTo(-a+r,e);
       path.quadraticCurveTo(-a,e,-a,e-r);path.lineTo(-a,-e+r);path.quadraticCurveTo(-a,-e,-a+r,-e);
       return path;
     }
     const s=loop(new T.Shape(),w,h,.115);s.holes.push(loop(new T.Path(),w-b*2,h-b*2,.075));
     return new T.ExtrudeGeometry(s,{depth:d,bevelSize:Math.min(.045,b*.34),bevelThickness:.045,bevelSegments:3,curveSegments:5});
   });
   return add(g,color,x,y,z,group);
 }
 for(const group of [base,upper]){
   box(0,0,-.395,10,5.76,.414,.134,shell,group);
   frame(9.84,5.61,.096,.11,shell,-.204,group);
   box(0,0,-.191,9.55,5.31,.04,.019,deep,group);
   box(0,0,-.157,5.52,5.34,.135,.066,shell,group);
   for(const x of [-3.77,3.77]){
     box(x,0,group===base?-.164:-.2,1.97,5.29,.088,.044,group===base?shell:deep,group);
     if(group===upper){

       box(x,1.28,-.146,1.78,2.49,.026,.012,shell,group);
       box(x,-1.22,-.121,1.78,2.54,.08,.039,shell,group);
       const well=tex(360,500,(c,w,h)=>{
         c.fillStyle=shell;c.fillRect(0,0,w,h);
         const grad=c.createLinearGradient(0,0,0,h);
         grad.addColorStop(0,'#29100db0');grad.addColorStop(.17,'#27090b17');grad.addColorStop(.93,'#00000000');grad.addColorStop(1,'#2b142113');
         c.fillStyle=grad;c.fillRect(0,0,w,h);
         const edge=c.createLinearGradient(0,0,w,0);
         edge.addColorStop(0,'#24100c65');edge.addColorStop(.15,'#170d1005');edge.addColorStop(.93,'#170d1001');edge.addColorStop(1,'#fef7ce24');
         c.fillStyle=edge;c.fillRect(0,0,w,h);grain(c,w,h,22);
       });
       plane(x,1.28,-.111,1.74,2.47,label(well),group);
       frame(1.89,5.18,.087,.064,shell,-.14,group,x);

     }
   }
 }
 // The inset aluminium plate has moving reflection bands plus fixed ink and grain.
 const outer=new T.Group();upper.add(outer);outer.rotation.x=Math.PI;
 box(0,0,.596,9.6,5.36,.086,.04,deep,outer);
 box(0,0,.63,9.39,5.17,.07,.034,'#e6dabc',outer);
 frame(9.85,5.62,.197,.082,shell,.575,outer);
 box(0,-2.887,.33,1.04,.2,.48,.07,shell,outer);
 box(0,-2.995,.33,.78,.034,.27,.015,deep,outer);
 const printMap=tex(1680,924,(c,w,h)=>{
   c.scale(1.68,1.68);
   const black='#17171a';
   rect(c,47,42,108,94,13,black);c.drawImage(nlogo,52,40,98,98);
   text(c,'NEW LIGHT GAMES',101,154,15,black,940);
   text(c,'NL–0'+(id+1),887,86,37,black,950);
   text(c,'POCKET',888,118,18,black,850);
   const W=[586,698,498][id];
   rect(c,500-W/2,222,W,112,56,black);
   c.globalCompositeOperation='destination-out';
   text(c,titles[id],500,282,85,'#000',950);
   c.globalCompositeOperation='source-over';
   rect(c,0,488,607,5,0,black);rect(c,950,488,50,5,0,black);
   c.strokeStyle=black;c.lineWidth=3.2;c.beginPath();c.roundRect(619,465,318,51,26);c.stroke();
   c.translate(778,493);c.transform(1,0,-.14,1,0,0);text(c,'DUAL SCREEN',0,0,36,black,850);
 });
 const brush=tex(1536,844,(c,w,h)=>{
   c.fillStyle='#808080';c.fillRect(0,0,w,h);
   let seed=499+id;
   const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
   for(let i=0;i<19500;i++){
     c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(rnd()*w,rnd()*h,.65+rnd(),2+rnd()*40);
   }
   grain(c,w,h,23);wear(c,w,h);
 });
 const vs=`varying vec2 st; varying vec3 look;
 void main(){st=uv;look=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
 look=vec3(dot(look,modelMatrix[0].xyz),dot(look,modelMatrix[1].xyz),dot(look,modelMatrix[2].xyz));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const plate=new T.ShaderMaterial({uniforms:{inkMap:{value:printMap},brushMap:{value:brush},tint:{value:new T.Vector3(...[[.94,.966,1.],[1.,.962,.944],[1.,.933,.825]][id])}},
   vertexShader:vs,fragmentShader:`varying vec2 st; varying vec3 look;
   uniform sampler2D inkMap,brushMap;uniform vec3 tint;
   void main(){
     vec3 v=normalize(look);
     float f=st.y-.14*st.x+.85*(v.y+.225)+.14*v.x;
     float spec=.745+.104*cos(19.*f)+.068*sin(37.*f+.4)+.048*sin(6.*f);
     spec+=.133*exp(-pow(abs(fract(f*2.1+.26)-.5)*10.,2.));
     spec+=.45*(texture2D(brushMap,st).r-.21);
     vec2 q=min(st,1.-st);
     spec-=.23*exp(-min(q.x,q.y*.55)*104.)+.085*st.x;
     vec4 ink=texture2D(inkMap,st);
     float cut=smoothstep(.375,.391,st.y)*(1.-smoothstep(.60,.62,st.y));
     spec+=cut*.13;
     vec3 printColor=mix(vec3(.047,.051,.065)+.065*spec,vec3(.95,.878,.416),smoothstep(.02,.82,ink.r));
     vec3 col=mix(tint*spec,printColor,ink.a);
     gl_FragColor=vec4(col,1.);
   }`});
 plane(0,0,.674,9.32,5.10,plate,outer);
 // The knuckles stay concentric at every hinge angle.
 function axle(x,w,r,col,group){
   const m=add(memo('pin'+[w,r],()=>new T.CylinderGeometry(r,r,w,40)),col,x,0,0,group);
   m.rotation.z=Math.PI/2;
 }
 axle(0,9.96,.168,iron,pivot);
 for(let sign of [-1,1]){
   axle(sign*4.43,1.08,.29,shell,base.parent);
   axle(sign*3.27,1.20,.286,shell,lid);
   axle(sign*3.87,.041,.274,deep,pivot);
   axle(sign*2.53,.224,.176,iron,pivot);
   axle(sign*4.984,.036,.138,'#a69d8c',pivot);
   box(sign*4.42,2.82,-.16,1.06,.39,.32,.085,shell,base);
   box(sign*3.26,-2.82,-.16,1.17,.39,.32,.08,shell,upper);
 }
 const metal=material('#dfd9ca',44);
 axle(0,4.88,.197,metal,pivot);
 for(let j=-19;j<=19;j++)axle(j*.118,.054,.212,material('#938f87',35),pivot);
 const mark=(s,fg,bg)=>label(tex(810,150,(c,W,H)=>{
   rect(c,0,0,W,H,75,bg);text(c,s,W/2,H/2+5,Math.min(96,1240/s.length),fg,920);
   wear(c,W,H);grain(c,W,H,9);
 }));
 plane(0,2.21,-.081,2.96,.52,mark(titles[id],cream,'#1b1b23'),upper);
 plane(0,-2.22,-.05,2.92,.51,mark('New Light Games',cream,'#1e1e23'),base);
 for(const [x,y] of [[-2.32,2.16],[2.32,2.16],[-3.77,-1.88],[3.77,-1.88]]){
   disc(x,y,-.073,.193,.019,deep,upper);fillet(x,y,-.069,.189,.018,shell,upper);
   screw(x,y,-.055,upper);
 }
 for(const x of [-3.77,3.77]){
   box(x,-1.232,-.112,1.94,2.735,.052,.024,ash,base);
   box(x,-1.232,-.084,1.79,2.58,.034,.017,cream,base);
 }
 const shadeMap=tex(900,900,(c,w,h)=>{
   c.save();c.scale(1.6,1.6);
   vignette(c,23,98,513,363,12,.74);
   c.restore();wear(c,w,h);grain(c,w,h,11);
 });
 const shadeMat=label(shadeMap);shadeMat.depthWrite=false;
 for(const group of [upper,base])plane(0,group===base?.08:-.08,-.083,5.57,5.57,shadeMat,group);
 const trim=tex(1500,840,(c,w,h)=>{
   c.scale(1.5,1.5);
   rect(c,62,59,121,109,10,'#292732');c.drawImage(nlogo,87,64,72,72);
   text(c,'POCKET',123,151,20,cream,950);
   text(c,'CONTROL',123,501,18,ink,910);
   text(c,'JUMP',877,490,22,ink,920);
   text(c,'START',877,313,15,ink,850);
   ['GAME A','GAME B','TIME'].forEach((s,i)=>text(c,s,858,103+i*65,14,ink,860));
   text(c,'ACL',932,155,11,ink);
   for(const y of [67,132,197])vignette(c,833,y-13,50,29,14,.75);
   c.save();c.shadowColor='#2919189c';c.shadowOffsetX=4;c.shadowOffsetY=7;c.shadowBlur=12;
   rect(c,45,373,156,56,12,ink);rect(c,95,322,56,156,12,ink);
   c.beginPath();c.arc(877,404,48,0,7);c.fill();c.restore();
   wear(c,1000,560);grain(c,w,h,14);
 });
 const decals=label(trim);decals.depthWrite=false;plane(0,0,-.058,10,5.6,decals,base);
 for(const y of [2.13,1.48,.83]){
   box(3.58,y,-.061,.592,.344,.105,.052,cream,base);
   box(3.58,y,-.012,.504,.29,.093,.046,ink,base);
   box(3.58,y,.016,.422,.212,.124,.061,material('#5e5a61',25),base);
 }
 screw(4.3,1.78,-.064,base);
 // Cross-shaped rocker with a raised, softened perimeter.
 const cross=new T.Shape();
 [[-.23,.68],[.23,.68],[.23,.23],[.68,.23],[.68,-.23],[.23,-.23],[.23,-.68],[-.23,-.68],[-.23,-.23],[-.68,-.23],[-.68,.23],[-.23,.23]].forEach(([x,y],i)=>i?cross.lineTo(x,y):cross.moveTo(x,y));
 cross.closePath();
 for(const [k,size,col] of [[0,.058,'#25232a'],[1,.033,'#393740']]){
   add(memo('cross'+k,()=>new T.ExtrudeGeometry(cross,{depth:.046,bevelThickness:.038,bevelSize:size,bevelSegments:4})),col,-3.77,-1.2,-.05+k*.08,base);
 }
 disc(-3.77,-1.2,.116,.154,.022,'#27262e',base);
 for(let k=0;k<4;k++){
   const a=k*Math.PI/2;
   disc(-3.77+.484*Math.sin(a),-1.2+.484*Math.cos(a),.117,.054,.009,'#76737b',base);
 }
 disc(3.77,-1.24,-.042,.506,.094,ash,base);fillet(3.77,-1.24,-.01,.453,.039,cream,base);
 disc(3.77,-1.24,.006,.43,.066,'#552127',base);
 fillet(3.77,-1.24,.042,.371,.042,'#95131e',base);
 const cap=add(memo('cap',()=>new T.SphereGeometry(.382,42,18)),new T.MeshPhongMaterial({color:'#dc2135',specular:0x775454,shininess:22}),3.77,-1.24,.046,base);cap.scale.z=.266;

 const rear=new T.Group();base.add(rear);rear.rotation.y=Math.PI;
 frame(9.79,5.54,.084,.032,shell,.585,rear);
 const backtex=tex(1536,850,(c,w,h)=>{
   c.scale(1.6,1.6);
   c.fillStyle=shell;c.fillRect(0,0,960,540);
   const fade=c.createLinearGradient(0,0,960,480);
   fade.addColorStop(0,'#ffffff19');fade.addColorStop(.4,'#ffffff04');fade.addColorStop(1,'#38142028');
   c.fillStyle=fade;c.fillRect(0,0,960,540);
   wear(c,960,530);grain(c,w,h,22);
 });
 plane(0,0,.603,9.58,5.30,label(backtex),rear);
 for(const [x,y] of [[-3,2.19],[3,2.19],[-3,-2.16],[3,-2.16],[0,-2.30]]){
   fillet(x,y,.607,.201,.032,shell,rear);disc(x,y,.612,.196,.028,deep,rear);
   disc(x,y,.626,.156,.01,'#3f3230',rear);screw(x,y,.642,rear);
 }
 const stamp=tex(960,400,(c,w,h)=>{
   c.fillStyle=shell;c.fillRect(0,0,w,h);
   c.fillStyle='#2c19191e';c.fillRect(0,0,w,h);
   const lines=['MODEL NO.    NL–0'+(id+1),'DUAL SCREEN     DC 3V','BATTERY    LR44 × 2','© NEW LIGHT GAMES'];
   c.font='850 68px Figtree';c.textBaseline='middle';
   for(const [j,l] of lines.entries()){
     for(const [offset,col] of [[4,'#28191991'],[-3,'#ffffffc2'],[0,shell]]){
       c.fillStyle=col;c.fillText(l,36+offset,66+j*91+offset,888);
     }
   }
   wear(c,w,h);grain(c,w,h,17);
 });
 box(0,1.39,.61,3.77,1.6,.038,.018,deep,rear);
 plane(0,1.39,.634,3.72,1.55,label(stamp),rear);
 box(1.56,-.12,.613,2.18,.47,.041,.02,deep,rear);
 plane(1.56,-.12,.64,2.09,.399,label(tex(512,98,(c,w,h)=>{
   rect(c,0,0,w,h,7,'#dfdfd0');text(c,'3 2 1 7 3 7 2 '+(id+1),256,52,66,ink,580);grain(c,w,h,27);
 })),rear);
 box(-2.15,-.11,.612,.266,.266,.032,.015,deep,rear);
 disc(-2.15,-.11,.64,.062,.03,iron,rear);
 // Flush battery door with a narrow shadow seam and moulded thumb grip.
 box(4.01,1.02,.602,1.42,2.94,.034,.016,deep,rear);
 box(4.01,1.02,.605,1.345,2.865,.072,.035,shell,rear);
 for(let i=0;i<4;i++)box(4.01,.13+i*.117,.647,.77,.053,.046,.022,shell,rear);

 const screens=[];
 for(const [k,group] of [upper,base].entries()){
   const y=k?.08:-.08;
   box(0,y,-.078,5.17,3.70,.122,.06,deep,group);
   frame(5.16,3.68,.13,.055,cream,-.066,group,0,y);
   box(0,y,-.003,4.87,3.39,.052,.025,'#161922',group);
   const map=tex(960,656,(c,w,h)=>{
     if(!id){
       gameplay(c,w,h,k,board);
     }else{
       c.drawImage(pic,-96,0,1158,h);
       if(k){
         c.fillStyle='#070b28aa';c.fillRect(0,0,w,h);
         text(c,id===1?'JAN 2027':'COMING SOON',w/2,h/2+8,id===1?114:100,cream,940);
       }
     }
   });
   const panel=new T.ShaderMaterial({uniforms:{picture:{value:map},clock:{value:0},power:{value:0},kind:{value:id*2+k}},vertexShader:vs,
     fragmentShader:`varying vec2 st; varying vec3 look;
     uniform float clock,power;uniform int kind;uniform sampler2D picture;
     void main(){
       vec2 p=st;
       if(kind>1)p=.5+(p-.5)*(.955+.035*cos(clock))+.012*sin(clock*.63);
       vec3 col=texture2D(picture,p).rgb;
       if(kind<2){
         // Key the pond in linear RGB, keeping the tiles, HUD and their shadows.
         float chroma=col.g-col.r;
         float hue=(col.g-col.b)/max(.001,chroma);
         float pond=smoothstep(.22,.58,chroma/max(.001,col.g))*
                    (1.-smoothstep(.095,.22,abs(hue-.22)));
         // The same LCD pitch on both halves. Fade the grid at oblique
         // angles and small sizes before its lines can shimmer.
         vec2 cell=st*vec2(108.,74.);
         vec2 grid=cos(6.2831853*cell)*(1.-smoothstep(.25,.5,fwidth(cell)));
         float glass=1.04-.18*dot(st-.5,st-.5)-.048*(grid.x+grid.y);
         vec3 lcd=vec3(.56,.63,.39)*glass*min(1.04,col.g/.46);
         col=mix(col,lcd,pond);
       }
       float m=st.x-.34*st.y+.62*normalize(look).x;
       float gloss=.145*(1.-smoothstep(.04,.26,abs(m-.02)))+.09*(1.-smoothstep(.007,.028,abs(m-.22)));
       vec2 edge=min(st,1.-st);
       col*=.94+.062*sin(st.y*646.);
       col*=.48+.52*smoothstep(0.,.075,min(edge.x,edge.y));
       col=mix(vec3(.015,.021,.022),col,power);
       col+=vec3(.49,.76,1.)*(.014+gloss*.36);
       gl_FragColor=vec4(pow(col,vec3(.46)),1.);
     }`});
   plane(0,y,.026,4.71,3.22,panel,group);screens.push(panel.uniforms);
 }
 return {root,pivot,lid,screens};
}
async function load(src){const i=new Image();i.src=src;await i.decode();return i}
const pics=await Promise.all(['assets/board.png','display1.svg','display2.svg','symbol.svg'].map(load));
await document.fonts.ready;
// Keep material generation out of a single long task. Publish the renderer
// only when every canvas is painted, so early visits keep the full stills.
const yieldToPage=()=>window.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
for(let i=0;i<3;i++){
 models.push(make(i,pics[i],pics[3],pics[0]));
 let since=performance.now();
 for(const paint of materialsToPaint.splice(0)){
   paint();
   if(performance.now()-since>8){
     await yieldToPage();
     since=performance.now();
   }
 }
}
if(opening){
 models.forEach(m=>m.root.visible=true);
 await renderer.compileAsync(scene,cam);
 models.forEach(m=>m.root.visible=false);
}
const prev=[];
const liveCanvas=renderer.domElement;
liveCanvas.className='machine3d live-model';
liveCanvas.setAttribute('aria-hidden','true');
let mounted=null;
function mount(canvas){
 if(canvas===mounted)return;
 if(mounted){
   liveCanvas.remove();
   mounted.style.display='';
 }
 mounted=canvas;
 if(canvas){
   canvas.after(liveCanvas);
   canvas.style.display='none';
 }
}
const closeupSize=w=>Math.min(1660,Math.max(820,Math.round(w*1.6)));
// Exercise the interior materials and the large framebuffer before the
// first interaction. No readback, no visible canvas and no loader delay.
function warmInterior(){
 if(mounted||document.hidden||!window.paintHandheld||document.querySelector('dialog[open]'))return;
 const size=closeupSize(Math.min(innerHeight*.58,innerWidth*.89,972)*1.26);
 draw(0,0,9,0,size,1,0);
}
function draw(id,angle,pitch,roll,size,fold,time){
 const {root,pivot,lid,screens}=models[id];
 if(renderer.domElement.width!==size)renderer.setSize(size,size,false);
 const rad=Math.PI/180;
 root.rotation.set(-pitch*rad,angle*rad,-roll*rad,'ZXY');
 pivot.position.y=3.05*(1-fold);
 lid.rotation.x=(180-162*fold)*rad;
 for(const s of screens){
   s.clock.value=time;
   s.power.value=T.MathUtils.smoothstep(fold,.70,.985);
 }
 root.visible=true;renderer.render(scene,cam);root.visible=false;
}
window.paintHandheld=(id,a,pitch,roll,focused,fold,time)=>{
 const canvas=views[id];
 // In inspection mode the GPU paints directly into the visible canvas.
 // Only the three gallery thumbnails need a persistent 2D copy.
 if(focused)canvas.parentNode.classList.add('rendered');
 mount(focused?canvas:null);
 const width=focused?liveCanvas.clientWidth:canvas.clientWidth;
 const px=focused?closeupSize(width):Math.max(390,Math.min(990,Math.round(width*1.68)));
 const live=clip&&id===0&&focused&&fold>.96&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(clip&&id===0){
   if(live&&clip.paused&&!clip.error)clip.play().catch(()=>{});
   if(!live&&!clip.paused)clip.pause();
   if(live&&clip.readyState>=2&&prev[id]?.time!==time)models[0].screens.forEach((s,k)=>{
     const map=s.picture.value,cv=map.image;
     gameplay(cv.getContext('2d'),cv.width,cv.height,k,clip);map.needsUpdate=true;
   });
 }
 const last=prev[id];
 const eps=focused?.004:.035;
 if(last&&last.focused===focused&&last.size===px&&Math.abs(last.a-a)<eps&&Math.abs(last.b-pitch)<eps&&Math.abs(last.c-roll)<.02&&last.fold===fold&&((id===0&&!live)||last.time===time))return;
 prev[id]={a,b:pitch,c:roll,size:px,fold,time,focused};
 draw(id,a,pitch,roll,px,fold,time);
 if(focused)return;
 if(canvas.width!==px)canvas.width=canvas.height=px;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(renderer.domElement,0,0);
 canvas.parentNode.classList.add('rendered');
};
renderer.domElement.addEventListener('webglcontextlost',()=>{
 mount(null);window.paintHandheld=null;
 views.forEach(v=>v.parentNode.classList.remove('rendered'));
 window.dispatchEvent(new Event('device-lost'));
});
window.dispatchEvent(new Event('device-ready'));
if('requestIdleCallback' in window)requestIdleCallback(warmInterior,{timeout:1400});
