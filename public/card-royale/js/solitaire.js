/* Klondike Solitaire (draw 1). Entry fee, chips per card to foundation, win bonus. */
(function () {
  'use strict';
  var CR = window.CR, FEE = 100, PER = 10, WINB = 500;
  var G = {}, root, board, st, cards, els, slots, hist, drag, tmr, secs, L, playing, autoT;

  function pile(p) { return p.t === 'tab' ? st.tab[p.i] : p.t === 'found' ? st.found[p.i] : p.t === 'waste' ? st.waste : st.stock; }
  function allPiles() {
    var a = [{ t: 'stock' }, { t: 'waste' }], i;
    for (i = 0; i < 4; i++) a.push({ t: 'found', i: i });
    for (i = 0; i < 7; i++) a.push({ t: 'tab', i: i });
    return a;
  }
  function locate(id) {
    var ps = allPiles();
    for (var k = 0; k < ps.length; k++) {
      var arr = pile(ps[k]);
      for (var j = 0; j < arr.length; j++) if (arr[j].id === id) return { p: ps[k], idx: j };
    }
    return null;
  }
  function same(a, b) { return a.t === b.t && a.i === b.i; }

  G.mount = function (r) {
    root = r;
    r.innerHTML = '<div class="sol"><div class="sol-hud"><div>Time<b id="solT">0:00</b></div><div>Moves<b id="solM">0</b></div>' +
      '<div>Earned<b id="solW">0</b></div></div><div class="sol-board" id="solB"></div>' +
      '<div class="sol-bar"><button class="btn sm" id="solNew">New Deal</button><button class="btn sm" id="solUndo">Undo</button>' +
      '<button class="btn sm gold hidden" id="solAuto">Auto Finish</button><button class="btn sm" id="solHelp">?</button></div></div>';
    board = r.querySelector('#solB');
    cards = CR.deck(); els = {}; hist = []; drag = null; playing = false; secs = 0;
    st = { stock: cards.slice(), waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0, earned: 0 };
    slots = { stock: mkSlot('slot stock', '&#8635;'), found: [], tab: [] };
    for (var i = 0; i < 4; i++) slots.found.push(mkSlot('slot found', 'A'));
    for (i = 0; i < 7; i++) slots.tab.push(mkSlot('slot', ''));
    cards.forEach(function (c) { var e = CR.cardEl(c); e.setAttribute('data-id', c.id); els[c.id] = e; board.appendChild(e); });

    board.addEventListener(CR.hasPE ? 'pointerdown' : 'touchstart', down);
    if (!CR.hasPE) board.addEventListener('mousedown', down);
    window.addEventListener('resize', relayout);
    r.querySelector('#solNew').onclick = function () {
      CR.sfx.click();
      if (playing) CR.modal('<h2>New deal?</h2><p>The current game will be forfeited.</p>', [{ label: 'Deal (' + FEE + ')', cls: 'gold', fn: start }, { label: 'Cancel' }]);
      else start();
    };
    r.querySelector('#solUndo').onclick = undo;
    r.querySelector('#solAuto').onclick = autoFinish;
    r.querySelector('#solHelp').onclick = help;
    tmr = setInterval(function () { if (playing) { secs++; hud(); } }, 1000);
    relayout();
    setTimeout(intro, 50);
  };
  G.unmount = function () {
    clearInterval(tmr); clearInterval(autoT);
    window.removeEventListener('resize', relayout);
    endDrag();
  };

  function mkSlot(cls, txt) { var s = document.createElement('div'); s.className = cls; s.innerHTML = txt; board.appendChild(s); return s; }
  function intro() {
    CR.modal('<div class="m-ico">&#9824;</div><h2>Klondike Solitaire</h2><p>Entry: <b>' + FEE + '</b> chips<br>Each card to a foundation: <b>+' + PER +
      '</b><br>Clear the board: <b>+' + WINB + '</b> bonus</p>',
      [{ label: 'Deal (' + FEE + ')', cls: 'gold', fn: start }, { label: 'Lobby', fn: function () { location.hash = ''; } }]);
  }
  function help() {
    CR.modal('<h2>How to play</h2><p style="text-align:left">Build the four foundations up from Ace to King by suit.<br>' +
      'In the columns, stack cards down in alternating colours. Only Kings go into empty columns.<br>' +
      '<b>Tap</b> a card to auto-move it, or <b>drag</b> it. Tap the deck to draw.</p>');
  }

  /* ---------- layout & render ---------- */
  function relayout() {
    var bw = board.clientWidth, bh = board.clientHeight;
    var gap = Math.max(3, Math.round(bw * 0.012));
    var cw = Math.floor((bw - gap * 8) / 7);
    cw = Math.max(30, Math.min(cw, 96, Math.floor(bh / 4.6)));
    var ch = Math.round(cw * 1.4), total = 7 * cw + 6 * gap, ox = Math.floor((bw - total) / 2);
    L = { cw: cw, ch: ch, gap: gap, top: gap + 2, tabTop: gap * 2 + ch + Math.round(ch * 0.12), bh: bh,
      x: function (i) { return ox + i * (cw + gap); } };
    board.style.setProperty('--cw', cw + 'px');
    posSlot(slots.stock, L.x(0), L.top);
    for (var i = 0; i < 4; i++) posSlot(slots.found[i], L.x(3 + i), L.top);
    for (i = 0; i < 7; i++) posSlot(slots.tab[i], L.x(i), L.tabTop);
    render();
  }
  function posSlot(s, x, y) { s.style.left = x + 'px'; s.style.top = y + 'px'; }

  function place(c, x, y, z) {
    var e = els[c.id];
    if (drag && drag.ids[c.id]) return;
    e._z = z;
    if (e._x !== undefined && (e._x !== x || e._y !== y)) {
      e.style.zIndex = 600 + z; clearTimeout(e._zt);
      e._zt = setTimeout(function () { e.style.zIndex = e._z; e._zt = null; }, 300);
    } else if (!e._zt) e.style.zIndex = z;
    e.style.left = x + 'px'; e.style.top = y + 'px'; e._x = x; e._y = y;
    e.classList.toggle('down', !c.up);
  }
  function render() {
    if (!L) return;
    var cw = L.cw, ch = L.ch;
    st.stock.forEach(function (c, k) { place(c, L.x(0), L.top, k + 1); });
    var n = st.waste.length;
    st.waste.forEach(function (c, k) { var v = Math.max(0, k - (n - 3)); place(c, L.x(1) + v * cw * 0.2, L.top, k + 1); });
    st.found.forEach(function (f, i) { f.forEach(function (c, k) { place(c, L.x(3 + i), L.top, k + 1); }); });
    st.tab.forEach(function (col, i) {
      var fd = ch * 0.13, fu = ch * 0.27, need = 0, k;
      for (k = 0; k < col.length - 1; k++) need += col[k].up ? fu : fd;
      var avail = L.bh - L.tabTop - ch - 6, f = need > avail && need > 0 ? avail / need : 1, y = L.tabTop;
      for (k = 0; k < col.length; k++) { place(col[k], L.x(i), Math.round(y), 100 + k); y += (col[k].up ? fu : fd) * f; }
    });
    var auto = playing && !st.stock.length && !st.waste.length && st.tab.every(function (col) { return col.every(function (c) { return c.up; }); });
    root.querySelector('#solAuto').classList.toggle('hidden', !auto);
  }
  function hud() {
    root.querySelector('#solT').textContent = Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2);
    root.querySelector('#solM').textContent = st.moves;
    root.querySelector('#solW').textContent = CR.fmt(st.earned);
  }

  /* ---------- game flow ---------- */
  function start() {
    if (!CR.spend(FEE)) return;
    clearInterval(autoT);
    var d = CR.shuffle(cards.slice());
    d.forEach(function (c) { c.up = false; });
    st = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0, earned: 0 };
    var order = [];
    for (var i = 0; i < 7; i++) for (var j = i; j < 7; j++) { var c = d.pop(); st.tab[j].push(c); order.push(c); }
    st.stock = d; hist = []; secs = 0; playing = true;
    // stack everything on the deck, then deal out with staggered delays
    cards.forEach(function (c) { var e = els[c.id]; e.classList.add('dragging'); e.style.left = L.x(0) + 'px'; e.style.top = L.top + 'px'; e._x = e._y = undefined; e.classList.add('down'); });
    void board.offsetWidth;
    CR.sfx.shuffle();
    order.forEach(function (c, k) { els[c.id].style.transitionDelay = els[c.id].style.webkitTransitionDelay = (k * 0.035) + 's'; setTimeout(CR.sfx.deal, k * 35); });
    cards.forEach(function (c) { els[c.id].classList.remove('dragging'); });
    render(); hud();
    setTimeout(function () {
      cards.forEach(function (c) { els[c.id].style.transitionDelay = els[c.id].style.webkitTransitionDelay = ''; });
      st.tab.forEach(function (col) { col[col.length - 1].up = true; });
      CR.sfx.flip(); render();
    }, order.length * 35 + 320);
  }

  function snapshot() {
    return JSON.stringify({
      stock: st.stock.map(id), waste: st.waste.map(id), found: st.found.map(function (f) { return f.map(id); }),
      tab: st.tab.map(function (t) { return t.map(id); }), up: cards.map(function (c) { return c.up ? 1 : 0; }), moves: st.moves, earned: st.earned
    });
  }
  function id(c) { return c.id; }
  function byId(i) { return cards[i]; }
  function pushHist() { hist.push(snapshot()); if (hist.length > 300) hist.shift(); }
  function undo() {
    CR.sfx.click();
    if (!playing || !hist.length) { CR.toast('Nothing to undo'); return; }
    var s = JSON.parse(hist.pop()), diff = s.earned - st.earned;
    cards.forEach(function (c, i) { c.up = !!s.up[i]; });
    st = { stock: s.stock.map(byId), waste: s.waste.map(byId), found: s.found.map(function (f) { return f.map(byId); }),
      tab: s.tab.map(function (t) { return t.map(byId); }), moves: s.moves + 1, earned: s.earned };
    if (diff) CR.addChips(diff);
    CR.sfx.place(); render(); hud();
  }

  function canPlace(mv, dst) {
    var c = mv[0], top;
    if (dst.t === 'found') {
      if (mv.length !== 1) return false;
      var f = st.found[dst.i];
      if (!f.length) return c.r === 1;
      top = f[f.length - 1]; return top.s === c.s && c.r === top.r + 1;
    }
    if (dst.t === 'tab') {
      var col = st.tab[dst.i];
      if (!col.length) return c.r === 13;
      top = col[col.length - 1]; return top.up && CR.isRed(top) !== CR.isRed(c) && c.r === top.r - 1;
    }
    return false;
  }
  function doMove(src, idx, dst) {
    pushHist();
    var mv = pile(src).splice(idx), to = pile(dst);
    for (var k = 0; k < mv.length; k++) to.push(mv[k]);
    var gain = (dst.t === 'found' ? PER : 0) - (src.t === 'found' ? PER : 0);
    if (gain) { st.earned += gain; CR.addChips(gain); if (gain > 0) { var fe = els[mv[0].id]; setTimeout(function () { CR.floatText(fe, '+' + gain); CR.sparkle(fe); }, 260); } }
    if (src.t === 'tab') {
      var col = st.tab[src.i];
      if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; setTimeout(CR.sfx.flip, 160); }
    }
    st.moves++;
    CR.sfx.place(); render(); hud(); checkWin();
  }
  function drawStock() {
    if (!playing) return;
    pushHist();
    if (st.stock.length) { var c = st.stock.pop(); c.up = true; st.waste.push(c); CR.sfx.flip(); }
    else if (st.waste.length) { st.stock = st.waste.reverse(); st.stock.forEach(function (c) { c.up = false; }); st.waste = []; CR.sfx.shuffle(); }
    else { hist.pop(); return; }
    st.moves++; render(); hud();
  }
  function tapMove(loc) {
    var arr = pile(loc.p), mv = arr.slice(loc.idx), i;
    if (mv.length === 1) for (i = 0; i < 4; i++) { var fd = { t: 'found', i: i }; if (!same(fd, loc.p) && canPlace(mv, fd)) return doMove(loc.p, loc.idx, fd); }
    var empty = null;
    for (i = 0; i < 7; i++) {
      var td = { t: 'tab', i: i };
      if (same(td, loc.p) || !canPlace(mv, td)) continue;
      if (st.tab[i].length) return doMove(loc.p, loc.idx, td);
      if (empty === null && !(loc.p.t === 'tab' && loc.idx === 0)) empty = td;
    }
    if (empty) return doMove(loc.p, loc.idx, empty);
    var e = els[mv[0].id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope');
    CR.sfx.tick();
  }

  function checkWin() {
    if (!st.found.every(function (f) { return f.length === 13; })) return;
    playing = false; clearInterval(autoT);
    st.earned += WINB; CR.addChips(WINB); hud();
    CR.banner('YOU WIN!', '+' + CR.fmt(st.earned) + ' chips', 'mega'); CR.coins(60); CR.sfx.jackpot(); CR.host.say('sol_win', { force: true, big: true });
    cascade();
    setTimeout(function () {
      CR.modal('<div class="m-ico">&#127942;</div><h2>Board cleared!</h2><p>Time ' + root.querySelector('#solT').textContent + ' &middot; ' + st.moves +
        ' moves<br>You earned <b>' + CR.fmt(st.earned) + '</b> chips</p>',
        [{ label: 'Deal again (' + FEE + ')', cls: 'gold', fn: start }, { label: 'Lobby', fn: function () { location.hash = ''; } }]);
    }, 2800);
  }
  function cascade() {
    cards.forEach(function (c, k) {
      setTimeout(function () {
        var e = els[c.id]; e.style.zIndex = 900 + k;
        e.style.left = (Math.random() * (board.clientWidth - L.cw)) + 'px';
        e.style.top = (L.bh - L.ch) + 'px';
        setTimeout(function () { e._x = undefined; render(); }, 900);
      }, k * 25);
    });
  }
  function autoFinish() {
    CR.sfx.click(); clearInterval(autoT);
    autoT = setInterval(function () {
      if (!playing) return clearInterval(autoT);
      var low = null;
      st.tab.forEach(function (col, i) {
        if (!col.length) return;
        var c = col[col.length - 1];
        for (var f = 0; f < 4; f++) if (canPlace([c], { t: 'found', i: f }) && (!low || c.r < low.c.r)) low = { c: c, src: { t: 'tab', i: i }, idx: col.length - 1, f: f };
      });
      if (!low) return clearInterval(autoT);
      doMove(low.src, low.idx, { t: 'found', i: low.f });
    }, 110);
  }

  /* ---------- pointer / drag ---------- */
  function down(e) {
    if (drag || !playing) return;
    var t = e.target, ce = t.closest ? t.closest('.card') : null;
    if (!ce) { if (t.classList && t.classList.contains('stock')) { e.preventDefault(); drawStock(); } return; }
    e.preventDefault();
    var cid = +ce.getAttribute('data-id'), loc = locate(cid);
    if (!loc) return;
    if (loc.p.t === 'stock') return drawStock();
    var arr = pile(loc.p);
    if (!arr[loc.idx].up) return;
    if (loc.p.t !== 'tab' && loc.idx !== arr.length - 1) return;
    var mv = arr.slice(loc.idx), p = CR.pt(e);
    drag = { loc: loc, cards: mv, ids: {}, sx: p.x, sy: p.y, moved: false,
      start: mv.map(function (c) { return { x: parseFloat(els[c.id].style.left), y: parseFloat(els[c.id].style.top) }; }) };
    mv.forEach(function (c) { drag.ids[c.id] = 1; });
    listen(true);
  }
  function listen(on) {
    var f = on ? 'addEventListener' : 'removeEventListener';
    if (CR.hasPE) { window[f]('pointermove', move); window[f]('pointerup', up); window[f]('pointercancel', up); }
    else { window[f]('touchmove', move, { passive: false }); window[f]('touchend', up); window[f]('mousemove', move); window[f]('mouseup', up); }
  }
  function move(e) {
    if (!drag) return;
    var p = CR.pt(e), dx = p.x - drag.sx, dy = p.y - drag.sy;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 7) return;
      drag.moved = true;
      drag.cards.forEach(function (c, k) { var el = els[c.id]; el.classList.add('dragging'); el.style.zIndex = 2000 + k; });
    }
    if (e.cancelable) e.preventDefault();
    drag.cards.forEach(function (c, k) { var el = els[c.id]; el.style.left = (drag.start[k].x + dx) + 'px'; el.style.top = (drag.start[k].y + dy) + 'px'; });
    drag.dx = dx; drag.dy = dy;
  }
  function up() {
    if (!drag) return;
    var d = drag; endDrag();
    if (!d.moved) return tapMove(d.loc);
    d.cards.forEach(function (c) { var el = els[c.id]; el.classList.remove('dragging'); el._x = parseFloat(el.style.left); el._y = parseFloat(el.style.top); });
    var cx = d.start[0].x + d.dx + L.cw / 2, cy = d.start[0].y + d.dy + L.ch / 2, dst = null;
    var col = Math.round((cx - L.x(0) - L.cw / 2) / (L.cw + L.gap));
    if (cy < L.tabTop - L.gap) { if (col >= 3 && col <= 6) dst = { t: 'found', i: col - 3 }; }
    else dst = { t: 'tab', i: Math.max(0, Math.min(6, col)) };
    if (dst && !same(dst, d.loc.p) && canPlace(d.cards, dst)) doMove(d.loc.p, d.loc.idx, dst);
    else { if (dst && !same(dst, d.loc.p)) CR.sfx.tick(); render(); }
  }
  function endDrag() { drag = null; listen(false); }

  CR.games.solitaire = G;
})();
