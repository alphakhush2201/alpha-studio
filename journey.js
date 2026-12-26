// The page keeps native scrolling. The same shot fills a wide frame, then
// settles in its own grid column without changing the image proportions.
function setupJourney(reduced, ramp) {
  'use strict';
  const one = (selector,root=document) => root.querySelector(selector);
  const all = (selector,root=document) => [...root.querySelectorAll(selector)];
  const mix = (a,b,t) => a + (b-a)*t;
  const px = n => n.toFixed(2)+'px';
  const compact = matchMedia('(max-width:760px), (max-aspect-ratio:11/10)');
  const canPin = matchMedia('screen and (min-height:500px)');
  const supports = CSS.supports('position','sticky') && CSS.supports('clip-path','inset(0 round 10px)');
  const chapters = all('.audience').map((article,i)=>{
    const stage = one('.feature-stage',article);
    const shot = one('.shot',stage);
    const pictures = all('video',shot).map((img,j)=>({
      img, ratio: +img.getAttribute('width') / +img.getAttribute('height'),
      // Horizontal subject positions in the two alternate shots per scene.
      focal: i===0 ? [.505,.51][j] : [.575,.65][j]
    }));
    return {
      article,stage,shot,pictures,school:i===0,
      slot:one('.feature-image',stage),title:one('.scene-title',stage),
      copy:one('.feature-info',stage),rows:all('.feature-info>*',stage)
    };
  });
  const home=one('#home'), gallery=one('.service-grid'), heading=one('.section-head');
  const about=one('#about'), studio=one('.studio-shot'), bio=all('.about-inner>*');
  const cta=one('.footer-cta'), talk=one('em',cta), title=one('h2',cta);
  const start=one('button',cta), mark=one('.imprint'), directory=one('.footer-directory');
  const groups=all('.footer-connect,.shortcuts>div');
  const managed=[gallery,...heading.children,about,studio,...bio,title,talk,start,mark,...groups];
  for(const c of chapters) managed.push(c.stage,c.shot,c.title,c.copy,...c.rows,...c.pictures.map(pic=>pic.img));
  let running=false,phone=false,vh,limit,at,frame=0,last=0,current=0,target=0;
  let previous=-Infinity;
  let viewportWidth=0;
  const sections={};

  function landing(id) {
    const {article,stage}=chapters.find(c=>c.article.id===id);
    return scrollY + article.getBoundingClientRect().top + article.offsetHeight-stage.offsetHeight;
  }
  function measure() {
    const useMotion=supports && canPin.matches && !reduced.matches;
    if(running!==useMotion) {
      running=useMotion;
      document.body.classList.toggle('in-motion',running);
      if(!running) {
        cancelAnimationFrame(frame);
        frame=0;
        managed.forEach(node=>node.removeAttribute('style'));
        chapters.forEach(c=>c.stage.classList.remove('settled'));
      }
    }
    phone=compact.matches;
    viewportWidth=innerWidth;
    const y=scrollY;
    vh=innerHeight;
    limit=Math.max(0,document.documentElement.scrollHeight-vh);
    const top=el=>el.getBoundingClientRect().top+y;
    at={services:top(home)+home.offsetHeight,head:top(heading),about:top(about),
        footer:top(cta),directory:top(directory)};
    Object.assign(sections,{head:at.head,about:at.about,business:top(chapters[1].article)});
    if(!running) return;
    for(const c of chapters) {
      const view=c.stage.getBoundingClientRect(), slot=c.slot.getBoundingClientRect();
      c.top=top(c.article);
      c.travel=Math.max(1,c.article.offsetHeight-c.stage.offsetHeight);
      c.width=view.width;
      c.height=view.height;
      c.final={x:slot.left-view.left,y:slot.top-view.top,w:slot.width,h:slot.height};
      c.openTop=phone && c.school ? Math.min(80,vh*.091) : 0;
      c.openHeight=phone ? Math.min(vh*.72,c.width*(c.school ? 1.07 : 1.37),c.height) : Math.min(vh,c.height);
      c.labelSpace=c.rows[1].offsetTop-c.rows[0].offsetTop;
      c.stage.style.setProperty('--title-y',px(c.openTop+c.openHeight-Math.min(c.openHeight*.22,c.width*.215)));
      c.stage.style.setProperty('--photo-height',px(c.openTop+c.openHeight));
    }
    update(y,true);
  }

  function compose(c,y) {
    const {width:w,height:h,openHeight:oh,final:slot,travel,school}=c;
    const dist=y-c.top, p=dist/travel;
    const opening=ramp(-1,0,dist/vh);
    const close=ramp(0,.95,p);
    const incoming=(1-opening);
    const inset=w*(phone ? .094 : .073)*incoming;
    const x=mix(inset,slot.x,close);
    const top=mix(c.openTop+inset*.6,slot.y,close);
    const width=mix(w-2*inset,slot.w,close);
    const height=mix(oh-1.2*inset,slot.h,close);
    const rounding=(phone ? 32 : 26)*incoming+(phone ? 21 : 26)*close;
    const bounds=[top,w-width-x,h-height-top,x].map(n=>px(Math.max(0,n))).join(' ');
    c.shot.style.clipPath='inset('+bounds+' round '+px(rounding)+')';
    c.shot.style.setProperty('--shade',1-ramp(.08,.8,p));
    for (const {img,ratio,focal} of c.pictures) {
      const iw=Math.max(width,height*ratio)*(1+(school ? .035 : .18)*incoming+(school ? 0 : .046)*(1-close));
      const ih=iw/ratio;
      const tx=Math.min(x,Math.max(x+width-iw,x+width*.5-iw*focal));
      const ty=top+(height-ih)*(school ? .04 : .53);
      img.style.transform='translate3d('+px(tx)+','+px(ty)+',0) scale('+(iw/w).toFixed(6)+')';
    }
    const away=ramp(0,.43,p);
    c.title.style.opacity=ramp(-.88,-.28,dist/vh)*(1-away);
    c.title.style.transform='translate3d(0,calc(-50% + '+px(42*(1-opening)-44*away)+'),0)';
    const shift=top+height-slot.y-slot.h-c.labelSpace*(1-close);
    // Keep type fully inside the space beside the moving crop.
    const gutter=school ? w-slot.w-slot.x : slot.x;
    const room=(school ? x : w-x-width)-gutter-18;
    const scale=Math.min(1,Math.max(.25,room/slot.w));
    c.copy.style.transformOrigin=school ? 'left center' : 'right center';
    c.copy.style.transform=phone ? 'translate3d(0,'+px(shift)+',0)' : scale<1 ? 'scale('+scale+')' : '';
    c.rows.forEach((row,i)=>{
      const visible=phone
        ? (i===0 ? ramp(.49,.9,p) : ramp(-.47+i*.045,.05+i*.05,dist/vh))
        : ramp(.415+i*.034,.745+i*.036,p);
      row.style.opacity=visible;
      const dx=(school ? -1 : 1)*(phone ? 0 : 30)*(1-visible);
      row.style.transform=visible===1 ? '' : 'translate3d('+px(dx)+','+px(32*(1-visible))+',0)';
    });
    c.stage.classList.toggle('settled',p>=.855);
  }

  function rise(node,progress,distance) {
    node.style.opacity=progress;
    node.style.transform=progress===1 ? '' : 'translate3d(0,'+px((1-progress)*distance)+',0)';
  }
  function draw(y,force) {
    // Leave distant sections untouched while the camera sequence is active.
    if(force || (Math.min(previous,y)<at.head && Math.max(previous,y)>at.services-vh)) {
      const exit=ramp(.08,.98,1+(y-at.services)/vh);
      gallery.style.transform=exit ? 'scale('+(1-.065*exit)+')' : '';
      gallery.style.opacity=1-.52*exit;
      const intro=1+(y-at.head)/vh;
      rise(heading.firstElementChild,ramp(.08,.47,intro),50);
      rise(heading.lastElementChild,ramp(.14,.52,intro),37);
    }
    for(const c of chapters) {
      // Skip settled offscreen chapters until the user scrolls back.
      const phase=y<c.top-vh ? -1 : y>=c.top+c.travel ? 1 : 0;
      if(force || !phase || phase!==c.phase) compose(c,y);
      c.phase=phase;
    }
    // Let the outgoing copy settle back while the incoming shot opens.
    if(phone) {
      const leaving=ramp(.05,.84,1+(y-sections.business)/vh);
      const outgoing=chapters[0];
      if(y>=outgoing.top+outgoing.travel) {
        outgoing.copy.style.transform=leaving?'translate3d(0,'+px(36*leaving)+',0) scale('+(1-.055*leaving)+')':'';
        outgoing.copy.style.transformOrigin='center bottom';
      }
      outgoing.copy.style.opacity=1-.48*leaving;
    } else chapters[0].copy.style.opacity='';
    const furthest=Math.max(y,previous);
    previous=y;
    if(!force && furthest<at.about-1.05*vh) return;
    const visible=1+(y-at.about)/vh;
    const open=ramp(-.04,.79,visible);
    const move=ramp(0,1.86,visible);
    about.style.clipPath=open===1 ? '' : 'inset(0 '+(7*(1-open))+'% round '+px(35*(1-open))+')';
    studio.style.transform='translate3d(0,'+((move-.5)*8)+'%,0) scale('+(1.27-.16*open)+')';
    bio.forEach((item,i)=>rise(item,ramp(.10+i*.051,.55+i*.058,visible),45+i*5));

    // Cap the animation end point so the last row is readable even on a
    // very tall screen where the footer never reaches the top.
    if(!force && furthest<at.footer-vh) return;
    const end=(where,from,to)=>ramp(where-vh*from,Math.min(limit-8,where-vh*to),y);
    rise(title,end(at.footer,.98,.58),55);
    rise(talk,end(at.footer,.91,.48),45);
    rise(start,end(at.footer,.86,.43),36);
    rise(mark,end(at.directory,1.13,.72),35);
    groups.forEach((el,i)=>rise(el,end(at.directory,.99-i*.066,.55-i*.06),34+i*6));
  }
  function advance(time) {
    const dt=Math.min(80,Math.max(0,time-last));
    last=time;
    current+=(target-current)*(1-Math.exp(-dt/(phone ? 54 : 46)));
    if(Math.abs(current-target)<.18) current=target;
    draw(current,false);
    frame=current===target ? 0 : requestAnimationFrame(advance);
  }
  function update(y,immediate=false) {
    if(!running) return;
    target=Math.min(limit,Math.max(0,y));
    if(immediate || Math.abs(target-current)>vh*.72 || (Math.max(current,target)<at.services-vh && !frame)) {
      cancelAnimationFrame(frame);
      frame=0;
      current=target;
      if(immediate || current>=at.services-vh || previous>=at.services-vh) draw(current,true);
    } else if(!frame && target!==current) {
      last=performance.now()-8;
      frame=requestAnimationFrame(advance);
    }
  }
  for(const c of chapters) {
    c.copy.addEventListener('focusin',event=>{
      if(!running || c.stage.classList.contains('settled') || !event.target.matches(':focus-visible')) return;
      const y=landing(c.article.id);
      window.scrollTo({top:y,behavior:'instant'});
      update(y,true);
    });
  }
  measure();
  if('ResizeObserver' in window) {
    const observer=new ResizeObserver(measure);
    [home,heading,about,one('footer'),...chapters.map(c=>c.stage)].forEach(element=>observer.observe(element));
  }
  addEventListener('resize',()=>{
    if(phone && viewportWidth===innerWidth && Math.abs(vh-innerHeight)<155 && running===(!reduced.matches && supports && canPin.matches)) return;
    measure();
  });
  addEventListener('pageshow',measure);
  reduced.addEventListener('change',measure);
  if(document.fonts) document.fonts.ready.then(measure);
  return {landing,update,sections};
}
