// An isolated component example. No real preferences are sent or stored.
(()=>{
'use strict';
const lab=document.querySelector('#play');
if(!lab)return;
const $=s=>lab.querySelector(s), all=s=>Array.from(lab.querySelectorAll(s));
const tabs=all('[data-scene]'), panels=all('[role=tabpanel]'), widgets=all('[data-control]');
const brands=all('[data-brand]'),modes=all('[data-mode]'),maps=all('[data-map]');
const frames=all('[data-icon]'),slots=all('[data-slot]'),preview=$('.kit-preview'),art=$('.kit-art');
const color=$('#kit-color'),hex=$('#kit-hex'), master=$('[data-control=switch]'),minor=$('[data-control=checkbox]');
const fix=$('#kit-fix'),feedback=$('.kit-feedback'),dim=$('#kit-dim');
const word=(z,e)=>document.documentElement.lang==='en'?e:z;
const checked=(b,v)=>b.setAttribute('aria-checked',String(v));
const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
const quiet=()=>document.body.classList.contains('quiet');
// L1 sizes are shared. L2 aliases resolve to those sizes. Each brand selects
// its own L2 references for the same L3 properties in the preview.
const scales={
  radius:{none:0,xs:4,sm:8,md:12,lg:20,xl:32,full:999},
  space:{xs:4,sm:8,md:12,lg:16,xl:24,'2xl':32}
};
const properties={
  'card-radius':{family:'radius',keys:['none','xs','sm','md','lg','xl']},
  'card-padding':{family:'space',keys:['sm','md','lg','xl','2xl']},
  'card-gap':{family:'space',keys:['xs','sm','md','lg','xl']},
  'button-radius':{family:'radius',keys:['none','xs','sm','md','lg','full']}
};
// Illustrative dimensions. Mode changes only affect color, never geometry.
function examples(){
  return {
    momo:{mode:'dark',light:'#80BA11',dark:'#C6FF43',
      'card-radius':'lg','card-padding':'xl','card-gap':'lg','button-radius':'md'},
    vt:{mode:'light',light:'#06AED4',dark:'#58DBF8',
      'card-radius':'sm','card-padding':'lg','card-gap':'sm','button-radius':'xs'},
    pu:{mode:'light',light:'#2970FF',dark:'#84ADFF',
      'card-radius':'xl','card-padding':'2xl','card-gap':'xl','button-radius':'full'}
  };
}
let presets=examples(),brand='momo',fill=presets.momo.dark;
let tab=0,icon=0,body='options',bounds=true,enabled=true,important=true;
let round=0,bug=0,frozen='',phase='idle',miss=null;
for(const [family,values] of Object.entries(scales)){
  for(const [key,n] of Object.entries(values)){
    lab.style.setProperty('--size-'+n,n+'px');
    lab.style.setProperty('--'+family+'-'+key,'var(--size-'+n+')');
  }
}
function mapSize(select){
  const part=select.dataset.map,{family}=properties[part],key=presets[brand][part];
  lab.style.setProperty('--'+part,'var(--'+family+'-'+key+')');
  select.value=key;
  $('#ref-'+part).textContent=family+'/'+key;
  $('#val-'+part).textContent=scales[family][key]+' px';
}
maps.forEach(select=>{
  const part=select.dataset.map,{family,keys}=properties[part];
  for(const key of keys)select.add(new Option(family+'/'+key+'  ·  '+scales[family][key]+' px',key));
  select.addEventListener('change',()=>{
    presets[brand][part]=select.value;
    mapSize(select);markChanged();inspect(part);
    requestAnimationFrame(measure);
  });
});
// The selection frame shows the exact property while inspecting an alias.
function inspect(part=''){
  const token=$('#kit-token');
  lab.dataset.inspect=part;
  $('#kit-caption').hidden=!!part;
  token.hidden=!part;
  token.textContent=part==='color'?'button/color/primary-filled-fill-default':part.replace('-','/');
}
all('[data-part]').forEach(row=>{
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')inspect(row.dataset.part)});
  row.addEventListener('pointerleave',()=>{if(!row.contains(document.activeElement))inspect()});
  row.addEventListener('focusin',()=>inspect(row.dataset.part));
  row.addEventListener('focusout',()=>inspect());
});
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
function describeBrand(){
  const name=brands.find(b=>b.dataset.brand===brand).textContent.trim();
  $('#kit-brand-name').textContent=name+' / '+(presets[brand].mode==='dark'?word('暗色','Dark'):word('亮色','Light'));
}
function setBrand(id,mode=presets[id].mode){
  brand=id;
  const profile=presets[id];
  profile.mode=mode;
  fill=profile[mode];
  brands.forEach(el=>{
    const item=presets[el.dataset.brand];
    el.style.setProperty('--chip',item[item.mode]);
    pressed(el,el.dataset.brand===brand);
  });
  modes.forEach(el=>pressed(el,el.dataset.mode===mode));
  maps.forEach(mapSize);
  lab.style.setProperty('--accent',fill);
  lab.style.setProperty('--on-accent',ink(fill));
  lab.dataset.tone=mode;
  if(color.value.toUpperCase()!==fill)color.value=fill;
  hex.textContent=fill;
  describeBrand();
  if(tab===2&&phase!=='fixed'){
    phase=fill===frozen?'idle':'pick';miss=null;
  }
  markChanged();render();
}
function cycleTheme(){
  const keys=Object.keys(presets),start=keys.indexOf(brand);
  for(let i=1;i<=keys.length*2;i++){
    const id=keys[(start+i)%keys.length],p=presets[id];
    const mode=i<=keys.length?p.mode:(p.mode==='light'?'dark':'light');
    if(p[mode]!==frozen&&p[mode]!==fill){setBrand(id,mode);return}
  }
  // All six colors may have been edited to match one another.
  feedback.textContent=word('几个品牌的主色相同。点重置，或先改一个品牌的主色。','The colors match. Reset or change one brand’s fill first.');
}
function startChallenge(){
  // A real literal value remains unchanged as the theme is switched.
  frozen=fill;bug=[1,0,2][round%3];phase='idle';miss=null;
}
function status(){
  const title=['Switch','Checkbox','Button'][bug];
  let text='',label='';
  if(phase==='idle'){
    text=word('先记住这几个控件的颜色。','Take a look at the colors before you switch.');
    label=word('换一个主题','Switch theme');
  }else if(phase==='pick'){
    text=miss===null?word('点一下颜色没变的控件。','Which one kept its color?'):word('这个变色了，再看看另外两个。','That one changed. Try another.');
    label=word('再换个主题','Switch again');
  }else if(phase==='found'){
    text=word(''+title+' 固定使用 '+frozen+'，没有引用主填充。',title+' is fixed to '+frozen+' instead of the shared fill.');
    label=word('重新绑定并复检','Rebind and check');
  }else{
    const passed=widgets.filter(el=>!el.style.getPropertyValue('--link-fill')&&
      getComputedStyle(el).getPropertyValue('--component-fill').trim().toUpperCase()===fill).length;
    text=passed+' / '+widgets.length+word(' 个控件都绑好了。再换个主题看看。',' controls now share the fill. Switch themes to check.');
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
  const url=frames[icon].querySelector('img').getAttribute('src');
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
let previewMotion;
function changeTab(to){
  if(to===tab)return;
  inspect();
  tab=to;
  lab.dataset.tab=String(tab);
  tabs.forEach((b,k)=>{b.tabIndex=tab===k?0:-1;b.setAttribute('aria-selected',String(tab===k))});
  panels.forEach((el,k)=>el.hidden=k!==tab);
  if(tab===2)startChallenge();
  markChanged();render();
  previewMotion?.cancel();
  if(tab===3)window.dispatchEvent(new Event('kitlayout'));
  else if(!quiet())previewMotion=preview.animate?.([
    {opacity:.7,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}
  ],{duration:230,easing:'cubic-bezier(.16,.84,.16,1)'});
}
tabs.forEach((b,k)=>{
  b.addEventListener('click',()=>changeTab(k));
  b.addEventListener('keydown',e=>{
    const target={ArrowLeft:(k+3)%4,ArrowRight:(k+1)%4,Home:0,End:3}[e.key];
    if(target===undefined)return;
    e.preventDefault();tabs[target].focus();changeTab(target);
  });
});
brands.forEach(b=>b.addEventListener('click',()=>{inspect();setBrand(b.dataset.brand)}));
modes.forEach(b=>b.addEventListener('click',()=>{inspect();setBrand(brand,b.dataset.mode)}));
color.addEventListener('input',()=>{
  presets[brand][presets[brand].mode]=color.value.toUpperCase();
  setBrand(brand);
});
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
      cycleTheme();return;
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
  else cycleTheme();
});
$('#kit-reset').addEventListener('click',()=>{
  if(tab===3){window.dispatchEvent(new Event('kitreset'));return}
  icon=0;body='options';enabled=important=bounds=true;round=0;
  all('[data-item]').forEach((b,k)=>checked(b,k!==1));
  presets=examples();inspect();setBrand('momo');
  if(tab===2){startChallenge();render()}
});
document.addEventListener('studiolanguagechange',()=>{describeBrand();if(tab===2)render()});
if('ResizeObserver' in window)new ResizeObserver(measure).observe($('.kit-card'));
else window.addEventListener('resize',measure);
setBrand('momo');
})();
