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
  for(const step of all('.scan-step',root))$('img',step).alt=$('strong',step).textContent;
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
// The résumé and portfolio share the preference even after a back/forward restore.
addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  const saved=read('lang');
  if((saved==='zh'||saved==='en')&&lang!==saved){lang=saved;language()}
});
on('#print',()=>window.print());
if(!$('.cover'))return;
const body=document.body,nav=$('.nav'),mobile=$('#mobileNav'),burger=$('#mobileMenu'),detail=$('#detail'),zoom=$('#zoom'),content=$('#case');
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
function lock(){
  const locked=!mobile.hidden||detail.open;
  if(locked===body.classList.contains('locked'))return;
  body.classList.toggle('locked',locked);
  window.dispatchEvent(new Event('overlaychange'));
}
function menu(open){
  burger.setAttribute('aria-expanded',String(open));mobile.hidden=!open;nav.classList.toggle('open',open);lock();
  document.querySelector('main').inert=open;document.querySelector('footer').inert=open;
}
on('#mobileMenu',()=>menu(mobile.hidden));
all('#mobileNav a,.nav a').forEach(el=>el.addEventListener('click',()=>menu(false)));
addEventListener('keydown',e=>{
  if(!mobile.hidden&&e.key==='Escape'){menu(false);burger.focus()}
});
addEventListener('resize',()=>{if(innerWidth>760&&!mobile.hidden)menu(false)});
const links=all('.nav nav a'),sections=links.map(a=>$(a.hash));
let y=0,scheduled=false;
function scroll(){
  scheduled=false;const v=Math.max(0,window.scrollY);
  nav.classList.toggle('pinned',v>32);
  if(Math.abs(v-y)>5||v===0){nav.classList.toggle('tucked',v>innerHeight*.67&&v>y&&!reduced());y=v}
  let at=-1;
  sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<=innerHeight*.35)at=i});
  links.forEach((a,i)=>i===at?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
function req(){if(!scheduled){scheduled=true;requestAnimationFrame(scroll)}}
addEventListener('scroll',req,{passive:true});addEventListener('resize',req);scroll();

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
  point.textContent=spin?word('拖动旋转','SPIN'):word('打开','OPEN');
  point.classList.toggle('previewBadge',list);
  let x=e.clientX+(spin?65:0),y=e.clientY+(spin?25:0);
  if(list){
    // Keep the Open label off the image and inside the viewport.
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
function initPortrait(){
  const film=$('#portrait-film');
  if(!film)return;
  const observe='IntersectionObserver' in window;
  let visible=!observe,failed=false;
  function fallback(){
    if(failed)return;
    failed=true;
    const still=new Image();
    still.alt='';still.draggable=false;still.src=film.poster;
    film.replaceWith(still);
  }
  function sync(){
    if(failed)return;
    if(!visible||reduced()||document.hidden||body.classList.contains('locked')){
      film.pause();return;
    }
    if(film.paused)film.play().catch(error=>{
      // Keep the poster in low-power mode and retry on a user gesture.
      if(error.name==='NotAllowedError')document.addEventListener('click',sync,{once:true});
      else if(error.name!=='AbortError')fallback();
    });
  }
  if(film.error||!film.canPlayType('video/mp4')){fallback();return}
  film.muted=true;
  film.addEventListener('error',fallback);
  if(observe){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;sync();
    }).observe(film);
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('motionchange',sync);
  window.addEventListener('overlaychange',sync);
  sync();
}
initPortrait();

const originalTitle=document.title;
let activeId='',origin=null,zoomImages=[],which=0;
function showZoom(n){
  which=(n+zoomImages.length)%zoomImages.length;
  const source=zoomImages[which],title=$('figcaption span',source).textContent;
  const big=$('#fullstage img');big.alt=title;big.src=$('img',source).src;
  $('#caption').textContent=title;
  fit(false);
  if(!zoom.open)zoom.showModal();
}
function fit(isFull){
  const stage=$('#fullstage');
  stage.classList.toggle('full',isFull);
  $('#fit').textContent=isFull?word('适应屏幕','Fit screen'):word('查看原图','Actual size');
  stage.scrollTo(0,0);
}
on('[data-zoom-close]',()=>zoom.close());
all('[data-zoom-shift]').forEach(btn=>btn.addEventListener('click',()=>showZoom(which+Number(btn.dataset.zoomShift))));
const full=()=>fit(!$('#fullstage').classList.contains('full'));
on('#fit',full);on('#fullstage img',full);
function pad(x){return String(x).padStart(2,'0')}
function initCase(){
  const slides=$('#slides'),items=all('figure',slides),total=items.length;
  zoomImages=items;
  let page=0;
  const showCount=()=>$('#pos').textContent=pad(page+1)+' / '+pad(total);
  function slide(index){
    page=(index+total)%total;
    slides.scrollTo({left:slides.clientWidth*page,behavior:reduced()?'instant':'smooth'});
    showCount();
  }
  slides.addEventListener('scroll',()=>{page=Math.max(0,Math.min(total-1,Math.round(slides.scrollLeft/Math.max(1,slides.clientWidth))));showCount()},{passive:true});
  all('[data-shift]',content).forEach(btn=>btn.addEventListener('click',()=>slide(page+Number(btn.dataset.shift))));
  all('[data-full]',content).forEach(btn=>btn.addEventListener('click',()=>showZoom(Number(btn.dataset.full))));
  all('[data-brand]',content).forEach((btn,i)=>btn.addEventListener('click',()=>{
    const col=['#06AED4','#2970FF','#84ADFF'][i],sample=$('.sample');
    all('[data-brand]',content).forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    sample.classList.toggle('dark',i===2);
    $('code',sample).textContent=col;$('strong',sample).style.background=col;
    $('strong',sample).style.color=i===2?'#0b1528':'white';
  }));
  const steps=all('.scan-step',content);
  all('[data-step]',content).forEach((btn,i)=>btn.addEventListener('click',()=>{
    const next=steps[(i+1)%steps.length];
    steps[i].hidden=true;next.hidden=false;$('button',next).focus({preventScroll:true});
  }));
  $('.next',content).addEventListener('click',go);
}
function route(){
  const id=location.hash.split('/')[1];
  const tpl=location.hash.startsWith('#project/')&&id&&document.getElementById('case-'+id);
  if(!tpl){
    if(zoom.open)zoom.close();
    if(detail.open){
      detail.close();activeId='';lock();content.replaceChildren();document.title=originalTitle;
      if(origin)origin.focus({preventScroll:true});origin=null;
      window.dispatchEvent(new Event('resumehero'));
    }
    return;
  }
  if(activeId===id&&detail.open)return;
  hide();activeId=id;menu(false);
  if(zoom.open)zoom.close();
  content.replaceChildren(tpl.content.cloneNode(true));
  translate(content);
  document.title=$('#caseTitle').textContent+' · Momo Li';
  if(!detail.open)detail.showModal();
  lock();initCase();detail.scrollTop=0;$('#caseTitle').focus({preventScroll:true});
}
function go(e){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;
  e.preventDefault();const link=e.currentTarget;
  if(!detail.open){
    origin=link;history.pushState({momo:true},'',link.hash);
  }else history.replaceState(history.state,'',link.hash);
  route();
}
function back(){
  if(history.state?.momo){history.back();return}
  history.replaceState(null,'','#work');route();
  $('#work').scrollIntoView({behavior:'instant'});
}
all('.project').forEach(a=>a.addEventListener('click',go));
on('[data-back]',back);detail.addEventListener('cancel',e=>{e.preventDefault();back()});
addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||!detail.open)return;
  const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!step)return;
  if(zoom.open){
    if($('#fullstage').classList.contains('full'))return;
    e.preventDefault();showZoom(which+step);
  }else{
    e.preventDefault();const btn=all('[data-shift]',content)[step<0?0:1];btn.click();
    if($('#slides').getBoundingClientRect().top>innerHeight*.75)$('#slides').scrollIntoView({block:'center'});
  }
});
addEventListener('popstate',route);addEventListener('hashchange',route);route();
})();
