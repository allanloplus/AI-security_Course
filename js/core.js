/* 共用工具：進度儲存、角色、語音、音效 */
(function () {
  "use strict";
  var KEY = "aisec.v1", S = { c: {}, free: false, rate: 1, mute: false, me: {}, yunjhe: false };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  /* 每門課各自的進度 */
  function P(id) { var p = S.c[id] || (S.c[id] = {}); ["lesson", "step", "stars", "drill"].forEach(function (k) { p[k] = p[k] || {}; }); return p; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* 跳脫後再把 **粗體** 轉成 <b> */
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ── 角色 ── */
  function face(pre, def) { return function (m) { return "assets/char/" + pre + "-" + (m || def) + ".webp"; }; }
  function one(f) { return function () { return "assets/char/" + f + ".webp"; }; }
  var WHO = {
    A: { n: "Allan 講師", s: "Allan", img: face("allan", "smile") },
    R: { n: "阿拉蕾 AI 小助理", s: "阿拉蕾", img: face("arale", "happy") },
    D: { n: "大魔王 攻擊者", s: "大魔王", img: one("devil-face") },
    H: { n: "好先生 主管", s: "好先生", img: one("nice") },
    J: { n: "公正阿直 稽核員", s: "阿直", img: one("fair") },
    F: { n: "阿花 同仁", s: "阿花", img: one("auditee-f") },
    M: { n: "阿發 同仁", s: "阿發", img: one("auditee-m") }
  };

  /* ── 語音：預錄 mp3 → 瀏覽器內建語音 → 依字數計時 ── */
  var have = {}, own = {}, au = new Audio(), tok = 0, timer = 0, preload = {}, now = null;
  (window.AIS_AUDIO || []).forEach(function (k) { have[k] = 1; });
  /* Allan 本人聲音放 audio/allan/（檔名與雲哲版相同）；尚未提供時一律用雲哲 */
  (window.AIS_ALLAN || []).forEach(function (k) { own[k] = 1; });
  var ask = (/[?&]v=(yunjhe|allan)\b/.exec(location.search) || [])[1]; if (ask) S.yunjhe = ask === "yunjhe";
  function src(l) { var k = VoiceKey.key(l.w, l.t); return have[k] ? "audio/" + (own[k] && !S.yunjhe ? "allan/" : "") + k + ".mp3" : null; }
  function hasOwn() { return Object.keys(own).length > 0; }
  function stop() { tok++; clearTimeout(timer); au.pause(); au.onended = au.onerror = null; if (window.speechSynthesis) speechSynthesis.cancel(); talking(null); }
  function talking(w) { $$(".talker").forEach(function (e) { e.classList.toggle("talk", !!w && e.dataset.w === w); }); }
  function wait(l, my, done) { timer = setTimeout(function () { if (my === tok) { talking(null); done && done(); } }, Math.max(1600, l.t.length * 190 / S.rate)); }
  function tts(l, my, done) {
    var ss = window.speechSynthesis, v = ss && ss.getVoices().filter(function (x) { return /zh[-_]TW/i.test(x.lang); })[0];
    if (!v) return wait(l, my, done);
    var u = new SpeechSynthesisUtterance(l.t); u.voice = v; u.lang = "zh-TW"; u.rate = S.rate; u.pitch = { A: 0.9, R: 1.5, D: 0.6, H: 1.1, J: 0.8, F: 1.2, M: 1.05 }[l.w] || 1;
    u.onend = function () { if (my === tok) { talking(null); done && done(); } }; u.onerror = function () { if (my === tok) wait(l, my, done); }; ss.speak(u);
  }
  function say(l, done, next) {
    stop(); var my = tok; now = [l, done, next]; talking(l.w);
    if (S.mute) { wait(l, my, done); return; }
    var f = src(l); if (!f) { tts(l, my, done); return; }
    au.src = f; au.playbackRate = au.defaultPlaybackRate = S.rate;
    au.onended = function () { if (my === tok) { talking(null); done && done(); } };
    au.onerror = function () { if (my === tok) tts(l, my, done); };
    var p = au.play(); if (p) p.catch(function (e) { if (my === tok && e.name !== "AbortError") wait(l, my, done); });
    if (next) { var n = src(next); if (n && !preload[n]) { preload[n] = new Audio(); preload[n].preload = "auto"; preload[n].src = n; } }
  }
  /* 小音效（合成，不需檔案） */
  var ac = null;
  function beep(kind) {
    if (S.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      ({ ok: [[660, 0], [990, .09]], no: [[220, 0], [160, .12]], tick: [[880, 0]], win: [[523, 0], [659, .1], [784, .2], [1046, .3]] }[kind] || []).forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + n[1]; o.type = kind === "no" ? "square" : "triangle"; o.frequency.value = n[0];
        g.gain.setValueAtTime(kind === "tick" ? 0.03 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.22);
      });
    } catch (e) { }
  }
  /* 對話泡泡（遊戲與演練用）：顯示頭像與台詞並播放 */
  function bubble(el, l, done) {
    el.innerHTML = '<div class="talker" data-w="' + l.w + '"><img alt="" src="' + WHO[l.w].img(l.m) + '"></div><div class="said"><b>' + WHO[l.w].n + "</b><p>" + esc(l.t) + "</p></div>";
    el.className = "say w" + l.w; say(l, done);
  }
  function stars(n) { return '<span class="stars" role="img" aria-label="' + n + ' 顆星，滿分三顆">' + [0, 1, 2].map(function (i) { return '<svg viewBox="0 0 24 24" class="' + (i < n ? "on" : "") + '"><path d="M12 2l3 6.600 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z"/></svg>'; }).join("") + "</span>"; }
  function copy(text, btn) {
    function ok() { if (btn) { var o = btn.textContent; btn.textContent = "已複製"; setTimeout(function () { btn.textContent = o; }, 1400); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb); else fb();
    function fb() { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { } t.remove(); }
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  window.AIS = { S: S, P: P, save: save, $: $, $$: $$, esc: esc, rich: rich, shuffle: shuffle, WHO: WHO, say: say, stop: stop, audio: au, beep: beep, bubble: bubble, stars: stars, copy: copy, today: today, hasOwn: hasOwn, replay: function () { if (now && !au.paused) say.apply(null, now); } };
})();
