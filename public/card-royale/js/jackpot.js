/* Jackpot — 3-reel card slot machine with a progressive jackpot. Three Aces hits the jackpot. */
(function () {
  'use strict';
  var CR = window.CR, BETS = [10, 50, 100, 250, 500], MAXBET = 500;
  var RANKS = [1, 7, 13, 12, 11, 10], WEIGHTS = [1, 2, 3, 4, 5, 6];
  var THREE = { 7: 50, 13: 20, 12: 12, 11: 8, 10: 5 };
  var G = {}, root, reels, rowH, bet = 50, bar, spinBtn, autoBtn, msgEl, jpEl, machine, spinning, auto, jpTimer, gone;

  function pick() {
    var tot = 21, x = Math.random() * tot, i = 0;
    for (; i < RANKS.length; i++) { x -= WEIGHTS[i]; if (x < 0) break; }
    return { r: RANKS[Math.min(i, 5)], s: CR.SUITS[Math.random() * 4 | 0], up: true };
  }
  function evaluate(cs) {
    var r = cs.map(function (c) { return c.r; }), s = cs.map(function (c) { return c.s; });
    var flush = s[0] === s[1] && s[1] === s[2], three = r[0] === r[1] && r[1] === r[2];
    var hv = r.map(function (x) { return x === 1 ? 14 : x; }).sort(function (a, b) { return a - b; });
    var straight = hv[1] === hv[0] + 1 && hv[2] === hv[1] + 1;
    if (three && r[0] === 1) return { name: 'JACKPOT', jackpot: true, cells: [0, 1, 2] };
    if (three) return { name: (flush ? 'Suited ' : '') + 'Three ' + CR.RN[r[0]] + 's', mult: THREE[r[0]] * (flush ? 3 : 1), cells: [0, 1, 2] };
    if (straight && flush) return { name: 'Straight Flush', mult: 15, cells: [0, 1, 2] };
    if (straight) return { name: 'Straight', mult: 2, cells: [0, 1, 2] };
    if (flush) return { name: 'Flush', mult: 2, cells: [0, 1, 2] };
    var pr = r[0] === r[1] ? [0, 1] : r[1] === r[2] ? [1, 2] : r[0] === r[2] ? [0, 2] : null;
    if (pr && r[pr[0]] === 1) return { name: 'Pair of Aces', mult: 3, cells: pr };
    if (pr && r[pr[0]] === 7) return { name: 'Pair of Lucky 7s', mult: 2, cells: pr };
    return null;
  }

  G.mount = function (r) {
    root = r; spinning = false; auto = false; gone = false;
    r.innerHTML = '<div class="jk"><div class="jk-machine" id="jkM"><div class="bulbs"></div><div class="jk-title">MEGA JACKPOT</div>' +
      '<div class="jk-jp"><span>JACKPOT</span><b id="jkJp"></b></div><div class="jk-reels" id="jkReels"><div class="payline"></div></div>' +
      '<div class="g-msg" id="jkMsg">Three Aces wins the JACKPOT!</div><div class="bulbs"></div></div>' +
      '<div class="g-ctrl"><div id="jkBet"></div><div class="jk-btns"><button class="btn sm" id="jkAuto">Auto</button>' +
      '<button class="btn big spin ready" id="jkSpin">SPIN</button><button class="btn sm" id="jkPays">Pays</button></div></div></div>';
    machine = r.querySelector('#jkM'); msgEl = r.querySelector('#jkMsg'); jpEl = r.querySelector('#jkJp');
    spinBtn = r.querySelector('#jkSpin'); autoBtn = r.querySelector('#jkAuto');
    var bl = r.querySelectorAll('.bulbs');
    for (var b = 0; b < bl.length; b++) for (var k = 0; k < 16; k++) bl[b].appendChild(document.createElement('i'));
    var host = r.querySelector('#jkReels'); reels = [];
    for (var i = 0; i < 3; i++) {
      var rl = document.createElement('div'); rl.className = 'reel';
      var strip = document.createElement('div'); strip.className = 'strip'; rl.appendChild(strip);
      host.insertBefore(rl, host.lastChild);
      reels.push({ el: rl, strip: strip, vis: [pick(), pick(), pick()] });
    }
    bar = CR.betBar(r.querySelector('#jkBet'), BETS, bet, function (v) { bet = v; });
    spinBtn.onclick = spin;
    autoBtn.onclick = function () { auto = !auto; autoBtn.classList.toggle('on', auto); CR.sfx.click(); if (auto && !spinning) spin(); };
    r.querySelector('#jkPays').onclick = pays;
    window.addEventListener('resize', size); size();
    showJp(); jpTimer = setInterval(function () { CR.jackpot.add(Math.random() * 3); showJp(); }, 900);
  };
  G.unmount = function () { gone = true; auto = false; clearInterval(jpTimer); window.removeEventListener('resize', size); };
  function showJp() { jpEl.textContent = CR.fmt(CR.jackpot.get()); }

  function size() {
    var w = Math.min(root.clientWidth, 560) - 70, h = root.clientHeight - 440;
    var cw = Math.max(40, Math.min(96, Math.floor(w / 3.5), Math.floor(h / (3 * 1.4 * 1.08))));
    var ch = Math.round(cw * 1.4); rowH = ch + Math.round(cw * 0.12);
    root.querySelector('#jkReels').style.setProperty('--cw', cw + 'px');
    reels.forEach(function (rl) { rl.el.style.width = (cw + 14) + 'px'; rl.el.style.height = (rowH * 3) + 'px'; fill(rl, rl.vis); });
  }
  function cellHTML(rl, list) {
    rl.strip.innerHTML = '';
    list.forEach(function (c) {
      var cell = document.createElement('div'); cell.className = 'cell'; cell.style.height = rowH + 'px';
      cell.appendChild(CR.cardEl(c)); rl.strip.appendChild(cell);
    });
  }
  function fill(rl, vis) {
    cellHTML(rl, vis);
    rl.strip.style.webkitTransition = rl.strip.style.transition = 'none';
    rl.strip.style.webkitTransform = rl.strip.style.transform = 'translateY(0)';
  }

  function spin() {
    if (spinning || gone) return;
    if (!CR.spend(bet)) { auto = false; autoBtn.classList.remove('on'); return; }
    spinning = true; bar.lock(true); spinBtn.disabled = true; spinBtn.classList.remove('ready');
    CR.jackpot.add(bet * 0.1); showJp();
    msgEl.textContent = 'Good luck!';
    var result = [pick(), pick(), pick()], maxT = 0;
    reels.forEach(function (rl, i) {
      var list = rl.vis.slice(), n = 16 + i * 7;
      for (var k = 0; k < n; k++) list.push(pick());
      list.push(pick(), result[i], pick());
      cellHTML(rl, list);
      var s = rl.strip, dur = 1.0 + i * 0.45;
      s.style.webkitTransition = s.style.transition = 'none';
      s.style.webkitTransform = s.style.transform = 'translateY(0)';
      void s.offsetHeight;
      s.style.webkitTransition = s.style.transition = 'transform ' + dur + 's cubic-bezier(.3,.05,.25,1.06)';
      s.style.webkitTransform = s.style.transform = 'translateY(-' + ((list.length - 3) * rowH) + 'px)';
      rl.vis = list.slice(-3);
      maxT = Math.max(maxT, dur);
      setTimeout(function () { if (!gone) { CR.sfx.stop(); fill(rl, rl.vis); } }, dur * 1000 + 30);
    });
    var t0 = Date.now(), tk = setInterval(function () { if (Date.now() - t0 > maxT * 1000 - 100 || gone) clearInterval(tk); else CR.sfx.tick(); }, 75);
    setTimeout(function () { if (!gone) resolve(result); }, maxT * 1000 + 200);
  }

  function resolve(res) {
    var ev = evaluate(res), delay = 700;
    if (ev) {
      ev.cells.forEach(function (i) { reels[i].strip.children[1].classList.add('win'); });
      if (ev.jackpot) {
        var amt = Math.max(bet * 100, Math.floor(CR.jackpot.get() * bet / MAXBET));
        CR.jackpot.reset(); showJp();
        CR.addChips(amt);
        msgEl.innerHTML = '<b>JACKPOT!</b> You win ' + CR.fmt(amt) + (bet < MAXBET ? ' (bet ' + MAXBET + ' for the full pot)' : '');
        CR.banner('JACKPOT!!!', '+' + CR.fmt(amt), 'mega'); CR.coins(70); CR.sfx.jackpot(); CR.host.say('jackpot', { force: true, big: true });
        party(); auto = false; autoBtn.classList.remove('on'); delay = 3000;
      } else {
        var win = ev.mult * bet;
        CR.addChips(win);
        msgEl.innerHTML = '<b>' + ev.name + '</b> pays ' + CR.fmt(win);
        CR.celebrate(win, bet, spinBtn);
        if (ev.mult >= 8) { party(); delay = 2200; if (ev.mult >= 20) { auto = false; autoBtn.classList.remove('on'); } }
      }
    } else { msgEl.textContent = 'No win — spin again!'; if (!auto) CR.host.say('lose', { chance: 0.15 }); }
    spinning = false; bar.lock(false); spinBtn.disabled = false; spinBtn.classList.add('ready');
    if (auto) setTimeout(function () { if (auto && !gone) spin(); }, delay);
    else if (CR.getChips() < bet) setTimeout(CR.offerRefill, 1200);
  }
  function party() {
    machine.classList.add('party');
    setTimeout(function () { machine.classList.remove('party'); }, 3500);
  }
  function pays() {
    CR.sfx.click();
    var rows = [['A A A', 'JACKPOT'], ['7 7 7', THREE[7] + 'x'], ['K K K', THREE[13] + 'x'], ['Q Q Q', THREE[12] + 'x'],
      ['J J J', THREE[11] + 'x'], ['10 10 10', THREE[10] + 'x'], ['Same suit three of a kind', 'x3 bonus'],
      ['Straight flush', '15x'], ['Straight (e.g. J Q K)', '2x'], ['Flush (same suit)', '2x'], ['Pair of Aces', '3x'], ['Pair of 7s', '2x']];
    CR.modal('<h2>Pay Table</h2><table>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') +
      '</table><p style="font-size:12px">Payouts are multiples of your bet. Jackpot share = your bet &divide; ' + MAXBET + '.</p>');
  }

  CR.games.jackpot = G;
})();
