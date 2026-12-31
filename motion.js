(() => {
  const mode = document.body.className;
  const trace = mode === 'trace', arcade = document.body.classList.contains('arcade'), flare = mode === 'flare';
  const plus = document.body.classList.contains('plus');
  const sky = document.querySelector('.sky');
  const canvas = document.createElement('canvas');
  sky.append(canvas);
  const ctx = canvas.getContext('2d');
  const paths = [...sky.querySelectorAll('.orbit')];
  const stars = [...sky.querySelectorAll('.dust svg,.inner svg')];
  const shape = new Path2D(document.querySelector('#spark path').getAttribute('d'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2*Math.PI;
  const color = getComputedStyle(sky).color;
  const ease = u => .5 - .5*Math.cos(Math.PI*u);
  // Fixed screen-space angles. The SVG artwork already includes a 16-degree tilt.
  const tilts=[32,-41,36,-30,44,-38,35,-39,45,34];
  const radians=degrees=>degrees*Math.PI/180;
  const fades=[[5.4,4.7],[7.1,3.6],[6.2,2.2],[5.9,3.5],[7.7,2.9],
               [6.7,1.8],[6.3,4.6]];
  // Only free-floating dust dissolves automatically.
  const inner=[...sky.querySelectorAll('.inner svg')];
  const returning=new Map();
  const slider=inner[1];
  let outerPoint=null;
  // Map equal distances to angles so the sparks keep their pace around narrow ends.
  function makeGlide(path,start,seconds){
    const steps=512,dist=[0];
    let last=project(path,0);
    for(let i=1;i<=steps;i++){
      const point=project(path,tau*i/steps);
      dist.push(dist[i-1]+Math.hypot(point.x-last.x,point.y-last.y));
      last=point;
    }
    let offset=0;
    function land(phase,t){
      const index=((phase/tau)%1+1)%1*steps;
      const i=Math.floor(index);
      offset=(dist[i]+(dist[i+1]-dist[i])*(index-i))/dist[steps]-t/seconds;
    }
    function angle(t){
      const lap=offset+t/seconds;
      const d=(lap-Math.floor(lap))*dist[steps];
      let lo=0,hi=steps;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(dist[mid]<=d)lo=mid;
        else hi=mid;
      }
      return tau*(lo+(d-dist[lo])/(dist[hi]-dist[lo]))/steps;
    }
    land(start,0);
    return {angle,land};
  }
  const hover = stars.map(()=>({level:0,velocity:0}));
  const lastFade=fades.map(()=>-Infinity);
  let fading=-1,fadeStart=-10;
  function chooseFade(t,boxes){
    if(t-fadeStart<2.85)return;
    for(let i=0;i<fades.length;i++){
      const [period,offset]=fades[i];
      const since=(t+offset)%period;
      if(since<.32||since>.49||t-lastFade[i]<14)continue;
      if(i<stars.length && !boxes[i].width)continue;
      fading=i;
      lastFade[i]=fadeStart=t;
      break;
    }
  }
  // A short overshoot followed by a smaller recoil, settling at rest.
  function spring(u){
    if(u<=0)return 0;
    if(u>=1)return 1;
    return 1-Math.exp(-6*u)*(Math.cos(9*u)+6/9*Math.sin(9*u));
  }
  function returnScale(i,t){
    if(i!==fading)return 1;
    const age=t-fadeStart;
    if(age<.87)return 1-.27*ease(Math.min(1,age/.45));
    return .73+.27*spring((age-.87)/.96);
  }
  function dissolve(i,t,x,y,r){
    const age=t-fadeStart;
    if(i!==fading || age>=1.55 || motion.matches)return 1;
    const visibility=1-ease(Math.min(1,age/.45))+ease(Math.min(1,Math.max(0,(age-.87)/.32)));
    ctx.save();
    const count=r>18?16:9;
    for(let k=0;k<count;k++){
      ctx.fillStyle=k%3===0?'#f8f7f0':color;
      const u=Math.min(1,Math.max(0,(age-(k%4)*.046)/1.04));
      const a=k*2.4+i;
      const distance=r*(.16+.1*(k%5))+(r*.65+9)*ease(u);
      const size=Math.min(2.3,.85+r*.05)*(.65+.16*(k%4))*(1-u*.75);
      ctx.globalAlpha=.8*ease(Math.min(1,u/.21))*(1-ease(u));
      ctx.beginPath();
      ctx.arc(x+Math.cos(a)*distance,y+Math.sin(a)*distance-9*u*u,size,0,tau);
      ctx.fill();
    }
    ctx.restore();
    return visibility;
  }
  // A small pool keeps the trail crisp over both the lettering and the background.
  const seed=document.querySelector('.cursor-spark');
  const dust=seed ? Array.from({length:12},(_,i)=>{
    const el=i===0 ? seed : seed.cloneNode(true);
    if(i)seed.after(el);
    return {el,born:null};
  }) : [];
  let lastDust=null,serial=0;
  function scatter(x,y,t){
    if(lastDust && (t-lastDust.t<.052 || Math.hypot(x-lastDust.x,y-lastDust.y)<14))return;
    lastDust={x,y,t};
    const mote=dust[serial%dust.length];
    const angle=serial*2.4;
    Object.assign(mote,{born:t,x,y,dx:Math.cos(angle)*10,dy:Math.sin(angle)*8-7,
      size:serial%3===0?.94:.55,tilt:radians(tilts[serial%tilts.length]-16),life:.44+(serial%4)*.043});
    serial++;
  }
  function updateTrail(t){
    for(const m of dust){
      if(m.born===null)continue;
      const u=Math.max(0,(t-m.born)/m.life);
      if(u>=1){
        m.born=null;
        m.el.style.opacity=0;
        continue;
      }
      const drift=ease(u);
      const opacity=ease(Math.min(1,u/.14))*(1-drift);
      const x=m.x-6+m.dx*drift,y=m.y-6+m.dy*drift;
      const size=m.size*(.73+.27*spring(u*1.45))*(1-.8*drift);
      m.el.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+m.tilt+'rad) scale('+size+')';
      m.el.style.opacity=opacity;
    }
  }
  function clearPointer(){
    pointer=lastDust=null;
    for(const m of dust){m.born=null;m.el.style.opacity=0}
  }
  let previousTime=0,inView=true;
  let width,height,tracks,unit,frame,pointer,bursts=[];
  function layout(){
    const reset=width && Math.abs(width-sky.clientWidth)>80;
    const t=performance.now()/1000;
    const old=reset?null:tracks;
    if(reset){
      inner.forEach(el=>el.style.removeProperty('--phase'));

    }
    width=sky.clientWidth; height=sky.clientHeight;
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=width*ratio; canvas.height=height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    unit=Math.min(1.25,width/820,height/560);
    tracks=paths.map(el=>({
      a:el.clientWidth/2,b:el.clientHeight/2,
      angle:Math.atan2(...['b','a'].map(key=>new DOMMatrix(getComputedStyle(el).transform)[key]))
    }));
    if(plus && !motion.matches){
      const phase=getComputedStyle(slider).getPropertyValue('--phase');
      const start=phase.endsWith('rad')?parseFloat(phase):radians(parseFloat(phase));
      tracks[0].glide=makeGlide(tracks[0],tau*.22,152);
      tracks[1].glide=makeGlide(tracks[1],start,186);
      tracks.forEach((path,i)=>{
        if(old?.[i].glide)path.glide.land(old[i].glide.angle(t),t);
      });
    }
    if(plus)stars.forEach((star,i)=>{
      const parentAngle=star.parentElement===paths[1] ? tracks[1].angle : 0;
      star.style.rotate=(radians(tilts[i]-16)-parentAngle)+'rad';
    });
    if(motion.matches) draw(0);
  }
  function spark(x,y,r,angle,ink){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(r/92,r/92);
    ctx.fillStyle=ink;ctx.fill(shape);ctx.restore();
  }
  function project({a,b,angle},phase){
    const x=a*Math.cos(phase),y=b*Math.sin(phase);
    return {x:width/2+x*Math.cos(angle)-y*Math.sin(angle),
            y:height/2+x*Math.sin(angle)+y*Math.cos(angle)};
  }
  function reveal(el,t){
    return ease(Math.max(0,Math.min(1,(t-(returning.get(el)??-1)-.24)/.38)));
  }
  function popOrbit(x,y,t){
    if(window.scrollY>0 || !plus || sky.closest('.forming'))return;
    const points=inner.map(el=>{
      const box=el.getBoundingClientRect();
      return {el,x:box.x+box.width/2,y:box.y+box.height/2,r:Math.max(22,el.clientWidth*.56)};
    });
    if(outerPoint)points.push({...outerPoint,el:canvas,r:22});
    const hit=points.find(p=>reveal(p.el,t)>.8 && Math.hypot(p.x-x,p.y-y)<p.r);
    if(!hit)return;
    const outer=hit.el===canvas,path=tracks[outer?0:1];
    const logo=document.querySelector('h1').getBoundingClientRect();
    // Leave room for the normal sweep on either side of the landing point.
    const choices=[];
    for(let i=0;i<96;i++){
      const phase=tau*i/96;
      let space=Infinity;
      for(const delta of [-.09,0,.09]){
        const p=project(path,phase+delta);
        space=Math.min(space,p.x,width-p.x,p.y-Math.min(64,height*.11),height-p.y,
          Math.max(Math.abs(p.x-width/2)-logo.width*.36,Math.abs(p.y-height/2)-logo.height*.34),
          ...points.map(q=>Math.hypot(p.x-q.x,p.y-q.y)-(q===hit?Math.min(width,height)*.22:q.r+24)));
      }
      choices.push({phase,space});
    }
    choices.sort((a,b)=>b.space-a.space);
    const n=Math.max(1,choices.filter(c=>c.space>hit.r).length);
    const phase=choices[Math.floor(Math.random()*n)].phase;
    returning.set(hit.el,t);
    if(outer || hit.el===slider)path.glide.land(phase,t);
    else{
      hit.el.firstElementChild.style.opacity=0;
      hit.el.style.setProperty('--phase',phase+'rad');
    }
    return hit;
  }
  function track(path,i,t){
    const {a,b,angle}=path;
    ctx.save();ctx.translate(width/2,height/2);ctx.rotate(angle);
    if(trace){
      ctx.strokeStyle='#f1df6990';ctx.lineWidth=1;
      ctx.beginPath();
      for(let k=0;k<120;k++){
        const p=tau*k/120,x=a*Math.cos(p),y=b*Math.sin(p);
        const n=Math.atan2(y/b**2,x/a**2),len=(k%5?3:9)*unit;
        ctx.moveTo(x,y);ctx.lineTo(x+len*Math.cos(n),y+len*Math.sin(n));
      }
      ctx.stroke();
    }
    const count=plus ? 1 : flare?5:2;
    const speed=trace ? .48 : arcade ? 1.35 : flare ? 1 : .72;
    for(let j=0;j<count;j++){
      const phase=plus ? (path.glide?.angle(t)??tau*.22) : tau*(j/count+.222+i*.053+t*speed/(i?37+j*3.1:49+j*4.2));
      const alpha=plus?reveal(canvas,t):1;
      if(plus){
        outerPoint=project(path,phase);

        if(!alpha)continue;
      }
      const radius=(flare?10:trace?6:arcade?14:8)*unit*(1+.18*Math.sin(t*(2+j)+i));
      const len=plus ? .09 : flare?.42:trace?.08:arcade?.13:.17;
      const x=a*Math.cos(phase),y=b*Math.sin(phase);
      for(let k=20;k>0;k--){
        const q=k/20;
        ctx.beginPath();
        ctx.ellipse(0,0,a,b,0,phase-len*q,phase-len*(q-.052));
        ctx.strokeStyle=flare?'#ffcb52':color;
        ctx.lineWidth=(plus?1.8:arcade?5:flare?3:1.6)*(1-q*.85)*unit;
        ctx.globalAlpha=alpha*(1-q)*(plus ? .42 : .94);
        ctx.stroke();
      }
      ctx.globalAlpha=1;
      if(plus){
        const breath=Math.sin(t*tau/8.7);
        const r=unit*(9+.55*breath);
        ctx.globalAlpha=alpha;
        spark(x,y,r,radians(tilts[9])-angle,color);
        continue;
      }
      if(flare){
        const halo=ctx.createRadialGradient(x,y,0,x,y,4*radius);
        halo.addColorStop(0,'#ffcd6688');halo.addColorStop(.34,'#ffb7382a');halo.addColorStop(1,'#ffac2200');
        ctx.fillStyle=halo;ctx.fillRect(x-4*radius,y-4*radius,8*radius,8*radius);
      }
      spark(x,y,radius,.35+t*.21,flare?'#fff8da':color);
    }
    ctx.restore();
  }
  function draw(t){
    ctx.clearRect(0,0,width,height);
    if(plus && !motion.matches)slider.style.setProperty('--phase',tracks[1].glide.angle(t)+'rad');
    const boxes=stars.map(el=>el.getBoundingClientRect());
    if(plus && !motion.matches && !sky.closest('.forming'))chooseFade(t,boxes);
    if(plus) track(tracks[0],0,t);
    else tracks.forEach((p,i)=>track(p,i,t));
    if(motion.matches)return;
    const dt=Math.min(.05,t-previousTime);
    updateTrail(t);
    previousTime=t;
    stars.forEach((el,i)=>{
      const box=boxes[i];
      if(!box.width)return;
      const x=box.x+box.width/2,y=box.y+box.height/2;
      if(plus){
        const opacity=inner.includes(el)?reveal(el,t):dissolve(i,t,x,y,box.width*.42);
        const glyph=el.firstElementChild;
        if(opacity<1)glyph.style.opacity=opacity;
        else if(glyph.style.opacity)glyph.style.removeProperty('opacity');
      }
      const near=pointer?Math.max(0,1-Math.hypot(pointer.x-x,pointer.y-y)/105):0;
      const pulse=Math.max(0,Math.cos(t*(1.2+i*.067)+i*2.4))**18;
      const h=hover[i];
      if(plus){
        // Integrate in small steps for consistent hover response at low frame rates.
        const steps=Math.max(1,Math.ceil(dt*120));
        const step=dt/steps;
        const target=ease(near);
        for(let j=0;j<steps;j++){
          h.velocity+=((target-h.level)*210-h.velocity*17)*step;
          h.level+=h.velocity*step;
        }
        const scale=(returnScale(i,t)*(1+.085*h.level)).toFixed(3);
        const glyph=el.firstElementChild;
        if(scale==='1.000') {
          if(glyph.style.scale)glyph.style.removeProperty('scale');
        } else glyph.style.scale=scale;
      }
      const power=plus ? (i===fading && t-fadeStart<1.55 ? 0 : h.level*.38) : Math.max(pulse*.8,near);
      if(power<.03 || reveal(el,t)<1)return;
      ctx.globalAlpha=power;
      const rays=arcade && !plus ? 5 : 2;
      for(let k=0;k<rays;k++){
        const a=k*tau/rays+t*.56;
        const d=box.width*.53+unit*(7+power*9);
        spark(x+Math.cos(a)*d,y+Math.sin(a)*d,(arcade?8:5)*unit*power,plus?radians(tilts[(i+k)%tilts.length]):a,color);
      }
      ctx.globalAlpha=1;
    });
    bursts=bursts.filter(b=>t-b.t<.85);
    for(const b of bursts){
      for(const p of b.particles){
        const u=(t-b.t-p.delay)/p.life;
        if(u<=0||u>=1)continue;
        const fade=1-ease(u),travel=spring(u)*unit;
        ctx.globalAlpha=ease(Math.min(1,u/.18))*fade;
        spark(b.x+p.dx*travel,b.y+p.dy*travel-p.lift*unit*u*u,
          unit*p.size*fade,p.tilt,p.ink);
      }
      ctx.globalAlpha=1;
    }
  }
  function loop(now){draw(now/1000);frame=requestAnimationFrame(loop)}
  function start(){
    cancelAnimationFrame(frame);bursts=[];clearPointer();
    hover.forEach(h=>{h.velocity=h.level=0});
    fading=-1;fadeStart=-10;
    if(plus)stars.forEach(el=>{
      el.firstElementChild.style.removeProperty('opacity');
      el.firstElementChild.style.removeProperty('scale');
    });

    layout();if(inView&&!motion.matches&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  addEventListener('pointermove',e=>{
    if(scrollY>0 || document.querySelector('dialog[open]'))return;
    pointer={x:e.clientX,y:e.clientY};
    if(dust.length && !motion.matches && e.isPrimary && (e.pointerType==='mouse' || !e.target.closest('a,button'))){
      scatter(e.clientX,e.clientY,performance.now()/1000);
    }
  });
  document.documentElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')clearPointer()});
  window.addEventListener('blur',clearPointer);
  addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')pointer=null});
  addEventListener('pointerdown',e=>{
    if(scrollY>0||motion.matches||e.target.closest('a,button,dialog')||e.button!==0)return;
    const t=performance.now()/1000;
    const hit=popOrbit(e.clientX,e.clientY,t);
    if(!hit && e.target.closest('h1'))return;
    // Sample once per press so the stars follow smooth, distinct paths.
    const count=3+Math.floor(Math.random()*3);
    const phase=Math.random()*tau;
    const particles=Array.from({length:count},(_,i)=>{
      const angle=phase+(i+.42*(Math.random()-.5))*tau/count;
      const radius=18+Math.random()*16;
      return {
        dx:Math.cos(angle)*radius,dy:Math.sin(angle)*radius,
        lift:3+Math.random()*8,size:(i===0?9:4)+Math.random()*3,
        tilt:radians(tilts[Math.floor(Math.random()*tilts.length)]),
        ink:i===0||Math.random()<.55?color:'#fffce6',
        delay:i===0?0:Math.random()*.055,life:.61+Math.random()*.18
      };
    });
    bursts.push({x:hit?.x??e.clientX,y:hit?.y??e.clientY,t,particles});
    if(bursts.length>8)bursts.shift();
  });
  // Keep the clock running but skip canvas work below the opening.
  new IntersectionObserver(([entry])=>{
    if(inView===entry.isIntersecting)return;
    inView=entry.isIntersecting;
    if(inView)start();
    else{cancelAnimationFrame(frame);clearPointer()}
  }).observe(sky);
  addEventListener('resize',layout);
  motion.addEventListener('change',start);
  document.addEventListener('visibilitychange',start);
  start();
})();
