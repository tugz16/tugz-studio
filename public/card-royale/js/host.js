/* Chris, the Card Royale host: speech bubbles + voice clips.
   Voice clips live in voice/<key>_<n>.m4a and are listed in voice/manifest.json.
   Lines with no clip yet still show as speech bubbles. */
(function () {
  'use strict';
  var CR = window.CR;

  var LINES = {
    welcome: [
      "Hey, welcome to Card Royale! I'm Chris, your host. Pick a table and let's have some fun!",
      "Look who's back! Grab a seat, the cards are hot tonight.",
      "Welcome back, my friend! That jackpot's been growing while you were away."
    ],
    bonus_ready: ["Your daily bonus is waiting for you. Go on, give that wheel a spin!"],
    bonus_win: ["Ha! Nice spin! Those chips are all yours."],
    enter_solitaire: ["Solitaire! Just you and the cards. Take your time, every card you put on the aces pays."],
    enter_poker: ["Jacks or Better! Hold the good ones, toss the rest, and let's see some magic."],
    enter_lucky: ["Lucky Card! Higher or lower, it's your call. Just remember to cash out!"],
    enter_jackpot: ["The Mega Jackpot machine! Line up three Aces and that whole pot is yours."],
    win_small: ["Nice one!", "There you go, a winner!", "I like the way you play!"],
    win_big: ["Now that's a big win! Look at those chips roll in!", "Whoa, big win! You're on fire tonight!"],
    win_mega: ["Mega win! Somebody call security, you're cleaning out the house!"],
    jackpot: ["Jackpot! Three Aces! I can't believe it, you hit the jackpot!"],
    lose: ["Ah, so close. Shake it off, the next one's yours.", "Not this time, but the night is young.", "Tough break, my friend. Let's go again."],
    bust: ["Ooh, bust! The cards can be cruel sometimes. Deal again?"],
    cashout: ["Smart move! Walking away with a full pot."],
    lucky7: ["Lucky seven! That pot just got a whole lot bigger!"],
    streak: ["What a streak! Keep that luck going, or play it safe?"],
    royal: ["A Royal Flush! In all my years, that's a real beauty!"],
    sol_win: ["You cleared the whole board! That's how it's done!"],
    low_chips: ["Running a little low? Don't worry, the house has got your back."],
    offline: ["No internet? No problem. Every game here plays just fine offline."]
  };
  CR.HOST_LINES = LINES;

  /* gesture poses (img/chris-<pose>.webp); Chris cycles through a line's poses while he talks */
  var POSES = ['point', 'welcome', 'thumbs', 'celebrate', 'shrug', 'crossed', 'cards'];
  var REST = 'crossed';
  var GESTURES = {
    welcome: ['welcome', 'point', 'cards'], bonus_ready: ['point', 'thumbs'], bonus_win: ['celebrate', 'thumbs'],
    enter_solitaire: ['cards', 'crossed'], enter_poker: ['cards', 'point'], enter_lucky: ['point', 'cards'], enter_jackpot: ['welcome', 'point'],
    win_small: ['thumbs'], win_big: ['celebrate', 'thumbs'], win_mega: ['celebrate', 'welcome'], jackpot: ['celebrate', 'welcome', 'celebrate'],
    lose: ['shrug', 'crossed'], bust: ['shrug'], cashout: ['thumbs', 'crossed'], lucky7: ['celebrate', 'thumbs'], streak: ['point', 'crossed'],
    royal: ['celebrate', 'cards'], sol_win: ['celebrate', 'thumbs'], low_chips: ['shrug', 'thumbs'], offline: ['crossed', 'thumbs']
  };
  CR.hostPose = function (p) { return 'img/chris-' + p + '.webp'; };
  POSES.forEach(function (p) { var im = new Image(); im.src = CR.hostPose(p); });
  var poseT;
  function setPose(img, p) {
    if (!img || img.getAttribute('data-pose') === p) return;
    img.setAttribute('data-pose', p); img.src = CR.hostPose(p);
    img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
  }
  function gesture(img, key) {
    clearInterval(poseT);
    var seq = GESTURES[key] || ['point'], k = 0;
    setPose(img, seq[0]);
    if (seq.length > 1) poseT = setInterval(function () { k = (k + 1) % seq.length; setPose(img, seq[k]); }, 1700);
  }
  function rest(img) { clearInterval(poseT); setPose(img, REST); }
  CR.hostRest = REST;

  var voiced = {}, audio = null, hideT = null, lastAt = 0, el, bubble, textEl, typeT, ready, blocked = null;
  // which clips exist (written when the voice-over is generated)
  ready = (window.fetch ? fetch('voice/manifest.json').then(function (r) { return r.ok ? r.json() : []; }) : Promise.resolve([]))
    .then(function (list) { (list || []).forEach(function (f) { voiced[f] = true; }); }).catch(function () {});
  // browsers block sound until the first tap: replay a blocked line on that tap
  function unlock() {
    if (blocked && Date.now() - blocked.at < 8000) { var b = blocked; blocked = null; CR.host.say(b.key, b.o); }
    blocked = null;
    document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('touchstart', unlock, true);
  }
  document.addEventListener('pointerdown', unlock, true); document.addEventListener('touchstart', unlock, true);

  function build() {
    el = document.createElement('div');
    el.id = 'host';
    el.innerHTML = '<div class="host-bubble"><b>Chris</b><span></span></div><div class="host-fig"><img src="img/chris-crossed.webp" data-pose="crossed" alt="Chris, your host"></div>';
    document.body.appendChild(el);
    bubble = el.querySelector('.host-bubble'); textEl = bubble.querySelector('span');
  }

  function stopAudio() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }

  /* say(key[, {force, chance, variant}]) — picks a random variant of the line */
  CR.host = {
    say: function (key, o) {
      o = o || {};
      if (!o._r) { o._r = 1; var self = this; ready.then(function () { self.say(key, o); }); return; }
      var list = LINES[key]; if (!list) return;
      if (o.chance && Math.random() > o.chance) return;
      var now = Date.now();
      if (!o.force && now - lastAt < 2500) return;
      lastAt = now;
      if (!el) build();
      var n = o.variant != null ? o.variant : Math.random() * list.length | 0, text = list[n];
      var file = key + '_' + (n + 1) + '.m4a';
      stopAudio(); clearTimeout(hideT); clearInterval(typeT);
      // typewriter bubble
      var tgt = o.inline ? o.inline.querySelector('.hc-say') : textEl, i = 0;
      tgt.textContent = '';
      typeT = setInterval(function () { i += 2; tgt.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeT); }, 28);
      var done, img = (o.inline || el).querySelector('img');
      gesture(img, key);
      if (o.inline) { el.className = ''; o.inline.classList.add('talk'); done = function () { o.inline.classList.remove('talk'); rest(img); if (o.onend) o.onend(); }; }
      else {
        el.className = 'show talk' + (o.big ? ' big' : '');
        done = function () { el.classList.remove('talk'); rest(img); hideT = setTimeout(function () { el.className = ''; }, 1400); };
      }
      if (voiced[file] && !CR.isMuted()) {
        audio = new Audio('voice/' + file);
        audio.volume = 1;
        audio.onended = done; audio.onerror = function () { hideT = setTimeout(done, 900 + text.length * 45); };
        var p = audio.play(); if (p && p.catch) p.catch(function () { blocked = { key: key, o: o, at: Date.now() }; hideT = setTimeout(done, 900 + text.length * 45); });
      } else hideT = setTimeout(done, 1200 + text.length * 45);
    },
    hide: function () { stopAudio(); clearTimeout(hideT); clearInterval(typeT); clearInterval(poseT); if (el) el.className = ''; },
    voicedCount: function () { return Object.keys(voiced).length; }
  };
})();
