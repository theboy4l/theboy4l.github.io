/* NAVIGATION */

const links=[...document.querySelectorAll('.nav a[href^="#"]')];
const anchors=links.map(a=>document.querySelector(a.hash));

const mark=()=>{
  const m=innerHeight*.5;
  let currentIndex=0;
  let nearest=Infinity;

  anchors.forEach((s,i)=>{
    if(!s)return;
    const top=s.getBoundingClientRect().top;
    if(top<=m&&Math.abs(top)<nearest){
      currentIndex=i;
      nearest=Math.abs(top);
    }
  });

  links.forEach((a,i)=>{
    if(i===currentIndex){
      a.setAttribute('aria-current','location');
    }else{
      a.removeAttribute('aria-current');
    }
  });
};

links.forEach(a=>a.addEventListener('click',()=>{
  links.forEach(link=>{
    if(link===a)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}));

addEventListener('scroll',mark,{passive:true});
addEventListener('resize',mark);
addEventListener('hashchange',mark);
mark();


/* HERO IMAGE SCROLL */

const art=document.querySelector('.art');

if(art&&!matchMedia('(prefers-reduced-motion: reduce)').matches){

  addEventListener('scroll',()=>{
    art.style.transform='translateY('+Math.min(scrollY,innerHeight)*.15+'px)';
  },{passive:true});

}


/* HERO POINTER MOVEMENT */

const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero=document.querySelector('.hero');

if(hero&&art&&!calm&&matchMedia('(hover:hover) and (pointer:fine)').matches){

  const lines=[...document.querySelectorAll('.line')];

  hero.addEventListener('pointermove',e=>{

    const r=hero.getBoundingClientRect();

    const x=(e.clientX-r.left)/r.width-.5;
    const y=(e.clientY-r.top)/r.height-.5;

    art.style.translate=(-x*28)+'px '+(-y*28)+'px';

    lines.forEach((l,i)=>{
      l.style.translate=(x*(14+i*8))+'px '+(y*6)+'px';
    });

  });

  hero.addEventListener('pointerleave',()=>{

    art.style.translate='';

    lines.forEach(l=>{
      l.style.translate='';
    });

  });

}


/* SCROLL REVEAL */

if(!calm){

  const groups=[
    '.sec-head',
    '.work-title',
    '.about-label',
    '.about-title',
    '.about-photo',
    '.about-text',
    '.values li',
    '.contact h2',
    '.contact p',
    '.mail',
    '.social'
  ];

  const io=new IntersectionObserver(es=>{

    es.forEach(en=>{

      if(en.isIntersecting){
        en.target.classList.add('in');
        io.unobserve(en.target);
      }

    });

  },{
    threshold:.15,
    rootMargin:'0px 0px -6% 0px'
  });

  groups.forEach(g=>{

    document.querySelectorAll(g).forEach((el,i)=>{

      el.classList.add('rv');
      el.style.setProperty('--rd',(i%4)*.1+'s');

      io.observe(el);

    });

  });


  /* PROJECT NUMBER COUNTERS */

  const nums=[...document.querySelectorAll('[data-count]')];

  const co=new IntersectionObserver(es=>{

    es.forEach(en=>{

      if(!en.isIntersecting)return;

      co.unobserve(en.target);

      const el=en.target;
      const to=+el.dataset.count;
      const t0=performance.now();

      const tick=t=>{

        const p=Math.min((t-t0)/1300,1);

        el.textContent=Math.round(to*(1-Math.pow(1-p,3)));

        if(p<1)requestAnimationFrame(tick);

      };

      requestAnimationFrame(tick);

    });

  },{threshold:.6});

  nums.forEach(el=>{
    el.textContent='0';
    co.observe(el);
  });

}


/* SELECTED WORK CAROUSEL */

(()=>{

  const cards=[...document.querySelectorAll('.pcard')];
  const btns=[...document.querySelectorAll('.work-list button')];
  const descs=[...document.querySelectorAll('.wd')];
  const deck=document.querySelector('.deck');
  const n=cards.length;
  if(!n)return;

  let active=0;

  const set=i=>{

    active=(i+n)%n;

    if(!calm){
      const preview=cards[active].querySelector('.pcard-art');
      preview.classList.remove('is-animating');
      void preview.offsetWidth;
      preview.classList.add('is-animating');
      setTimeout(()=>preview.classList.remove('is-animating'),900);
    }

    cards.forEach((c,k)=>{
      const off=((k-active+n+1)%n)-1;   /* -1 = previous, 0 = active, 1 = next */
      c.dataset.pos=off===0?'active':(off<0?'prev':'next');
      c.tabIndex=off===0?0:-1;
    });

    btns.forEach((b,k)=>b.setAttribute('aria-current',String(k===active)));
    descs.forEach((d,k)=>d.classList.toggle('is-active',k===active));

  };

  set(0);

  btns.forEach((b,k)=>{
    b.addEventListener('click',()=>set(k));
    b.addEventListener('focus',()=>set(k));
  });

  /* hover also switches on devices that have a real pointer */
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){
    btns.forEach((b,k)=>b.addEventListener('mouseenter',()=>set(k)));
  }

  /* clicking a side card brings it forward; clicking the front card opens it */
  cards.forEach((c,k)=>{
    c.addEventListener('click',e=>{
      if(c.dataset.pos!=='active'){
        e.preventDefault();
        set(k);
      }
    });
  });

  /* swipe the deck on touch screens */
  let x0=null;

  deck.addEventListener('touchstart',e=>{
    x0=e.touches.length===1?e.touches[0].clientX:null;
  },{passive:true});

  deck.addEventListener('touchend',e=>{
    if(x0===null)return;
    const dx=e.changedTouches[0].clientX-x0;
    x0=null;
    if(Math.abs(dx)>40)set(active+(dx<0?1:-1));
  },{passive:true});

  /* left / right arrows while focus is inside the section */
  document.getElementById('work-panel').addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();set(active+1);}
    if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();set(active-1);}
  });

})();


