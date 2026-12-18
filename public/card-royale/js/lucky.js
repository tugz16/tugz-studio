/* Lucky Card — Higher or Lower streak game. Ties push; a correct Lucky 7 boosts the pot x1.5. */
(function () {
  'use strict';
  var CR = window.CR, BETS = [10, 25, 50, 100, 250, 500];
  var G = {}, root, phase, bet = 25, pot = 0, streak = 0, cur, curEl, nextEl, bar, mainBtn, hiBtn, loBtn, msgEl, trail;

  function mult(dir, r) {
    var n = dir === 'hi' ? 13 - r : r - 1;
    if (!n) return 0;
    return Math.max(1.05, Math.floor(0.95 * 12 / n * 100) / 100);
  }

  G.mount = function (r) {
    root = r; phase = 'idle'; pot = 0; streak = 0;
    r.innerHTML = '<div class="hl"><div class="g-title">LUCKY CARD</div>' +
      '<div class="g-sub">Higher or lower? Every right call multiplies your pot. Ties are a push. Hit a <b>Lucky 7</b> for a x1.5 boost!</div>' +
      '<div class="hl-stats"><div>STREAK<b id="hlS">0</b></div><div>POT<b id="hlP">0</b></div></div>' +
      '<div class="hl-table"><div id="hlCur"></div><div class="hl-vs">VS</div><div class="hl-next" id="hlNext"></div></div>' +
      '<div class="hl-trail" id="hlTrail"></div><div class="g-msg" id="hlMsg">Pick a chip and press DEAL</div>' +
      '<div class="hl-guess"><button class="btn up" id="hlHi">&#9650; Higher<small>&nbsp;</small></button>' +
      '<button class="btn dn" id="hlLo">&#9660; Lower<small>&nbsp;</small></button></div>' +
      '<div class="g-ctrl"><div id="hlBet"></div><button class="btn big ready" id="hlMain">DEAL</button></div></div>';
    curEl = CR.cardEl(null); nextEl = CR.cardEl(null);
    r.querySelector('#hlCur').appendChild(curEl); r.querySelector('#hlNext').appendChild(nextEl);
    trail = r.querySelector('#hlTrail'); msgEl = r.querySelector('#hlMsg');
    hiBtn = r.querySelector('#hlHi'); loBtn = r.querySelector('#hlLo'); mainBtn = r.querySelector('#hlMain');
    hiBtn.onclick = function () { guess('hi'); }; loBtn.onclick = function () { guess('lo'); };
    mainBtn.onclick = main;
    bar = CR.betBar(r.querySelector('#hlBet'), BETS, bet, function (v) { bet = v; });
    window.addEventListener('resize', size); size();
    ui();
  };
  G.unmount = function () { window.removeEventListener('resize', size); phase = 'gone'; };
  function size() {
    var t = root.querySelector('.hl-table'), cw = Math.max(60, Math.min(110, Math.floor((root.clientWidth - 120) / 2.6), Math.floor((root.clientHeight - 430) / 1.4)));
    t.style.setProperty('--cw', cw + 'px');
  }
  function later(fn, ms) { setTimeout(function () { if (phase !== 'gone') fn(); }, ms); }

  function ui() {
    root.querySelector('#hlS').textContent = streak;
    root.querySelector('#hlP').textContent = CR.fmt(pot);
    var play = phase === 'play';
    var mh = play ? mult('hi', cur.r) : 0, ml = play ? mult('lo', cur.r) : 0;
    hiBtn.disabled = !play || !mh; loBtn.disabled = !play || !ml;
    hiBtn.querySelector('small').textContent = play && mh ? 'x' + mh.toFixed(2) : ' ';
    loBtn.querySelector('small').textContent = play && ml ? 'x' + ml.toFixed(2) : ' ';
    if (phase === 'idle') { mainBtn.textContent = 'DEAL'; mainBtn.className = 'btn big ready'; mainBtn.disabled = false; }
    else if (play) { mainBtn.textContent = 'CASH OUT ' + CR.fmt(pot); mainBtn.className = 'btn big gold' + (streak ? ' ready' : ''); mainBtn.disabled = !streak; }
    else mainBtn.disabled = true;
  }

  function main() {
    if (phase === 'idle') {
      if (!CR.spend(bet)) return;
      bar.lock(true); pot = bet; streak = 0; trail.innerHTML = '';
      phase = 'busy'; ui();
      curEl.classList.add('down'); nextEl.classList.add('down');
      later(function () {
        cur = CR.randCard(); CR.setCard(curEl, cur); CR.sfx.flip();
        phase = 'play'; msgEl.textContent = 'Will the next card be higher or lower?'; ui();
      }, 380);
    } else if (phase === 'play' && streak) {
      var won = pot;
      CR.addChips(won);
      msgEl.innerHTML = 'Cashed out <b>' + CR.fmt(won) + '</b> after a ' + streak + '-card streak!';
      CR.celebrate(won, bet, mainBtn);
      if (won < bet * 8) CR.host.say('cashout', { force: true });
      reset();
    }
  }
  function reset() { pot = 0; streak = 0; phase = 'idle'; bar.lock(false); ui(); }

  function guess(dir) {
    if (phase !== 'play') return;
    var m = mult(dir, cur.r); if (!m) return;
    phase = 'busy'; ui(); CR.sfx.click();
    var nc = CR.randCard();
    var box = root.querySelector('#hlNext');
    box.classList.remove('suspense'); void box.offsetWidth; box.classList.add('suspense');
    var ticks = 0, tk = setInterval(function () { CR.sfx.tick(); if (++ticks > 5) clearInterval(tk); }, 90);
    later(function () {
      box.classList.remove('suspense');
      CR.setCard(nextEl, nc); CR.sfx.flip();
      later(function () { resolve(dir, m, nc); }, 450);
    }, 600);
  }
  function resolve(dir, m, nc) {
    if (nc.r === cur.r) {
      msgEl.innerHTML = 'Tie &mdash; push! Your pot is safe. Guess again.';
      CR.sfx.hold(); advance(nc); return;
    }
    var ok = dir === 'hi' ? nc.r > cur.r : nc.r < cur.r;
    if (ok) {
      streak++; pot = Math.floor(pot * m);
      if (nc.r === 7) { pot = Math.floor(pot * 1.5); CR.banner('LUCKY 7!', 'Pot x1.5', 'big'); CR.coins(25); CR.sfx.big(); CR.host.say('lucky7', { force: true }); }
      else { CR.sfx.win(); CR.sparkle(nextEl); }
      CR.floatText(root.querySelector('#hlP'), 'x' + m.toFixed(2));
      msgEl.innerHTML = 'Correct! Pot is now <b>' + CR.fmt(pot) + '</b>. Keep going or cash out.';
      if (streak % 5 === 0 && nc.r !== 7) { CR.banner(streak + ' STREAK!', 'Pot ' + CR.fmt(pot), 'big'); CR.host.say('streak', { force: true }); }
      advance(nc);
    } else {
      CR.banner('BUST', 'Lost ' + CR.fmt(pot), 'bust'); CR.sfx.lose(); CR.host.say('bust', { chance: 0.6 });
      msgEl.textContent = 'Wrong call. Deal again for a new run!';
      addTrail(nc);
      reset();
      if (CR.getChips() < bet) setTimeout(CR.offerRefill, 1500);
    }
  }
  function advance(nc) {
    addTrail(cur);
    cur = nc; CR.setCard(curEl, cur);
    nextEl.classList.add('down');
    phase = 'play'; ui();
  }
  function addTrail(c) {
    var e = CR.cardEl({ s: c.s, r: c.r, up: true });
    trail.appendChild(e);
    while (trail.children.length > 9) trail.removeChild(trail.firstChild);
  }

  CR.games.lucky = G;
})();
