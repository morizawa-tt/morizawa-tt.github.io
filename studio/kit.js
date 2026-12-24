// An isolated component example. No real preferences are sent or stored.
(()=>{
'use strict';
const lab=document.querySelector('#play');
if(!lab)return;
const $=s=>lab.querySelector(s), all=s=>Array.from(lab.querySelectorAll(s));
const tabs=all('[data-scene]'), panels=all('[role=tabpanel]'), choices=all('[data-skin]'), widgets=all('[data-control]');
const frames=all('[data-icon]'),slots=all('[data-slot]'),preview=$('.kit-preview'),art=$('.kit-art');
const color=$('#kit-color'),hex=$('#kit-hex'), master=$('[data-control=switch]'),minor=$('[data-control=checkbox]');
const fix=$('#kit-fix'),feedback=$('.kit-feedback'),dim=$('#kit-dim');
const word=(z,e)=>document.documentElement.lang==='en'?e:z;
const checked=(b,v)=>b.setAttribute('aria-checked',String(v));
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
const quiet=()=>document.body.classList.contains('quiet');
const fills=choices.map(b=>b.style.getPropertyValue('--chip').trim().toUpperCase());
let tab=0,theme=0,fill=fills[0],icon=0,body='options',bounds=true,enabled=true,important=true;
let round=0,bug=0,frozen='',phase='idle',miss=null;
function ink(rgb){
  const [r,g,b]=rgb.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b>.185?'#08090b':'#fff';
}
function measure(){
  const card=$('.kit-card');
  if(card.offsetWidth)dim.textContent=card.offsetWidth+' × '+card.offsetHeight;
}
function markChanged(){
  $('.apply-initial').hidden=false;$('.apply-done').hidden=true;
}
function setTheme(i,custom){
  theme=i;
  fill=(custom||fills[i]).toUpperCase();
  choices.forEach((el,k)=>pressed(el,!custom&&i===k));
  lab.style.setProperty('--accent',fill);
  lab.style.setProperty('--on-accent',ink(fill));
  lab.dataset.tone=i===1||i===2?'light':'dark';
  if(!custom)color.value=fill;
  hex.textContent=fill;
  if(tab===2&&phase!=='fixed'){
    phase=fill===frozen?'idle':'pick';miss=null;
  }
  markChanged();render();
}
function startChallenge(){
  // A real literal value remains unchanged as the theme is switched.
  frozen=fill;bug=[1,0,2][round%3];phase='idle';miss=null;
}
function status(){
  const title=['Switch','Checkbox','Button'][bug];
  let text='',label='';
  if(phase==='idle'){
    text=word('第一步，换一个主题，让固定色露出来。','Switch themes to expose the fixed color.');
    label=word('换一个主题','Switch theme');
  }else if(phase==='pick'){
    text=miss===null?word('哪一个还停在原来的颜色？点它试试。','Select the component still showing the original color.'):word('这个组件跟着变了。再看看另外两个。','That component followed the change. Try another.');
    label=word('再换个主题','Switch again');
  }else if(phase==='found'){
    text=word('找到了！'+title+' 固定使用 '+frozen+'，没有引用主填充。',title+' is fixed to '+frozen+' instead of the shared fill.');
    label=word('重新绑定并复检','Rebind and check');
  }else{
    const passed=widgets.filter(el=>!el.style.getPropertyValue('--link-fill')&&
      getComputedStyle(el).getPropertyValue('--component-fill').trim().toUpperCase()===fill).length;
    text=passed+' / '+widgets.length+word(' 通过。换个主题再验证一次。',' passed. Switch themes to verify the result.');
    label=word('再来一轮','Play again');
  }
  if(text!==feedback.textContent)feedback.textContent=text;
  $('#kit-fix-label').textContent=label;
  lab.dataset.phase=phase;
}
function render(){
  const quiz=tab===2,swap=tab===1,listing=swap&&body==='list';
  $('.kit-workbench').hidden=tab===3;
  $('.kit-palette').hidden=swap;
  $('.kit-trace').hidden=tab!==0;
  $('#kit-qa').hidden=!quiz;
  lab.dataset.outline=String(swap&&bounds);
  art.disabled=!swap;
  const iconName=frames[icon].dataset.icon;
  const url='assets/work-'+iconName+'.webp';
  if($('.kit-art img').getAttribute('src')!==url){
    $('.kit-art img').setAttribute('src',url);
    if(!quiet())art.animate?.([{transform:'scale(.78) rotate(-12deg)'},{transform:'scale(1) rotate(0)'}],{duration:390,easing:'cubic-bezier(.17,.86,.28,1.26)'});
  }
  frames.forEach((b,k)=>pressed(b,icon===k));
  slots.forEach(b=>pressed(b,b.dataset.slot===body));
  checked($('#kit-bounds'),bounds);
  $('.kit-settings').hidden=listing;
  $('.kit-items').hidden=!listing;
  master.disabled=false;minor.disabled=!quiz&&!enabled;
  widgets.forEach((el,k)=>{
    const pinned=quiz&&phase!=='fixed'&&k===bug;
    el.classList.toggle('is-found',pinned&&phase==='found');
    el.classList.toggle('is-wrong',quiz&&k===miss);
    if(pinned){el.style.setProperty('--link-fill',frozen);el.style.setProperty('--link-ink',ink(frozen))}
    else{el.style.removeProperty('--link-fill');el.style.removeProperty('--link-ink')}
    if(k<2){
      el.dataset.on=String(quiz||(k===0?enabled:important));
      if(quiz){el.removeAttribute('role');el.removeAttribute('aria-checked')}
      else{el.setAttribute('role',el.dataset.control);checked(el,k===0?enabled:important)}
    }
    const name=['Switch','Checkbox','Button'][k];
    if(quiz){
      const paint=pinned?frozen:fill;
      el.setAttribute('aria-label',name+' · '+paint);
    }else el.removeAttribute('aria-label');
  });
  if(quiz)status();
  requestAnimationFrame(measure);
}
function changeTab(to){
  if(to===tab)return;
  tab=to;
  lab.dataset.tab=String(tab);
  tabs.forEach((b,k)=>{b.tabIndex=tab===k?0:-1;b.setAttribute('aria-selected',String(tab===k))});
  panels.forEach((el,k)=>el.hidden=k!==tab);
  if(tab===2)startChallenge();
  markChanged();render();
  if(tab===3)window.dispatchEvent(new Event('kitlayout'));
  else if(!quiet())preview.animate?.([{opacity:.55,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:310,easing:'ease-out'});
}
tabs.forEach((b,k)=>{
  b.addEventListener('click',()=>changeTab(k));
  b.addEventListener('keydown',e=>{
    const target={ArrowLeft:(k+3)%4,ArrowRight:(k+1)%4,Home:0,End:3}[e.key];
    if(target===undefined)return;
    e.preventDefault();tabs[target].focus();changeTab(target);
  });
});
choices.forEach((b,i)=>b.addEventListener('click',()=>setTheme(i)));
color.addEventListener('input',()=>setTheme(theme,color.value));
frames.forEach((b,k)=>b.addEventListener('click',()=>{icon=k;markChanged();render()}));
art.addEventListener('click',()=>{icon=(icon+1)%frames.length;markChanged();render()});
slots.forEach(b=>b.addEventListener('click',()=>{body=b.dataset.slot;markChanged();render()}));
$('#kit-bounds').addEventListener('click',()=>{bounds=!bounds;render()});
all('[data-item]').forEach(el=>el.addEventListener('click',()=>{checked(el,el.getAttribute('aria-checked')!=='true');markChanged()}));
widgets.forEach((el,k)=>el.addEventListener('click',()=>{
  if(tab===2){
    if(phase==='pick'){
      if(k===bug){phase='found';miss=null}
      else{
        miss=k;
        if(!quiet())el.animate?.([{translate:'0'},{translate:'-5px'},{translate:'4px'},{translate:'0'}],210);
      }
    }else if(phase==='idle'){
      setTheme((theme+1)%choices.length);return;
    }else if(phase==='found'||phase==='fixed'){fix.focus({preventScroll:true});return}
    render();return;
  }
  if(k===2){$('.apply-initial').hidden=true;$('.apply-done').hidden=false;return}
  if(k===0)enabled=!enabled;else important=!important;
  markChanged();render();
}));
fix.addEventListener('click',()=>{
  if(phase==='found'){
    phase='fixed';miss=null;render();
    if(!quiet())widgets[bug].animate?.([{scale:1},{scale:1.045},{scale:1}],370);
  }else if(phase==='fixed'){round++;startChallenge();render()}
  else{
    let next=(theme+1)%choices.length;
    if(fills[next]===frozen)next=(next+1)%choices.length;
    setTheme(next);
  }
});
$('#kit-reset').addEventListener('click',()=>{
  if(tab===3){window.dispatchEvent(new Event('kitreset'));return}
  icon=0;body='options';enabled=important=bounds=true;round=0;
  all('[data-item]').forEach((b,k)=>checked(b,k!==1));
  setTheme(0);if(tab===2){startChallenge();render()}
});
document.querySelector('#language').addEventListener('click',()=>{if(tab===2)render()});
if('ResizeObserver' in window)new ResizeObserver(measure).observe($('.kit-card'));
else window.addEventListener('resize',measure);
setTheme(0);
})();
