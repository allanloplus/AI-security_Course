/* 課程播放器：板書舞台 + Allan 與阿拉蕾對話 + 隨堂提問；另有講師用的簡報模式 */
(function () {
  "use strict";
  var $ = AIS.$, S = AIS.S, esc = AIS.esc, C, L, n, P, i, playing, locked, slide;

  function open(c, lv, el) {
    C = c; n = lv; L = c.levels[lv - 1]; P = AIS.P(c.id); playing = false; locked = false; slide = false;
    i = Math.min(P.step[n] || 0, L.steps.length - 1); if (P.lesson[n]) i = 0;
    el.innerHTML = '<section class="lesson"><div class="lhead"><a class="back" href="#c/' + c.id + '">' + c.zi + "｜課程地圖</a><h1><span class=\"pt\">第 " + n + " 關</span>" + esc(L.title) + '</h1><span class="lbtn"><button class="btn ghost" id="slideBtn" title="只顯示板書，適合講師投影">簡報模式</button><button class="btn ghost" id="listBtn" aria-expanded="false">逐字稿</button></span></div>' +
      '<div class="stage" id="stage"><div class="board" id="board"></div><button class="cover" id="cover"><img alt="" src="assets/char/allan-full.webp"><span><b>' + esc(L.title) + "</b><small>" + esc(L.sub || "") + "</small><em>本關目標</em>" + L.goal.map(function (g) { return "<i>" + esc(g) + "</i>"; }).join("") + "<u>" + (i ? "從上次的進度繼續" : "開始上課") + '</u></span><img alt="" class="r" src="assets/char/arale-full.webp"></button></div>' +
      '<div class="talk" id="talk"><div class="talker" data-w="A" id="ta"><img alt="" src="assets/char/allan-smile.webp"></div><div class="said" aria-live="polite"><b id="who"></b><p id="txt">按下畫面上的「開始上課」，就會播放語音與板書。</p></div><div class="talker" data-w="R" id="tr"><img alt="" src="assets/char/arale-happy.webp"></div></div>' +
      '<div class="ctl"><button id="prev" class="ic" aria-label="上一句">◀</button><button id="play" class="btn pri">播放</button><button id="next" class="ic" aria-label="下一句">▶</button><input id="seek" type="range" min="0" max="' + (L.steps.length - 1) + '" value="' + i + '" aria-label="進度"><output id="pos"></output><label class="sel">語速<select id="rate">' + [0.8, 1, 1.25, 1.5].map(function (r) { return '<option value="' + r + '"' + (r === S.rate ? " selected" : "") + ">" + r + "×</option>"; }).join("") + '</select></label><button id="mute" class="btn ghost">' + (S.mute ? "開啟語音" : "靜音") + "</button></div>" +
      '<ol class="script" id="script" hidden></ol></section>';
    $("#script").innerHTML = L.steps.map(function (s, k) { return '<li><button data-k="' + k + '"><b>' + AIS.WHO[s.w].s + "</b>" + esc(s.t) + "</button></li>"; }).join("");
    $("#script").onclick = function (e) { var b = e.target.closest("button"); if (b) { start(); go(+b.dataset.k); } };
    $("#listBtn").onclick = function () { var s = $("#script"); s.hidden = !s.hidden; this.setAttribute("aria-expanded", !s.hidden); };
    $("#slideBtn").onclick = toggleSlide;
    $("#cover").onclick = start0; $("#play").onclick = function () { if (!$("#cover").hidden) start0(); else playing ? pause() : resume(); };
    $("#prev").onclick = function () { start(); go(slide ? hop(-1) : Math.max(0, i - 1)); };
    $("#next").onclick = function () { start(); if (slide) go(hop(1)); else if (i < L.steps.length - 1) go(i + 1); else finish(); };
    $("#seek").oninput = function () { start(); go(+this.value); };
    $("#rate").onchange = function () { S.rate = +this.value; AIS.audio.playbackRate = S.rate; AIS.save(); };
    $("#mute").onclick = function () { S.mute = !S.mute; AIS.save(); this.textContent = S.mute ? "開啟語音" : "靜音"; if (playing && !locked) go(i); };
    show(stageOf(i)); pos();
  }
  function onKey(e) {
    if (!$(".lesson") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") { $("#next").click(); e.preventDefault(); } else if (e.key === "ArrowLeft") { $("#prev").click(); e.preventDefault(); } else if (e.key === " " && e.target.tagName !== "BUTTON") { $("#play").click(); e.preventDefault(); } else if (e.key === "Escape" && slide) toggleSlide();
  }
  document.addEventListener("keydown", onKey);
  /* 簡報模式：一次跳到下一張板書，不播語音 */
  function hop(d) { for (var k = i + d; k >= 0 && k < L.steps.length; k += d) if (L.steps[k].b) return k; return i; }
  function toggleSlide() {
    slide = !slide; $(".lesson").classList.toggle("slide", slide); $("#slideBtn").textContent = slide ? "離開簡報模式" : "簡報模式";
    if (slide) { $("#cover").hidden = true; playing = false; AIS.stop(); label(); for (var k = i; k >= 0; k--) if (L.steps[k].b) { go(k); break; } }
  }
  function start() { $("#cover").hidden = true; if (!slide) playing = true; label(); }
  function start0() { start(); go(i); }
  function label() { $("#play").textContent = playing ? "暫停" : "播放"; }
  function pause() { playing = false; AIS.stop(); label(); }
  function resume() { playing = true; label(); if (!locked) go(i); }
  function pos() { $("#seek").value = i; $("#pos").textContent = (i + 1) + " / " + L.steps.length; AIS.$$("#script button").forEach(function (b, k) { b.classList.toggle("on", k === i); }); }
  function stageOf(k) { for (; k >= 0; k--) if (L.steps[k].b) return L.steps[k]; return {}; }
  var shown = null;
  function show(s) { if (!s.b) return; var b = $("#board"); if (shown === s && b.firstChild) return; shown = s; b.innerHTML = '<div class="bin">' + Board.html(s.b) + "</div>"; b.scrollTop = 0; }

  function go(k) {
    i = k; locked = false; var s = L.steps[i]; P.step[n] = i; AIS.save();
    var q = $("#qbox"); if (q) q.remove();
    show(stageOf(i)); pos(); face(s);
    if (s.ask && !slide) { locked = true; ask(s); }
    if (playing) AIS.say(s, function () { if (!locked && playing) setTimeout(function () { if (playing && L.steps[i] === s && !locked) i < L.steps.length - 1 ? go(i + 1) : finish(); }, 350); }, L.steps[i + 1]);
  }
  function face(s) {
    var guest = s.w !== "A" && s.w !== "R", ta = $("#ta");
    $("#talk").className = "talk w" + s.w;
    if (s.w === "R") $("#tr").firstChild.src = AIS.WHO.R.img(s.m);
    else { ta.dataset.w = s.w; ta.firstChild.src = AIS.WHO[s.w].img(s.m); ta.classList.toggle("guest", guest); }
    $("#who").textContent = AIS.WHO[s.w].n; $("#txt").textContent = s.t;
  }
  function ask(s) {
    var box = document.createElement("div"); box.id = "qbox"; box.className = "qbox";
    box.innerHTML = "<h3>" + esc(s.t) + "</h3>" + AIS.shuffle(s.ask.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o) + "</button>"; })).join("");
    box.onclick = function (e) {
      var b = e.target.closest("button[data-k]"); if (!b || !locked) return; var ok = +b.dataset.k === s.ask.a; b.classList.add(ok ? "good" : "wrong"); b.disabled = true; AIS.beep(ok ? "ok" : "no");
      if (!ok) { var r = box.querySelector(".retry") || box.appendChild(document.createElement("p")); r.className = "retry"; r.textContent = "再想想看，換一個答案。"; $("#tr").firstChild.src = AIS.WHO.R.img("sad"); return; }
      locked = false; AIS.$$("button", box).forEach(function (x) { x.disabled = true; });
      var x = s.ask.x; face({ w: x.w, t: x.t, m: x.m || (x.w === "A" ? "wink" : "thumb") });
      var d = document.createElement("div"); d.className = "exp"; d.innerHTML = "<p>" + esc(x.t) + '</p><button class="btn pri">繼續</button>'; box.appendChild(d); box.scrollTop = 9999;
      var cur = i, nx = function () { if (i === cur) i < L.steps.length - 1 ? go(i + 1) : finish(); }; d.lastChild.onclick = nx;
      playing = true; label(); AIS.say(x, function () { setTimeout(function () { if (playing && i === cur) nx(); }, 600); });
    };
    $("#stage").appendChild(box);
  }
  function finish() {
    playing = false; AIS.stop(); label(); P.lesson[n] = 1; P.step[n] = 0; AIS.save(); AIS.beep("win");
    var o = document.createElement("div"); o.className = "qbox done"; o.id = "qbox";
    o.innerHTML = "<h3>第 " + n + " 關課程完成</h3><p>接著挑戰「" + esc(L.game.name) + '」，拿到一顆星以上就能解鎖下一關。</p><a class="btn pri" href="#c/' + C.id + "/g/" + n + '">開始闖關</a><button class="btn ghost" id="again">重看一次</button>';
    var old = $("#qbox"); if (old) old.remove(); $("#stage").appendChild(o); $("#again").onclick = function () { start(); go(0); };
  }
  window.Lesson = { open: open };
})();
