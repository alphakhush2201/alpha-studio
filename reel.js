(() => {
  'use strict';
  const reel = document.querySelector('#reel');
  const screen = reel.querySelector('#screen');
  const frames = [...screen.querySelectorAll('.frame')];
  const seek = reel.querySelector('#seek');
  const toggle = reel.querySelector('#toggle');
  const elapsed = reel.querySelector('#elapsed');
  const enlarge = reel.querySelector('#enlarge');
  const motion = window.matchMedia('(prefers-reduced-motion:reduce)');
  const sound = reel.querySelector('#sound');
  const score = reel.querySelector('#score');
  const montage = reel.querySelector('#montage');
  const filmEnd=6.54;
  const duration = Number(seek.max);
  const cuts = [...frames.map(frame=>Number(frame.dataset.time)),duration];
  score.volume=.8;
  let silent=false;
  // Buffer this short instrumental in memory so hosts without byte-range
  // support also allow accurate seeking. Local files can seek directly.
  if (location.protocol !== 'file:' && window.fetch) {
    fetch(score.src).then(response=>{
      if (!response.ok) throw new Error('Use direct playback');
      return response.blob();
    }).then(blob=>{
      if (!reel.open && !playing && blob.type.startsWith('audio/')) {
        score.src=URL.createObjectURL(blob);
      }
    }).catch(()=>{ /* The original source remains available. */ });
  }
  let t=0, playing=false, last=0, timer, active=-1;
  function label(button,name,glyph) {
    button.setAttribute('aria-label',name);
    button.querySelector('use').setAttribute('href','#'+glyph);
  }
  function draw() {
    const hasFilm=montage.readyState>=2 && !montage.error && t<filmEnd;
    screen.classList.toggle('filming',hasFilm && t>=1.01);
    if(t>=filmEnd && !montage.paused) montage.pause();
    if(hasFilm && !montage.seeking && Math.abs(montage.currentTime-t)>.18) montage.currentTime=t;
    const i=Math.min(frames.length-1, cuts.findLastIndex(start=>t>=start));
    if (active!==i) {
      if (active>=0) frames[active].classList.remove('on');
      frames[i].classList.add('on');
      active=i;
    }
    const part = (t-cuts[i])/(cuts[i+1]-cuts[i]);
    const entry = 1-Math.pow(1-Math.min(1,(t-cuts[i])/Math.min(.64,(cuts[i+1]-cuts[i])*.4)),3);
    const reveal = motion.matches ? 1 : entry;
    frames[i].style.setProperty('--move', motion.matches ? 0 : part);
    frames[i].style.setProperty('--reveal',reveal);
    if (i===0) {
      // Three shutter exposures before the piano starts.
      const aperture=t<.18?0:t<.41?.19:t<.71?.54:1;
      frames[i].style.setProperty('--aperture',motion.matches?1:aperture);
    }
    seek.value=t;
    seek.style.setProperty('--played',(100*t/duration)+'%');
    const stamp='0:'+String(Math.floor(t)).padStart(2,'0');
    if (elapsed.textContent!==stamp) elapsed.textContent=stamp;
    if (!playing) label(toggle,t>=duration?'Replay':'Play',t>=duration?'again':'play');
  }
  function tick(now) {
    if (!playing) return;
    t=Math.min(duration,silent?t+Math.max(0,now-last)/1000:score.currentTime);
    last=now;
    if (t>=duration || (!silent && score.ended)) {
      t=duration;
      playing=false;
      score.pause();
    }
    draw();
    if (playing) timer=requestAnimationFrame(tick);
  }
  function enableSilentPlayback() {
    score.pause();
    silent=true;
    sound.hidden=true;
    last=performance.now();
  }
  score.addEventListener('error',enableSilentPlayback);
  sound.addEventListener('click',()=>{
    score.muted=!score.muted;
    label(sound,score.muted?'Unmute soundtrack':'Mute soundtrack',score.muted?'muted':'speaker');
  });
  function scrub(next) {
    t=Math.max(0,Math.min(duration,next));
    if(montage.readyState) montage.currentTime=Math.min(t,filmEnd);
    if(playing && t<filmEnd && montage.paused) montage.play().catch(()=>{});
    if (!silent) score.currentTime=t;
    last=performance.now();
    draw();
  }
  function setPlaying(state) {
    cancelAnimationFrame(timer);
    if (state && t>=duration) t=0;
    playing=state;
    if (state) {
      if(t<filmEnd) {
        if(montage.readyState) montage.currentTime=t;
        montage.play().catch(()=>{});
      }
      if (!silent) {
        if (t===0 || Math.abs(score.currentTime-t)>.1) score.currentTime=t;
        score.play().catch(error=>{
          if (error.name!=='AbortError' && playing) enableSilentPlayback();
        });
      }
      last=performance.now();
      label(toggle,'Pause','pause');
      timer=requestAnimationFrame(tick);
    } else {
      montage.pause();
      score.pause();
      if (!silent && score.currentTime>0) t=Math.min(duration,score.currentTime);
    }
    draw();
  }
  document.querySelectorAll('[data-reel]').forEach(b=>b.addEventListener('click',()=>{
    screen.querySelectorAll('img').forEach(img=>img.loading='eager');
    t=0;
    reel.showModal();
    toggle.focus();
    setPlaying(true);
  }));
  reel.addEventListener('close',()=>{
    setPlaying(false);
    reel.classList.remove('max');
    label(enlarge,'Full screen','expand');
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && playing) setPlaying(false);
  });
  toggle.addEventListener('click',()=>setPlaying(!playing));
  screen.addEventListener('click',()=>setPlaying(!playing));
  seek.addEventListener('input',()=>scrub(Number(seek.value)));
  reel.addEventListener('keydown',e=>{
    if (e.code==='Space' && e.target.tagName!=='BUTTON') {
      e.preventDefault();
      setPlaying(!playing);
    }
    if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault();
      scrub(t+(e.key==='ArrowRight'?1:-1));
    }
  });
  enlarge.addEventListener('click',()=>{
    // Keep dialog controls and focus available when enlarged on mobile browsers.
    const max = reel.classList.toggle('max');
    label(enlarge,max?'Exit full screen':'Full screen',max?'shrink':'expand');
  });
})();
