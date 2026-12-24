(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => Array.from(root.querySelectorAll(q));
  const on = (q, handler) => $(q).addEventListener('click', handler);

  if ($('#print')) {
    on('#print', () => window.print());
    return;
  }

  const menu = $('#contents');
  const viewer = $('#viewer');
  on('#menu', () => menu.showModal());
  all('[data-close], #contents a').forEach(el => {
    el.addEventListener('click', () => el.closest('dialog').close());
  });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = all('section[data-label]');
  const bar = $('#bar');
  const chapter = $('#chapter');
  const art = $('.art');
  const progress = $('.progress');
  let scheduled = false;
  function update() {
    scheduled = false;
    const y = Math.max(0, window.scrollY);
    const length = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + Math.min(1, y / Math.max(length, 1)) + ')';
    bar.classList.toggle('solid', y > 40);
    const current = sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .32).pop() || sections[0];
    if (chapter.textContent !== current.dataset.label) {
      chapter.textContent = current.dataset.label;
      chapter.href = current.id === 'home' ? '#au' : '#' + current.id;
    }
    art.style.setProperty('--travel', (motion.matches ? 0 : Math.min(y, innerHeight) * .15) + 'px');
  }
  function schedule() {
    if (!scheduled) requestAnimationFrame(update);
    scheduled = true;
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  addEventListener('load', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  update();
  if (!motion.matches && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.replace('waiting','appeared');
        reveal.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -4% 0px'});
    all('[data-rise]').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('waiting');
      reveal.observe(el);
    });
  }

  all('[role=tablist]').forEach(list => {
    const tabs = all('[role=tab]',list);
    function select(index) {
      tabs.forEach((tab,i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== index;
      });
      schedule();
    }
    tabs.forEach((tab,i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', e => {
        const n = tabs.length;
        const index = {ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
        if (index === undefined) return;
        e.preventDefault();
        select(index);
        tabs[index].focus();
      });
    });
  });

  function choices(id, callback) {
    const controls = all('[data-id="' + id + '"] button');
    controls.forEach((el, i) => el.addEventListener('click', () => {
      controls.forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)));
      callback(i);
    }));
  }

  choices('brand', i => {
    const color = ['#06AED4','#2970FF','#84ADFF'][i];
    $('#swatch').classList.toggle('dark',i === 2);
    $('#swatch strong').style.backgroundColor = color;
    $('#swatch strong').style.color = i === 2 ? '#11141B' : '#fff';
    $('#swatch code').textContent = color;
  });
  choices('market', i => {
    const colors = [['#095C37','#D92D20'],['#19E202','#E2003F'],['#353746','#353746']][i];
    $('#market').classList.toggle('dark',i === 1);
    all('#market div').forEach((el,j) => {
      $('strong',el).style.color = colors[j];
      $('code',el).textContent = i === 2 ? ['up-content-primary','down-content-primary'][j] : colors[j];
    });
  });
  choices('anatomy', i => {
    const values = [
      ['button/color/primary-filled-fill-default','L2 → brand/fill-primary'],
      ['button/color/primary-filled-content-default','L2 → content/on-color-light'],
      ['button/sizing/container-height-m','字号　button/font/text-size-m'],
      ['button/spacing/container-padding-horizontal-m','图文间距　button/spacing/icon-gap-m']
    ];
    $('#anatomy').dataset.part = i;
    $('#anatomy code').textContent = values[i][0];
    $('#anatomy small').textContent = values[i][1];
  });
  choices('slot', i => {
    $('#card span').textContent = i ? '可用余额' : '本月可用余额';
    $('#card div:last-child').hidden = !i;
  });
  choices('border', i => $('#card').style.borderColor = i ? 'transparent' : '');

  let step = 0;
  const screens = all('.screens [data-action]');
  on('#next', () => {
    step = (step + 1) % screens.length;
    all('#live li').forEach((li,i) => i === step ? li.setAttribute('aria-current','step') : li.removeAttribute('aria-current'));
    screens.forEach((el,i) => el.hidden = i !== step);
    all('.step').forEach((el,i) => el.hidden = i !== step);
    $('#next').textContent = screens[step].dataset.action;
  });

  const amount = $('#value');
  const currency = $('.money select');
  let deposit = false;
  function validate() {
    const value = amount.value.trim();
    let error = '';
    if (value) {
      if (!/^\d+(?:\.\d{0,2})?$/.test(value)) error = '请输入数字，最多保留两位小数';
      else if (Number(value) < 20) error = '最低金额为 20 ' + currency.value;
      else if (Number(value) > 5000) error = '金额不能超过 5,000 ' + currency.value;
    }
    $('.money').classList.toggle('invalid',Boolean(error));
    amount.setAttribute('aria-invalid',String(Boolean(error)));
    $('#hint').textContent = error || (deposit ? '优惠券可用　·　最高 5,000 ' : 'Available Balance　5,000 ') + currency.value;
  }
  choices('direction', i => {
    deposit = Boolean(i);
    $('.money label').textContent = deposit ? 'Deposit Amount' : 'Withdrawal Amount';
    validate();
  });
  choices('max', i => {
    $('.max').hidden = i === 2;
    $('.max').classList.toggle('outline', i === 1);
  });
  on('.max', () => {
    amount.value = '5000';
    validate();
  });
  amount.addEventListener('input',validate);
  currency.addEventListener('change',validate);
  validate();

  const stage = $('#stage');
  const image = $('#stage img');
  let group = [], current = 0, level = 0;
  function fit() {
    level = 0;
    image.style.removeProperty('width');
    stage.classList.remove('zoomed');
    $('#fit').textContent = '适应';
    stage.scrollTo(0,0);
  }
  function zoom(change) {
    if (!image.naturalWidth) return;
    const oldWidth = image.clientWidth, oldHeight = image.clientHeight;
    const left = (stage.scrollLeft + Math.min(oldWidth,stage.clientWidth)/2)/oldWidth;
    const top = (stage.scrollTop + Math.min(oldHeight,stage.clientHeight)/2)/oldHeight;
    level = Math.min(7, Math.max(0,level + change));
    if (!level) return fit();
    const ratio = Math.min(1,stage.clientWidth / image.naturalWidth,stage.clientHeight / image.naturalHeight);
    const factor = ratio * Math.pow(1.55,level);
    stage.classList.add('zoomed');
    image.style.width = Math.round(image.naturalWidth * factor) + 'px';
    $('#fit').textContent = Math.round(factor * 100) + '%';
    stage.scrollTo(left * image.clientWidth - stage.clientWidth / 2,top * image.clientHeight - stage.clientHeight / 2);
  }
  function show(index) {
    current = (index + group.length) % group.length;
    const el = group[current];
    const thumb = $('img',el);
    fit();
    image.src = el.dataset.src || thumb.src;
    image.alt = el.dataset.title || thumb.alt;
    $('#caption').textContent = image.alt;
    $('#count').textContent = String(current + 1).padStart(2,'0') + ' / ' + String(group.length).padStart(2,'0');
    $('#prev').disabled = $('#following').disabled = group.length < 2;
  }
  all('[data-view]').forEach(el => el.addEventListener('click', () => {
    const root = el.closest('[role=tabpanel],details,.exstack,section');
    group = root.matches('.exstack') ? [el] : all('[data-view]',root).filter(b => b.getClientRects().length);
    viewer.showModal();
    show(group.indexOf(el));
    $('[data-close]',viewer).focus({preventScroll:true});
  }));
  all('[data-scale]').forEach(btn => btn.addEventListener('click', () => zoom(Number(btn.dataset.scale))));
  on('#fit',fit);
  on('#stage img', () => level ? fit() : zoom(2));
  on('#prev',() => show(current-1));
  on('#following',() => show(current+1));
  addEventListener('resize', () => { if (viewer.open) fit(); });
  viewer.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === '+' || e.key === '=') zoom(1);
    else if (e.key === '-') zoom(-1);
    else if (e.key === '0') fit();
    else if (e.key === 'ArrowLeft' && !level) show(current-1);
    else if (e.key === 'ArrowRight' && !level) show(current+1);
    else return;
    e.preventDefault();
  });
})();

