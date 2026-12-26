// Gate video decoding by visibility. Posters work without JS, with motion
// disabled or when the browser declines inline playback.
(() => {
  'use strict';
  const motion=document.querySelector('#motion');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const hero=document.querySelector('.hero');
  const sequence=document.querySelector('.lens-story');
  const services=document.querySelector('.services');
  const clips=Array.from(document.querySelectorAll('[data-clip]'));
  const cards=Array.from(document.querySelectorAll('[data-preview]'));
  const visible=new Set();
  let suppressed=reduced.matches || !!navigator.connection?.saveData;
  let playingCard=null,nextCard=0,timer=0;
  // The pinned text can remain visible long after its video has left the screen.
  const container=movie=>movie.closest('.hero,.feature-image,.about');
  const file=movie=>'assets/films/'+(movie.dataset.clip||movie.dataset.preview)+'.mp4';
  const allowed=()=>!suppressed && !document.hidden && !document.querySelector('dialog[open]');
  const play=movie=>{
    if (!movie.hasAttribute('src')) movie.src=file(movie);
    movie.muted=true;
    if(movie.paused) movie.play().catch(error=>{
      if(error.name==='NotAllowedError' && !suppressed) {
        suppressed=true;
        refresh();
      }
    });
  };
  function preview(movie) {
    if(playingCard===movie) return;
    if(playingCard){
      playingCard.classList.remove('playing');
      playingCard.pause();
    }
    playingCard=movie;
    if(movie){
      if(movie.readyState) movie.currentTime=0;
      play(movie);
    }
  }
  function cycle() {
    clearTimeout(timer);
    const revealed=!sequence.classList.contains('with-lens') || services.classList.contains('ready');
    if(!allowed() || !visible.has(services) || !revealed) {
      preview(null);
      return;
    }
    const active=cards.find(c=>c.parentElement.matches(':hover,:focus-visible'));
    preview(active || cards[nextCard]);
    timer=setTimeout(()=>{
      nextCard=(nextCard+1)%cards.length;
      cycle();
    },3100);
  }
  function refresh() {
    const active=allowed();
    motion.hidden=false;
    const label=(suppressed?'Play':'Pause')+' background videos';
    motion.title=label;
    motion.setAttribute('aria-label',label);
    motion.querySelector('use').setAttribute('href',suppressed?'#play':'#pause');
    clips.forEach(movie=>{
      const panel=movie.closest('article');
      const chosen=panel ? panel.classList.contains('alternate')===movie.classList.contains('extra')
        : container(movie)!==hero || (movie.classList.contains('visible') && !hero.classList.contains('entered'));
      if(active && chosen && visible.has(container(movie))) play(movie);
      else if(!movie.paused) movie.pause();
    });
    cycle();
  }
  function onVisibility(entries) {
    for(const e of entries) {
      if(e.isIntersecting) visible.add(e.target);
      else visible.delete(e.target);
    }
    refresh();
  }
  const watch=new IntersectionObserver(onVisibility);
  // The opening crop extends above the final video slot by up to 150px.
  const chapters=new IntersectionObserver(onVisibility,{rootMargin:'0px 0px 150px 0px'});
  new Set([...clips.map(container),services]).forEach(n=>{
    (n.matches('.feature-image') ? chapters : watch).observe(n);
  });
  const changes=new MutationObserver(refresh);
  for (const el of document.querySelectorAll('article,.hero,.hero-art video,dialog,.services,.lens-story')){
    changes.observe(el,{attributes:true,attributeFilter:['class','open']});
  }
  cards.forEach(v=>{
    const card=v.parentElement;
    v.addEventListener('playing',()=>{if(playingCard===v) v.classList.add('playing')});
    card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse' && allowed()){clearTimeout(timer);preview(v)}});
    card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')cycle()});
    card.addEventListener('focus',cycle);
    card.addEventListener('blur',cycle);
  });
  document.addEventListener('visibilitychange',refresh);
  motion.addEventListener('click',()=>{suppressed=!suppressed;refresh()});
  reduced.addEventListener('change',()=>{suppressed=reduced.matches;refresh()});
  refresh();
})();
