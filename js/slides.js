/* 講師簡報：獨立的網頁互動式簡報。
   內容＝各關的板書＋ deck（開場、演練、現場調查、總結）＋自動帶入的現場提問與全班闖關；備忘＝台詞與 deck 的 say */
(function () {
  "use strict";
  var ORDER = ["K", "A", "P", "D", "G"], W = 1280, H = 720, PADX = 76, PADT = 92, PADB = 64;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = AIS.esc, rich = AIS.rich, root = $("#deck"), C, S = [], i = 0, f = 0, frags = [], t0 = 0, tick = 0, cd = 0;
  /* 簡報不播語音、不寫入學員進度；保留遊戲音效 */
  AIS.S.mute = false; AIS.save = function () { }; AIS.audio.muted = true; try { window.speechSynthesis.speak = function () { }; } catch (e) { }
  var INTER = { task: 1, poll: 1, quiz: 1 };
  var FRAG = ".b-list>li,.b-cards>li,.b-quad>li,.b-flow>li,.b-table tbody tr,.b-compare>div,.b-chat .m,.b-doc p,.marks li,.b-task ol>li,.b-task .out,.b-term>span,.sgoal li,.bnote";

  /* ── 組出投影片順序 ── */
  function build(c) {
    var d = c.deck || {}, out = [{ t: "cover" }];
    function add(list, sec) { (list || []).forEach(function (b) { out.push({ t: "board", b: b, sec: sec, note: [].concat(b.say || []) }); }); }
    add(d.open, "開場");
    c.levels.forEach(function (L, n) {
      var u = (d.units || [])[n] || {}, sec = "單元 " + (n + 1);
      out.push({ t: "sec", n: n + 1, L: L, sec: sec, note: [].concat(u.say || []) });
      add(u.before, sec);
      if (L.scenes) {
        L.scenes.forEach(function (sc, k) { out.push({ t: "sim", n: n + 1, k: k, L: L, sec: sec, note: simNote(sc) }); });
        if (L.recap) out.push({ t: "sim", n: n + 1, k: L.scenes.length, L: L, sec: sec, note: ["用一分鐘帶全班念一次這幾個關鍵詞。", L.recap.p || ""].concat(L.recap.say ? [AIS.WHO[L.recap.say.w].s + "：" + L.recap.say.t] : []) });
      }
      var cur = null;
      (L.steps || []).forEach(function (s, k) {
        if (s.b) { if (!(k === 0 && s.b.k === "title")) { cur = { t: "board", b: s.b, sec: sec, note: [] }; out.push(cur); } else cur = out[out.length - 1]; }
        if (cur) cur.note.push(AIS.WHO[s.w].s + "：" + s.t);
        if (s.ask) { cur = { t: "board", b: { k: "quiz", tag: "現場提問", h: s.t, o: s.ask.o, a: s.ask.a, why: s.ask.x && s.ask.x.t }, sec: sec, note: ["請學員舉手或口頭回答，再點選項揭曉。", "正確答案：" + s.ask.o[s.ask.a]] }; out.push(cur); }
      });
      add(u.after, sec);
      if (L.game && (L.scenes ? window.Sim : window.Game)) out.push({ t: "game", n: n + 1, L: L, sec: sec, note: ["全班一起玩「" + L.game.name + "」。可以請學員喊答案，或分組輪流上台操作。"].concat((L.game.tip || []).map(function (x) { return "重點：" + x; })) });
    });
    add(d.close, "總結");
    out.push({ t: "end" });
    return out;
  }

  /* 模擬畫面的講師備忘：任務、台詞與解答 */
  function simNote(sc) {
    var n = ["帶全班操作：" + (sc.task || ""), "請學員喊出要點哪裡、選哪個，講師代為操作；也可以請一位學員上台。"], ok = function (a) { return (a || []).filter(function (o) { return o.ok; })[0] || {}; }, ln = function (l) { if (l) n.push(AIS.WHO[l.w].s + "：" + l.t); };
    ln(sc.say);
    if (sc.view) { var h = sc.view.parts.concat(sc.view.meta || []).filter(function (p) { return p && p.hit; }); if (sc.k === "inspect") n.push("解答：" + h.map(function (p) { return "「" + p.t.replace(/\*\*/g, "").slice(0, 18) + "」（" + p.hit.tag + "）"; }).join("、")); }
    if (sc.k === "choose" || (sc.k === "phone" && sc.o)) n.push("解答：" + ok(sc.o).t + "。錯的選項也請點一次，讓全班看後果。");
    if (sc.dial) n.push("解答：打給「" + ok(sc.dial).t + "」" + (ok(sc.dial).s ? "（" + ok(sc.dial).s + "）" : ""));
    if (sc.k === "chat") sc.rounds.forEach(function (r, i) { n.push("解答 " + (i + 1) + "：" + (r.attach ? "只貼「" + r.attach.filter(function (x) { return x.ok; }).map(function (x) { return x.t; }).join("、") + "」；" : "") + "問法選「" + ok(r.o).t.slice(0, 30) + "…」"); });
    if (sc.k === "term") sc.steps.forEach(function (d, i) { n.push("解答 " + (i + 1) + "：" + ok(d.o).c); });
    if (sc.k === "form") n.push("解答：" + sc.parts.filter(function (p) { return typeof p !== "string"; }).map(function (p) { return p.a[p.ok || 0]; }).join("／"));
    if (sc.k === "switch") n.push("解答：要" + (sc.on || "開") + "的是 " + (sc.items.filter(function (x) { return x.want; }).map(function (x) { return x.t.replace(/\*\*/g, ""); }).join("、") || "（全部關閉）"));
    if (sc.k === "rank") n.push("解答：" + sc.items.map(function (x, i) { return (i + 1) + " " + x.t.replace(/\*\*/g, ""); }).join(" → "));
    if (sc.k === "place") n.push("解答：依卡片上的說明歸類，共 " + sc.cards.length + " 張，分到「" + sc.bins.join("」「") + "」。");
    ln(sc.done); return n;
  }

  /* ── 簡報專用的互動板書：task 演練（含倒數）、poll 現場調查、quiz 現場提問 ── */
  function head(b) { return (b.tag ? '<span class="btag">' + esc(b.tag) + "</span>" : "") + (b.h ? "<h3>" + rich(b.h) + "</h3>" : ""); }
  var X = {
    task: function (b) { return '<div class="b-task"><div class="th"><span class="lab">' + esc(b.tag || "演練") + "</span><b>" + rich(b.h) + "</b>" + (b.who ? "<span>" + esc(b.who) + "</span>" : "") + (b.min ? '<span class="cdw inter"><em id="cd" data-s="' + b.min * 60 + '">' + mmss(b.min * 60) + '</em><button id="cdgo">開始</button><button id="cdre">重設</button></span>' : "") + "</div><ol>" + b.steps.map(function (x) { return "<li>" + rich(x) + "</li>"; }).join("") + "</ol>" + (b.out ? '<p class="out"><b>產出</b>' + rich(b.out) + "</p>" : "") + "</div>"; },
    poll: function (b) { return head({ tag: b.tag || "現場調查", h: b.h }) + '<div class="b-poll inter">' + b.o.map(function (x) { return '<button data-n="0"><span>' + rich(x) + '</span><i></i><b>0</b></button>'; }).join("") + '</div><p class="hint inter">請學員舉手，點一下加一票（按住 Shift 再點可減一票）。<button id="pre">歸零</button></p>'; },
    quiz: function (b) { return head({ tag: b.tag || "現場提問", h: b.h }) + '<div class="b-ask inter">' + b.o.map(function (x, k) { return '<button data-k="' + k + '"><i>' + "ABCD"[k] + "</i><span>" + rich(x) + "</span></button>"; }).join("") + '</div><p class="why" hidden>' + rich(b.why || "") + "</p>"; }
  };
  function mmss(s) { return ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  function wire(b, body) {
    clearInterval(cd); cd = 0;
    if (b.k === "task" && b.min) {
      var el = $("#cd", body), left = b.min * 60, go = $("#cdgo", body);
      var draw = function () { el.textContent = mmss(left); el.classList.toggle("low", left <= 60 && left > 0); el.classList.toggle("end", left === 0); };
      go.onclick = function () { if (cd) { clearInterval(cd); cd = 0; go.textContent = "繼續"; return; } if (!left) left = b.min * 60; go.textContent = "暫停"; cd = setInterval(function () { left--; draw(); if (left <= 0) { clearInterval(cd); cd = 0; go.textContent = "開始"; AIS.beep("win"); } }, 1000); };
      $("#cdre", body).onclick = function () { clearInterval(cd); cd = 0; left = b.min * 60; go.textContent = "開始"; draw(); };
    } else if (b.k === "poll") {
      var bs = $$(".b-poll button", body), upd = function () { var max = Math.max.apply(null, bs.map(function (x) { return +x.dataset.n; })) || 1; bs.forEach(function (x) { $("b", x).textContent = x.dataset.n; $("i", x).style.width = (+x.dataset.n / max * 100) + "%"; }); };
      bs.forEach(function (x) { x.onclick = function (e) { x.dataset.n = Math.max(0, +x.dataset.n + (e.shiftKey ? -1 : 1)); upd(); AIS.beep("tick"); }; });
      $("#pre", body).onclick = function () { bs.forEach(function (x) { x.dataset.n = 0; }); upd(); };
    } else if (b.k === "quiz") {
      $$(".b-ask button", body).forEach(function (x) { x.onclick = function () { var ok = +x.dataset.k === b.a; x.classList.remove("no"); void x.offsetWidth; x.classList.add(ok ? "ok" : "no"); AIS.beep(ok ? "ok" : "no"); if (ok) { $$(".b-ask button", body).forEach(function (y) { if (y !== x) y.classList.add("dim"); }); var w = $(".why", body); if (b.why) { w.hidden = false; scale(); } } }; });
    }
  }

  /* ── 畫面 ── */
  function shell() {
    document.body.style.setProperty("--c", C.color); document.title = "講師簡報｜" + C.zi + " " + C.title;
    root.innerHTML = '<div class="stagew" id="stagew"><div class="stg" id="stg"><div class="bgfx" aria-hidden="true"><i></i><i></i><i></i></div><div class="shead"><span class="zi">' + C.zi + "</span><b>" + esc(C.title) + '</b><em id="sec"></em></div><div class="sbody" id="sbody"></div><div class="sfoot"><span>AI 資安風險實戰學程</span><span id="num"></span></div><div class="prog"><i id="prog"></i></div><div class="black" id="black" hidden></div></div></div>' +
      '<aside class="notes" id="notes" hidden><h2>講師備忘</h2><div id="ntxt"></div></aside>' +
      '<div class="bar" id="bar"><button data-a="prev" title="上一步（←）">◀</button><button data-a="next" title="下一步（→ 或空白鍵）">▶</button><span id="cnt"></span><span class="sp"></span><span class="timer" id="timer" title="按 T 開始或歸零">00:00</span><button data-a="timer">計時</button><button data-a="over" title="O">總覽</button><button data-a="notes" title="N">備忘</button><button data-a="full" title="F">全螢幕</button><a href="slides.html">換課程</a><a href="index.html#c/' + C.id + '">線上課程</a></div>' +
      '<div class="over" id="over" hidden></div>';
    $("#bar").onclick = function (e) { var b = e.target.closest("button"); if (b) act(b.dataset.a); };
    $("#stagew").onclick = function (e) { if (!e.target.closest("a,button,.inter")) step(1); };
    fit(); show();
  }
  function fit() {
    var w = $("#stagew"); if (!w) return; var s = Math.min(w.clientWidth / W, w.clientHeight / H);
    var st = $("#stg"); st.style.transform = "translate(-50%,-50%) scale(" + s + ")";
  }
  window.addEventListener("resize", fit);

  function show(back) {
    var s = S[i], body = $("#sbody"), stg = $("#stg");
    stg.className = "stg t-" + s.t; $("#sec").textContent = s.sec || ""; $("#num").textContent = (i + 1) + " / " + S.length; $("#cnt").textContent = (i + 1) + " / " + S.length; $("#prog").style.width = (i / (S.length - 1) * 100) + "%";
    if (s.t === "cover") body.innerHTML = '<div class="cover2"><div class="ctx"><p class="kick">AI 資安風險實戰學程　｜　' + C.hours + ' 小時課程</p><div class="bigzi">' + C.zi + "</div><h1>" + esc(C.title) + "</h1><h2>" + esc(C.sub) + '</h2><p class="by">講師 Allan　×　AI 小助理 阿拉蕾</p></div><div class="cpic"><img alt="" src="assets/char/allan-full.webp"><img alt="" src="assets/char/arale-full.webp"></div></div>';
    else if (s.t === "sec") body.innerHTML = '<div class="sec2"><div class="snum">' + s.n + '</div><div><p class="kick">單元 ' + s.n + "</p><h1>" + esc(s.L.title) + "</h1><h2>" + esc(s.L.sub || "") + '</h2><ul class="sgoal">' + s.L.goal.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul></div></div>";
    else if (s.t === "end") body.innerHTML = '<div class="end2"><img alt="" src="assets/char/arale-thumb.webp"><h1>謝謝大家</h1><h2>' + C.zi + "｜" + esc(C.title) + '</h2><p>課後請完成線上課程的闖關、情境演練與課後測驗，取得通過證明。</p><p class="by">Allan Lo 顧問　www.123hi.org</p></div>';
    else if (s.t === "game") {
      body.innerHTML = '<div class="gamebox inter" id="gbox"></div>'; if (s.L.scenes) { AIS.S.mute = true; Sim.open(C, s.n, $("#gbox"), { cls: true, game: true }); } else Game.open(C, s.n, $("#gbox"));
      $("#gbox").addEventListener("click", function (e) { var a = e.target.closest("a"); if (a) { e.preventDefault(); e.stopPropagation(); if (i < S.length - 1) { i++; show(); } } }, true);
    }
    else if (s.t === "sim") { body.innerHTML = '<div class="gamebox inter simbox" id="gbox"></div>'; AIS.S.mute = true; Sim.open(C, s.n, $("#gbox"), { cls: true, scene: s.k, auto: true, onNext: function () { if (i < S.length - 1) { i++; show(); } } }); }
    else { body.innerHTML = '<div class="sbin" id="bin">' + (X[s.b.k] ? X[s.b.k](s.b) : Board.html(s.b)) + "</div>"; wire(s.b, body); scale(); }
    if (s.t !== "game" && s.t !== "sim") AIS.stop();
    frags = (s.t === "board" && !(s.b.k === "poll" || s.b.k === "quiz")) || s.t === "sec" ? group($$(FRAG, body)) : [];
    f = back ? frags.length : 0; paint(true);
    body.classList.remove("in"); void body.offsetWidth; body.classList.add("in");
    $("#ntxt").innerHTML = (s.note && s.note.length ? s.note.map(function (n) { var m = /^(.{1,4})：/.exec(n); return "<p>" + (m ? "<b>" + esc(m[1]) + "</b>" + rich(n.slice(m[0].length)) : rich(n)) + "</p>"; }).join("") : '<p class="mut">這一頁沒有備忘。</p>');
    $("#notes").scrollTop = 0; try { history.replaceState(null, "", "#" + C.id + "/" + (i + 1)); } catch (e) { }
  }
  /* 板書放大到適合投影，內容太多時自動縮小 */
  function scale() {
    var bin = $("#bin"), aw = W - PADX * 2, ah = H - PADT - PADB, z = 1.42;
    for (; z > 0.78; z -= 0.04) { bin.style.width = (aw / z) + "px"; if (bin.offsetHeight * z <= ah) break; }
    bin.style.transform = "scale(" + z + ")"; bin.style.top = Math.max(0, (ah - bin.offsetHeight * z) / 2) + "px";
  }
  /* 太多行時分組出現，避免按太多下 */
  function group(els) { var n = els.length, per = n > 14 ? 3 : n > 8 ? 2 : 1, g = []; els.forEach(function (e, k) { e.classList.add("fr"); (g[Math.floor(k / per)] = g[Math.floor(k / per)] || []).push(e); }); return g; }
  function paint(instant) { frags.forEach(function (g, k) { g.forEach(function (e) { e.classList.toggle("on", k < f); e.classList.toggle("now", k === f - 1 && !instant); }); }); }
  function step(d) {
    if (!$("#over").hidden) return;
    if (d > 0) { if (f < frags.length) { f++; paint(); } else if (i < S.length - 1) { i++; show(); } }
    else { if (f > 0) { f--; paint(); } else if (i > 0) { i--; show(true); } }
  }
  function jump(k, back) { i = Math.max(0, Math.min(S.length - 1, k)); show(back); }
  function act(a) {
    if (a === "prev") step(-1); else if (a === "next") step(1);
    else if (a === "notes") { var n = $("#notes"); n.hidden = !n.hidden; document.body.classList.toggle("hasnotes", !n.hidden); fit(); }
    else if (a === "full") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
    else if (a === "timer") { if (t0) { t0 = 0; clearInterval(tick); $("#timer").textContent = "00:00"; $("#timer").classList.remove("run"); } else { t0 = Date.now(); $("#timer").classList.add("run"); tick = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); $("#timer").textContent = ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }, 500); } }
    else if (a === "over") over();
    else if (a === "black") $("#black").hidden = !$("#black").hidden;
  }
  function title(s) { return s.t === "cover" ? "封面" : s.t === "sec" ? "單元 " + s.n + "　" + s.L.title : s.t === "end" ? "結尾" : s.t === "game" ? "全班闖關：" + s.L.game.name : s.t === "sim" ? "操作：" + ((s.L.scenes[s.k] || {}).task || "本關重點") : (s.b.h || s.b.title || s.b.subj || s.b.n || "").replace(/\*\*/g, ""); }
  function over() {
    var o = $("#over"); if (!o.hidden) { o.hidden = true; return; }
    var last = ""; o.innerHTML = '<div class="oin"><h2>投影片總覽<button data-x="1">關閉</button></h2>' + S.map(function (s, k) { var h = s.sec !== last && s.sec ? "<h3>" + esc(s.sec) + "</h3>" : ""; last = s.sec || last; return h + '<button data-k="' + k + '" class="' + (k === i ? "on " : "") + (s.t === "sec" ? "s" : "") + '"><i>' + (k + 1) + "</i>" + esc(title(s)) + (s.t === "game" ? "<em>闖關</em>" : s.b && INTER[s.b.k] ? "<em>" + { task: "演練", poll: "調查", quiz: "提問" }[s.b.k] + "</em>" : "") + "</button>"; }).join("") + "</div>";
    o.hidden = false; o.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; o.hidden = true; if (b.dataset.k) jump(+b.dataset.k); };
    var on = $(".over .on"); if (on) on.scrollIntoView({ block: "center" });
  }
  document.addEventListener("keydown", function (e) {
    if (!C || e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key;
    if ((k === " " || k === "Enter") && e.target.closest && e.target.closest("button,a")) return;
    if (k === "ArrowRight" || k === " " || k === "PageDown" || k === "Enter") { step(1); e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "Backspace") { step(-1); e.preventDefault(); }
    else if (k === "ArrowDown") { if (i < S.length - 1) jump(i + 1); e.preventDefault(); } else if (k === "ArrowUp") { jump(i - 1, true); e.preventDefault(); }
    else if (k === "Home") jump(0); else if (k === "End") jump(S.length - 1, true);
    else if (/^n$/i.test(k)) act("notes"); else if (/^o$/i.test(k)) act("over"); else if (/^f$/i.test(k)) act("full"); else if (/^t$/i.test(k)) act("timer"); else if (/^b$/i.test(k)) act("black");
    else if (k === "Escape") { $("#over").hidden = true; $("#black").hidden = true; }
  });
  /* 滑鼠靜止時隱藏控制列 */
  var hide = 0; document.addEventListener("mousemove", function () { document.body.classList.remove("idle"); clearTimeout(hide); hide = setTimeout(function () { document.body.classList.add("idle"); }, 2600); });

  function pick() {
    C = null; document.title = "講師簡報｜AI 資安風險實戰學程"; document.body.style.setProperty("--c", "#0e8f9a");
    root.innerHTML = '<div class="pick"><p class="kick">AI 資安風險實戰學程</p><h1>講師簡報</h1><p>實體課程投影用的互動式簡報：重點逐步出現、現場提問點選揭曉、舉手調查即時統計、演練倒數計時、全班一起闖關。</p><div class="pgrid">' + ORDER.map(function (id) { var c = AIS_COURSES[id]; return c ? '<a href="#' + id + '" style="--c:' + c.color + '"><span>' + c.zi + "</span><b>" + esc(c.title) + "</b><small>" + c.hours + " 小時　" + build(c).length + " 張</small></a>" : ""; }).join("") + '</div><div class="keys"><b>操作方式</b><span><kbd>→</kbd> <kbd>空白鍵</kbd> 或點一下畫面：下一步</span><span><kbd>←</kbd>：上一步</span><span><kbd>↓</kbd> <kbd>↑</kbd>：直接換頁</span><span><kbd>N</kbd>：講師備忘</span><span><kbd>O</kbd>：總覽與跳頁</span><span><kbd>T</kbd>：計時</span><span><kbd>F</kbd>：全螢幕</span><span><kbd>B</kbd>：黑畫面</span></div><p><a href="index.html">回線上課程</a></p></div>';
  }
  function route() {
    var a = location.hash.replace(/^#/, "").split("/"), c = AIS_COURSES[a[0]];
    if (!c) return pick();
    if (C !== c) { C = c; S = build(c); i = Math.max(0, Math.min(S.length - 1, (+a[1] || 1) - 1)); shell(); }
  }
  window.addEventListener("hashchange", route); route();
})();
