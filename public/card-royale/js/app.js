/* Card Royale shell: lobby, daily bonus wheel, routing, online/offline, service worker. */
(function () {
  'use strict';
  var CR = window.CR, $ = CR.$;
  var screen = $('#screen'), current = null, lobbyTimer = null, lobbyShown = 0;

  var TILES = [
    { id: 'solitaire', name: 'Solitaire', sub: 'Classic Klondike', cls: 't-sol', cards: [{ s: 'h', r: 13 }, { s: 's', r: 12 }, { s: 'd', r: 11 }] },
    { id: 'poker', name: 'Poker', sub: 'Jacks or Better', cls: 't-pok', cards: [{ s: 's', r: 1 }, { s: 's', r: 13 }, { s: 's', r: 12 }] },
    { id: 'lucky', name: 'Lucky Card', sub: 'Higher or Lower', cls: 't-luck', cards: [{ s: 'c', r: 7 }, { s: 'h', r: 7 }, { s: 'd', r: 7 }] },
    { id: 'jackpot', name: 'Jackpot', sub: 'Card Slots', cls: 't-jack', cards: [{ s: 'd', r: 1 }, { s: 'h', r: 1 }, { s: 'c', r: 1 }] }
  ];

  function lobby() {
    $('#backBtn').classList.add('hidden');
    var h = '<div class="lobby">' +
      '<div class="lobby-head"><div class="net-pill" id="netPill"></div>' +
      '<button class="btn gold sm" id="bonusBtn">&#127873; Daily Bonus</button></div>' +
      '<div class="jp-ticker"><div class="bulbs-row"></div><div class="jp-label">PROGRESSIVE JACKPOT</div>' +
      '<div class="jp-amt" id="lobbyJp"></div><div class="bulbs-row"></div></div>' +
      '<div class="host-card" id="hostCard"><div class="hc-fig"><img src="img/chris-crossed.webp" data-pose="crossed" alt="Chris"></div><div class="hc-text"><div class="hc-name">Chris</div>' +
      '<div class="hc-role">YOUR HOST</div><div class="hc-say" id="hcSay"></div></div><div class="hc-tap">tap Chris to chat</div></div>' +
      '<div class="tiles">';
    TILES.forEach(function (t) {
      h += '<button class="tile ' + t.cls + '" data-g="' + t.id + '"><div class="tile-art"></div>' +
        '<div class="tile-name">' + t.name + '</div><div class="tile-sub">' + t.sub + '</div><span class="play">PLAY</span><span class="shine"></span></button>';
    });
    h += '</div><div class="lobby-note">Virtual chips only &middot; no real money &middot; plays offline</div>' +
      '<div class="credit">Game developer &amp; designer: Renz Tugay</div></div>';
    screen.innerHTML = h;

    var arts = screen.querySelectorAll('.tile-art');
    TILES.forEach(function (t, i) {
      t.cards.forEach(function (c, k) {
        var el = CR.cardEl({ s: c.s, r: c.r, up: true }, 'mini m' + k);
        arts[i].appendChild(el);
      });
    });
    var tiles = screen.querySelectorAll('.tile');
    for (var i = 0; i < tiles.length; i++) tiles[i].onclick = function () { CR.sfx.click(); location.hash = '#' + this.getAttribute('data-g'); };
    $('#bonusBtn').onclick = dailyBonus;

    var bulbs = screen.querySelectorAll('.bulbs-row');
    for (var b = 0; b < bulbs.length; b++) for (var k = 0; k < 18; k++) { var s = document.createElement('i'); bulbs[b].appendChild(s); }

    updateNet();
    var jpEl = $('#lobbyJp');
    jpEl.textContent = CR.fmt(CR.jackpot.get());
    lobbyTimer = setInterval(function () { jpEl.textContent = CR.fmt(CR.jackpot.add(Math.random() * 7)); }, 700);
    if (!claimedToday()) $('#bonusBtn').classList.add('pulse');
    var hc = $('#hostCard'), say = function (k, o) { o = o || {}; o.inline = hc; CR.host.say(k, o); };
    hc.onclick = function () { var ks = ['welcome', 'offline', 'bonus_ready', 'enter_jackpot', 'enter_lucky']; say(ks[Math.random() * ks.length | 0], { force: true }); };
    setTimeout(function () {
      if (!$('#hostCard') || $('#splash')) return;
      if (!navigator.onLine) say('offline', { force: true });
      else if (!claimedToday()) say('bonus_ready', { force: true });
      else if (!CR._afterSplash) say('welcome', { force: true, variant: 1 + (Math.random() * 2 | 0) });
      CR._afterSplash = false;
    }, lobbyShown++ ? 500 : 900);
  }

  function updateNet() {
    var p = $('#netPill'); if (!p) return;
    var on = navigator.onLine;
    p.className = 'net-pill ' + (on ? 'on' : 'off');
    p.innerHTML = '<i></i>' + (on ? 'Online' : 'Offline mode');
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);

  /* ---------- daily bonus wheel ---------- */
  var PRIZES = [500, 1000, 250, 2000, 750, 5000, 300, 1500];
  var WEIGHTS = [20, 14, 22, 6, 16, 2, 20, 8];
  var COLORS = ['#c0262d', '#111', '#1f6fb2', '#111', '#c0262d', '#d4af37', '#1f6fb2', '#111'];
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function claimedToday() { return CR.load('cr_bonus', '') === today(); }

  function wheelSVG() {
    var s = '<svg class="wheel" id="wheel" viewBox="0 0 200 200">', cx = 100, cy = 100, r = 96;
    for (var i = 0; i < 8; i++) {
      var a0 = i * 45 * Math.PI / 180, a1 = (i + 1) * 45 * Math.PI / 180, am = (i + 0.5) * 45;
      var x0 = cx + r * Math.sin(a0), y0 = cy - r * Math.cos(a0), x1 = cx + r * Math.sin(a1), y1 = cy - r * Math.cos(a1);
      s += '<path d="M100,100 L' + x0.toFixed(2) + ',' + y0.toFixed(2) + ' A96,96 0 0,1 ' + x1.toFixed(2) + ',' + y1.toFixed(2) + ' Z" fill="' + COLORS[i] + '" stroke="#d4af37" stroke-width="1.5"/>';
      s += '<text x="100" y="30" transform="rotate(' + am + ' 100 100)" text-anchor="middle" font-size="14" font-weight="800" fill="' + (COLORS[i] === '#d4af37' ? '#111' : '#fff') + '">' + CR.short(PRIZES[i]) + '</text>';
    }
    s += '<circle cx="100" cy="100" r="96" fill="none" stroke="#d4af37" stroke-width="4"/><circle cx="100" cy="100" r="16" fill="#d4af37" stroke="#7a5c10" stroke-width="3"/></svg>';
    return s;
  }
  function dailyBonus() {
    CR.sfx.click();
    if (claimedToday()) {
      var now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), ms = mid - now;
      CR.modal('<div class="m-ico">&#9200;</div><h2>Come back tomorrow</h2><p>Your next free spin is ready in <b>' +
        Math.floor(ms / 3600000) + 'h ' + Math.floor(ms / 60000) % 60 + 'm</b>.</p>');
      return;
    }
    var box = CR.modal('<h2>Daily Bonus Wheel</h2><div class="wheel-wrap"><div class="pointer"></div>' + wheelSVG() + '</div><p id="wheelMsg">Spin for free chips!</p>',
      [{ label: 'Close' }]);
    var btn = document.createElement('button');
    btn.className = 'btn big'; btn.textContent = 'SPIN';
    box.querySelector('.mbtns').insertBefore(btn, box.querySelector('.mbtns').firstChild);
    btn.onclick = function () {
      btn.disabled = true; box.querySelector('.mbtns .btn:last-child').disabled = true;
      var tot = 0, i, pick = Math.random() * WEIGHTS.reduce(function (a, b) { return a + b; }, 0);
      for (i = 0; i < 8; i++) { tot += WEIGHTS[i]; if (pick < tot) break; }
      var R = 360 * 6 - (i * 45 + 22.5) + (Math.random() * 30 - 15);
      var w = $('#wheel');
      w.style.webkitTransition = w.style.transition = 'transform 4.6s cubic-bezier(.15,.7,.1,1)';
      w.style.webkitTransform = w.style.transform = 'rotate(' + R + 'deg)';
      var t = 0; for (var k = 0; k < 34; k++) { t += 25 + k * k * 0.12 + k * 2; setTimeout(CR.sfx.tick, t); }
      CR.store('cr_bonus', today());
      setTimeout(function () {
        var amt = PRIZES[i];
        CR.addChips(amt);
        $('#wheelMsg').innerHTML = 'You won <b>' + CR.fmt(amt) + '</b> chips!';
        CR.celebrate(amt, amt >= 2000 ? 100 : 1000);
        if (amt < 2000) { CR.coins(30); }
        setTimeout(function () { CR.host.say('bonus_win', { force: true }); }, 900);
        var bb = $('#bonusBtn'); if (bb) bb.classList.remove('pulse');
        box.querySelector('.mbtns .btn:last-child').disabled = false;
        box.querySelector('.mbtns .btn:last-child').textContent = 'Collect';
      }, 4800);
    };
  }

  /* ---------- routing ---------- */
  function route() {
    clearInterval(lobbyTimer);
    CR.closeModal(); CR.host.hide();
    if (current && current.unmount) current.unmount();
    current = null;
    var name = location.hash.replace('#', ''), g = CR.games[name];
    screen.className = '';
    if (g) {
      $('#backBtn').classList.remove('hidden');
      screen.className = 'game-' + name;
      current = g; g.mount(screen);
      setTimeout(function () { if (current === g) CR.host.say('enter_' + name, { force: true }); }, 700);
    } else lobby();
  }
  window.addEventListener('hashchange', route);
  $('#backBtn').onclick = function () { CR.sfx.click(); location.hash = ''; };

  var mb = $('#muteBtn');
  function muteIcon() { mb.innerHTML = CR.isMuted() ? '&#128263;' : '&#128266;'; }
  mb.onclick = function () { CR.setMuted(!CR.isMuted()); muteIcon(); CR.sfx.click(); };
  muteIcon();

  /* ---------- welcome splash: Chris greets the player (the tap also unlocks sound) ---------- */
  function splash() {
    var first = !CR.load('cr_seen', false); CR.store('cr_seen', true);
    var sp = document.createElement('div'); sp.id = 'splash';
    sp.innerHTML = '<div class="sp-lights"></div><div class="sp-title">CARD <b>ROYALE</b></div><div class="sp-sub">with your host, Chris</div>' +
      '<div class="sp-stage"><div class="sp-fig"><img src="' + CR.hostPose('welcome') + '" data-pose="welcome" alt="Chris"></div>' +
      '<div class="sp-bubble"><b>Chris</b><span class="hc-say">' + (first ? 'Tap below and I\'ll show you around!' : 'Good to see you again!') + '</span></div></div>' +
      '<button class="btn big ready" id="spGo">TAP TO PLAY</button>';
    document.body.appendChild(sp);
    var stage = sp.querySelector('.sp-stage'), btn = sp.querySelector('#spGo'), state = 0;
    function leave() { if (state === 2) return; state = 2; CR.host.hide(); sp.classList.add('out'); setTimeout(function () { sp.remove(); CR._afterSplash = true; route(); }, 500); }
    btn.onclick = function () {
      CR.sfx.click();
      if (state === 0) {
        state = 1; btn.textContent = 'ENTER THE CASINO'; btn.className = 'btn gold';
        CR.host.say('welcome', { force: true, inline: stage, variant: first ? 0 : 1 + (Math.random() * 2 | 0), onend: function () { if (state === 1) { btn.className = 'btn gold pulse'; } } });
      } else leave();
    };
  }

  CR.initWallet();
  route();
  if (!location.hash) splash();
  if (CR.getChips() < 100) setTimeout(CR.offerRefill, 600);

  // The Android/iOS apps bundle every file already, so only the web version needs the offline cache.
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !/\.local$/.test(location.hostname)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