/* CLOSER IMAGE: random pick that never repeats the last one shown */

(()=>{

  const img=document.getElementById('closer-img');
  const closerEl=document.querySelector('.closer');
  if(!img)return;

  const pics=['assets/images/dark-architecture.jpg','assets/images/shadow-facade.jpg'];
  const KEY='closerPic';

  /* preload everything so a swap never shows an empty frame */
  pics.forEach(p=>{const im=new Image();im.src=p;});

  const read=()=>{
    try{
      const v=parseInt(localStorage.getItem(KEY),10);
      return Number.isInteger(v)&&v>=0&&v<pics.length?v:-1;
    }catch(e){return -1}
  };

  const save=i=>{try{localStorage.setItem(KEY,String(i))}catch(e){}};

  /* random, but never the same one as `last` */
  const pickNext=last=>{
    const options=pics.map((_,i)=>i).filter(i=>i!==last);
    return options[Math.floor(Math.random()*options.length)];
  };

  let current=pickNext(read());
  img.src=pics[current];
  save(current);

  /* "Again": swap only once the closer is fully off-screen,
     and only after the new picture has loaded */
  const again=document.querySelector('.closer-repeat');

  if(again&&closerEl){

    again.addEventListener('click',()=>{

      const watcher=new IntersectionObserver(([en],o)=>{

        if(en.isIntersecting)return;   // still visible, keep waiting
        o.disconnect();

        current=pickNext(current);
        const next=new Image();
        next.src=pics[current];

        const apply=()=>{
          img.src=pics[current];
          save(current);
          document.dispatchEvent(new CustomEvent('closer:again'));
        };

        (next.decode?next.decode():Promise.reject()).then(apply,apply);

      },{threshold:0});

      watcher.observe(closerEl);

    });
  }

})();


/* CLOSER REVEAL */

const closer=document.querySelector('.closer');

if(closer&&!calm){

  const closerObserver=new IntersectionObserver((es,o)=>{

    if(es.some(en=>en.isIntersecting)){
      closer.classList.add('in');
      o.disconnect();
    }

  },{threshold:.3});

  closerObserver.observe(closer);

  /* replay the reveal for the new picture */
  document.addEventListener('closer:again',()=>{
    closer.classList.remove('in');
    closerObserver.observe(closer);
  });

}


/* MORPH INTO THE CLOSER (scroll-linked) */

(()=>{

  const closerEl=document.querySelector('.closer');
  const contactEl=document.querySelector('.contact');
  if(!closerEl||calm)return;

  const clamp=v=>Math.min(1,Math.max(0,v));
  const smooth=t=>t*t*(3-2*t);   /* soft start, soft landing */

  let ticking=false;

  const update=()=>{

    ticking=false;

    const vh=innerHeight;
    const top=closerEl.getBoundingClientRect().top;

    /* 0 when the panel's top edge is at the bottom of the screen,
       1 once it has risen to 40% down the screen */
    const p=smooth(clamp((vh-top)/(vh*.6)));

    closerEl.style.setProperty('--p',p.toFixed(3));
    if(contactEl)contactEl.style.setProperty('--cp',(1-p).toFixed(3));

  };

  const onScroll=()=>{
    if(ticking)return;
    ticking=true;
    requestAnimationFrame(update);
  };

  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onScroll);
  update();

})();


/* CLOSER IMAGE: right edge lines up with the GitHub link in the nav */

