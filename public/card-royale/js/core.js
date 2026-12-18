/* Card Royale core: cards, wallet, sound, effects, UI helpers.
   Plain ES5-friendly JS (no grid/flex-gap/optional chaining) so old Android WebViews work. */
(function () {
  'use strict';
  var CR = window.CR = { games: {} };
  var SUITS = ['s', 'h', 'd', 'c'];
  var SYM = { s: '♠', h: '♥', d: '♦', c: '♣' };
  var RN = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  CR.SYM = SYM; CR.RN = RN; CR.SUITS = SUITS;

  function $(s) { return document.querySelector(s); }
  CR.$ = $;

  /* ---------- cards ---------- */
  CR.deck = function () {
    var d = [], id = 0;
    for (var si = 0; si < 4; si++) for (var r = 1; r <= 13; r++) d.push({ id: id++, s: SUITS[si], r: r, up: false });
    return d;
  };
  CR.shuffle = function (a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0; var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  CR.isRed = function (c) { return c.s === 'h' || c.s === 'd'; };
  CR.randCard = function () { return { s: SUITS[Math.random() * 4 | 0], r: 1 + (Math.random() * 13 | 0), up: true }; };

  function faceHTML(c) {
    var s = SYM[c.s], r = RN[c.r], mid;
    if (c.r > 10) mid = '<span class="court">' + r + '</span><span class="cs">' + s + '</span>';
    else if (c.r === 1) mid = '<span class="ace">' + s + '</span>';
    else mid = s;
    return '<div class="corner tl">' + r + '<i>' + s + '</i></div><div class="mid">' + mid +
      '</div><div class="corner br">' + r + '<i>' + s + '</i></div>';
  }
  CR.cardEl = function (c, cls) {
    var el = document.createElement('div');
    el.className = 'card' + (cls ? ' ' + cls : '');
    el.innerHTML = '<div class="ci"><div class="face front"></div><div class="face back"></div></div>';
    CR.setCard(el, c);
    return el;
  };
  CR.setCard = function (el, c) {
    el.querySelector('.front').innerHTML = c ? faceHTML(c) : '';
    el.classList.toggle('red', !!c && CR.isRed(c));
    el.classList.toggle('down', !c || !c.up);
  };

  /* ---------- storage ---------- */
  function load(k, def) { try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  CR.load = load; CR.store = store;

  /* ---------- wallet ---------- */
  var chips = load('cr_chips', 5000);
  var shown = chips, tweenId = 0;
  CR.fmt = function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  CR.short = function (n) { return n >= 1000000 ? (n / 1000000) + 'M' : n >= 1000 ? (n / 1000) + 'K' : '' + n; };
  CR.getChips = function () { return chips; };
  function tweenCount() {
    var el = $('#chipCount'); if (!el) return;
    var from = shown, to = chips, t0 = Date.now(), dur = Math.min(1200, 250 + Math.abs(to - from) * 0.4), my = ++tweenId;
    (function step() {
      if (my !== tweenId) return;
      var k = Math.min(1, (Date.now() - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      shown = from + (to - from) * k; el.textContent = CR.fmt(shown);
      if (k < 1) requestAnimationFrame(step);
    })();
  }
  CR.addChips = function (n) {
    chips = Math.max(0, Math.round(chips + n)); store('cr_chips', chips); tweenCount();
    if (n > 0) { var p = $('#chipsPill'); p.classList.remove('gain'); void p.offsetWidth; p.classList.add('gain'); }
  };
  CR.spend = function (n) {
    if (n > chips) {
      CR.toast('Not enough chips!');
      var p = $('#chipsPill'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake');
      CR.sfx.lose(); CR.offerRefill(); return false;
    }
    CR.addChips(-n); CR.sfx.chip(); return true;
  };
  CR.offerRefill = function () {
    if (chips >= 100) return;
    if (CR.host) CR.host.say('low_chips', { force: true });
    CR.modal('<div class="m-ico">&#127873;</div><h2>Low on chips?</h2><p>The house is feeling generous.<br>Take <b>2,000</b> free chips and keep playing.</p>',
      [{ label: 'Take 2,000', cls: 'gold', fn: function () { CR.addChips(2000); CR.coins(30); CR.sfx.win(); } }, { label: 'Later' }]);
  };
  CR.initWallet = function () { shown = chips; $('#chipCount').textContent = CR.fmt(chips); };

  /* progressive jackpot (virtual chips) */
  CR.jackpot = {
    get: function () { return load('cr_jp', 50000); },
    add: function (n) { var v = this.get() + n; store('cr_jp', Math.round(v * 10) / 10); return v; },
    reset: function () { store('cr_jp', 25000); }
  };

  /* ---------- sound (synthesized, works offline) ---------- */
  var ac = null, muted = load('cr_mute', false), noiseBuf = null;
  function ctx() {
    if (muted) return null;
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, d, o) {
    o = o || {}; var a = ctx(); if (!a) return;
    var t = a.currentTime + (o.delay || 0), osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    var v = o.vol || 0.12;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); g.connect(a.destination); osc.start(t); osc.stop(t + d + 0.05);
  }
  function noise(d, o) {
    o = o || {}; var a = ctx(); if (!a) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
      var ch = noiseBuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    var t = a.currentTime + (o.delay || 0), src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = o.f || 2000; f.Q.value = 0.8;
    g.gain.setValueAtTime(o.vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t); src.stop(t + d + 0.02);
  }
  function arp(notes, step, o) { notes.forEach(function (n, i) { tone(n, (o && o.len) || 0.22, { delay: i * step, type: (o && o.type) || 'triangle', vol: (o && o.vol) || 0.11 }); }); }
  CR.sfx = {
    flip: function () { noise(0.09, { f: 3200, vol: 0.28 }); },
    deal: function () { noise(0.05, { f: 4200, vol: 0.18 }); },
    place: function () { noise(0.07, { f: 1400, vol: 0.3 }); tone(160, 0.06, { type: 'triangle', vol: 0.08 }); },
    chip: function () { tone(2600, 0.05, { type: 'square', vol: 0.035 }); tone(3400, 0.07, { delay: 0.035, type: 'square', vol: 0.03 }); },
    click: function () { tone(900, 0.04, { type: 'triangle', vol: 0.08 }); },
    tick: function () { tone(1500, 0.02, { type: 'square', vol: 0.025 }); },
    stop: function () { tone(150, 0.14, { type: 'triangle', vol: 0.22 }); noise(0.06, { f: 900, vol: 0.2 }); },
    shuffle: function () { for (var i = 0; i < 8; i++) noise(0.04, { f: 3000 + i * 150, vol: 0.15, delay: i * 0.035 }); },
    win: function () { arp([523, 659, 784, 1047], 0.08); },
    big: function () { arp([523, 659, 784, 1047, 1319, 1568, 2093], 0.07, { len: 0.3 }); tone(2093, 0.6, { delay: 0.5, vol: 0.06 }); },
    jackpot: function () {
      for (var r = 0; r < 3; r++) arp([523, 659, 784, 1047, 1319, 1568], 0.06, { len: 0.25, vol: 0.09 });
      for (var k = 0; k < 3; k++) arp([784, 988, 1175, 1568], 0.06, { len: 0.3, vol: 0.1, type: 'square' });
      [0, 0.45, 0.9].forEach(function (d) { arp([1047, 1319, 1568, 2093], 0.06); tone(523, 0.4, { delay: d, type: 'sawtooth', vol: 0.04 }); });
    },
    lose: function () { tone(330, 0.32, { to: 140, type: 'sawtooth', vol: 0.05 }); },
    hold: function () { tone(1200, 0.06, { type: 'triangle', vol: 0.08 }); tone(1600, 0.06, { delay: 0.04, type: 'triangle', vol: 0.06 }); }
  };
  CR.isMuted = function () { return muted; };
  CR.setMuted = function (m) { muted = m; store('cr_mute', m); };

  /* ---------- effects ---------- */
  function fx() { return $('#fx'); }
  CR.coins = function (n) {
    n = Math.min(n || 25, 70);
    for (var i = 0; i < n; i++) {
      var c = document.createElement('div');
      c.className = 'coin' + (Math.random() < 0.3 ? ' chipc' : '');
      c.style.left = (Math.random() * 100) + '%';
      c.style.animationDuration = (1.3 + Math.random() * 1.4) + 's';
      c.style.animationDelay = (Math.random() * 0.7) + 's';
      fx().appendChild(c);
      setTimeout((function (el) { return function () { el.remove(); }; })(c), 3400);
    }
  };
  CR.banner = function (text, sub, cls) {
    var b = document.createElement('div');
    b.className = 'banner ' + (cls || '');
    b.innerHTML = '<div class="rays"></div><div class="bt">' + text + '</div>' + (sub ? '<div class="bs">' + sub + '</div>' : '');
    fx().appendChild(b);
    setTimeout(function () { b.remove(); }, 2600);
  };
  CR.floatText = function (el, text, cls) {
    var r = el.getBoundingClientRect(), f = document.createElement('div');
    f.className = 'float ' + (cls || '');
    f.textContent = text;
    f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top + r.height / 3) + 'px';
    fx().appendChild(f);
    setTimeout(function () { f.remove(); }, 1400);
  };
  CR.sparkle = function (el) {
    var r = el.getBoundingClientRect();
    for (var i = 0; i < 10; i++) {
      var s = document.createElement('div'); s.className = 'spark';
      var a = Math.PI * 2 * i / 10, d = 30 + Math.random() * 30;
      s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
      s.style.webkitTransform = s.style.transform = 'translate(0,0)';
      fx().appendChild(s);
      (function (s, a, d) {
        requestAnimationFrame(function () { requestAnimationFrame(function () {
          s.style.webkitTransform = s.style.transform = 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(0.2)';
          s.style.opacity = '0';
        }); });
        setTimeout(function () { s.remove(); }, 700);
      })(s, a, d);
    }
  };
  var toastT;
  CR.toast = function (msg) {
    var t = $('#toast'); t.textContent = msg; t.className = 'show';
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 1800);
  };
  /* tiered celebration for any payout */
  CR.celebrate = function (amount, bet, el) {
    var r = amount / Math.max(1, bet);
    var H = CR.host;
    if (r >= 40) { CR.banner('MEGA WIN', '+' + CR.fmt(amount), 'mega'); CR.coins(70); CR.sfx.jackpot(); if (H) H.say('win_mega', { force: true, big: true }); }
    else if (r >= 8) { CR.banner('BIG WIN', '+' + CR.fmt(amount), 'big'); CR.coins(45); CR.sfx.big(); if (H) H.say('win_big', { force: true, big: true }); }
    else if (amount > 0) { CR.coins(14); CR.sfx.win(); if (el) CR.floatText(el, '+' + CR.fmt(amount)); if (H) H.say('win_small', { chance: 0.45 }); }
  };

  /* ---------- modal ---------- */
  CR.modal = function (html, btns) {
    var m = $('#modal');
    m.innerHTML = '<div class="mbox">' + html + '<div class="mbtns"></div></div>';
    var b = m.querySelector('.mbtns');
    (btns || [{ label: 'OK' }]).forEach(function (x) {
      var e = document.createElement('button');
      e.className = 'btn ' + (x.cls || '');
      e.innerHTML = x.label;
      e.onclick = function () { CR.closeModal(); CR.sfx.click(); if (x.fn) x.fn(); };
      b.appendChild(e);
    });
    m.classList.remove('hidden');
    return m.querySelector('.mbox');
  };
  CR.closeModal = function () { var m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; };

  /* ---------- bet selector (casino chips) ---------- */
  CR.betBar = function (host, values, cur, onChange) {
    host.innerHTML = '';
    host.classList.add('betbar');
    var api = { locked: false, get: function () { return cur; } };
    values.forEach(function (v, i) {
      var c = document.createElement('button');
      c.className = 'chip c' + i + (v === cur ? ' sel' : '');
      c.innerHTML = '<span>' + CR.short(v) + '</span>';
      c.onclick = function () {
        if (api.locked) return;
        cur = v;
        var all = host.querySelectorAll('.chip');
        for (var k = 0; k < all.length; k++) all[k].classList.remove('sel');
        c.classList.add('sel'); CR.sfx.chip(); onChange(v);
      };
      host.appendChild(c);
    });
    api.lock = function (b) { api.locked = b; host.classList.toggle('locked', b); };
    return api;
  };

  /* pointer helper that also works where PointerEvent is missing */
  CR.hasPE = !!window.PointerEvent;
  CR.pt = function (e) {
    var t = e.touches && e.touches.length ? e.touches[0] : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0] : e);
    return { x: t.clientX, y: t.clientY };
  };
})();
