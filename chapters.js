(() => {
  const pick = s => document.querySelector(s);
  pick('#year').textContent=new Date().getFullYear();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const menu=pick('#directory'), gallery=pick('#gallery');
  const links=[...menu.querySelectorAll('a')];
  const sections=links.map(a=>pick(a.hash));
  // Keep the rolling copy inside the type line, without shrinking the hit area.
  for(const label of document.querySelectorAll('[data-roll]')){
    const mask=document.createElement('span');
    mask.className='mask';
    label.before(mask);
    mask.append(label);
  }
  const ease='cubic-bezier(.22,.72,.24,1)';
  function enter(nodes){
    if(reduced.matches)return;
    nodes.forEach((node,i)=>node.animate([
      {opacity:0,transform:'translateY(22px)',clipPath:'inset(0 0 100% 0)'},
      {opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0 0)'}
    ],{duration:480,delay:i*60,easing:ease,fill:'backwards'}));
  }
  const snap='cubic-bezier(.16,.88,.24,1)';
  const body=document.body, mast=pick('#mast');
  const targets=[pick('#top'),...document.querySelectorAll('.chapter')];
  const nav=[...mast.querySelectorAll('.destinations a')];
  let current='';
  // Keep real scroll destinations in normal flow while their contents overlap.
  const desktop=matchMedia('(min-width: 960px) and (min-height: 560px) and (pointer:fine)');
  let deck=false;
  const tracks=new Map();
  for(const section of targets){
    const track=document.createElement('div'),range=document.createElement('div'),pin=document.createElement('div');
    track.className='track';range.className='range';pin.className='pin';
    section.before(track);track.append(range);range.append(pin);pin.append(section);
    tracks.set(section,track);
  }
  const anchor=section=>tracks.get(section);
  function layout(){
    const enabled=desktop.matches&&!reduced.matches&&document.documentElement.dataset.mode==='blend'
      &&CSS.supports('animation-timeline: view()')&&targets.every(t=>Math.abs(t.offsetHeight-innerHeight)<=1);
    if(enabled===deck)return;
    deck=enabled;

    document.documentElement.classList.toggle('desktop-blend',deck);
    for(const t of targets)t.inert=false;
    current='';
    update();

  }
  const sizeWatch=new ResizeObserver(layout);
  targets.forEach(t=>sizeWatch.observe(t));
  desktop.addEventListener('change',layout);
  reduced.addEventListener('change',layout);

  function update(){
    const line=deck ? innerHeight*.5 : mast.offsetHeight/2;
    const section=targets.filter(t=>anchor(t).getBoundingClientRect().top<=(deck && t.id==="contact" ? innerHeight*.30 : line)).pop()||targets[0];
    const light=pick('#games').matches('.pocket') && (deck ? scrollY/innerHeight>=.70 && scrollY/innerHeight<1.44 : section.id==='games');
    if(body.classList.contains('games-light')!==light)body.classList.toggle('games-light',light);
    if(current===section.id)return;
    if(deck)for(const t of targets)t.inert=t!==section;
    current=section.id;
    body.dataset.surface=current;
    const hash='#'+current;
    for(const a of nav){
      if(a.hash===hash)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  update();
  addEventListener('resize',update);
  addEventListener('scroll',update,{passive:true});
  pick('.menu-key').onclick=()=>{
    const active=sections.filter(el=>el.getBoundingClientRect().top<=innerHeight*.5).pop();
    links.forEach((link,i)=>{
      if(sections[i]===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    menu.showModal();
    if(reduced.matches)return;
    menu.animate([{opacity:0},{opacity:1}],{duration:160,easing:snap});
    enter(links.map(a=>a.querySelector('.mask')||a));
  };
  const shots=pick('.shots'),swap=pick('.swap');
  // Show feedback only for a visible image that is actually pending.
  const loader=document.createElement('nl-loader');
  loader.setAttribute('label','Loading gameplay');

  loader.setAttribute('fullscreen','');
  let pending;
  // Request only visible screenshots. Each image retains its decoded source
  // for repeat visits. Use the bundled PNG sizes when no length is sent.
  const files=Array.from(shots.children,img=>({
    img,total:Number(img.dataset.bytes),loaded:0,state:'idle'
  }));
  function requestImage(file){
    const img=file.img;
    file.state='loading';
    let objectURL;
    function done(){
      if(objectURL)URL.revokeObjectURL(objectURL);
      file.state='done';
      file.loaded=file.total;
      updateGallery();
    }
    img.onload=img.onerror=done;
    const nativeLoad=()=>{img.src=img.dataset.src};
    if(location.protocol==='file:'){nativeLoad();return}
    const xhr=new XMLHttpRequest();
    xhr.open('GET',img.dataset.src);
    xhr.responseType='blob';
    xhr.onprogress=e=>{
      if(e.lengthComputable)file.total=e.total;
      file.loaded=Math.min(e.loaded,file.total);
      updateGallery();
    };
    xhr.onload=()=>{
      if(xhr.status!==200){nativeLoad();return}
      objectURL=URL.createObjectURL(xhr.response);
      img.src=objectURL;
    };
    xhr.onerror=nativeLoad;
    xhr.send();
  }
  function updateGallery(){
    const visible=gallery.open?files.filter(f=>f.img.getClientRects().length):[];
    for(const file of visible)if(file.state==='idle')requestImage(file);
    if(!visible.some(file=>file.state==='loading')){
      clearTimeout(pending);
      pending=undefined;
      loader.remove();
      return;
    }
    const total=visible.reduce((n,file)=>n+file.total,0);
    const loaded=visible.reduce((n,file)=>n+file.loaded,0);
    loader.setAttribute('progress',Math.floor(100*loaded/total));
    if(loader.isConnected || pending!==undefined)return;
    pending=setTimeout(()=>{
      pending=undefined;
      if(gallery.open && files.some(f=>f.state==='loading' && f.img.getClientRects().length))
        gallery.append(loader);
    },200);
  }
  gallery.addEventListener('close',updateGallery);
  addEventListener('resize',()=>{if(gallery.open)updateGallery()});
  pick('#screens').onclick=()=>{
    gallery.showModal();
    updateGallery();
    if(!reduced.matches)gallery.animate([{opacity:0},{opacity:1}],{duration:190,easing:snap});
    enter([...shots.children]);
  };
  swap.onclick=()=>{
    const map=shots.classList.toggle('map');
    swap.textContent=map?'Show board':'Show level map';
    updateGallery();
    enter([shots.children[map?1:0]]);
  };
  for(const panel of [gallery,menu]){
    panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});
  }
  const root=document.documentElement;
  let transition=null,serial=0;
  root.dataset.mode='blend';
  layout();
  const entrances=new Set();
  function clear(){
    for(const a of entrances)a.cancel();
    entrances.clear();
  }
  function move(el,frames,ms,delay=0,easing=ease){
    if(!el||reduced.matches)return;
    const a=el.animate(frames,{duration:ms,delay,easing,fill:'backwards'});
    entrances.add(a);a.onfinish=a.oncancel=()=>entrances.delete(a);
  }
  function arrive(target,direction){
    if(reduced.matches||target.classList.contains('forming'))return;
    for(const cue of cues)if(cue.section===target)cue.play(direction,false);
  }
  // Blend uses one cue sheet for clicks and scrolling. On scroll each group
  // waits for its own position to come into view, even during a very slow swipe.
  const cues=[];
  function cue(selector,delay,play){
    const el=pick(selector);
    const section=el.closest('#top,.chapter');
    cues.push({el,section,played:false,play(direction,scroll){
      this.played=true;
      const speed=scroll ? .76 : 1;
      const start=scroll ? 0 : delay;
      const animate=(node,frames,ms,lag=0,curve=ease)=>
        move(node,frames,ms*speed,start+lag*speed,curve);
      const lift=(node,lag=0,dy=20)=>animate(node,[
        {opacity:0,transform:'translateY('+(direction*dy*speed)+'px)'},
        {opacity:1,transform:'translateY(0)'}],420,lag);
      const line=(node,lag=0)=>animate(node,[
        {opacity:.05,translate:'0 '+(direction*speed*55)+'%',clipPath:direction>0?'inset(-10% -12% 105% -12%)':'inset(105% -12% -10% -12%)'},
        {opacity:1,translate:'0 0%',clipPath:'inset(-10% -12% -15% -12%)'}
      ],540,lag,'cubic-bezier(.19,.84,.25,1)');
      const rule=()=>animate(el.querySelector('.rule'),[{scale:'0 1'},{scale:'1 1'}],490,0,snap);
      play(el,{animate,lift,line,rule,direction,scroll});
    }});
  }
  cue('#top .sky',0,(el,{animate})=>animate(el,[{scale:1.07,opacity:.28},{scale:1,opacity:1}],820));
  cue('#top h1',110,(el,{animate})=>{
    animate(el.querySelector('.mark-n'),[{opacity:0,scale:.88},{opacity:1,scale:1}],570);
    el.querySelectorAll('.letter').forEach((letter,i)=>animate(letter,[
      {opacity:0,translate:'0 24px'},{opacity:1,translate:'0 0'}],360,125+12*i));
  });
  cue('.explore',390,(el,{lift})=>lift(el));
  const galleryScene=pick('#games');
  galleryScene.querySelectorAll('[data-show]').forEach((node,i)=>{
    node.setAttribute('data-order',i);
    node.style.setProperty('--lag',Math.min(7,i*1.65)+'%');
    cue('#games [data-order="'+i+'"]',110+68*i,(el,{lift})=>lift(el,0,22));
  });
  // Recheck the initial URL after fonts and images settle on a cold load.
  if(location.hash==='#games'){
    let touched=false;
    const cancel=()=>{touched=true};
    const actions=['wheel','pointerdown','keydown','touchstart'];
    actions.forEach(type=>addEventListener(type,cancel,{passive:true,once:true}));
    addEventListener('load',()=>requestAnimationFrame(()=>{
      actions.forEach(type=>removeEventListener(type,cancel));
      const target=anchor(galleryScene);
      if(!touched&&location.hash==='#games'&&Math.abs(target.getBoundingClientRect().top)>2){
        target.scrollIntoView({behavior:'instant',block:'start'});update();
      }
    }),{once:true});
  }

  cue('#studio-title',180,(el,{line})=>el.querySelectorAll('span').forEach((s,i)=>line(s,85*i)));
  cue('#studio p',410,(el,{lift})=>lift(el));
  cue('#contact-title',170,(el,{line})=>el.querySelectorAll('i').forEach((word,i)=>line(word,i*95)));
  cue('.email',400,(el,{rule,lift,animate})=>{
    rule();lift(el.querySelector('.mask'),35,14);
    animate(el.querySelector('svg'),[{opacity:0,translate:'-9px 9px'},{opacity:1,translate:'0 0'}],350,170);
  });
  cue('#contact footer',350,(el,{animate,lift})=>{
    animate(el,[{translate:'0 80%'},{translate:'0 0'}],470);
    Array.from(el.children).forEach((child,i)=>lift(child,100+60*i,12));
  });
  const inView=new IntersectionObserver(entries=>{
    if(deck||reduced.matches||transition)return;
    for(const entry of entries){
      const c=cues.find(c=>c.el===entry.target);
      if(entry.intersectionRatio<.01||c.played||c.section.classList.contains('forming'))continue;
      const y=entry.boundingClientRect;
      // Ignore the initial layout and any pre-existing elements on mode changes.
      if(y.top>innerHeight*.65)c.play(1,true);
      else if(y.bottom<innerHeight*.35)c.play(-1,true);
    }
  },{threshold:.01});
  for(const c of cues)inView.observe(c.el);
  const reset=new IntersectionObserver(entries=>{
    for(const e of entries)if(!e.isIntersecting)for(const c of cues)if(c.section===e.target)c.played=false;
  });
  targets.forEach(el=>reset.observe(el));
  function prepare(direction){
    root.style.setProperty('--cross','500ms');
    root.style.setProperty('--nav-beat','138ms');
    root.style.setProperty('--offset',direction*1.6+'%');
    root.style.setProperty('--exit',direction*-1.2+'%');
  }
  function interrupt(){
    if(transition){transition.skipTransition();transition=null}
    clear();
  }
  // Chrome can deliver a click on the captured masthead to <html> during a wipe.
  // Only repeat hits inside a visible, fixed navigation control.
  document.addEventListener('click',e=>{
    if(!transition||e.target!==root||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    for(const control of mast.querySelectorAll('a,button')){
      const b=control.getBoundingClientRect();
      if(b.width&&b.height&&e.clientX>=b.left&&e.clientX<b.right&&e.clientY>=b.top&&e.clientY<b.bottom){
        interrupt();
        control.click();
        return;
      }
    }
  });
  function jump(target,viaHistory=false){
    const delta=anchor(target).getBoundingClientRect().top;
    if(menu.open)menu.close();
    const direction=delta<0?-1:1;
    const ticket=++serial;
    interrupt();
    const hash='#'+target.id;
    if(!viaHistory&&location.hash!==hash)history.pushState(null,'',hash);
    if(target.id!=='top'&&pick('#birth'))pick('#top').dispatchEvent(new Event('sparkchange'));
    const commit=()=>{
      if(ticket!==serial)return;
      anchor(target).scrollIntoView({behavior:'instant',block:'start'});

      update();
      target.focus({preventScroll:true});
      window.dispatchEvent(new Event('journey:sync'));
      if(Math.abs(delta)>4)arrive(target,direction);
    };
    if(Math.abs(delta)<=4||reduced.matches||!document.startViewTransition){commit();return}
    prepare(direction);
    const vt=transition=document.startViewTransition(commit);
    vt.ready.catch(()=>{});
    vt.finished.finally(()=>{if(transition===vt)transition=null});
  }
  for(const type of ['wheel','touchstart','resize'])addEventListener(type,()=>{if(transition)interrupt()},{passive:true});
  reduced.addEventListener('change',interrupt);
  history.scrollRestoration='manual';
  addEventListener('popstate',()=>{
    const dest=targets.find(t=>'#'+t.id===location.hash)||targets[0];
    jump(dest,true);
  });
  if(location.hash){
    const dest=targets.find(t=>'#'+t.id===location.hash);
    if(dest)requestAnimationFrame(()=>{anchor(dest).scrollIntoView({behavior:'instant',block:'start'});update();window.dispatchEvent(new Event('journey:sync'))});
  }
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const target=document.getElementById(a.hash.slice(1));
    if(target){e.preventDefault();jump(target)}
  }));
})();

(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('#top');
  const dust = hero.querySelector('.dust');
  const orbit = hero.querySelector('.inner');
  const picture=document.querySelector('#games .mascot');
  const emblem=document.querySelector('.studio-mark');
  // Give the artwork depth without moving text or the studio logo.
  const depths=[
    [document.querySelector('#games'),picture,.055],
    [document.querySelector('#studio'),emblem,.035]
  ];
  let planes=[];
  const stars = [...dust.querySelectorAll('svg')].map(el => {
    const size = parseFloat(el.style.getPropertyValue('--size'));
    return {el, depth: (size - 6) / 18};
  });
  const layers = [10, 14, 19].map(rate => ({rate, x:0, y:0, vx:0, vy:0}));
  let targetX = 0, targetY = 0, last = 0, frame = 0;
  let width, height, scale, scrollDepth = 0;
  const clamp = n => Math.max(-1, Math.min(1, n));
  const px = n => n.toFixed(3) + 'px';

  function pan(el,x,y){
    el.style.setProperty('--pan-x',px(x*scale));
    el.style.setProperty('--pan-y',px(y*scale));
  }
  function paint() {
    const [far, mid, near] = layers;
    // The dust parent carries the distant points. Individual sparks add depth
    // without overwriting their own drift, rotation or twinkle.
    dust.style.translate = px(far.x * 3 * scale) + ' ' + px(far.y * 2 * scale + scrollDepth);
    for (const {el, depth} of stars) {
      const x = mid.x + (near.x - mid.x) * depth;
      const y = mid.y + (near.y - mid.y) * depth;
      const reach = (3 + 11 * depth) * scale;
      el.style.translate = 'calc(-50% + ' + px(x * reach) + ') calc(-50% + ' +
        px(y * reach * .78 - scrollDepth * depth * 1.25) + ')';
    }
    // Leave the canvas-based outer track in place. The inner track and
    // its two SVG sparks travel together, retaining their tap targets.
    orbit.style.translate=px(mid.x*5*scale)+' '+px(mid.y*4*scale+scrollDepth*.24);
    pan(picture,far.x*4,far.y*3);
    pan(emblem,-near.x*9,-near.y*7);
    orbit.style.setProperty('--look', ((mid.x * .75 - mid.y * .36) * scale).toFixed(4) + 'deg');
  }

  // Exact critically damped response, independent of display refresh rate.
  function step(layer, axis, velocity, target, dt, decay) {
    const delta = layer[axis] - target;
    const slope = layer[velocity] + layer.rate * delta;
    layer[axis] = target + (delta + slope * dt) * decay;
    layer[velocity] = (layer[velocity] - layer.rate * slope * dt) * decay;
    if (Math.abs(layer[axis] - target) < .0003 && Math.abs(layer[velocity]) < .003) {
      layer[axis] = target;
      layer[velocity] = 0;
      return false;
    }
    return true;
  }
  function tick(now) {
    const dt = last ? Math.min(.064, (now - last) / 1000) : 1 / 60;
    last = now;
    let moving = false;
    for (const layer of layers) {
      const decay = Math.exp(-layer.rate * dt);
      const x = step(layer, 'x', 'vx', targetX, dt, decay);
      const y = step(layer, 'y', 'vy', targetY, dt, decay);
      moving = moving || x || y;
    }
    paint();
    frame = moving ? requestAnimationFrame(tick) : 0;
    if (!moving) last = 0;
  }
  function aim(x = 0, y = 0) {
    if (motion.matches || document.hidden) return;
    if (x === targetX && y === targetY && !frame) return;
    targetX = x;
    targetY = y;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function follow(e) {
    if (!e.isPrimary || motion.matches || document.querySelector('dialog[open]')) return;
    const y = e.clientY;
    const strength = e.pointerType === 'touch' ? .25 : 1;
    aim(clamp(1 - 2 * e.clientX / width) * strength, clamp(1 - 2 * y / height) * strength);
  }
  function onScroll() {
    if (motion.matches) return;
    // Drive depth directly from scroll distance. Recenter each scene at
    // its resting point, keeping the navigation and footer stationary.
    const y=Math.max(0,window.scrollY);
    const range=Math.min(height,880)*scale;
    for(const plane of planes){
      const {top,bottom,el,rate}=plane;
      const distance=y<top?y-top:y>bottom?y-bottom:0;
      const pinned=document.documentElement.classList.contains('desktop-blend');
      const shift=el===picture?0:clamp(distance/height)*range*(pinned?Math.min(.012,rate):rate);
      if(shift!==plane.last){
        plane.last=shift;
        el.style.setProperty('--drift',px(shift));
      }
    }
    const depth = Math.min(1,y/height)*range*.045;
    if (depth === scrollDepth) return;
    scrollDepth = depth;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = last = targetX = targetY = scrollDepth = 0;
    width = hero.clientWidth;
    height = hero.clientHeight;
    scale = Math.min(1, width / 760, height / 540);
    for (const layer of layers) layer.x = layer.y = layer.vx = layer.vy = 0;
    planes=depths.map(([section,el,rate])=>{
      const top=section.closest('.track').getBoundingClientRect().top+window.scrollY;
      el.style.removeProperty('--drift');
      el.style.removeProperty('--pan-x');
      el.style.removeProperty('--pan-y');
      return {el,rate,top,bottom:top+Math.max(0,section.offsetHeight-innerHeight)};
    });
    dust.style.removeProperty('translate');
    orbit.style.removeProperty('translate');
    stars.forEach(({el}) => el.style.removeProperty('translate'));
    orbit.style.removeProperty('--look');
    if (!document.hidden) onScroll();
  }
  window.addEventListener('pointermove', follow, {passive:true});
  window.addEventListener('pointerdown', follow, {passive:true});
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') aim(); });
  window.addEventListener('pointercancel', () => aim());
  document.documentElement.addEventListener('pointerleave', () => aim());
  window.addEventListener('blur', () => aim());
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', reset);
  document.fonts.ready.then(reset);
  document.addEventListener('visibilitychange', reset);
  motion.addEventListener('change', reset);
  reset();
})();