(()=>{

  const closerEl=document.querySelector('.closer');
  const gh=document.querySelector('.nav .ext');
  if(!closerEl||!gh)return;

  /* extra space (in px) to keep between the image and the GitHub link's edge; 0 = flush with it */
  const EXTRA_GAP=0;

  const align=()=>{

    const r=gh.getBoundingClientRect();

    /* GitHub link hidden (phones): fall back to the default position */
    if(!r.width){
      closerEl.style.removeProperty('--closer-x');
      return;
    }

    const pad=parseFloat(getComputedStyle(closerEl.querySelector('.closer-inner')).paddingLeft)||0;
    const size=closerEl.querySelector('.closer-art').getBoundingClientRect().width;

    /* image left starts at the padding edge, so shift = link's right edge - padding - image width */
    closerEl.style.setProperty('--closer-x',Math.max(0,r.right-pad-size-EXTRA_GAP).toFixed(1)+'px');

  };

  align();

  /* measure again right as the closer comes into view, so the final
     position is always based on the nav as it looks at that moment */
  new IntersectionObserver(align).observe(closerEl);
  addEventListener('resize',align);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(align);
  addEventListener('load',align);

})();


/* SLIDING SECTIONS: each section pins and the next slides over it */

(()=>{

  if(calm)return;

  const slides=[...document.querySelectorAll('.stack-panel')];
  const flowPanels=[...document.querySelectorAll('.flow-panel')];
  const closerEl=document.querySelector('.closer');
  if(!slides.length||!closerEl)return;

  document.documentElement.classList.add('stack');

  const all=[...document.querySelectorAll('.stack-panel,.flow-panel,.closer')];
  const clamp=v=>Math.min(1,Math.max(0,v));

  /* Match the stable CSS small-viewport unit used by the panels. Reading
     innerHeight here makes sticky offsets jump as mobile browser controls
     expand or collapse while scrolling. */
  const viewportProbe=document.createElement('div');
  viewportProbe.setAttribute('aria-hidden','true');
  viewportProbe.style.cssText='position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;';
  document.documentElement.append(viewportProbe);

  const viewportHeight=()=>viewportProbe.getBoundingClientRect().height||document.documentElement.clientHeight||innerHeight;

  /* a section taller than the screen pins only once its bottom reaches the
     bottom of the screen, so none of its content gets cut off */
  const layout=()=>{
    const vh=viewportHeight();
    slides.forEach(el=>{
      el.style.top=Math.min(0,vh-el.offsetHeight)+'px';
    });
  };

  let ticking=false;

  const update=()=>{

    ticking=false;

    const vh=viewportHeight();
    slides.forEach(el=>{
      const next=all[all.indexOf(el)+1];
      if(!next)return;
      const t=next.getBoundingClientRect().top;
      el.style.setProperty('--cover',clamp(1-t/vh).toFixed(3));
    });

    flowPanels.forEach(el=>{
      const r=el.getBoundingClientRect();
      const p=clamp((vh-r.top)/(vh+r.height));
      el.style.setProperty('--flow-shift',((.5-p)*24).toFixed(1)+'px');
    });

  };

  const onScroll=()=>{
    if(ticking)return;
    ticking=true;
    requestAnimationFrame(update);
  };

  layout();
  update();

  addEventListener('scroll',onScroll,{passive:true});

  addEventListener('resize',()=>{layout();onScroll();});
  addEventListener('load',()=>{layout();onScroll();});

  if(document.fonts&&document.fonts.ready){
    document.fonts.ready.then(()=>{layout();onScroll();});
  }

  if('ResizeObserver' in window){
    const ro=new ResizeObserver(()=>{layout();onScroll();});
    slides.forEach(el=>ro.observe(el));
  }

})();


/* CONTACT DIALOG */

const dlg=document.getElementById('contact-dialog');

/* DIALOG IMAGE: a different random picture each time it opens */

const dlgPic=document.getElementById('dlg-pic');
const dlgPics=['assets/images/hero-architecture.jpg','assets/images/dark-architecture.jpg','assets/images/shadow-facade.jpg'];
let dlgCurrent=0; /* the HTML starts on assets/images/hero-architecture.jpg */

dlgPics.forEach(p=>{const im=new Image();im.src=p;});

const nextDialogPic=()=>{

  if(!dlgPic)return;

  const options=dlgPics.map((_,i)=>i).filter(i=>i!==dlgCurrent);
  dlgCurrent=options[Math.floor(Math.random()*options.length)];

  dlgPic.src=dlgPics[dlgCurrent];
  dlgPic.classList.toggle('zoom',dlgPics[dlgCurrent]==='assets/images/hero-architecture.jpg');

};

if(dlg&&typeof dlg.showModal==='function'){

  document.querySelectorAll('[data-open-contact]').forEach(a=>{

    a.addEventListener('click',e=>{
      e.preventDefault();
      nextDialogPic();
      dlg.showModal();
    });

  });

  dlg.querySelector('.modal-close').addEventListener('click',()=>{
    dlg.close();
  });

  dlg.addEventListener('click',e=>{
    if(e.target===dlg)dlg.close();
  });

}
