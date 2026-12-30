(()=>{
'use strict';
const $=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)];
const on=(s,f,el=document)=>$(s,el)?.addEventListener('click',f);
const read=(key)=>{try{return localStorage.getItem('momo-studio:'+key)}catch{return null}};
const save=(key,v)=>{try{localStorage.setItem('momo-studio:'+key,v)}catch{}};
const langButton=$('#language');
let lang=read('lang')==='zh'?'zh':'en';
const word=(a,b)=>lang==='en'?b:a;
function translate(root=document){
  for(const el of all('[data-en]',root)){
    if(el.textContent!==el.dataset[lang])el.textContent=el.dataset[lang];
  }
  for(const el of all('[data-label-en]',root)){
    const label=word(el.dataset.labelZh,el.dataset.labelEn);
    el.setAttribute('aria-label',label);
    if(el.hasAttribute('title'))el.title=label;
  }
}
function language(){
  document.documentElement.lang=lang==='en'?'en':'zh-CN';
  translate();
  langButton.lang=word('en','zh-CN');
  langButton.textContent=word('EN','中');
  langButton.setAttribute('aria-label',word('English','切换为中文'));
  document.dispatchEvent(new Event('studiolanguagechange'));
}
on('#language',()=>{lang=word('en','zh');save('lang',lang);language()});
language();
// Check for language changes made in other tabs.
addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  const saved=read('lang');
  if((saved==='zh'||saved==='en')&&lang!==saved){lang=saved;language()}
});
on('#print',()=>window.print());
if(!$('.cover'))return;
const body=document.body,nav=$('.nav'),mobile=$('#mobileNav'),burger=$('#mobileMenu'),detail=$('#detail'),zoom=$('#zoom'),content=$('#case');
const cv=$('#resume-view'),cvLinks=all('a[href="#resume"]');
const system=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>body.classList.contains('quiet');
function motion(quiet){
  body.classList.toggle('quiet',quiet);
  $('#pause').setAttribute('aria-pressed',String(quiet));
  window.dispatchEvent(new Event('motionchange'));
}
motion(system.matches||read('pause')==='true');
on('#pause',()=>{const quiet=!reduced();save('pause',String(quiet));motion(quiet)});
system.addEventListener?.('change',()=>motion(system.matches||read('pause')==='true'));
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function time(){if(!document.hidden)$('#clock').textContent=clock.format(new Date())}
time();setInterval(time,1000);
function sound(detail){document.dispatchEvent(new CustomEvent('studiocue',{detail}))}
function lock(){
  const locked=!mobile.hidden||detail.open||!cv.hidden;
  if(locked===body.classList.contains('locked'))return;
  body.classList.toggle('locked',locked);
  window.dispatchEvent(new Event('overlaychange'));
}
function menu(open){
  if(open===mobile.hidden)sound(open?'open':'close');
  burger.setAttribute('aria-expanded',String(open));mobile.hidden=!open;nav.classList.toggle('open',open);lock();
  $('main').inert=$('footer').inert=open||!cv.hidden;
  cv.inert=open;
}
on('#mobileMenu',()=>menu(mobile.hidden));
all('#mobileNav a,.nav a').forEach(el=>el.addEventListener('click',()=>menu(false)));
addEventListener('keydown',e=>{
  if(e.key!=='Escape'||detail.open||e.repeat)return;
  if(!mobile.hidden){menu(false);burger.focus()}
  else if(!cv.hidden)leaveResume();
});
addEventListener('resize',()=>{if(innerWidth>760&&!mobile.hidden)menu(false)});
const links=all('.nav nav a'),sections=links.map(a=>$(a.hash));
let y=0,scheduled=false;
function scroll(){
  scheduled=false;const v=Math.max(0,cv.hidden?window.scrollY:cv.scrollTop);
  nav.classList.toggle('pinned',v>32);
  if(!cv.hidden||Math.abs(v-y)>5||v===0){nav.classList.toggle('tucked',cv.hidden&&v>innerHeight*.67&&v>y&&!reduced());y=v}
  let at=-1;
  if(cv.hidden)sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<=innerHeight*.35)at=i});
  links.forEach((a,i)=>i===at?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
function req(){if(!scheduled){scheduled=true;requestAnimationFrame(scroll)}}
addEventListener('scroll',req,{passive:true});
cv.addEventListener('scroll',req,{passive:true});
addEventListener('resize',req);scroll();

const gallery=$('.gallery'),viewBtns=all('[data-view]'),point=$('#point'),peek=$('#peek');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
function hide(){point.classList.remove('live');peek.classList.remove('live')}
function mode(value,animate){
  hide();gallery.dataset.mode=value;viewBtns.forEach(b=>b.setAttribute('aria-pressed',String(value===b.dataset.view)));
  if(animate){
    gallery.classList.remove('changing');void gallery.offsetWidth;gallery.classList.add('changing');
    setTimeout(()=>gallery.classList.remove('changing'),610);
  }
}
mode(read('view')==='index'?'index':'gallery',false);
viewBtns.forEach(btn=>btn.addEventListener('click',()=>{save('view',btn.dataset.view);mode(btn.dataset.view,true)}));
function cursor(e,kind,el){
  if(!fine.matches||e.pointerType==='touch'||innerWidth<=760||reduced()||detail.open||e.buttons){hide();return}
  const list=kind==='project'&&gallery.dataset.mode==='index';
  const spin=kind==='sculpture';
  if(list && peek.dataset.preview!==el.dataset.key){
    const copy=$('.art',el).cloneNode(true);
    peek.replaceChildren(copy);peek.dataset.preview=el.dataset.key;
  }
  peek.classList.toggle('live',list);
  point.classList.toggle('spinHint',spin);
  point.classList.toggle('previewBadge',list);
  let x=e.clientX+(spin?48:0),y=e.clientY+(spin?23:0);
  if(list){
    // Anchor the open icon to the preview without clipping it.
    const w=peek.offsetWidth,h=peek.offsetHeight;
    const sx=w*.54+9,sy=h*.57+9;
    const cx=Math.max(sx,Math.min(innerWidth-sx,e.clientX));
    const cy=innerHeight>sy*2?Math.max(sy,Math.min(innerHeight-sy,e.clientY)):innerHeight/2;
    peek.style.left=cx+'px';peek.style.top=cy+'px';
    x=cx+w*.39;y=Math.min(innerHeight-39,cy+h*.277);
  }
  point.style.left=x+'px';point.style.top=y+'px';
  point.classList.add('live');
}
for(const el of all('.sculpture,.project,.portrait')){
  const kind=el.classList[0];
  el.addEventListener('pointermove',e=>{
    const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1;
    if(kind==='portrait'){
      if(fine.matches&&e.pointerType!=='touch'&&!reduced())el.style.setProperty('--pr',x.toFixed(3));
      return;
    }
    if(kind==='project'&&fine.matches&&!reduced()){el.style.setProperty('--px',x.toFixed(3));el.style.setProperty('--py',y.toFixed(3))}
    cursor(e,kind,el);
  });
  el.addEventListener('pointerdown',hide);
  el.addEventListener('pointerleave',()=>{hide();['--px','--py','--pr'].forEach(k=>el.style.removeProperty(k))});
}
addEventListener('scroll',hide,{passive:true});addEventListener('blur',hide);
// On touchscreens play a single response when a cover enters the viewport.
if('IntersectionObserver' in window){
  const touch=matchMedia('(hover:none), (pointer:coarse)');
  const tiles=all('.gallery .project');
  const watcher=new IntersectionObserver(entries=>{
    for(const {target,intersectionRatio} of entries){
      const play=touch.matches&&!reduced()&&intersectionRatio>=.48;
      target.classList.toggle('previewing',play);
    }
  },{threshold:[0,.48]});
  tiles.forEach(tile=>watcher.observe(tile));
  window.addEventListener('motionchange',()=>{
    for(const tile of tiles){tile.classList.remove('previewing');watcher.unobserve(tile);watcher.observe(tile)}
  });
}

// The two echoes are stills. Only the centre layer decodes video.
// Cross-fade a decoded still into the first moving frame. Low power mode
// and reduced motion keep the same composition without a blank video.
function initPortrait(){
  const film=$('#portrait-film');
  if(!film)return;
  const host=film.parentElement,still=new Image();
  still.className='poster';still.alt='';still.draggable=false;still.src=film.poster;
  film.before(still);
  const observe='IntersectionObserver' in window;
  let visible=!observe,failed=false,ready=still.complete,shown=false,retry=false;
  if(observe&&!reduced()&&!system.matches)host.classList.add('waiting');
  function show(){
    if(shown||!visible||!ready)return;
    shown=true;
    host.classList.add('arrived');
    host.classList.remove('waiting');
    all('.echo',host).forEach((echo,i)=>animate(echo,[
      {translate:(i?-8:8)+'% 0',opacity:0},
      {translate:(i?2:-2)+'% 0',offset:.7},
      // End on the layer's CSS opacity without a brighter intermediate frame.
      {translate:'0 0'}
    ],560,40));
  }
  function sync(){
    show();
    if(failed)return;
    if(!visible||reduced()||document.hidden||body.classList.contains('locked')){
      film.pause();return;
    }
    if(film.paused)film.play().catch(error=>{
      if(error.name==='NotAllowedError'){
        if(!retry){
          retry=true;
          document.addEventListener('click',()=>{retry=false;sync()},{once:true});
        }
      }else if(error.name!=='AbortError')fallback();
    });
  }
  function fallback(){
    if(failed)return;
    failed=true;host.classList.remove('has-frame');film.remove();show();
  }
  const loaded=()=>{ready=true;show()};
  still.addEventListener('load',loaded,{once:true});
  still.addEventListener('error',loaded,{once:true});
  film.muted=true;
  film.addEventListener('playing',()=>{
    if(failed)return;
    loaded();host.classList.add('has-frame');
  });
  film.addEventListener('error',fallback,{once:true});
  if(film.error||!film.canPlayType('video/mp4'))fallback();
  if(observe){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;sync();
    },{rootMargin:'0px 0px -3% 0px'}).observe(host);
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('motionchange',sync);
  window.addEventListener('overlaychange',sync);
  sync();
}
// Keep the lens aligned when labels, layout, or selection change.
function lens(group,signal){
  group.setAttribute('data-glide','');
  let last=null;
  const align=()=>{
    const item=$(':scope > :is([aria-pressed=true]:not(#pause),[aria-selected=true])',group);
    if(!item||!group.clientWidth)return;
    if(last&&last!==item&&!reduced()&&!system.matches){
      group.classList.remove('liquid');
      void group.offsetWidth;
      group.classList.add('liquid');
    }
    last=item;
    for(const [key,n] of Object.entries({gx:item.offsetLeft,gy:item.offsetTop,gw:item.offsetWidth,gh:item.offsetHeight})){
      group.style.setProperty('--'+key,n+'px');
    }
  };
  const mutation=new MutationObserver(align);
  mutation.observe(group,{attributes:true,attributeFilter:['aria-pressed','aria-selected'],subtree:true});
  const size=new ResizeObserver(align);
  size.observe(group);all('button',group).forEach(item=>size.observe(item));
  signal?.addEventListener('abort',()=>{mutation.disconnect();size.disconnect()},{once:true});
  align();requestAnimationFrame(()=>group.classList.add('settled'));
}
all('.knobs,.switchview').forEach(el=>lens(el));
const moving=new Set();
function animate(el,frames,duration=350,delay=0,easing='cubic-bezier(.18,.86,.2,1)'){
  if(!el?.animate||reduced()||system.matches)return;
  const fx=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  moving.add(fx);
  fx.onfinish=fx.oncancel=()=>moving.delete(fx);
}
addEventListener('motionchange',()=>{
  if(reduced())for(const fx of moving)fx.cancel();
  req();
});
initPortrait();
const lift=[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}];
const readerLift=[{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}];
const readerEase='cubic-bezier(.3,.08,.25,1)';
function enterModule(target,root){
  if(target.matches('.roles,.figures')){
    [...target.children].forEach((row,i)=>root
      ?animate(row,readerLift,455,i*45,readerEase)
      :animate(row,lift,325,i*45));
  }else if(!root){
    animate(target,lift,355);
  }else if(root===cv){
    animate(target,lift,415,0,readerEase);
  }else if(target.matches('.reel,.casebody > .feature')){
    const hero=target.matches('.feature');
    animate(target,[
      {opacity:0,translate:'0 14px',clipPath:hero?'inset(4% 3% round 26px)':'inset(3% 0 0 round 14px)'},
      {opacity:1,translate:'0 0',clipPath:'inset(0 round 0)'}
    ],540,30,readerEase);
  }else{
    animate(target,readerLift,500,0,readerEase);
    if(target.matches('.note'))animate($('.motif path:last-child',target),[
      {strokeDasharray:'1',strokeDashoffset:1,opacity:.25,scale:'.83'},
      {strokeDasharray:'1',strokeDashoffset:0,opacity:1,scale:'1'}
    ],480,100);
  }
}
function reveal(items,root=null,signal){
  if(!items.length||!('IntersectionObserver'in window)||reduced()||system.matches)return;
  const pending=new Set(items);
  let watcher,compact,resize,margin;
  function stop(){
    watcher?.disconnect();compact?.disconnect();resize?.disconnect();
    for(const el of pending)el.removeAttribute('data-entering');
    pending.clear();
  }
  function enter(entries,observer){
    if(observer!==watcher&&observer!==compact)return;
    for(const {target,isIntersecting,intersectionRatio} of entries){
      if(!isIntersecting||(observer===compact&&intersectionRatio<.9)||!pending.delete(target))continue;
      watcher.unobserve(target);compact?.unobserve(target);
      target.removeAttribute('data-entering');
      enterModule(target,root);
    }
    if(!pending.size)stop();
  }
  function observe(){
    if(!pending.size)return;
    // Measure the actual reader height, including when a phone rotates.
    const fraction=root===cv ? .15 : .2;
    const inset=root?Math.round(Math.min(root.clientHeight*fraction,210)):0;
    const next=root?'0px 0px -'+inset+'px 0px':'0px 0px -4% 0px';
    if(next===margin)return;
    margin=next;
    watcher?.disconnect();
    watcher=new IntersectionObserver(enter,{root,rootMargin:margin});
    for(const el of pending)watcher.observe(el);
  }
  if(root){
    // Short rows and the last link can fit on screen before reaching the main line.
    compact=new IntersectionObserver(enter,{root,threshold:.9});
    for(const el of pending){
      el.setAttribute('data-entering','');
      compact.observe(el);
    }
    resize=new ResizeObserver(observe);
    resize.observe(root);
    signal.addEventListener('abort',stop,{once:true});
    addEventListener('motionchange',()=>{if(reduced()||system.matches)stop()},{signal});
  }
  observe();
}
reveal(all('.folio .sectionhead,.gallery .project-name,.kit-tabs,.roles,footer .contact,footer .email'));
const glass='.lens,.casebar,.knobs,.switchview,.nav .bound,.resume,.zoomfoot';
let shineFrame=0,shining=null;
function shine(e){
  if(reduced()||system.matches||shineFrame)return;
  const el=e.target.closest(glass);
  if(!el&&!shining)return;
  shineFrame=requestAnimationFrame(()=>{
    shineFrame=0;
    if(shining!==el)shining?.style.removeProperty('--glint');
    shining=el;if(!el)return;
    const box=el.getBoundingClientRect();
    el.style.setProperty('--glint',Math.round(e.clientX-box.left)+'px');
  });
}
document.addEventListener('pointermove',e=>{if(fine.matches&&e.pointerType!=='touch')shine(e)},{passive:true});
document.addEventListener('pointerdown',shine,{passive:true});
$('#mobileMenu').addEventListener('click',()=>{
  if(!mobile.hidden)all('a',mobile).forEach((a,i)=>animate(a,lift,295,i*32+30));
});
// Each project owns its listeners and observers until the URL changes.
const originalTitle=document.title;
const pad=n=>String(n).padStart(2,'0');
let activeId='',origin=null,zoomImages=[],which=0,reader=null;
function fit(isFull){
  const stage=$('#fullstage');
  stage.classList.toggle('full',isFull);
  $('#fit').textContent=isFull?word('适应屏幕','Fit screen'):word('查看原图','Actual size');
  stage.scrollTo(0,0);
}
// Make a quick return to the page below. A second navigation cancels
// a pending close so it cannot dismiss a newly opened project.
const exits=new WeakMap();
function keepOpen(dialog){
  exits.get(dialog)?.cancel();
  exits.delete(dialog);
}
function dismiss(dialog,done){
  if(!dialog.open||exits.has(dialog))return;
  sound('close');
  const end=()=>{exits.delete(dialog);dialog.close();done?.()};
  if(reduced()||system.matches||!dialog.animate){end();return}
  const fx=dialog.animate([{opacity:1},{opacity:0}],{duration:145,easing:'ease-out'});
  exits.set(dialog,fx);
  fx.onfinish=()=>{if(exits.get(dialog)===fx)end()};
}
const cloudPaths=["dashboards","library","admin","graphics"];
function jumpToChapter(num,instant=false){
  const section=$('#cloud-'+num,content);
  if(!section)return;
  $('h3',section).focus({preventScroll:true});
  section.scrollIntoView({block:'start',behavior:instant||reduced()||system.matches?'instant':'smooth'});
}
function showZoom(n){
  keepOpen(zoom);
  which=(n+zoomImages.length)%zoomImages.length;
  const source=zoomImages[which],big=$('#fullstage img');
  const title=source.getAttribute('aria-label').split(' · ').slice(1).join(' · ');
  big.alt=title;big.src=$('img',source).src;
  $('#caption').textContent=title;
  fit(false);
  sound(zoom.open?'slide':'open');
  if(!zoom.open)zoom.showModal();
  animate(big,[{opacity:.5,scale:'.963'},{opacity:1,scale:1}],235);
}
on('[data-zoom-close]',()=>dismiss(zoom));
zoom.addEventListener('cancel',e=>{e.preventDefault();dismiss(zoom)});
all('[data-zoom-shift]').forEach(btn=>btn.addEventListener('click',()=>showZoom(which+Number(btn.dataset.zoomShift))));
const full=()=>fit(!$('#fullstage').classList.contains('full'));
on('#fit',full);on('#fullstage img',full);
function syncCaseLanguage(){
  const button=$('#case-language');
  button.textContent=langButton.textContent;button.lang=langButton.lang;
  button.setAttribute('aria-label',langButton.getAttribute('aria-label'));
}
on('#case-language',()=>langButton.click());
document.addEventListener('studiolanguagechange',syncCaseLanguage);
syncCaseLanguage();
function progress(){
  const size=detail.scrollHeight-detail.clientHeight;
  const value=size>0?Math.max(0,Math.min(1,detail.scrollTop/size)):0;
  $('#reading').style.setProperty('--read',value.toFixed(4));
}
detail.addEventListener('scroll',progress,{passive:true});
const measure=new ResizeObserver(()=>{if(detail.open)progress()});
measure.observe(content);measure.observe(detail);

