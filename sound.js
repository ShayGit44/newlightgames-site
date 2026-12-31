(() => {
  const button=document.querySelector('#sound');
  const label=button.querySelector('strong');
  const url='assets/galaxy.mp3';
  let context,buffer,source,gain,player,enabled=false,request=0;
  button.hidden=false;
  function stop(){
    request++;
    enabled=false;
    button.setAttribute('aria-pressed','false');
    label.textContent='Sound off';
    if(player)player.pause();
    if(source){
      const now=context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.06);
      source.stop(now+.4);
      source=null;
    }
  }
  button.addEventListener('click',async()=>{
    if(enabled)return stop();
    const id=++request;
    enabled=true;
    label.textContent='Loading';
    try{
      if(location.protocol==='file:' || !window.AudioContext){
        if(!player){player=new Audio(url);player.loop=true;player.volume=.65}
        await player.play();
      }else{
        context??=new AudioContext();
        await context.resume();
        if(id!==request)return;
        // Decode once, only after opt-in. A buffer loop avoids gaps between plays.
        if(!buffer){
          const response=await fetch(url);
          if(!response.ok)throw Error('Audio unavailable');
          buffer=await context.decodeAudioData(await response.arrayBuffer());
        }
        if(id!==request)return;
        source=context.createBufferSource();
        source.buffer=buffer;
        source.loop=true;
        gain=context.createGain();
        gain.gain.value=0;
        source.connect(gain).connect(context.destination);
        gain.gain.setTargetAtTime(.65,context.currentTime,.36);
        source.start();
      }
      if(id!==request)return;
      button.setAttribute('aria-pressed','true');
      label.textContent='Sound on';
    }catch{
      if(id!==request)return;
      stop();
      label.textContent='Retry sound';
      button.title='Sound unavailable. Tap to retry.';
    }
  });
  window.addEventListener('pagehide',stop);
})();
