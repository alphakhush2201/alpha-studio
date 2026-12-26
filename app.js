(() => {
  'use strict';
  const one = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const header = one('#header');
  const menu = one('.menu-toggle');
  const hero = one('.hero');
  const audiences = ['schools', 'businesses'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion:reduce)');
  const mobileView=window.matchMedia('(max-width:760px)');
  const navLinks = all('#navigation a');
  const sequence = one('.lens-story');
  const destination = one('#services');
  let audience = 'schools';
  let index = 0;
  let framePending = false;

  function menuState(open) {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => {
    menuState(!header.classList.contains('open'));
    if (header.classList.contains('open')) navLinks[0].focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menuState(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      menuState(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) menuState(false);
  });
  window.matchMedia('(max-width:960px)').addEventListener('change', () => menuState(false));

  function track() {
    const y = Math.max(0,window.scrollY);
    header.classList.toggle('scrolled', y > 70);
    const threshold=Math.max(160,innerHeight*.4);
    let active = lens.enabled
      ? (y >= lens.distance*.70 ? 'services' : 'home')
      : (destination.getBoundingClientRect().top < threshold ? 'services' : 'home');
    const sections=journey.sections;
    if (sections.head < y+threshold) {
      chooseAudience(sections.business < y+threshold ? 'businesses' : 'schools');
      active = audience;
    }
    if (sections.about < y+threshold) active='about';
    navLinks.forEach(a => {
      if (a.hash === '#' + active) {
        if(!a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'location');
      } else if(a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
    });
    requestLensFrame(y);
    journey.update(y);
    framePending = false;
  }
  function schedule() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(track);
    }
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);

  function chooseAudience(next) {
    if (next===audience) return;
    audience = next;
    all('[data-audience]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.audience === audience)));
  }
  function follow(hash, update = true) {
    const id = hash.slice(1);
    if (!['home','services','audiences','about','contact',...audiences].includes(id)) return;
    menuState(false);
    if (id==='home' && index!==0) slide(0);
    if (update && location.hash !== hash) history.pushState(null, '', hash);
    const behavior=update && !reduceMotion.matches ? 'smooth' : 'instant';
    if (id==='services' && lens.enabled) {
      window.scrollTo({top:lens.distance,behavior});
    } else if (audiences.includes(id)) {
      window.scrollTo({top:journey.landing(id),behavior});
    } else {
      one('#'+id).scrollIntoView({block:'start',behavior});
    }
    if (behavior==='instant') {
      requestLensFrame(window.scrollY,true);
      journey.update(window.scrollY,true);
    }
  }
  all('a[href^="#"]').forEach(a => a.addEventListener('click',e=>{
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    follow(a.hash);
    if (e.detail===0) {
      // Keep keyboard traversal at the destination when using a footer or skip link.
      const id=a.hash.slice(1);
      const section=one('#'+id);
      section.tabIndex=-1;
      section.focus({preventScroll:true});
    }
  }));
  all('[data-audience]').forEach(b => b.addEventListener('click', () => {
    follow('#'+b.dataset.audience);
  }));
  addEventListener('hashchange', () => follow(location.hash || '#home',false));

  // Manual carousel. The first slide is also available before JS loads.
  const dots = all('.pagination button');
  const photos = all('.hero-art video');
  const intro = one('.story');
  const explore = one('#explore');
  const stories = [
    { label: one('#kicker').textContent, lines: one('h1').innerHTML, text: one('.subhead').textContent, link:'services', action: explore.textContent },
    { label:'For schools', lines:'School life,<br><em>on film.</em>', text:'Show families what a day at your school feels like with campus films and admissions campaigns.', link:'schools', action:'For schools' },
    { label:'For businesses', lines:'Your brand<br><em>in motion.</em>', text:'Show customers the craft behind your work with product films, social content and targeted ads.', link:'businesses', action:'For businesses' }
  ];
  function slide(n) {
    n = (n+stories.length) % stories.length;
    if (index === n) return;
    index = n;
    const story = stories[index];
    one('#kicker').textContent = story.label;
    one('h1').innerHTML = story.lines;
    one('.subhead').textContent = story.text;
    explore.href = '#' + story.link;
    explore.textContent = story.action;
    photos.forEach((img,i)=>img.classList.toggle('visible', i===n));
    dots.forEach((dot,i)=>dot.setAttribute('aria-pressed', String(i===n)));
    if (!reduceMotion.matches) intro.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:570,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  dots.forEach((dot,i) => dot.addEventListener('click',()=>slide(i)));
  all('.steppers > button').forEach((b,i)=>b.addEventListener('click',()=>slide(index+(i ? 1 : -1))));
  hero.addEventListener('keydown',e=>{
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      slide(index + (e.key==='ArrowRight' ? 1 : -1));
      if (dots.includes(document.activeElement)) dots[index].focus();
    }
  });
  let touch = null;
  hero.addEventListener('touchstart', e=>{touch=e.touches.length===1 ? e.touches[0] : null;},{passive:true});
  hero.addEventListener('touchend', e=>{
    if (!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.8) slide(index+(dx>0?-1:1));
    touch = null;
  },{passive:true});
  // Both scenes stay in the document. Only the area between the hero and
  // services is pinned. We never cancel wheel, touch or keyboard scrolling.
  const lens = {
    enabled:false,distance:0,position:0,target:0,tick:0,last:0,
    art:one('.hero-art'),content:one('.hero-content'),controls:one('.carousel-controls'),
    edge:one('.lens-edge'),gallery:one('.wrap',destination),spacer:one('.lens-distance')
  };
  const clampUnit = n => Math.max(0,Math.min(1,n));
  function ramp(start,end,value) {
    const x=clampUnit((value-start)/(end-start));
    return x*x*(3-2*x);
  }
  function configureLens() {
    const wasEnabled=lens.enabled;
    const previousDistance=lens.distance;
    // Short landscape windows use the normal page so all actions can scroll into view.
    lens.enabled=!reduceMotion.matches && innerHeight>=500 &&
      CSS.supports('position','sticky') && CSS.supports('clip-path','ellipse(1px 1px at 0 0)');
    sequence.classList.toggle('with-lens',lens.enabled);
    if (lens.enabled && (!lens.spacer.offsetHeight || hero.offsetHeight>innerHeight+60)) {
      lens.enabled=false;
      sequence.classList.remove('with-lens');
    }
    cancelAnimationFrame(lens.tick);
    lens.tick=0;
    if (!lens.enabled) {
      if(wasEnabled) {
        [hero,lens.art,lens.edge,lens.content,lens.controls,lens.gallery,destination,...photos].forEach(el=>el.removeAttribute('style'));
        hero.classList.remove('entered','departed','started');
        destination.classList.remove('clipped','ready');
        if (window.scrollY>=previousDistance && window.scrollY<previousDistance+30)
          destination.scrollIntoView({behavior:'instant'});
      }
      return;
    }

    // Map the optical centre and inner glass radii from the full 1774 × 887
    // photograph through object-fit: cover and the current responsive crop.
    const camera=photos[0], w=camera.clientWidth, h=camera.clientHeight;
    const fit=Math.max(w/1774,h/887);
    const [left,top]=getComputedStyle(camera).objectPosition.split(' ').map(v=>parseFloat(v)/100);
    lens.cx=(w-1774*fit)*left+1160*fit;
    lens.cy=(h-887*fit)*top+510*fit;
    lens.midX=w*.5;
    lens.midY=hero.offsetHeight*.5;
    lens.unit=fit;
    lens.distance=lens.spacer.offsetHeight;
    lens.cover=Math.hypot(w,Math.max(destination.offsetHeight,hero.offsetHeight))*.55;
    camera.style.setProperty('--cx',lens.cx+'px');
    camera.style.setProperty('--cy',lens.cy+'px');
    if(wasEnabled && lens.distance!==previousDistance && Math.abs(window.scrollY-previousDistance)<2) {
      window.scrollTo({top:lens.distance,behavior:'instant'});
    }
    requestLensFrame(window.scrollY,true);
    schedule();
  }
  function renderLens(p) {
    const {cx,cy,midX,midY,unit}=lens;
    const entered=p>.001, finished=p>=.965;
    const copyOut=ramp(0,.245,p);
    const pan=ramp(0,.60,p);
    const dx=(midX-cx)*pan, dy=(midY-cy)*pan;
    const compact=mobileView.matches;
    const zoom=compact ? 1+4.65*ramp(0,.91,p) : Math.exp(Math.min(2.03,p*(1.88+1.06*p)));
    const opacity=ramp(.405,.64,p);
    const exit=ramp(.60,.905,p);
    const frame=ramp(.38,.975,p);
    const clipped=p>.405 && p<.91;
    if(entered && !hero.classList.contains('started')) hero.classList.add('started');
    hero.classList.toggle('entered',entered);
    hero.classList.toggle('departed',finished);
    destination.classList.toggle('clipped',clipped);
    destination.classList.toggle('ready',p>.81);
    lens.controls.style.opacity=1-ramp(0,.15,p);
    lens.content.style.opacity=1-copyOut;
    lens.controls.style.visibility=p>=.15?'hidden':'';
    lens.content.style.visibility=p>=.245?'hidden':'';
    lens.content.style.transform=entered?'translate3d(0,'+(-64*copyOut)+'px,0)':'';
    // Each alternate film dissolves back into the studio lens on scroll.
    const blend=ramp(0,.24,p);
    photos[0].style.opacity=entered && index!==0?blend:'';
    for (let i=1;i<photos.length;i++)
      photos[i].style.opacity=entered && index===i?1-blend:'';
    photos[0].style.transform=entered && !finished?
      'translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')':'';
    lens.art.style.setProperty('--shade',1-ramp(.12,.40,p));
    lens.edge.style.opacity=ramp(.21,.56,p);
    hero.style.opacity=1-ramp(.65,.90,p);
    destination.style.opacity=opacity;
    if (clipped) {
      // The mask follows the glass before opening to the full screen.
      const opening=ramp(.36,.55,p);
      const radiusX=unit*98*zoom*opening, radiusY=unit*140*zoom*opening;
      const style=destination.style;
      const x=cx+dx, y=cy+dy;
      const rx=radiusX*(1-exit)+lens.cover*exit;
      const ry=radiusY*(1-exit)+lens.cover*exit;
      style.clipPath='ellipse('+rx+'px '+ry+'px at '+x+'px '+y+'px)';
      style.setProperty('--ring','translate3d('+(x-rx)+'px,'+(y-ry)+'px,0) scale('+(rx/256)+','+(ry/256)+')');
      style.setProperty('--glint',1-exit);
    } else {
      destination.style.clipPath='';
      destination.style.setProperty('--glint',0);
    }
    const start=compact ? .47 : .31;
    lens.gallery.style.transform=p<.975?'scale('+(start+(1-start)*frame)+')':'';
    lens.gallery.style.opacity=ramp(.445,.64,p);
  }
  function animateLens(now) {
    const dt=Math.min(64,Math.max(0,now-lens.last));
    lens.last=now;
    lens.position+=(lens.target-lens.position)*(1-Math.exp(-dt/(mobileView.matches ? 48 : 58)));
    if (Math.abs(lens.position-lens.target)<.00045) lens.position=lens.target;
    renderLens(lens.position);
    lens.tick=lens.position===lens.target?0:requestAnimationFrame(animateLens);
  }
  function requestLensFrame(y,snap=false) {
    if (!lens.enabled) return;
    lens.target=clampUnit(y/lens.distance);
    if (!snap && lens.position===lens.target && !lens.tick) return;
    if (snap || y>lens.distance*1.12) {
      cancelAnimationFrame(lens.tick);
      lens.tick=0;
      lens.position=lens.target;
      renderLens(lens.position);
    } else if(!lens.tick) {
      lens.last=performance.now()-8;
      lens.tick=requestAnimationFrame(animateLens);
    }
  }
  // Tabbing directly into the gallery should never leave focus behind a mask.
  destination.addEventListener('focusin',()=>{
    if(lens.enabled && lens.position<.95){
      window.scrollTo({top:lens.distance,behavior:'instant'});
      requestLensFrame(lens.distance,true);
    }
  });
  reduceMotion.addEventListener('change',configureLens);
  // Mobile browser toolbars resize the visual viewport while scrolling.
  // Remeasure only when the stable scene geometry has actually changed.
  let viewportWidth=innerWidth,viewportHeight=innerHeight;
  addEventListener('resize',()=>{
    if(mobileView.matches && viewportWidth===innerWidth &&
      Math.abs(innerHeight-viewportHeight)<155 && (innerHeight>=500)===(viewportHeight>=500)) return;
    viewportWidth=innerWidth;
    viewportHeight=innerHeight;
    configureLens();
  });
  // Browsers can apply a fragment scroll after deferred scripts finish.
  // Align a fresh deep link to the end of its pinned transition.
  addEventListener('pageshow',event=>{
    requestLensFrame(window.scrollY,true);
    const hash=location.hash;
    if(!event.persisted && ['#services','#schools','#businesses'].includes(hash)) {
      requestAnimationFrame(()=>{
        if(location.hash===hash) follow(hash,false);
      });
    }
  });
  configureLens();
  const journey=setupJourney(reduceMotion,ramp);
  if(document.fonts) document.fonts.ready.then(configureLens);
  if (location.hash) follow(location.hash,false);
  track();

  // Turn the image to the corresponding concept when an audience story opens.
  all('.audience').forEach(panel=>{
    const items=all('details',panel);
    const images=all('video',panel);
    function updateShot(){
      panel.classList.toggle('alternate',items[1].open);
      images.forEach((img,i)=>img.setAttribute('aria-hidden',String((i===1)!==items[1].open)));
    }
    items.forEach(item=>item.addEventListener('toggle',updateShot));
    updateShot();
  });

  const catalog = {
    production: {
      title:'Reel production',
      description:'From an annual day to a product launch, we plan the shots and film on location for a story that fits a phone screen.',
      offer:['Creative direction, script and shot list','On-site filming of people, events or products','Vertical edits for Instagram Reels and YouTube Shorts']
    },
    editing: {
      title:'Video editing',
      description:'Already have footage? We find the moments that tell your story and cut them into a short reel or a longer film.',
      offer:['Footage selection, pacing and transitions','Colour correction, sound clean-up and subtitles','Versions for social media, presentations and your website']
    },
    social: {
      title:'Social media management',
      description:'Give people a reason to follow along between big events. We build a calendar around your school term, business goals or launch dates.',
      offer:['Content planning for Instagram, Facebook and YouTube','Post design, captions, scheduling and publishing','Reports on reach, engagement and enquiries']
    },
    advertising: {
      title:'Ad campaigns',
      description:'Start with one goal, whether that’s more campus visits, bookings or product orders. We build and manage the campaign around it.',
      offer:['Audience research and media planning','Google and Meta ad setup, creative and copy','Budget monitoring, creative tests and conversion reporting']
    }
  };
  const detail = one('#service-info');
  const inquiry = one('#inquiry');
  const form = one('#brief');
  const fields = form.elements;
  const feedback = one('#feedback');
  const fallback = one('#copy-by-hand');
  const clearFeedback = () => {
    feedback.textContent = '';
    fallback.hidden = true;
    fallback.value = '';
  };
  all('dialog').forEach(dialog=>{
    one('[data-close]',dialog).addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{
      if(e.target!==dialog) return;
      const r = dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
    });
  });
  all('[data-service]').forEach(b=>b.addEventListener('click',()=>{
    const key = b.dataset.service;
    const item = catalog[key];
    one('#detail-name').textContent = item.title;
    one('#detail-description').textContent = item.description;
    one('#detail-img').src = one('.service[data-service="'+key+'"] img').src;
    one('#deliverables').replaceChildren(...item.offer.map(text => {
      const li = document.createElement('li');
      li.textContent=text;
      return li;
    }));
    one('[data-start]', detail).dataset.serviceChoice=key;
    detail.showModal();
    detail.scrollTop=0;
  }));

  const {email,phone} = window.studioContact;
  const number = phone.replace(/[^+\d]/g,'');
  const emailSet = !!email && !email.endsWith('.example');
  const phoneSet = number.replace(/\D/g,'').length >= 8 && !number.endsWith('0000000000');
  all('[data-email]').forEach(a=>{
    one('span',a).textContent=email;
    if (emailSet) a.href='mailto:'+email;
  });
  all('[data-phone]').forEach(a=>{
    one('span',a).textContent=phone;
    if (phoneSet) a.href='tel:'+number;
  });
  one('button[value="draft"]').hidden=!emailSet;
  one('#notice').textContent = emailSet
   ? 'Use your email app to review and send your brief. Nothing is submitted here.'
   : phoneSet ? 'Copy your brief to share with the studio. This form does not send a message.' : 'These contact details are placeholders. You can copy your brief to share later.';

  all('[data-start]').forEach(b=>b.addEventListener('click',()=>{
    menuState(false);
    if (detail.open) detail.close();
    if (b.dataset.start) fields.audience.value = b.dataset.start;
    else if (window.scrollY < hero.offsetHeight*.5 && index>0) fields.audience.value=stories[index].link;
    else if (!fields.organisation.value) fields.audience.value=audience;
    if (b.dataset.serviceChoice) fields.service.value=b.dataset.serviceChoice;
    clearFeedback();
    inquiry.showModal();
    inquiry.scrollTop=0;
  }));
  form.addEventListener('input', e => {
    clearFeedback();
    e.target.setCustomValidity('');
  });
  form.addEventListener('submit', async e=>{
    e.preventDefault();
    for (const field of [fields.organisation, fields.message]) {
      if(!field.value.trim()) {
        field.setCustomValidity('Please enter a few words.');
        field.reportValidity();
        return;
      }
    }
    const title = 'Project enquiry from '+fields.organisation.value.trim();
    const service = catalog[fields.service.value]?.title || fields.service.selectedOptions[0].textContent;
    const text = ['Hello Alpha Studios,','',title,fields.audience.value==='schools'?'School project':'Business project','Service — '+service,'',fields.message.value.trim()].join('\n');
    clearFeedback();
    if (e.submitter?.value==='draft' && emailSet) {
      location.href = 'mailto:'+email+'?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Project brief copied. You can paste it into a message.';
    } catch {
      feedback.textContent = 'Select and copy the brief below.';
      fallback.hidden = false;
      fallback.value = text;
      fallback.focus();
      fallback.select();
    }
  });
})();