function initReel(reel){
  const track=$('.reel-track',reel),slides=all('figure',track),total=slides.length;
  if(total<2)return;
  const counter=$('.reel-ctrl span',reel);
  let selected=0;
  function count(){
    const next=Math.min(total-1,Math.max(0,Math.round(track.scrollLeft/Math.max(track.clientWidth,1))));
    if(next===selected)return;
    selected=next;
    sound('slide');
    animate($('figcaption',slides[selected]),lift,310);
    counter.textContent=pad(selected+1)+' / '+pad(total);
  }
  function shift(step){
    const page=(selected+step+total)%total;
    track.scrollTo({left:track.clientWidth*page,behavior:reduced()||system.matches?'instant':'smooth'});
    if(track.contains(document.activeElement))$('button',slides[page]).focus({preventScroll:true});
  }
  track.addEventListener('scroll',count,{passive:true});
  all('[data-turn]',reel).forEach(btn=>btn.addEventListener('click',()=>shift(+btn.dataset.turn)));
  reel.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();shift(e.key==='ArrowLeft'?-1:1);
  });
}

function initFeature(feature,signal){
  const one=sel=>$(sel,feature),many=sel=>all(sel,feature);
  const choose=(sel,n)=>many(sel).forEach((item,i)=>item.hidden=i!==n);
  const press=(sel,n)=>many(sel).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
  const segment=one('.seg');
  if(segment){
    lens(segment,signal);
    many('[data-opt]').forEach((item,n)=>item.addEventListener('click',()=>{
      press('[data-opt]',n);
      feature.dataset.choice=n;
      if(activeId==='vantage'){
        one('#swatch-val').textContent=['#06AED4','#2970FF','#84ADFF'][n];
        const corner=one('#corner span');
        corner.dataset.en=n?'Full':'Fixed';
        corner.dataset.zh=n?'全圆角':'固定';
        corner.textContent=corner.dataset[lang];
        animate(one('.blueprint'),[{scale:.96},{scale:1}],420);
        animate(one('.spec-code'),lift,300);
      }
    }));
  }
  if(activeId==='dstool'){
    let step=0;
    one('[data-run]').addEventListener('click',()=>{
      step=(step+1)%4;
      choose('.step-page',step);choose('.scan-shots .proof',step);choose('[data-run] > span',step);
      many('.scan-meter i').forEach((el,i)=>el.classList.toggle('on',i<=step));
      one('.scan-shots').classList.toggle('scanning',step%2===1);
      animate(one('.step-page:not([hidden])'),lift,370);
    });
  }
  if(activeId==='exio'){
    // Figma sheet 38-3. Each tuple is the inset crop in source pixels
    // followed by the relative desktop and phone preview widths.
    const boards=[[123,376,100,100],[648,281,77,85],[1073,199,55,70],[1422,148,43,57],[1754,71,24,37]];
    const sheet=one('.width-window .proof'),input=one('#breakpoint');
    function setWidth(i){
      const [x,w,wide,small]=boards[i],size=many('[data-width]')[i].textContent+' px';
      sheet.style.setProperty('--wide',wide+'%');
      sheet.style.setProperty('--small',small+'%');
      const preview=one('.width-window img');
      preview.style.width=(1932/w*100)+'%';
      preview.style.transform='translate('+(-x/1932*100)+'%,'+(-141/1166*100)+'%)';
      input.value=i;input.setAttribute('aria-valuetext',size);one('output').value=size;
      press('[data-width]',i);
      animate(preview,[{opacity:.45},{opacity:1}],380);
    }
    input.addEventListener('input',()=>setWidth(+input.value));
    many('[data-width]').forEach((button,i)=>button.addEventListener('click',()=>setWidth(i)));
    setWidth(0);
  }
  if(activeId==='bmw'){
    let state=0;
    function charge(n){
      state=n;one('.charge').dataset.state=n;one('.keep').hidden=n!==1;
      choose('.charge-flow strong',n);choose('[data-run] > span',n);
      animate(one('.charge-flow strong:not([hidden])'),lift,340);
      if(n===1)one('.keep').focus({preventScroll:true});
      else one('[data-run]').focus({preventScroll:true});
    }
    one('[data-run]').addEventListener('click',()=>charge((state+1)%3));
    one('.keep').addEventListener('click',()=>charge(0));
  }
  if(one('.fan')){
    const stack=one('.fan'),prints=many('.print');
    let front=0,touch=null,ignoreClick=false;
    const names=prints.map(btn=>[btn.dataset.labelEn,btn.dataset.labelZh]);
    function show(i){
      const next=(i+prints.length)%prints.length;
      if(next!==front)sound('slide');
      front=next;
      prints.forEach((btn,n)=>{
        const pos=(n-front+prints.length)%prints.length;
        btn.dataset.side=['front','next','prev'][pos];
        btn.dataset.labelEn=names[n][0].replace('Enlarge',pos?'Show':'Enlarge');
        btn.dataset.labelZh=names[n][1].replace('查看大图',pos?'切换到':'查看大图');
        btn.setAttribute('aria-label',lang==='en'?btn.dataset.labelEn:btn.dataset.labelZh);
      });
      choose('.print-control [aria-live] > div',front);
      animate(one('.print-control [aria-live]'),lift,290);
    }
    show(0);
    many('[data-turn]').forEach(btn=>btn.addEventListener('click',()=>show(front+Number(btn.dataset.turn))));
    feature.addEventListener('keydown',e=>{
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
      e.preventDefault();show(front+(e.key==='ArrowRight'?1:-1));
      if(stack.contains(document.activeElement))prints[front].focus({preventScroll:true});
    });
    stack.addEventListener('pointerdown',e=>{
      touch={x:e.clientX,y:e.clientY};ignoreClick=false;
    });
    stack.addEventListener('pointercancel',()=>touch=null);
    stack.addEventListener('pointerup',e=>{
      if(!touch)return;
      const delta=e.clientX-touch.x;
      if(Math.abs(delta)>30&&Math.abs(delta)>Math.abs(e.clientY-touch.y)){
        ignoreClick=true;show(front+(delta<0?1:-1));
      }
      touch=null;
    });
    stack.addEventListener('click',e=>{
      if(ignoreClick&&e.detail){e.stopPropagation();ignoreClick=false;return}
      const i=prints.indexOf(e.target.closest('.print'));
      if(i>=0&&i!==front){e.stopPropagation();show(i)}
    });
  }
}
// Case-study comparisons share the reader's language, motion and lifecycle.
function initExample(box,signal){
  const group=$('.seg',box),buttons=all('button',group),panels=all('.example-view',box);
  lens(group,signal);
  buttons.forEach((btn,index)=>btn.addEventListener('click',()=>{
    if(!panels[index].hidden)return;
    panels.forEach((panel,i)=>{
      panel.hidden=i!==index;
      buttons[i].setAttribute('aria-pressed',String(i===index));
    });
    animate(panels[index],[{opacity:.36,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],230);
    animate($('.freq-bar',panels[index]),[{scale:'.12 1'},{scale:'1 1'}],320);
  },{signal}));
  const bind=$('[data-rebind]',box);
  if(bind)bind.addEventListener('click',()=>{
    const active=box.classList.toggle('is-bound');
    bind.setAttribute('aria-pressed',String(active));
    animate($('.example-view:not([hidden]) .sample-disabled',box),[{scale:'.965'},{scale:'1'}],220);
  },{signal});
  // One state, both device layouts. This is a local illustration only.
  const checks=all('input',box),previewButtons=all('.review-order',box);
  if(!checks.length)return;
  const update=preview=>{
    for(const btn of previewButtons){
      btn.setAttribute('aria-pressed',String(preview));
      const label=$('span',btn);
      label.dataset.en=preview?'Edit order':'Preview order';
      label.dataset.zh=preview?'返回编辑':'预览订单';
      label.textContent=label.dataset[lang];
      const sheet=btn.parentElement;
      $('label',sheet).hidden=preview;
      $('.amount-row',sheet).hidden=preview;
      $('.summary-row',sheet).hidden=!preview;
      all('.summary-row small',sheet).forEach((el,i)=>el.hidden=i!==Number(checks[0].checked));
    }
  };
  for(const input of checks)input.addEventListener('change',()=>{
    checks.forEach(other=>other.checked=input.checked);
  },{signal});
  for(const btn of previewButtons){
    btn.insertAdjacentHTML('beforebegin','<div class="summary-row" hidden>1.00 Lots<small><span data-en="Confirmation off" data-zh="未开启下单确认"></span></small><small><span data-en="Confirmation on" data-zh="已开启下单确认"></span></small></div>');
    translate(btn.previousElementSibling);
    btn.addEventListener('click',()=>{
      update(btn.getAttribute('aria-pressed')!=='true');
      animate(btn.parentElement,lift,190);
    },{signal});
  }
}

function initCase(){
  reader=new AbortController();
  const {signal}=reader;
  $('#case-no').textContent=pad(all('.project').findIndex(el=>el.dataset.key===activeId)+1)+' / '+pad(all('.project').length);
  $('#case-name').textContent=$('#caseTitle').textContent;
  const photos=new Map();
  for(const btn of all('[data-full]',content)){
    if(!photos.has(btn.dataset.full))photos.set(btn.dataset.full,btn);
  }
  zoomImages=[...photos.values()];
  content.addEventListener('click',e=>{
    const btn=e.target.closest('[data-full]');
    if(btn)showZoom(zoomImages.indexOf(photos.get(btn.dataset.full)));
  },{signal});
  all('.reel',content).forEach(initReel);
  all('[data-example]',content).forEach(box=>initExample(box,signal));
  all('.feature',content).forEach(el=>initFeature(el,signal));
  all('[data-jump]',content).forEach(btn=>btn.addEventListener('click',()=>{
    const n=Number(btn.dataset.jump);
    history.replaceState(history.state,'','#project/cloud/'+cloudPaths[n-1]);
    jumpToChapter(n);
  }));
  $('.next',content).addEventListener('click',go);
  animate($('.casetitle',content),lift,340);
  animate($('.caseintro p',content),lift,350,30);
  const blocks=all('.contents,.feature,.reveal:not(.chapter,.character),.note,.reel,.next,.character > div:first-child,.product-review',content);
  reveal(blocks,detail,signal);
  progress();
}

// Keep the header, sound graph and portfolio scroll position alive across views.
const baseTitle=()=>cv.hidden?originalTitle:word('Momo Li — 简历','Momo Li — Résumé');
let cvOrigin=null,cvPosition=0,cvReader;
document.addEventListener('studiolanguagechange',()=>{if(!detail.open)document.title=baseTitle()});
function showResume(open){
  if(open!==cv.hidden)return;
  if(!open)cvPosition=cv.scrollTop;
  cv.hidden=!open;
  body.classList.toggle('reading-cv',open);
  cvLinks.forEach(a=>open?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  hide();menu(false);
  if(open){
    cv.scrollTop=cvPosition;
    if(!detail.open)cv.focus({preventScroll:true});
    animate($('.cv-pages',cv),lift,230);
    cvReader=new AbortController();
    reveal(all('.current,.role,.duty,.personal,aside,.openlinks,.previous,.past,.more',cv),cv,cvReader.signal);
  }else{
    cvReader?.abort();
    y=window.scrollY;
    if(!detail.open)(cvOrigin||$('.nav .resume')).focus({preventScroll:true});
  }
  scroll();
  document.title=baseTitle();
}
function plainClick(e){return !(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)}
cvLinks.forEach(a=>a.addEventListener('click',e=>{
  if(!plainClick(e))return;
  e.preventDefault();
  if(!cv.hidden){
    cv.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
    cv.focus({preventScroll:true});return;
  }
  cvOrigin=mobile.contains(a)?burger:a;
  cvPosition=0;
  history.pushState({resume:true},'','#resume');
  route();
}));
function portfolioSection(hash,replace=false){
  if(replace)history.replaceState(null,'',hash);
  else history.pushState(null,'',hash);
  route();
  $(hash).scrollIntoView({behavior:'instant'});
  // A deliberate section jump should leave the navigation in view.
  y=window.scrollY;
  nav.classList.remove('tucked');
  scroll();
}
function leaveResume(){
  if(history.state?.resume){history.back();return}
  // Direct links have no previous portfolio entry in this tab.
  portfolioSection('#about',true);
}
on('#cv-back',e=>{if(plainClick(e)){e.preventDefault();leaveResume()}});
all('.nav a:not(.resume),#mobileNav a:not([href="#resume"]),.skip,.cv .strip a').forEach(a=>{
  a.addEventListener('click',e=>{
    if(cv.hidden||!plainClick(e))return;
    e.preventDefault();
    portfolioSection(a.hash);
  });
});

function route(){
  const key=location.hash.split('/')[1];
  const id=key==='au'?'vantage':key==='visual'?'cloud':key;
  const chapter=id==='cloud'?(key==='visual'?4:cloudPaths.indexOf(location.hash.split('/')[2])+1):0;
  if(key!==id&&location.hash.startsWith('#project/'))history.replaceState(history.state,'','#project/'+id+(chapter?'/'+cloudPaths[chapter-1]:''));
  const tpl=location.hash.startsWith('#project/')&&id&&document.getElementById('case-'+id);
  showResume(location.hash==='#resume'||!!(tpl&&history.state?.fromCV));
  if(!tpl){
    if(zoom.open){keepOpen(zoom);zoom.close()}
    dismiss(detail,()=>{
      reader?.abort();zoomImages=[];activeId='';lock();content.replaceChildren();document.title=baseTitle();
      if(origin)origin.focus({preventScroll:true});origin=null;
      window.dispatchEvent(new Event('resumehero'));
    });
    return;
  }
  keepOpen(detail);
  if(activeId===id&&detail.open){
    if(chapter)jumpToChapter(chapter,true);
    return;
  }
  reader?.abort();hide();activeId=id;menu(false);
  if(zoom.open){keepOpen(zoom);zoom.close()}
  content.replaceChildren(tpl.content.cloneNode(true));
  translate(content);
  document.title=$('#caseTitle').textContent+' · Momo Li';
  sound(detail.open?'slide':'open');
  if(!detail.open)detail.showModal();
  lock();detail.scrollTop=0;initCase();$('#caseTitle').focus({preventScroll:true});
  if(chapter)jumpToChapter(chapter,true);
}
function go(e){
  if(!plainClick(e))return;
  e.preventDefault();const link=e.currentTarget;
  if(!detail.open){
    origin=link;history.pushState({momo:true,fromCV:!cv.hidden},'',link.hash);
  }else history.replaceState(history.state,'',link.hash);
  route();
}
function back(){
  if(history.state?.momo){history.back();return}
  history.replaceState(null,'','#work');route();
  $('#work').scrollIntoView({behavior:'instant'});
}
all('.project,.cv a[href^="#project/"]').forEach(a=>a.addEventListener('click',go));
on('[data-back]',back);detail.addEventListener('cancel',e=>{e.preventDefault();back()});
addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||!detail.open)return;
  const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!step)return;
  if(zoom.open){
    if($('#fullstage').classList.contains('full'))return;
    e.preventDefault();showZoom(which+step);
  }
});
addEventListener('popstate',route);addEventListener('hashchange',route);route();
})();
