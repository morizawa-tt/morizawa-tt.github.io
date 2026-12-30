// Portfolio audio. An enabled preference and the browser's autoplay permission are separate.
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const key = 'momo-studio:sound', clock = 'momo-studio:halo-time';
  const origin = new URL('assets/', document.currentScript.src);
  const controls = [];
  let enabled = true, position = 0, leftPage = false;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  try { position = Math.max(0, Number(sessionStorage.getItem(clock)) || 0) % 77.4; } catch {}
  let ctx, master, score, music, bank, loop, startTime, suspendLater, pending, nextHover;
  let lastFx = -Infinity, lastHover = -Infinity, lastSlide = -Infinity, lastTick = -Infinity;
  let loadCount = 0, fetching = false, requestTime = -Infinity;
  const here = () => enabled && !document.hidden && !leftPage;
  const running = () => here() && ctx?.state === 'running';

  // Every modal is in the top layer, so its own toolbar needs a reachable switch.
  for (const ref of document.querySelectorAll('#language, #case-language, #zoom .close')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sound-switch';
    button.setAttribute('role', 'switch');
    button.innerHTML = '<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
    ref.before(button);
    controls.push(button);
  }
  function paint() {
    const zh = document.documentElement.lang.startsWith('zh');
    for (const button of controls) {
      button.setAttribute('aria-label', zh ? '网站声音' : 'Site sound');
      button.setAttribute('aria-checked', String(enabled));
      button.title = enabled ? (zh ? '静音' : 'Mute sound') : (zh ? '开启声音' : 'Turn on sound');
      button.classList.toggle('playing', !!(running() && loop));
    }
  }
  document.addEventListener('studiolanguagechange', paint);

  // A little pre/post-roll keeps MP3 encoder edges outside the loop.
  function prepareLoop(buffer) {
    const length = 77.4, sr = buffer.sampleRate;
    if (buffer.duration < length + .1) throw Error('Incomplete score');
    const a = Math.round((.12 + (buffer.duration > 77.65 ? .025 : 0)) * sr);
    const b = a + Math.round(sr * length);
    const count = Math.round(.025 * sr);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const samples = buffer.getChannelData(c);
      for (let i = 0; i < count; i++) {
        const t = .5 - .5 * Math.cos(Math.PI * i / (count - 1));
        const j = b - count + i;
        samples[j] += t * (samples[a - count + i] - samples[j]);
      }
    }
    music = {buffer, from: a / sr, to: b / sr};
    playMusic();
  }
  function playMusic() {
    if (!music || !running() || loop) return;
    loop = ctx.createBufferSource();
    loop.buffer = music.buffer;
    loop.loop = true;
    loop.loopStart = music.from;
    loop.loopEnd = music.to;
    loop.connect(score);
    startTime = ctx.currentTime;
    const gain = score.gain;
    gain.setValueAtTime(0, startTime);
    gain.linearRampToValueAtTime(.135, startTime + 1.8);
    loop.start(startTime, music.from + position);
    paint();
  }
  async function load(file) {
    const r = await fetch(new URL(file, origin), {priority: file.endsWith('wav') ? 'auto' : 'low'});
    if (!r.ok) throw Error('Sound unavailable');
    return ctx.decodeAudioData(await r.arrayBuffer());
  }
  function preload() {
    if (fetching || (music && bank) || loadCount >= 3 || performance.now() - requestTime < 6000) return;
    fetching = true;
    loadCount++;
    requestTime = performance.now();
    const reads = [];
    if (!bank) reads.push(load('interface.wav').then(data => { bank = data; flush(); }));
    if (!music) reads.push(load('halo.mp3').then(prepareLoop));
    Promise.allSettled(reads).then(() => { fetching = false; });
  }
  function init() {
    if (ctx) return;
    ctx = new Audio({latencyHint: 'interactive'});
    master = ctx.createGain();
    score = ctx.createGain();
    master.gain.value = 0;
    score.connect(master);
    master.connect(ctx.destination);
    ctx.onstatechange = () => {
      if (running()) { playMusic(); flush(); }
      paint();
    };
  }
  function ramp(level, time) {
    const p = master.gain, now = ctx.currentTime;
    p.cancelScheduledValues(now);
    p.setTargetAtTime(level, now, time);
  }
  function sync() {
    clearTimeout(suspendLater);
    if (!here()) {
      clearTimeout(nextHover);
      pending = null;
      if (ctx) {
        ramp(0, .012);
        suspendLater = setTimeout(() => {
          if (!here() && ctx.state === 'running') ctx.suspend().catch(() => {});
        }, 85);
      }
    } else {
      try { init(); } catch { controls.forEach(b => b.hidden = true); return; }
      ramp(1, .055);
      // iOS may require resume() directly in the event that activated the page.
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      preload();
      playMusic();
    }
    paint();
  }
  function setEnabled(on, local) {
    enabled = on;
    if (local) { try { localStorage.setItem(key, on ? 'on' : 'off'); } catch {} }
    sync();
    if (local && on) cue('enable');
  }
  controls.forEach(b => b.addEventListener('click', () => setEnabled(!enabled, true)));
  window.addEventListener('storage', e => {
    if (e.key === key) setEnabled(e.newValue !== 'off', false);
  });
  function unlock(e) {
    if (!here() || !e.isTrusted || e.target.closest?.('.sound-switch')) return;
    if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || e.repeat)) return;
    if (ctx?.state !== 'running') sync();
    else if (!bank || !music) preload();
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
    document.addEventListener(type, unlock, {capture:true, passive:true});
  }
  function saveTime() {
    if (!loop) return;
    try { sessionStorage.setItem(clock, String((position + ctx.currentTime - startTime) % 77.4)); } catch {}
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveTime(); sync(); });
  window.addEventListener('pagehide', () => { saveTime(); leftPage = true; sync(); });
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      leftPage = false;
      try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
      sync();
    }
  });

  // Cue sheet for one tiny mono sprite. Segments are separated by silent guards.
  const cues = {
    hover: [0, .093, .109], press: [.16, .192, .175], open: [.4, .56, .198],
    close: [1, .42, .165], slide: [1.46, .289, .177],
    enable: [1.8, .666, .22], tick: [2.5, .078, .105]
  };
  function flush() {
    if (!pending || !bank || !running()) return;
    const p = pending;
    pending = null;
    // Never replay a backlog of interactions once audio is unlocked.
    if (performance.now() - p.time < (p.kind === 'enable' ? 420 : 125)) cue(p.kind, p.rate, p.pan);
  }
  function cue(kind, rate = 1, pan = 0) {
    if (!here() || !Object.prototype.hasOwnProperty.call(cues, kind)) return;
    const now = performance.now();
    if (kind !== 'hover') clearTimeout(nextHover);
    if (!running() || !bank) {
      if (kind !== 'hover' && kind !== 'tick') pending = {kind, rate, pan, time: now};
      return;
    }
    if (kind === 'hover') {
      if (now - lastHover < 220 || now - lastFx < 170) return;
      lastHover = now;
    } else {
      if (kind === 'slide' && now - lastSlide < 175) return;
      if (kind === 'tick' && now - lastTick < 95) return;
      if (kind !== 'enable' && now - lastFx < 48) return;
      if (kind === 'slide') lastSlide = now;
      if (kind === 'tick') lastTick = now;
      lastFx = now;
    }
    const [from, length, volume] = cues[kind];
    const s = ctx.createBufferSource(), amp = ctx.createGain();
    s.buffer = bank;
    s.playbackRate.value = rate;
    amp.gain.value = volume;
    s.connect(amp);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      amp.connect(p).connect(master);
    } else amp.connect(master);
    s.start(0, from, length);
  }
  // Reader and carousel cues are emitted by actual state changes, including keyboard navigation.
  document.addEventListener('studiocue', e => cue(e.detail));
  const target = 'button, a[href], select, [role=tab], #fullstage img';
  const hoverable = matchMedia('(hover:hover) and (pointer:fine)');
  let hoverItem = null;
  function cancelHover() { clearTimeout(nextHover); hoverItem = null; }
  document.addEventListener('pointermove', e => {
    if (!running() || !hoverable.matches || e.pointerType !== 'mouse' || e.buttons) return;
    const el = e.target.closest(target);
    if (el === hoverItem) return;
    cancelHover();
    if (!el || el.matches(':disabled, .sound-switch, .toy, .sculpture')) return;
    hoverItem = el;
    const pan = (e.clientX / innerWidth - .5) * .46;
    nextHover = setTimeout(() => {
      if (el.isConnected && el.matches(':hover')) cue('hover', el.matches('.project') ? .87 : 1, pan);
    }, 78);
  }, {passive:true});
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) cancelHover(); }, {passive:true});
  document.addEventListener('scroll', cancelHover, {capture:true, passive:true});
  document.addEventListener('click', e => {
    if (!e.isTrusted || e.metaKey || e.ctrlKey || e.altKey) return;
    const item = e.target.closest(target);
    if (!item || item.matches('.sound-switch,.project,.next,[data-back],[data-full],[data-zoom-close],[data-zoom-shift],[data-turn],#mobileMenu,select')) return;
    if (item.matches('.toy,.sculpture') && e.detail) return;
    if (item.matches('[data-view],[data-scene],[data-jump],[data-width],[data-form],.sculpture')) cue('slide');
    else cue('press', item.matches('.seg button,.kit-row') ? .93 : 1);
  }, true);
  document.addEventListener('change', e => {
    if (e.target.matches('select,input[type=checkbox],input[type=color]')) cue('press', .91);
  });
  document.addEventListener('input', e => {
    const slider = e.target;
    if (!slider.matches('input[type=range]')) return;
    const u = (slider.valueAsNumber - Number(slider.min)) / (Number(slider.max) - Number(slider.min) || 1);
    cue('tick', .75 + .4 * u);
  });
  document.addEventListener('keydown', e => {
    if (e.target.matches('[role=tab]') && /^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) cue('slide');
  });
  let drag;
  document.addEventListener('pointerdown', e => {
    cancelHover();
    if (!e.isPrimary || e.button !== 0) return;
    const el = e.target.closest('.sculpture,.toy');
    if (el) drag = {id:e.pointerId, x:e.clientX, y:e.clientY, el};
  }, {capture:true, passive:true});
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const {el,x,y} = drag;
    drag = null;
    if (e.type !== 'pointerup') return;
    const turn = Math.hypot(e.clientX - x, e.clientY - y) >= 7;
    if (turn) cue('slide', .92, Math.sign(e.clientX - x) * .26);
    else cue(el.matches('.toy') ? 'press' : 'slide');
  }
  for (const type of ['pointerup','pointercancel']) document.addEventListener(type, release, {capture:true, passive:true});
  sync();
})();
