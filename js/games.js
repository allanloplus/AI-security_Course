/* 闖關遊戲：sort 分類、spot 找錯、order 排序、choice 情境抉擇、match 配對、term 模擬終端機 */
(function () {
  "use strict";
  var $ = AIS.$, $$ = AIS.$$, esc = AIS.esc, rich = AIS.rich, C, n, G, P, root, miss, total, at;

  function open(c, lv, el) {
    C = c; n = lv; G = c.levels[lv - 1].game; P = AIS.P(c.id); root = el; miss = 0; at = 0;
    total = G.type === "sort" ? G.cards.length : G.type === "spot" ? G.rounds.reduce(function (s, r) { return s + r.parts.filter(function (p) { return p.bad; }).length; }, 0) : G.type === "order" ? G.rounds.reduce(function (s, r) { return s + r.items.length; }, 0) : G.type === "match" ? G.rounds.reduce(function (s, r) { return s + r.pairs.length; }, 0) : G.rounds.length;
    el.innerHTML = '<section class="game t-' + G.type + '"><div class="lhead"><a class="back" href="#c/' + c.id + '">' + c.zi + '｜課程地圖</a><h1><span class="pt">第 ' + n + " 關闖關</span>" + esc(G.name) + '</h1><span class="gstat"><span id="gpos"></span><span id="gmiss">失誤 0</span></span></div><div class="say" id="say"></div><div class="play" id="play"></div></section>';
    AIS.bubble($("#say"), G.intro);
    $("#play").innerHTML = '<div class="ghow"><p>' + rich(G.how || HOW[G.type]) + '</p><button class="btn pri" id="go">開始</button></div>';
    $("#go").onclick = function () { AIS.stop(); RUN[G.type](); };
  }
  var HOW = {
    sort: "一次出現一張卡片，判斷它屬於哪一類，按下對應的按鈕。",
    spot: "讀完內容，點選你認為有問題的句子。全部找完後按「我找完了」。點到沒問題的句子會算失誤。",
    order: "依正確順序，一個一個點選步驟。",
    choice: "讀完情境，選出最適當的做法。",
    match: "先點左邊一項，再點右邊與它對應的一項。",
    term: "每一步有幾個指令可選，選出這一步該下的指令。選錯可以再選，但會算失誤。"
  };
  function stat(k, of) { $("#gpos").textContent = (k + 1) + " / " + of; $("#gmiss").textContent = "失誤 " + miss; }
  function bad() { miss++; AIS.beep("no"); $("#gmiss").textContent = "失誤 " + miss; $("#gmiss").classList.add("hit"); setTimeout(function () { var m = $("#gmiss"); if (m) m.classList.remove("hit"); }, 400); }
  function good() { AIS.beep("ok"); }
  function fb(ok, text, more) { return '<div class="fb ' + (ok ? "ok" : "no") + '"><b>' + (ok ? "答對了" : "答錯了") + "</b>" + (more ? "<p>" + rich(more) + "</p>" : "") + (text ? "<p>" + rich(text) + "</p>" : "") + '<button class="btn pri" id="nx">繼續</button></div>'; }
  function next(fn) { var b = $("#nx"); b.onclick = fn; b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest", behavior: "smooth" }); }

  var RUN = {
    sort: function () {
      var cards = AIS.shuffle(G.cards);
      (function turn() {
        if (at >= cards.length) return end(); var c = cards[at]; stat(at, cards.length);
        $("#play").innerHTML = '<div class="card1"><p>' + rich(c.t) + '</p></div><div class="bins">' + G.bins.map(function (b, k) { return '<button class="btn bin" data-k="' + k + '">' + esc(b) + "</button>"; }).join("") + '</div><div id="fb"></div>';
        $(".bins").onclick = function (e) {
          var b = e.target.closest("button"); if (!b) return; var ok = +b.dataset.k === c.a; ok ? good() : bad();
          $$(".bins button").forEach(function (x, k) { x.disabled = true; if (k === c.a) x.classList.add("good"); else if (x === b) x.classList.add("wrong"); });
          $("#fb").innerHTML = fb(ok, c.x, ok ? "" : "正確答案：" + G.bins[c.a]); next(function () { at++; turn(); });
        };
      })();
    },
    spot: function () {
      (function turn() {
        if (at >= G.rounds.length) return end(); var r = G.rounds[at], left = r.parts.filter(function (p) { return p.bad; }).length; stat(at, G.rounds.length);
        $("#play").innerHTML = '<div class="paper"><h3>' + esc(r.title) + "</h3>" + (r.hint ? '<p class="hint">' + rich(r.hint) + "</p>" : "") + '<div class="parts">' + r.parts.map(function (p, k) { return '<button data-k="' + k + '">' + rich(p.t) + "</button>"; }).join("") + '</div></div><p class="left" id="left"></p><ul class="found" id="found"></ul><button class="btn pri" id="fin">我找完了</button>';
        function paint() { $("#left").textContent = "這份內容有 " + r.parts.filter(function (p) { return p.bad; }).length + " 個問題，還有 " + left + " 個沒找到。"; }
        paint();
        $(".parts").onclick = function (e) {
          var b = e.target.closest("button"); if (!b || b.disabled) return; var p = r.parts[+b.dataset.k];
          if (p.bad) { good(); b.classList.add("good"); b.disabled = true; left--; paint(); $("#found").insertAdjacentHTML("beforeend", "<li>" + rich(p.x || "") + "</li>"); if (!left) $("#fin").click(); }
          else { bad(); b.classList.add("shake"); setTimeout(function () { b.classList.remove("shake"); }, 400); }
        };
        $("#fin").onclick = function () {
          $$(".parts button").forEach(function (b) { var p = r.parts[+b.dataset.k]; if (p.bad && !b.disabled) { b.classList.add("missed"); miss++; $("#found").insertAdjacentHTML("beforeend", '<li class="missed">漏掉了：' + rich(p.x || "") + "</li>"); } b.disabled = true; });
          $("#gmiss").textContent = "失誤 " + miss; this.outerHTML = '<button class="btn pri" id="nx">' + (at < G.rounds.length - 1 ? "下一份" : "看結果") + "</button>"; $("#left").textContent = left ? "紅框是漏掉的問題。" : "全部找到了。"; next(function () { at++; turn(); });
        };
      })();
    },
    order: function () {
      (function turn() {
        if (at >= G.rounds.length) return end(); var r = G.rounds[at], k = 0; stat(at, G.rounds.length);
        $("#play").innerHTML = '<h3 class="gq">' + rich(r.q) + '</h3><ol class="done" id="done"></ol><div class="chips" id="chips">' + AIS.shuffle(r.items.map(function (t, j) { return '<button data-j="' + j + '">' + rich(t) + "</button>"; })).join("") + '</div><div id="fb"></div>';
        $("#chips").onclick = function (e) {
          var b = e.target.closest("button"); if (!b) return;
          if (+b.dataset.j !== k) { bad(); b.classList.add("shake"); setTimeout(function () { b.classList.remove("shake"); }, 400); return; }
          good(); k++; $("#done").insertAdjacentHTML("beforeend", "<li>" + b.innerHTML + "</li>"); b.remove();
          if (k === r.items.length) { $("#fb").innerHTML = fb(true, r.x); $("#fb b").textContent = "順序正確"; next(function () { at++; turn(); }); }
        };
      })();
    },
    choice: function () {
      (function turn() {
        if (at >= G.rounds.length) return end(); var r = G.rounds[at]; stat(at, G.rounds.length);
        $("#play").innerHTML = (r.s ? '<div class="scene">' + rich(r.s) + "</div>" : "") + '<h3 class="gq">' + rich(r.q) + '</h3><div class="opts">' + AIS.shuffle(r.o.map(function (o, k) { return '<button data-k="' + k + '">' + rich(o.t) + "</button>"; })).join("") + '</div><div id="fb"></div>';
        $(".opts").onclick = function (e) {
          var b = e.target.closest("button"); if (!b) return; var o = r.o[+b.dataset.k], right = r.o.filter(function (x) { return x.ok; })[0]; o.ok ? good() : bad();
          $$(".opts button").forEach(function (x) { x.disabled = true; if (r.o[+x.dataset.k].ok) x.classList.add("good"); else if (x === b) x.classList.add("wrong"); });
          $("#fb").innerHTML = fb(!!o.ok, o.ok ? o.x : right.x, o.ok ? "" : o.x); next(function () { at++; turn(); });
        };
      })();
    },
    match: function () {
      (function turn() {
        if (at >= G.rounds.length) return end(); var r = G.rounds[at], sel = null, left = r.pairs.length; stat(at, G.rounds.length);
        $("#play").innerHTML = '<h3 class="gq">' + rich(r.q) + '</h3><div class="pairs"><div id="pl">' + r.pairs.map(function (p, k) { return '<button data-k="' + k + '">' + rich(p[0]) + "</button>"; }).join("") + '</div><div id="pr">' + AIS.shuffle(r.pairs.map(function (p, k) { return '<button data-k="' + k + '">' + rich(p[1]) + "</button>"; })).join("") + '</div></div><div id="fb"></div>';
        $("#pl").onclick = function (e) { var b = e.target.closest("button"); if (!b || b.disabled) return; $$("#pl button").forEach(function (x) { x.classList.remove("sel"); }); b.classList.add("sel"); sel = b; AIS.beep("tick"); };
        $("#pr").onclick = function (e) {
          var b = e.target.closest("button"); if (!b || b.disabled) return; if (!sel) { $("#fb").innerHTML = '<p class="hint">請先點左邊的一項。</p>'; return; }
          if (b.dataset.k !== sel.dataset.k) { bad(); b.classList.add("shake"); setTimeout(function () { b.classList.remove("shake"); }, 400); return; }
          good(); var c = "p" + (r.pairs.length - left) % 6; [b, sel].forEach(function (x) { x.disabled = true; x.classList.remove("sel"); x.classList.add("good", c); }); sel = null; left--;
          if (!left) { $("#fb").innerHTML = fb(true, r.x); $("#fb b").textContent = "全部配對完成"; next(function () { at++; turn(); }); }
        };
      })();
    },
    term: function () {
      $("#play").innerHTML = '<div class="goal" id="goal"></div><pre class="b-term gterm" id="log" aria-live="polite"></pre><div class="cmds" id="cmds"></div><div id="fb"></div>';
      var log = $("#log"); log.textContent = "";
      function put(cls, t) { var s = document.createElement("span"); s.className = cls; s.textContent = t + "\n"; log.appendChild(s); log.scrollTop = 1e6; }
      (function turn() {
        if (at >= G.rounds.length) return end(); var r = G.rounds[at]; stat(at, G.rounds.length);
        $("#goal").innerHTML = "<b>第 " + (at + 1) + " 步</b>" + rich(r.goal); $("#fb").innerHTML = "";
        $("#cmds").innerHTML = AIS.shuffle(r.o.map(function (o, k) { return '<button data-k="' + k + '">' + esc(o.c) + "</button>"; })).join("");
        $("#cmds").onclick = function (e) {
          var b = e.target.closest("button"); if (!b || b.disabled) return; var o = r.o[+b.dataset.k];
          put("cmd", (G.prompt || "$") + " " + o.c); if (o.out) put(o.ok ? "" : "warn", o.out);
          if (!o.ok) { bad(); b.disabled = true; b.classList.add("wrong"); $("#fb").innerHTML = '<div class="fb no"><b>這一步不該這樣做</b><p>' + rich(o.x || "") + "</p></div>"; return; }
          good(); $$("#cmds button").forEach(function (x) { x.disabled = true; }); b.classList.add("good");
          $("#fb").innerHTML = fb(true, o.x); $("#fb b").textContent = "做對了"; next(function () { at++; turn(); });
        };
      })();
    }
  };

  function end() {
    var r = miss / total, s = r <= 0.1 ? 3 : r <= 0.35 ? 2 : r <= 0.7 ? 1 : 0, last = n === C.levels.length;
    if (s > (P.stars[n] || 0)) { P.stars[n] = s; AIS.save(); }
    $("#gpos").textContent = "完成";
    AIS.beep(s ? "win" : "no");
    AIS.bubble($("#say"), s ? G.win : { w: "R", m: "sad", t: "這一關失誤比較多，沒關係，我們再挑戰一次！" });
    $("#play").innerHTML = '<div class="result"><div class="big">' + AIS.stars(s) + "</div><h3>" + (s ? "過關" : "尚未過關") + "</h3><p>共 " + total + " 個判斷，失誤 " + miss + " 次。" + (s ? "" : "拿到一顆星以上才能解鎖下一關。") + "</p>" +
      (G.tip ? '<div class="tips"><b>本關重點</b><ul>' + G.tip.map(function (t) { return "<li>" + rich(t) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<p class="acts">' + (s ? '<a class="btn pri" href="#c/' + C.id + (last ? "" : "/l/" + (n + 1)) + '">' + (last ? "回課程地圖，準備測驗" : "前往第 " + (n + 1) + " 關") + "</a>" : "") + '<button class="btn ' + (s ? "ghost" : "pri") + '" id="re">再玩一次</button><a class="btn ghost" href="#c/' + C.id + '">課程地圖</a></p></div>';
    $("#re").onclick = function () { open(C, n, root); };
  }
  window.Game = { open: open, types: Object.keys(RUN) };
})();
