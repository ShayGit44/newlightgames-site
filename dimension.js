(()=>{
'use strict';
// Sweep a round bevel around the actual logo contour. The two gently bowed
// faces meet a continuous edge, including at the four concave shoulders.
function model(N){
 const path=document.querySelector('#spark path'),length=path.getTotalLength(),points=[],faces=[];
 const sample=i=>path.getPointAtLength(((i+N)%N)/N*length);
 const edge=Array.from({length:N},(_,i)=>{
   const p=sample(i),a=sample(i-.19),b=sample(i+.19),l=Math.hypot(b.y-a.y,b.x-a.x);
   return [p.x/100,p.y/100,(b.y-a.y)/l,(a.x-b.x)/l];
 });
 function band(d,z,k,l,f=1){
   let start=points.length;
   for(const [px,py,u,v] of edge){
     const x=(px-u*d)*f,y=(py-v*d)*f;
     const ax=u*k+.19*x*(1-k),ay=v*k+.19*y*(1-k),r=1/Math.hypot(ax,ay,l);
     points.push([x,y,z+Math.sign(l)*.095*(1-x*x-y*y)*Math.abs(l),ax*r,ay*r,l*r]);
   }
   if(start)for(let i=0;i<N;i++){
     const a=start+i,b=start+(i+1)%N;
     faces.push([a-N,b-N,a],[a,b-N,b]);
   }
 }
 for(const f of [0,.46,.8])band(.135,.215,0,1,f);
 for(let j=0;j<=8;j++){
   const t=j*Math.PI/16;
   band(.135*(1-Math.sin(t)),.08+.135*Math.cos(t),Math.sin(t),Math.cos(t));
 }
 for(let j=8;j>=0;j--){
   const t=j*Math.PI/16;
   band(.135*(1-Math.sin(t)),-.08-.135*Math.cos(t),Math.sin(t),-Math.cos(t));
 }
 for(const f of [.8,.46,0])band(.135,-.215,0,-1,f);
 return {points,faces};
}
const large=model(144),small=model(64);
function sculpt(canvas,size,graphite=false){
 const n=canvas.width=canvas.height=size,ctx=canvas.getContext('2d');
 const pic=ctx.createImageData(n,n),rgba=pic.data,depth=new Float32Array(n*n);
 const {points,faces}=n>=260?large:small;
 const verts=points.map(()=>new Float32Array(6));
 // Z-buffered, perspective-projected triangles with interpolated studio lighting.
 function draw(a,b,c){
   const x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y,ex=c[0]-x,ey=c[1]-y;
   const det=dx*ey-dy*ex;
   if(det>=-.0001)return;
   const x0=Math.max(0,Math.ceil(Math.min(x,b[0],c[0]))),x1=Math.min(n-1,Math.floor(Math.max(x,b[0],c[0])));
   const y0=Math.max(0,Math.ceil(Math.min(y,b[1],c[1]))),y1=Math.min(n-1,Math.floor(Math.max(y,b[1],c[1])));
   const du=ey/det,dv=-dy/det;
   for(let j=y0;j<=y1;j++){
     let u=((x0-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(x0-x)*dy)/det;
     for(let i=x0,m=j*n+x0;i<=x1;i++,m++,u+=du,v+=dv){
       const w=1-u-v;
       if(u<-.0001||v<-.0001||w<-.0001)continue;
       const z=w*a[2]+u*b[2]+v*c[2];
       if(z<=depth[m])continue;
       depth[m]=z;
       const q=m*4;
       rgba[q]=w*a[3]+u*b[3]+v*c[3];
       rgba[q+1]=w*a[4]+u*b[4]+v*c[4];
       rgba[q+2]=w*a[5]+u*b[5]+v*c[5];
       rgba[q+3]=255;
     }
   }
 }
 return function render(yaw,pitch,roll,boundary=graphite?-2:2){
   const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
   const xx=a*e+b*d*f,xy=b*d*e-a*f,xz=b*c,yx=c*f,yy=c*e,yz=-d,zx=a*d*f-b*e,zy=b*f+a*d*e,zz=a*c;
   rgba.fill(0);depth.fill(-2);
   for(let i=0;i<points.length;i++){
     const p=points[i],o=verts[i],x=p[0],y=p[1],z=p[2],u=p[3],v=p[4],w=p[5];
     const Z=o[2]=x*zx+y*zy+z*zz,r=.473*n/(1-Z*.135);
     o[0]=.5*n+(x*xx+y*xy+z*xz)*r;o[1]=.5*n+(x*yx+y*yy+z*yz)*r;
     const X=u*xx+v*xy+w*xz,Y=u*yx+v*yy+w*yz,H=u*zx+v*zy+w*zz;
     const light=Math.min(1,Math.max(0,.42+.57*(-.44*X-.64*Y+.63*H)-.11*y));
     const key=Math.pow(Math.max(0,-.36*X-.42*Y+.831*H),24);
     const rim=Math.pow(Math.max(0,.91*X-.27*Y+.31*H),13);
     const edge=Math.pow(Math.max(0,1-Math.abs(H)),3);
     if(boundary<1.2){
       const g=8+29*light+62*key+57*rim+31*edge;
       o[3]=g;o[4]=g*.98;o[5]=g*.97+3*light;
     }
     if(boundary>-.2){
       const k=boundary>=1.2?1:Math.max(0,Math.min(1,.5+(boundary-o[1]/n)*5));
       const shine=key*.77+rim*.8+edge*.17;
       o[3]=o[3]*(1-k)+k*(182+82*light+47*shine);
       o[4]=o[4]*(1-k)+k*(116+125*light+65*shine);
       o[5]=o[5]*(1-k)+k*(24+94*light+140*shine);
     }
   }
   for(const q of faces)draw(verts[q[0]],verts[q[1]],verts[q[2]]);
   ctx.putImageData(pic,0,0);
 };
}


const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
addCopyButton($('#contact .email'));
function addCopyButton(link){
 const row=document.createElement('div');
 row.className='mail-actions';
 const symbols=`<svg viewBox="0 0 24 24" aria-hidden="true">
     <rect x="8.5" y="8.5" width="12.5" height="12.5" rx="2.2"/>
     <path d="M15.5 5.2A2.2 2.2 0 0 0 13.3 3H5.2A2.2 2.2 0 0 0 3 5.2v8.1a2.2 2.2 0 0 0 2.2 2.2"/>
   </svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5 11-11"/></svg>`;
 row.innerHTML=`<button class="copy-engraved" type="button" aria-label="Copy email address" title="Copy email address">
   ${symbols}
 </button><span role="status"></span>`;
 link.before(row);row.prepend(link);
 const button=row.querySelector('button'),status=row.querySelector('[role=status]');
 const label=link.querySelector('[data-roll]');
 let reset;
 button.onclick=async()=>{
   const address=label.textContent.trim();
   let copied=false;
   if(navigator.clipboard?.writeText){
     try{await navigator.clipboard.writeText(address);copied=true}catch{}
   }
   if(!copied){
     // Select only the address if clipboard access is unavailable.
     const selection=window.getSelection(),range=document.createRange();
     range.selectNodeContents(label);
     selection.removeAllRanges();selection.addRange(range);
     try{copied=document.execCommand('copy')}catch{}
     if(copied)selection.removeAllRanges();
   }
   clearTimeout(reset);
   button.classList.toggle('copied',copied);
   status.textContent=copied?'Copied':'Address selected. Copy manually.';
   reset=setTimeout(()=>{button.classList.remove('copied');status.textContent=''},copied?1500:4000);
 };
}
// Keep the original focus targets and labels under the molded rubber shapes.
{
 const arc='M6.1 19.2C8.4 5.7 24-.2 35.1 9.2L38 6.3Q40.7 3.8 40.7 7.5V16.9Q40.7 19.1 38.5 19.1H29Q25.4 19.1 28 16.5L30.4 14.1C23.5 9 14.8 12.6 13 20.6Q12.7 22.6 10.5 22.2L8 21.8Q5.7 21.5 6.1 19.2Z';
 const cross='M24 16L33 7Q35 5 37 7L40 10Q42 12 40 14L31 23L40 32Q42 34 40 36L37 39Q35 41 33 39L24 30L15 39Q13 41 11 39L8 36Q6 34 8 32L17 23L8 14Q6 12 8 10L11 7Q13 5 15 7Z';
 for(const [i,key] of all('#games .turn-small,#inspect .dismiss').entries()){
   const id='rubber-'+i;
   const shape=key.matches('.turn-small')
     ? `<path d="${arc}"/><path d="${arc}" transform="rotate(180 24 23)"/>`
     : `<path d="${cross}"/>`;
   key.classList.add('shaped','grey');
   key.innerHTML=rubberKey(id,shape);
 }
}
function rubberKey(id,shape){
   return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
     <defs>
       <g id="${id}">${shape}</g>
       <linearGradient id="${id}-face" x2=".35" y2="1">
         <stop stop-color="var(--rubber-light)"/><stop offset=".56" stop-color="currentColor"/>
         <stop offset="1" stop-color="var(--rubber-dark)"/>
       </linearGradient>
       <filter id="${id}-grain" color-interpolation-filters="sRGB">
         <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2"/>
         <feColorMatrix type="saturate" values="0"/>
         <feComposite operator="in" in2="SourceGraphic"/>
       </filter>
     </defs>
     <use href="#${id}" y="2.1" fill="#090e13" stroke="#070b10" stroke-width="4.7"/>
     <use href="#${id}" y=".2" fill="#10161d" stroke="#10161d" stroke-width="3.8"/>
     <g class="rubber-face">
       <use href="#${id}" y="2.7" fill="var(--rubber-wall)" stroke="var(--rubber-wall)" stroke-width="1"/>
       <use href="#${id}" y=".8" fill="var(--rubber-dark)"/>
       <use href="#${id}" y="-.7" fill="var(--rubber-edge,var(--rubber-light))"/>
       <use href="#${id}" fill="url(#${id}-face)"/>
       <use href="#${id}" filter="url(#${id}-grain)" opacity=".23"/>
     </g>
   </svg>`;
}
const PI=Math.PI,rad=PI/180,clamp=(x,r=1)=>Math.max(-r,Math.min(r,x)),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const xy={x:0,y:0,live:false};
const sections=all('#top,#games,#studio,#contact').map(el=>({el,track:el.closest('.track'),depth:0,visible:false}));
const [home,games,studio,contact]=sections;
let frame,last=0,dirty=true;
const objects=[];
const spring=(q,target,dt,rate)=>{
 const gap=q.angle-target,m=q.v+rate*gap,e=Math.exp(-rate*dt);
 q.angle=target+(gap+dt*m)*e;q.v=(q.v-rate*dt*m)*e;
};
// The two axes have independent, critically damped targets. The open
// console never quantizes a drag to the nearest face.
function handheldInput(o){
 const el=o.el,small=el.parentNode.querySelector('.turn-small');
 const tilt=o.tilt={angle:0,v:0,goal:0};
 const grip=document.createElement('span');
 grip.className='rotation-grip';grip.setAttribute('aria-hidden','true');el.append(grip);
 function state(){
   const back=Math.cos(o.goal)*Math.cos(tilt.goal)<0;
   small.setAttribute('aria-pressed',String(back));el.dataset.back=back;
 }
 function flip(dir){
   o.goal+=dir*PI;o.flipping=true;o.pointer=null;state();wake();
 }
 small.onclick=()=>flip(1);
 el.onclick=e=>{
   if(!o.skip||!e.detail){if(active)foldAway();else inspect(o)}
   o.skip=false;
 };
 el.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();flip(e.key==='ArrowRight'?1:-1);
   }else if((e.key==='ArrowUp'||e.key==='ArrowDown')&&window.paintHandheld){
     e.preventDefault();
     tilt.goal+=(e.key==='ArrowUp'?1:-1)*(e.shiftKey?2:15)*rad;
     if(active)tilt.goal=clamp(tilt.goal,68*rad);
     state();wake();
   }
 };
 function forget(){o.pointer=null}
 el.onpointerleave=forget;
 window.addEventListener('blur',forget);
 el.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   o.skip=false;forget();
   if(reduced.matches||active&&active.dir<0)return;
   o.drag={id:e.pointerId,x:e.clientX,y:e.clientY,width:el.clientWidth,height:el.clientHeight,
           lastX:e.clientX,lastY:e.clientY,t:e.timeStamp,v:0};
   el.setPointerCapture(e.pointerId);el.classList.add('gripped');
 };
 el.onpointermove=e=>{
   if(!e.isPrimary||reduced.matches)return;
   const d=o.drag;
   if(!d){
     // Sample relative movement only while over the model. Re-entry sets a
     // fresh origin, so traversing the rest of the viewport has no effect.
     if(!active||active.u<1||active.dir<0||e.pointerType!=='mouse'||e.buttons||!window.paintHandheld)return;
     const prev=o.pointer;
     o.pointer={x:e.clientX,y:e.clientY};
     if(!prev)return;
     const k=rad*13/Math.max(el.clientWidth,360);
     o.goal+=(e.clientX-prev.x)*k;
     tilt.goal=clamp(tilt.goal-(e.clientY-prev.y)*k*.72,68*rad);
     wake();return;
   }
   if(e.pointerId!==d.id)return;
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(!o.skip&&Math.hypot(dx,dy)<4)return;
   if(!o.skip){
     o.skip=true;o.flipping=false;o.goal=o.angle;o.v=0;tilt.goal=tilt.angle;tilt.v=0;
   }
   const fine=e.shiftKey?.25:1;
   const k=(active?1.65:3.25)*fine/d.width;
   const da=(e.clientX-d.lastX)*k;
   o.goal+=da;
   if(window.paintHandheld){
     tilt.goal-=(e.clientY-d.lastY)*(active?1.35:2.65)*fine/d.height;
     if(active)tilt.goal=clamp(tilt.goal,68*rad);
   }
   d.v=.45*d.v+.55*clamp(da*1000/Math.max(9,e.timeStamp-d.t),12);
   d.t=e.timeStamp;d.lastX=e.clientX;d.lastY=e.clientY;
   state();wake();
 };
 function up(e){
   const d=o.drag;
   if(!d||d.id!==e.pointerId)return;
   o.drag=null;el.classList.remove('gripped');forget();
   if(!o.skip)return;
   if(!active||!window.paintHandheld){
     const velocity=e.timeStamp-d.t>90||e.type==='pointercancel'?0:d.v;
     o.goal=Math.round((o.goal+velocity*.14)/PI)*PI;
     o.flipping=true;
   }
   state();wake();
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=up;
}
function stepHandheld(o,dt,quiet){
 if(quiet){
   o.angle=o.goal;o.tilt.angle=o.tilt.goal;o.tilt.v=o.v=0;
 }else{
   spring(o,o.goal,dt,o.flipping?11:o.drag?44:27);
   spring(o.tilt,o.tilt.goal,dt,o.drag?44:27);
 }
 if(Math.abs(o.angle-o.goal)<.0001&&Math.abs(o.v)<.001)o.flipping=false;
}
function paintBox(o,a,pitch,roll,q){
 o.pose=[a,pitch,roll];
 if(window.paintHandheld)window.paintHandheld(o.id,a,pitch,roll,!!q,q?q.fold:0,q?q.time:0);
 const style=o.el.style;
 style.setProperty('--shadow',(.28+.72*Math.abs(Math.cos(a*rad))).toFixed(3));
 style.setProperty('--height',q?'1':(.25+.75*Math.abs(Math.cos(pitch*rad))).toFixed(3));
}
function paintFocused(q,dt,quiet){
 const o=q.item;
 stepHandheld(o,dt,quiet);
 const [yaw,pitch,roll]=q.startPose;
 // Start at the exact gallery pose, even when opening mid-flip.
 const u=q.focus;
 const a=mix(yaw,0,u)+o.angle/rad;
 const b=mix(pitch,9,u)+o.tilt.angle/rad;
 if(q.exit){
   const f=1-easeInRange(q.u/q.exit.u);
   paintBox(o,mix(q.exit.yaw,[3,0,-3][o.id],f),mix(q.exit.pitch,5,f),mix(q.exit.roll,[-1,0,1][o.id],f),q);
 }else paintBox(o,a,b,roll*(1-u),q);
}
function signedDegrees(n){return Math.atan2(Math.sin(n*rad),Math.cos(n*rad))/rad}
function object(section,el,canvas,kind,id=0){
 const box=kind==='box',orbit=kind==='orbit';
 const item={section,el,kind,id,canvas,angle:0,v:0,goal:0,pitch:0,hover:0,near:0,drag:null,box,orbit,skip:false};
 if(canvas)item.draw=sculpt(canvas,kind==='studio'?590:orbit?130:220,kind==='contact');
 objects.push(item);
 if(orbit)return;
 if(box){handheldInput(item);return}
 function turn(dir){item.goal+=dir*2*PI;wake()}
 el.onclick=e=>{if(!item.skip||!e.detail)turn(1);item.skip=false};
 el.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
 };
 el.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||reduced.matches)return;
   item.skip=false;
   item.drag={x:e.clientX,y:e.clientY,t:e.timeStamp,last:e.clientX,a:item.angle,width:el.clientWidth,v:0};
   el.setPointerCapture(e.pointerId);el.classList.add('gripped');
 };
 el.onpointermove=e=>{
   const d=item.drag;
   if(!d||!e.isPrimary)return;
   const dx=e.clientX-d.x;
   if(!item.skip&&Math.abs(dx)<5)return;
   item.skip=true;
   const k=4.2/d.width;
   d.v=.45*d.v+.55*clamp((e.clientX-d.last)*k*1000/Math.max(9,e.timeStamp-d.t),12);
   d.t=e.timeStamp;d.last=e.clientX;
   item.angle=d.a+dx*k;item.v=0;wake();
 };
 const up=e=>{
   const d=item.drag;
   if(!d||!e.isPrimary)return;
   item.drag=null;el.classList.remove('gripped');
   if(item.skip){
     item.v=e.timeStamp-d.t>90||e.type==='pointercancel'?0:d.v;
     const unit=2*PI;
     item.goal=Math.round((item.angle+item.v*.14)/unit)*unit;
     wake();
   }
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=up;
}
for(const [i,svg] of all('.inner svg').entries()){
 const ns='http://www.w3.org/2000/svg',wrap=document.createElementNS(ns,'g'),fo=document.createElementNS(ns,'foreignObject');
 const canvas=document.createElement('canvas');
 fo.setAttribute('width','100%');fo.setAttribute('height','100%');fo.append(canvas);
 wrap.append(fo);svg.replaceChildren(wrap);
 object(home,svg,canvas,'orbit',i);
}
for(const [i,el] of all('.turn').entries())object(games,el,null,'box',i);
for(const [sec,kind] of [[studio,'studio'],[contact,'contact']]){
 const el=sec.el.querySelector('.token');object(sec,el,el.querySelector('canvas'),kind);
}
// One compositor layer follows the four chapter tracks, independent of wheel
// events. Measure the stops in CSS pixels so swipes, history and resizes agree.
const traveler=document.createElement('div'),surface=document.createElement('canvas');
traveler.id='voyager';traveler.setAttribute('aria-hidden','true');
traveler.append(surface);document.body.append(traveler);
const raster=surface.getContext('2d'),levels=new Map();
const sun=objects.find(o=>o.kind==='studio'),coal=objects.find(o=>o.kind==='contact');
const first=objects[0],doc=document.documentElement;
const mix=(a,b,u)=>a+(b-a)*u;
function easeInRange(x,start=0,end=1){
 const v=Math.min(1,Math.max(0,(x-start)/(end-start)));
 return v*v*(3-2*v);
}
function curve(a,b,c,d,u){
 const s=1-u;return s*s*s*a+3*s*s*u*b+3*s*u*u*c+u*u*u*d;
}
function renderBody(d,pose,boundary){
 const size=d<90?156:d<220?336:590;
 let layer=levels.get(size);
 if(!layer){
   const canvas=document.createElement('canvas');
   layer={canvas,paint:sculpt(canvas,size)};levels.set(size,layer);
 }
 layer.paint(...pose,boundary);
 if(surface.width!==size)surface.width=surface.height=size;
 raster.clearRect(0,0,size,size);raster.drawImage(layer.canvas,0,0);
}
function chapterProgress(){
 // Allow long landscape layouts to scroll normally through their content.
 let v=0;
 for(let i=0;i<3;i++){
   const h=sections[i].height;
   const tail=sections[i+1].top,span=Math.min(innerHeight,h);
   v+=Math.min(1,Math.max(0,1-tail/span));
 }
 return v;
}
function crest(u,x){
 // Same ellipses as the existing over-horizon CSS timeline.
 const f=u*.5,stops=[[0,1.2,2.502],[.19,1.2,2.07],[.30,1.2,1.705],[.36,3.1,1.506],[.41,4.3,1.34]];
 let i=1;
 while(i<stops.length-1&&f>stops[i][0])i++;
 const a=stops[i-1],b=stops[i],v=Math.min(1,(f-a[0])/(b[0]-a[0]));
 const rx=mix(a[1],b[1],v),cy=mix(a[2],b[2],v);
 return innerHeight*(cy-1.5*Math.sqrt(1-((x/innerWidth-.5)/rx)**2));
}
const dock=$('#spark-dock');
const staticSpark=sculpt(dock,156);
staticSpark(.41,-.23,.27);
function journey(quiet,t){
 const w=innerWidth,h=innerHeight,p=chapterProgress();
 const deck=doc.classList.contains('desktop-blend'),stack=w<=760;
 const active=!quiet&&p>.0001&&(!home.el.classList.contains('forming')||p>.07);
 doc.classList.toggle('traveling',active);doc.classList.toggle('leaving-home',active&&p>.12);
 sun.el.style.setProperty('--pool',quiet?'1':String(1-easeInRange(Math.abs(p-2),.04,.27)));if(!active)return;
 const sparkBox=sun.el.getBoundingClientRect(),endBox=coal.el.getBoundingClientRect();
 const sx=sparkBox.left+sparkBox.width/2,sd=sun.el.offsetWidth;
 const sy=sparkBox.top+sparkBox.height/2+sun.lift*sd;
 const ex=endBox.left+endBox.width/2,ed=coal.el.offsetWidth;
 const ey=endBox.top+endBox.height/2+coal.lift*ed;
 const dockSize=dock.offsetWidth;
 const dockX=w*.5,dockY=dock.offsetTop+dockSize/2+Math.sin(t*1.26)*3;
 const gamePose=[.41+Math.sin(t*.76)*.16,-.23+Math.sin(t*.62)*.11,.27+Math.sin(t*.47)*.1];
 let x,y,d,boundary=2,from,to,q,turn=0,bank=0,angle=0;
 if(p<1){
   const r=first.el.getBoundingClientRect(),m=first.el.getScreenCTM();
   const startX=r.left+r.width/2,startY=r.top+r.height/2;
   const startD=first.el.clientWidth*Math.hypot(m.a,m.b);
   const fly=easeInRange(p,0,stack?.62:.76);
   const early=easeInRange(p,0,stack?.52:.30);
   const side=stack?w*.933:w*.33;
   x=curve(startX,stack?.74*w:mix(startX,dockX,.6),side,side,early);
   x=mix(x,dockX,easeInRange(p,stack?.72:.44,stack?1:.8));
   y=curve(startY,stack?.71*h:.91*h,stack?.58*h:dockY+.08*h,dockY,fly);
   if(stack)y+=h*.036*Math.sin(PI*easeInRange(p,.64,1));
   d=mix(startD,dockSize,fly)*(1+.56*Math.sin(fly*PI));
   from=first.pose;to=gamePose;q=fly;
   angle=Math.atan2(m.b,m.a)*(1-fly);
   turn=Math.PI*2*fly;bank=-.32*Math.sin(fly*PI);
   if(p<.12)traveler.style.opacity=String(mix(Number(first.el.firstElementChild.style.opacity||1),1,easeInRange(p,0,.12)));
   else traveler.style.opacity='1';
 }else if(p<2){
   traveler.style.opacity='1';
   const u=p-1,fly=easeInRange(u,.03,deck?.92:.93);
   const grow=deck?easeInRange(u,.39,.94):easeInRange(u,.48,.91);
   if(stack){
     const side=w*.933;
     x=mix(mix(dockX,side,easeInRange(u,0,.14)),sx,easeInRange(u,.44,.86));
     y=mix(dockY,sy,easeInRange(u,.4,.87))-.075*h*Math.sin(fly*PI);
   }else{
     x=curve(dockX,dockX,sx+.035*w,sx,easeInRange(u,.34,.9));
     y=curve(dockY,.31*h,.37*h,sy,fly);
   }
   d=mix(dockSize,sd,grow);
   from=gamePose;to=sun.pose;q=fly;
   turn=-2*PI*fly;bank=.49*Math.sin(fly*PI);
 }else{
   traveler.style.opacity='1';
   const u=p-2,fly=easeInRange(u,0,.86);
   const shrink=easeInRange(u,0,stack?.25:.51);
   const land=easeInRange(u,stack?.56:.38,stack?.92:.85);
   if(stack){
     const side=w*.934;
     x=mix(mix(sx,side,easeInRange(u,0,.28)),ex,land);
     y=mix(mix(sy,.38*h,easeInRange(u,0,.28)),ey,land);
   }else{
     x=curve(sx,.92*w,.60*w,ex,fly);
     y=curve(sy,.12*h,.19*h,ey,fly);
   }
   d=mix(mix(sd,Math.min(dockSize*1.1,ed),shrink),ed,land);
   from=sun.pose;to=coal.pose;q=fly;
   turn=2*PI*fly;bank=-.38*Math.sin(fly*PI);
   const edge=deck?crest(u,x):contact.top;
   boundary=.5+(edge-y)/d;
 }
 // Blend poses without unwinding any full spins the visitor has made.
 const pose=from.map((a,i)=>a+Math.atan2(Math.sin(to[i]-a),Math.cos(to[i]-a))*q);
 pose[0]+=turn;pose[2]+=bank;
 renderBody(d,pose,boundary);
 traveler.style.transform='translate3d('+(x-d/2)+'px,'+(y-d/2)+'px,0) rotate('+angle+'rad)';
 traveler.style.width=d+'px';
 traveler.style.setProperty('--shadow',String(.09+.16*easeInRange(1-boundary)));
}



const dialog=$('#inspect'),stand=dialog.querySelector('.stand'),gameLinks=dialog.querySelector('.game-links');
const boxes=objects.filter(o=>o.box);
let active=null;
// Integrate a smooth velocity ramp. Coast through the middle of the swing
// and give the hinge a longer braking interval, with no rebound at the stop.
const openSeconds=.68;
function glide(t,rise,fall){
 if(t<=0)return 0;
 if(t>=1)return 1;
 const distance=1-(rise+fall)/2;
 const ramp=x=>x*x*x*(1-.5*x);
 if(t<rise)return rise*ramp(t/rise)/distance;
 if(t>1-fall)return 1-fall*ramp((1-t)/fall)/distance;
 return (t-rise/2)/distance;
}
function inspect(item){
 if(active)return;
 const el=item.el,placeholder=document.createElement('span');
 placeholder.className='turn ghost';placeholder.setAttribute('aria-hidden','true');
 el.before(placeholder);stand.append(el);
 const section=placeholder.parentElement,title=section.querySelector('h3').textContent;
 const startPose=(item.pose||[0,5,0]).map(signedDegrees);
 active={item,el,placeholder,startPose,u:0,dir:1,time:0,fold:0};
 item.angle=item.goal=item.v=item.tilt.angle=item.tilt.goal=item.tilt.v=0;
 item.pointer=null;item.flipping=false;
 dialog.setAttribute('aria-label',title);
 const note=dialog.querySelector('.availability');
 gameLinks.hidden=item.id!==0;
 gameLinks.inert=true;
 note.hidden=item.id!==2;
 note.textContent=note.hidden?'':section.querySelector('.release').textContent;
 el.setAttribute('aria-label','Close '+title);el.removeAttribute('aria-haspopup');

 el.dataset.back='false';section.querySelector('.turn-small').setAttribute('aria-pressed','false');
 dialog.showModal();el.focus({preventScroll:true});
 advance(0);refresh();
}
function foldAway(){
 if(!active||active.dir<0)return;
 const [yaw,pitch,roll]=active.item.pose.map(signedDegrees);
 active.exit={yaw,pitch,roll,u:Math.max(.001,active.u)};
 gameLinks.inert=true;
 active.dir=-1;refresh();
}
function restore(){
 if(!active)return;
 const {el,item,placeholder}=active;
 active=null;
 placeholder.replaceWith(el);el.setAttribute('aria-label','Open '+dialog.getAttribute('aria-label'));
 el.setAttribute('aria-haspopup','dialog');
 el.style.removeProperty('transform');
 el.style.removeProperty('--pad');el.style.removeProperty('--lid-shadow');
 el.dataset.back='false';item.angle=item.goal=item.v=0;item.drag=null;item.skip=false;
 item.tilt.angle=item.tilt.goal=item.tilt.v=0;item.pointer=null;item.flipping=false;
 item.hover=[3,0,-3][item.id];item.pitch=5;el.classList.remove('gripped');
 item.el.parentElement.querySelector('.turn-small').setAttribute('aria-pressed','false');
 fallback(item,false);
 el.focus({preventScroll:true});refresh();
}
function fallback(o,opened){
 const key=(opened?'open':'closed');
 if(o.el.dataset.pose!==key)o.el.dataset.pose=key;
 if(window.paintHandheld||o.stillKey===key)return;
 o.stillKey=key;
 const imgs=o.el.querySelectorAll('.still');
 imgs[0].src=(opened?'open':'front')+o.id+'.webp';
 imgs[1].src=(opened?'reverse':'back')+o.id+'.webp';
}
addEventListener('device-lost',()=>{
 for(const o of boxes)fallback(o,o===active?.item&&active.fold>.55);
 refresh();
});
function advance(dt){
 if(!active)return;
 const q=active,previous=q.u;
 q.u=reduced.matches?(q.dir===1?1:0):Math.min(1,Math.max(0,q.u+(q.dir>0?dt/openSeconds:-dt*1.63)));
 if(!q.u&&q.dir===-1){dialog.close();restore();return}
 q.time=q.u===1&&!reduced.matches?q.time+dt:0;
 if(previous===1&&q.u===1&&!q.resize)return;
 // An interrupted opening retraces the same path. Keep the original
 // close timing when starting from the fully open pose.
 const closing=q.exit?.u===1;
 const focus=q.focus=closing?easeInRange(q.u,0,.62):glide(q.u/.8,.26,.57);
 q.fold=closing?easeInRange(q.u,.21,.965):glide((q.u-.055)/.945,.23,.46);
 if(!q.origin||q.resize){
   const a=q.placeholder.getBoundingClientRect(),b=stand.getBoundingClientRect();
   q.origin={x:a.x+a.width/2-b.x-b.width/2,y:a.y+a.height/2-b.y-b.height/2,scale:a.width/b.width};
   q.resize=false;
 }
 const {x,y,scale}=q.origin;
 q.el.style.transform='translate3d('+x*(1-focus)+'px,'+y*(1-focus)+'px,0) scale('+mix(scale,1,focus)+')';
 // Follow the lid's footprint as it passes through vertical.
 const top=26+24*q.fold-47*Math.max(0,-Math.cos(q.fold*162*rad));
 q.el.style.setProperty('--lid-shadow',top+'%');
 q.el.style.setProperty('--pad',mix(26,3,q.fold)+'%');
 // Clear the gallery behind the lid before the displays light up.
 dialog.style.setProperty('--fade',closing?focus:glide(q.u/.62,.22,.52));
 dialog.style.setProperty('--info',easeInRange(q.u,.62,.96));
 if(q.dir>0&&q.u>=.96&&!gameLinks.hidden)gameLinks.inert=false;
 fallback(q.item,q.fold>.55);
}
dialog.querySelector('.dismiss').onclick=()=>foldAway();
dialog.onclick=e=>{if(e.target===dialog)foldAway()};
dialog.oncancel=e=>{e.preventDefault();foldAway()};
dialog.addEventListener('close',()=>{if(!dialog.open)restore()});

function layout(){
 if(active)active.resize=true;
 for(const s of sections){
   const r=s.track.getBoundingClientRect();
   s.top=r.top;s.height=r.height;
   s.depth=clamp(-r.top/innerHeight);
   s.visible=r.bottom>0&&r.top<innerHeight;
 }
 dirty=false;
}
// A resting still screen only needs a frame when input or layout changes.
// Animated screens and video keep their normal frame cadence.
function needsFrame(q){
 if(q.dir<0||q.u<1)return true;
 const o=q.item;
 if(window.paintHandheld&&(o.id!==0||o.el.dataset.gameplay))return true;
 const moving=a=>Math.abs(a.angle-a.goal)>.00001||Math.abs(a.v)>.0001;
 return moving(o)||moving(o.tilt);
}
function tick(ms){
 frame=0;
 if(document.hidden)return;
 const moving=dirty;if(dirty)layout();
 const dt=last?Math.min(.064,(ms-last)/1000||.016):.016;
 if(!active&&!games.visible&&!moving&&!reduced.matches&&dt<(objects.some(o=>o.drag||Math.abs(o.v)>.16)?.013:.021)){wake();return}
 last=ms;advance(dt);
 const quiet=reduced.matches,t=quiet?0:ms*.001;
 if(active){
   paintFocused(active,dt,quiet);
   if(!quiet&&!$('#gallery').open&&needsFrame(active))wake();
   else last=0;
   return;
 }
 const x=xy.live&&!quiet?clamp(2*xy.x/innerWidth-1):0,y=xy.live&&!quiet?clamp(2*xy.y/innerHeight-1):0;
 const blend=1-Math.exp(-dt*10);
 if(home.visible){
   const ring=$('.inner');
   ring.style.rotate=quiet?'none':(x*1.8+home.depth*4)+'deg';
   ring.style.scale=quiet?'none':(1+y*.018)+' '+(1+x*.028-home.depth*.095);
 }
 for(const o of objects){
   if(!o.section.visible&&!quiet&&o.rendered&&(o.box||o.orbit))continue;
   const r=o.el.getBoundingClientRect(),dx=(xy.x-r.left-r.width*.5)/Math.max(1,r.width),dy=(xy.y-r.top-r.height*.5)/Math.max(1,r.height);
   const near=xy.live&&!quiet?Math.max(0,1-Math.hypot(dx,dy)/(o.orbit?2.4:1.2)):0;
   const depth=quiet?0:o.section.depth;
   o.near+=(near-o.near)*blend;
   const held=o.drag&&o.skip;
   if(o.box){
     stepHandheld(o,dt,quiet);
     const inside=xy.live&&!quiet&&Math.abs(dx)<.5&&Math.abs(dy)<.5;
     const back=Math.cos(o.angle)<0;
     const base=back?8:[3,0,-3][o.id];
     const k=o.rendered&&!quiet?blend:1;
     if(!held){
       o.hover+=(base+(inside?dx*(back?37:9):0)-o.hover)*k;
       o.pitch+=((back?-16:5)-(inside?dy*(back?20:6):0)-o.pitch)*k;
     }
     paintBox(o,o.angle/rad+o.hover+depth*(o.id?18:28),o.tilt.angle/rad+o.pitch+depth*6,
       mix([-1,0,1][o.id],[-5,2,6][o.id],(1-Math.cos(o.angle))*.5),null);
   }else{
     if(!held)spring(o,o.goal,dt,7.6);
     if(quiet){o.angle=o.goal;o.v=0;o.near=0}
     const follow=clamp(dx*1.9)*near,tilt=clamp(dy*1.9)*near;
     const amount=o.orbit?.48:o.kind==='contact'?.85:.77;
     o.hover+=((amount*x+follow*.67)-o.hover)*blend;
     o.pitch+=((-.31*y-tilt*.72)-o.pitch)*blend;
     const phase=t*.76+o.id*2.6,drift=quiet?0:Math.sin(phase)*.16;
     const yaw=o.angle+(o.orbit?(o.id?-.27:.27):.43)+o.hover+drift+depth*1.4;
     const pitch=-.23+o.pitch+(quiet?0:Math.sin(phase*.8)*.11);
     const roll=(o.orbit?(o.id?.04:.01):.28)+(quiet?0:Math.sin(phase*.63)*.11)+depth*.35;
     o.pose=[yaw-depth*1.4,pitch,roll-depth*.35];
     if(quiet||o.orbit) o.draw(yaw,pitch,roll);
     if(!o.orbit){
       o.el.classList.add('ready');
       const lift=quiet?0:Math.sin(t*1.26)*.017-o.near*.04;
       o.lift=lift;o.canvas.style.translate='0 '+(lift*100).toFixed(2)+'%';
       o.el.style.setProperty('--shade',(.72+lift*7).toFixed(2));
     }
   }
   o.rendered=true;
 }
 journey(quiet,t);
 if(!quiet&&!document.querySelector('dialog[open]:not(#inspect)')&&sections.some(s=>s.visible))wake();
}
function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
function refresh(){dirty=true;wake()}
function stop(){xy.live=false;wake()}
for(const mode of ['pointerdown','pointermove'])addEventListener(mode,e=>{
 if(!e.isPrimary||reduced.matches)return;
 xy.live=true;xy.x=e.clientX;xy.y=e.clientY;wake();
},{passive:true});
for(const mode of ['pointerup','pointercancel'])addEventListener(mode,e=>{if(e.pointerType!=='mouse')stop()});
document.documentElement.addEventListener('pointerleave',stop);
addEventListener('blur',stop);
for(const mode of ['scroll','resize','pageshow','load'])addEventListener(mode,refresh,{passive:true});
for(const el of all('dialog'))el.addEventListener('close',refresh);
for(const el of all('.token'))el.disabled=reduced.matches;
reduced.addEventListener('change',()=>{for(const el of all('.token'))el.disabled=reduced.matches;refresh()});
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;refresh()});
new ResizeObserver(refresh).observe(document.body);
addEventListener('journey:sync',()=>{cancelAnimationFrame(frame);dirty=true;tick(performance.now())});
addEventListener('device-ready',refresh);tick(performance.now());
})();
