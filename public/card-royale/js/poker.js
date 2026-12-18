/* Video Poker — Jacks or Better. Deal, hold, draw. */
(function () {
  'use strict';
  var CR = window.CR;
  var PAY = [['Royal Flush', 800], ['Straight Flush', 50], ['Four of a Kind', 25], ['Full House', 9], ['Flush', 6],
    ['Straight', 4], ['Three of a Kind', 3], ['Two Pair', 2], ['Jacks or Better', 1]];
  var BETS = [10, 25, 50, 100, 250, 1000];
  var G = {}, root, slots, hand, held, deck, phase, bet = 25, bar, btn, msgEl, payEl;

  function evalHand(h) {
    var cnt = {}, i, flush = true, rs = [];
    for (i = 0; i < 5; i++) { cnt[h[i].r] = (cnt[h[i].r] || 0) + 1; if (h[i].s !== h[0].s) flush = false; }
    for (var k in cnt) rs.push(+k);
    rs.sort(function (a, b) { return a - b; });
    var counts = rs.map(function (r) { return cnt[r]; }).sort(function (a, b) { return b - a; });
    var royalRanks = rs.join(',') === '1,10,11,12,13';
    var straight = rs.length === 5 && (rs[4] - rs[0] === 4 || royalRanks);
    if (straight && flush && royalRanks) return 'Royal Flush';
    if (straight && flush) return 'Straight Flush';
    if (counts[0] === 4) return 'Four of a Kind';
    if (counts[0] === 3 && counts[1] === 2) return 'Full House';
    if (flush) return 'Flush';
    if (straight) return 'Straight';
    if (counts[0] === 3) return 'Three of a Kind';
    if (counts[0] === 2 && counts[1] === 2) return 'Two Pair';
    if (counts[0] === 2) for (k in cnt) if (cnt[k] === 2 && (+k === 1 || +k >= 11)) return 'Jacks or Better';
    return null;
  }
  function multOf(name) { for (var i = 0; i < PAY.length; i++) if (PAY[i][0] === name) return PAY[i][1]; return 0; }

  G.mount = function (r) {
    root = r; phase = 'idle'; hand = []; held = [false, false, false, false, false];
    r.innerHTML = '<div class="vp"><div class="g-title">JACKS OR BETTER</div><div class="paytable" id="vpPay"></div>' +
      '<div class="g-msg" id="vpMsg">Pick a chip and press DEAL</div><div class="vp-hand" id="vpHand"></div>' +
      '<div class="g-ctrl"><div id="vpBet"></div><button class="btn big ready" id="vpBtn">DEAL</button></div></div>';
    payEl = r.querySelector('#vpPay'); msgEl = r.querySelector('#vpMsg'); btn = r.querySelector('#vpBtn');
    var hh = r.querySelector('#vpHand'); slots = [];
    for (var i = 0; i < 5; i++) {
      var s = document.createElement('div'); s.className = 'vp-slot';
      s.innerHTML = '<div class="held-tag">HELD</div>';
      var c = CR.cardEl(null); s.appendChild(c); s.card = c;
      s.onclick = (function (i) { return function () { toggleHold(i); }; })(i);
      hh.appendChild(s); slots.push(s);
    }
    bar = CR.betBar(r.querySelector('#vpBet'), BETS, bet, function (v) { bet = v; drawPay(); });
    btn.onclick = act;
    window.addEventListener('resize', size); size();
    drawPay();
  };
  G.unmount = function () { window.removeEventListener('resize', size); phase = 'gone'; };

  function size() {
    var w = Math.min(root.clientWidth, 560) - 40;
    root.querySelector('#vpHand').style.setProperty('--cw', Math.max(48, Math.min(100, Math.floor(w / 5.3))) + 'px');
  }
  function drawPay(hint, hit) {
    var h = '';
    PAY.forEach(function (p) {
      h += '<div class="pt-row' + (p[0] === hit ? ' hit' : p[0] === hint ? ' hint' : '') + '"><span>' + p[0] + '</span><span>' + CR.fmt(p[1] * bet) + '</span></div>';
    });
    payEl.innerHTML = h;
  }
  function toggleHold(i) {
    if (phase !== 'hold') return;
    held[i] = !held[i];
    slots[i].classList.toggle('held', held[i]);
    CR.sfx.hold();
  }
  function later(fn, ms) { setTimeout(function () { if (phase !== 'gone') fn(); }, ms); }

  function act() {
    if (phase === 'idle') {
      if (!CR.spend(bet)) return;
      phase = 'busy'; bar.lock(true); btn.classList.remove('ready'); btn.disabled = true;
      deck = CR.shuffle(CR.deck()); held = [false, false, false, false, false];
      slots.forEach(function (s) { s.classList.remove('held'); s.classList.remove('winc'); s.card.classList.add('down'); });
      drawPay(); msgEl.textContent = 'Dealing...'; CR.sfx.shuffle();
      later(function () {
        for (var i = 0; i < 5; i++) later((function (i) { return function () {
          var c = deck.pop(); c.up = true; hand[i] = c; CR.setCard(slots[i].card, c); CR.sfx.flip();
        }; })(i), i * 130);
        later(function () {
          phase = 'hold'; btn.disabled = false; btn.textContent = 'DRAW'; btn.classList.add('ready');
          var res = evalHand(hand);
          msgEl.innerHTML = res ? 'You have <b>' + res + '</b> &mdash; hold &amp; draw!' : 'Tap cards to HOLD, then DRAW';
          drawPay(res);
        }, 5 * 130 + 380);
      }, 380);
    } else if (phase === 'hold') {
      phase = 'busy'; btn.disabled = true; btn.classList.remove('ready');
      var redo = [];
      for (var i = 0; i < 5; i++) if (!held[i]) { slots[i].card.classList.add('down'); redo.push(i); }
      later(function () {
        redo.forEach(function (i, k) {
          later(function () { var c = deck.pop(); c.up = true; hand[i] = c; CR.setCard(slots[i].card, c); CR.sfx.flip(); }, k * 140);
        });
        later(finish, redo.length * 140 + 420);
      }, redo.length ? 380 : 0);
    }
  }
  function finish() {
    var res = evalHand(hand), win = res ? multOf(res) * bet : 0;
    drawPay(null, res);
    if (win) {
      CR.addChips(win);
      msgEl.innerHTML = '<b>' + res + '!</b> You win ' + CR.fmt(win);
      markWinning(res);
      CR.celebrate(win, bet, slots[2]);
      if (res === 'Royal Flush') { CR.banner('ROYAL FLUSH', '+' + CR.fmt(win), 'mega'); CR.host.say('royal', { force: true, big: true }); }
    } else { msgEl.textContent = 'No win this time — deal again!'; CR.sfx.lose(); CR.host.say('lose', { chance: 0.35 }); }
    slots.forEach(function (s) { s.classList.remove('held'); });
    phase = 'idle'; bar.lock(false); btn.disabled = false; btn.textContent = 'DEAL'; btn.classList.add('ready');
    if (CR.getChips() < bet) setTimeout(CR.offerRefill, 1200);
  }
  function markWinning(res) {
    var cnt = {}; hand.forEach(function (c) { cnt[c.r] = (cnt[c.r] || 0) + 1; });
    var all = /Flush|Straight|Full House/.test(res);
    hand.forEach(function (c, i) { if (all || cnt[c.r] >= 2) slots[i].classList.add('winc'); });
  }

  CR.games.poker = G;
})();
