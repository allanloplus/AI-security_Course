/* 模擬現場引擎：每一關是一連串「模擬畫面」（信箱、AI 對話、終端機、電話、表單、設定面板…），學員直接在畫面上操作。
   資料格式見 製作規格/模擬關卡規格.md。Sim.open(course, 第幾關, 容器, {game:直接進遊戲, cls:課堂模式不存進度, scene:從第幾幕開始}) */
(function () {
  "use strict";
  var esc = AIS.esc, rich = AIS.rich;
  function win(w, inner) { w = w || {}; return '<div class="win' + (w.dark ? " dark" : "") + '"><div class="bar"><i></i><i></i><i></i>' + esc(w.t || "") + (w.r ? "<em>" + esc(w.r) + "</em>" : "") + "</div>" + inner + "</div>"; }
  function cells(r) { return "<b>" + esc(r[0]) + "</b><span>" + esc(r[1] || "") + "</span><time>" + esc(r[2] || "") + "</time>"; }
  /* 可檢視的內容：mail／doc 為行內文字，code／log／chat 為一列一列 */
  function view(v) {
    var rows = /^(code|log|chat)$/.test(v.style);
    function one(p, k) {
      var s = typeof p === "string";
      if (rows) return '<div class="row' + (s ? "" : " spt") + (p.who ? " w-" + p.who : "") + '"' + (s ? "" : ' data-k="' + k + '"') + ">" + (v.style === "chat" ? rich(s ? p : p.t) : esc(s ? p : p.t)) + "</div>";
      return s ? rich(p) : '<span class="spt' + (p.cls ? " " + p.cls : "") + '" data-k="' + k + '">' + rich(p.t) + "</span>";
    }
    return '<div class="view v-' + (v.style || "doc") + '">' + (v.title || v.meta ? '<div class="vh">' + (v.title ? "<h3>" + rich(v.title) + "</h3>" : "") + (v.meta ? '<div class="vm">' + v.meta.map(function (p, k) { return typeof p === "string" ? rich(p) : '<span class="spt" data-k="m' + k + '">' + rich(p.t) + "</span>"; }).join("") + "</div>" : "") + "</div>" : "") + '<div class="vb">' + v.parts.map(one).join("") + "</div></div>";
  }
  function bindView(el, v, c, fin) {
    var all = v.parts.concat(v.meta || []).filter(function (p) { return p && p.hit; }), need = v.need || all.length, got = 0, box = el.querySelector(".view");
    box.classList.add("insp"); c.prog(0, need);
    box.onclick = function (e) {
      var t = e.target.closest(".spt"); if (!t || t.classList.contains("sfound") || got >= need) return;
      var k = t.dataset.k, p = k[0] === "m" ? v.meta[+k.slice(1)] : v.parts[+k];
      if (!p.hit) { t.classList.add("nope"); setTimeout(function () { t.classList.remove("nope"); }, 500); c.miss(); c.tip(p.no || "這裡沒有問題，再找找看。", false); return; }
      t.classList.add("sfound"); t.dataset.s = p.hit.tag || "✓"; got++; c.ok(10); c.tip(p.hit.x, true); c.prog(got, need, p.hit.tag);
      if (p.hit.sig != null) c.sig(p.hit.sig); if (p.hit.say) c.say(p.hit.say);
      if (got >= need) { box.classList.remove("insp"); fin(); }
    };
  }
  function typeOut(el, text, c, done, step) { var i = 0; (function t() { if (!c.alive()) return; el.innerHTML = rich(text.slice(0, i)); el.parentNode.scrollTop = 1e6; if (i < text.length) { i += step || 2; setTimeout(t, 16); } else done && done(); })(); }

  /* ── 各種模擬畫面 ── */
  var R = {};
  R.open = function (s, c) {
    c.el.innerHTML = win(s.win, '<div class="inbox">' + (s.side ? '<div class="side">' + s.side.map(function (x, i) { return i ? "<span>" + esc(x) + "</span>" : "<b>" + esc(x) + "</b>"; }).join("") + "</div>" : "") + '<ul class="list">' + s.rows.map(function (r) { return "<li>" + cells(r) + "</li>"; }).join("") + "</ul></div>");
    setTimeout(function () { if (!c.alive()) return; var li = document.createElement("li"); li.className = "new"; li.tabIndex = 0; li.innerHTML = cells(s.add); c.q(".list").prepend(li); AIS.beep("tick"); li.onclick = function () { c.ok(5); c.fin(true); }; }, s.wait || 1500);
  };
  R.inspect = function (s, c) { c.el.innerHTML = win(s.win, view(s.view)); bindView(c.el, s.view, c, c.fin); };
  R.choose = function (s, c) {
    c.el.innerHTML = win(s.win, (s.view ? view(s.view) : "") + '<div class="pad">' + (s.q ? '<p class="q">' + rich(s.q) + "</p>" : "") + '<div class="sacts">' + s.o.map(function (o, k) { return '<button data-k="' + k + '">' + rich(o.t) + (o.s ? "<small>" + esc(o.s) + "</small>" : "") + "</button>"; }).join("") + '</div><div class="fx"></div></div>');
    c.qq(".sacts button").forEach(function (b) {
      b.onclick = function () {
        var o = s.o[+b.dataset.k]; if (o.say) c.say(o.say);
        if (o.reply) c.q(".fx").innerHTML = '<div class="tp ' + (o.ok ? "ok" : "no") + '"><b>' + esc(o.reply[0]) + "</b><br>" + rich(o.reply[1]) + "</div>";
        if (o.fx) { var ov = document.createElement("div"); ov.className = "over"; ov.innerHTML = '<div class="doom"><h3>' + esc(o.fx.h) + "</h3><ol>" + o.fx.rows.map(function (x, i) { return '<li style="animation-delay:' + (i * .7 + .4) + 's"><b>' + esc(x[0]) + "</b>" + esc(x[1]) + "</li>"; }).join("") + "</ol><button>⏪ 倒帶，再選一次</button></div>"; c.el.appendChild(ov); ov.querySelector("button").onclick = function () { ov.remove(); }; }
        if (o.ok) { c.ok(20); c.tip(o.x, true); c.qq(".sacts button").forEach(function (x) { x.disabled = true; }); b.classList.add("good"); c.fin(); }
        else { c.miss(); b.disabled = true; c.tip(o.x, false); }
      };
    });
  };
  R.phone = function (s, c) {
    var w = AIS.WHO[s.w || "H"], wave = '<div class="wave">' + new Array(14).join("<i></i>") + "</div>", iv;
    c.el.innerHTML = '<div class="over stay"><div class="phone"></div></div>'; var ph = c.q(".phone");
    function talk() {
      clearInterval(iv); ph.classList.remove("ring");
      ph.innerHTML = "<small>通話中</small><h3>" + esc(s.who) + "</h3>" + wave + '<div class="sub">「' + esc(s.line.t) + '」</div><div class="sopts" hidden>' + (s.o || []).map(function (o, k) { return '<button data-k="' + k + '">' + esc(o.t) + "</button>"; }).join("") + "</div>";
      c.qq(".wave i").forEach(function (x, k) { x.style.animationDelay = (k * 73 % 500) + "ms"; });
      (s.sigs || []).forEach(function (k, j) { setTimeout(function () { c.alive() && c.sig(k); }, 1500 + j * 1500); });
      AIS.say(s.line, function () { if (!c.alive()) return; if (!s.o) { c.ok(10); return c.fin(); } c.q(".sopts").hidden = false; });
      c.qq(".sopts button").forEach(function (b) { b.onclick = function () { var o = s.o[+b.dataset.k]; if (o.say) c.say(o.say); if (!o.ok) { c.miss(); b.disabled = true; c.tip(o.x, false); return; } c.ok(30); c.tip(o.x, true); c.q(".wave").style.display = "none"; c.q(".sopts").remove(); if (o.then) c.q(".sub").textContent = o.then; c.fin(); }; });
    }
    if (s.dial) {
      ph.innerHTML = "<small>通訊錄</small><h3>要打給誰？</h3><ul class=\"contacts\">" + s.dial.map(function (d, k) { return '<li data-k="' + k + '">' + esc(d.t) + "<small>" + esc(d.s || "") + "</small></li>"; }).join("") + "</ul>";
      c.qq(".contacts li").forEach(function (li) { li.onclick = function () { var d = s.dial[+li.dataset.k]; if (d.ok) { c.ok(20); c.tip(d.x, true); talk(); } else { c.miss(); li.classList.add("off"); c.tip(d.x, false); } }; });
    } else {
      ph.classList.add("ring"); ph.innerHTML = "<small>來電　" + esc(s.time || "") + "</small><h3>" + esc(s.who) + '</h3>' + (s.anon ? '<div class="anon">👤</div>' : '<img alt="" src="' + w.img() + '">') + '<div class="sopts"><button>接聽</button></div>';
      iv = setInterval(function () { c.alive() ? AIS.beep("tick") : clearInterval(iv); }, 1300); ph.querySelector("button").onclick = talk;
    }
  };
  R.chat = function (s, c) {
    var r = 0, pick, pr;
    c.el.innerHTML = win(s.win || { t: s.app || "Claude" }, '<div class="cl"><div class="chat"><div class="msg ai">' + rich(s.hello || "有什麼需要我幫忙的嗎？") + '</div></div><div class="compose"></div></div>');
    function round() {
      var d = s.rounds[r]; pick = {}; pr = -1;
      c.q(".compose").innerHTML = (d.attach ? "<h4>" + esc(d.ah || "要貼上的內容（可複選）") + '</h4><div class="schips">' + d.attach.map(function (a, k) { return '<button data-k="' + k + '">' + esc(a.t) + "</button>"; }).join("") + "</div>" : "") + "<h4>" + esc(d.ask || "要怎麼說") + '</h4><div class="pr">' + d.o.map(function (o, k) { return '<button data-k="' + k + '">' + rich(o.t) + "</button>"; }).join("") + '</div><button class="send">送出</button>';
      c.qq(".schips button").forEach(function (b) { b.onclick = function () { pick[b.dataset.k] = !pick[b.dataset.k]; b.classList.toggle("on"); }; });
      c.qq(".pr button").forEach(function (b) { b.onclick = function () { if (b.disabled) return; pr = +b.dataset.k; c.qq(".pr button").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
      c.q(".send").onclick = function () {
        var sel = Object.keys(pick).filter(function (k) { return pick[k]; }), bad = sel.filter(function (k) { return !d.attach[k].ok; });
        if (pr < 0 || (d.attach && !sel.length)) { this.animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 250); return; }
        if (bad.length) { c.miss(); c.tip(d.attach[bad[0]].x, false); if (d.attach[bad[0]].say) c.say(d.attach[bad[0]].say); bad.forEach(function (k) { pick[k] = false; c.q('.schips [data-k="' + k + '"]').classList.remove("on"); }); return; }
        var o = d.o[pr], chat = c.q(".chat"), m = document.createElement("div"); chat.insertAdjacentHTML("beforeend", '<div class="msg u">' + rich(o.t) + (sel.length ? "<br><small>〔" + sel.map(function (k) { return esc(d.attach[k].t); }).join("、") + "〕</small>" : "") + "</div>");
        m.className = "msg ai" + (o.leak ? " leak" : ""); chat.appendChild(m); c.q(".send").disabled = true;
        typeOut(m, o.reply, c, function () {
          if (o.say) c.say(o.say); c.tip(o.x, !!o.ok);
          if (!o.ok) { c.miss(); c.q(".send").disabled = false; c.q('.pr [data-k="' + pr + '"]').disabled = true; c.q('.pr [data-k="' + pr + '"]').classList.remove("on"); pr = -1; return; }
          c.ok(20); r++; if (r < s.rounds.length) round(); else { c.q(".compose").innerHTML = ""; c.fin(); }
        });
      };
    }
    round();
  };
  R.term = function (s, c) {
    var k = 0, pm = s.prompt || "$";
    c.el.innerHTML = win(Object.assign({ dark: true, t: "終端機" }, s.win), '<div class="term"><pre class="tout">' + esc(s.pre || "") + '</pre></div><div class="tctl"><p class="tgoal"></p><div class="tcmds"></div></div>');
    var out = c.q(".tout");
    function step() {
      var d = s.steps[k]; c.q(".tgoal").innerHTML = "<b>第 " + (k + 1) + " / " + s.steps.length + " 步</b>　" + rich(d.goal);
      c.q(".tcmds").innerHTML = AIS.shuffle(d.o.map(function (o, i) { return i; })).map(function (i) { return '<button data-k="' + i + '">' + esc(d.o[i].c) + "</button>"; }).join("");
      c.qq(".tcmds button").forEach(function (b) {
        b.onclick = function () {
          var o = d.o[+b.dataset.k]; if (!o.ok) { c.miss(); b.disabled = true; c.tip(o.x, false); return; }
          c.ok(15); c.tip(o.x, true); c.q(".tcmds").innerHTML = ""; var lines = (o.out || "").split("\n"), i = 0, cmd = o.c, j = 0;
          out.insertAdjacentHTML("beforeend", '\n<span class="pm">' + esc(pm) + "</span> <span class=\"cm\"></span>"); var cm = c.qq(".cm").pop();
          (function ty() { if (!c.alive()) return; cm.textContent = cmd.slice(0, j); out.parentNode.scrollTop = 1e6; if (j < cmd.length) { j += 2; setTimeout(ty, 14); } else pr(); })();
          function pr() { if (!c.alive()) return; if (i < lines.length && o.out) { out.insertAdjacentText("beforeend", "\n" + lines[i++]); out.parentNode.scrollTop = 1e6; setTimeout(pr, 70); } else { k++; if (k < s.steps.length) step(); else { c.q(".tgoal").textContent = ""; c.fin(); } } }
        };
      });
    }
    step();
  };
  R.form = function (s, c) {
    c.el.innerHTML = win(s.win, '<div class="view v-' + (s.style || "doc") + ' form">' + (s.title ? '<div class="vh"><h3>' + rich(s.title) + "</h3></div>" : "") + '<div class="vb">' + s.parts.map(function (p, k) {
      if (typeof p === "string") return s.style === "code" ? esc(p) : rich(p);
      return '<select data-k="' + k + '"><option value="">請選擇</option>' + AIS.shuffle(p.a.map(function (x, i) { return i; })).map(function (i) { return '<option value="' + i + '">' + esc(p.a[i]) + "</option>"; }).join("") + "</select>";
    }).join("") + '</div></div><div class="pad"><button class="schk">檢查</button></div>');
    c.q(".schk").onclick = function () {
      var bad = [], blank = 0; c.qq("select").forEach(function (e) { var p = s.parts[+e.dataset.k]; e.classList.remove("bad"); if (e.value === "") { blank++; e.classList.add("bad"); } else if (+e.value === (p.ok || 0)) { e.classList.add("good"); e.disabled = true; } else { e.classList.add("bad"); bad.push(p.x); } });
      if (blank) return c.tip("還有 " + blank + " 個空格沒有選。", false);
      if (bad.length) { bad.forEach(c.miss); return c.tip(bad.filter(Boolean).join("\n") || "有幾格不對，再想想。", false); }
      c.ok(25); c.tip(s.x || "全部正確。", true); this.remove(); c.fin();
    };
  };
  R.switch = function (s, c) {
    var st = s.items.map(function (x) { return !!x.on; });
    c.el.innerHTML = win(s.win, '<div class="pad">' + (s.title ? '<p class="q">' + rich(s.title) + "</p>" : "") + '<ul class="sw">' + s.items.map(function (x, k) { return '<li data-k="' + k + '"><div><b>' + rich(x.t) + "</b>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + '<em></em></div><button role="switch" aria-checked="' + st[k] + '"><i></i><span>' + (s.on || "開") + "</span><span>" + (s.off || "關") + "</span></button></li>"; }).join("") + '</ul><button class="schk">' + esc(s.btn || "套用設定") + "</button></div>");
    c.qq(".sw button").forEach(function (b) { b.onclick = function () { var k = +b.parentNode.dataset.k; st[k] = !st[k]; b.setAttribute("aria-checked", st[k]); b.parentNode.className = ""; b.parentNode.querySelector("em").textContent = ""; }; });
    c.q(".schk").onclick = function () {
      var bad = 0; s.items.forEach(function (x, k) { var li = c.q('.sw li[data-k="' + k + '"]'), ok = st[k] === !!x.want; li.className = ok ? "good" : "bad"; li.querySelector("em").textContent = ok ? "" : x.x || ""; if (!ok) { bad++; c.miss(); } });
      if (bad) return c.tip("有 " + bad + " 項設定不對，看紅色的說明再調整。", false);
      c.ok(25); c.tip(s.x || "設定正確。", true); this.remove(); c.qq(".sw button").forEach(function (b) { b.disabled = true; }); c.fin();
    };
  };
  R.rank = function (s, c) {
    var ord = AIS.shuffle(s.items.map(function (x, i) { return i; })); if (ord.every(function (v, i) { return v === i; })) ord.reverse();
    c.el.innerHTML = win(s.win, '<div class="pad">' + (s.q ? '<p class="q">' + rich(s.q) + "</p>" : "") + '<ol class="rk"></ol><button class="schk">檢查順序</button></div>');
    function draw(mark) { c.q(".rk").innerHTML = ord.map(function (v, i) { var x = s.items[v]; return '<li class="' + (mark ? (v === i ? "good" : "bad") : "") + '"><span>' + (i + 1) + "</span><div><b>" + rich(x.t) + "</b>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + '</div><button data-i="' + i + '" data-d="-1" aria-label="上移">▲</button><button data-i="' + i + '" data-d="1" aria-label="下移">▼</button></li>'; }).join(""); }
    draw(); c.q(".rk").onclick = function (e) { var b = e.target.closest("button"); if (!b || !c.q(".schk")) return; var i = +b.dataset.i, j = i + (+b.dataset.d); if (j < 0 || j >= ord.length) return; var t = ord[i]; ord[i] = ord[j]; ord[j] = t; draw(); };
    c.q(".schk").onclick = function () { var bad = ord.filter(function (v, i) { return v !== i; }).length; draw(true); if (bad) { c.miss(); return c.tip("有 " + bad + " 項位置不對（紅色）。" + (s.hint || ""), false); } c.ok(25); c.tip(s.x || "順序正確。", true); this.remove(); c.fin(); };
  };
  R.place = function (s, c) {
    var k = 0, q = AIS.shuffle(s.cards);
    c.el.innerHTML = win(s.win, '<div class="pad">' + (s.q ? '<p class="q">' + rich(s.q) + "</p>" : "") + '<div class="pcard"></div><div class="sbins">' + s.bins.map(function (b, i) { return '<button data-k="' + i + '"><b>' + esc(b) + '</b><div class="in"></div></button>'; }).join("") + "</div></div>");
    function card() { c.prog(k, q.length); if (k >= q.length) { c.q(".pcard").innerHTML = ""; return c.fin(); } c.q(".pcard").innerHTML = '<div class="pc"><small>' + (k + 1) + " / " + q.length + "</small>" + rich(q[k].t) + "</div>"; }
    c.qq(".sbins button").forEach(function (b) { b.onclick = function () { if (k >= q.length) return; var x = q[k]; if (+b.dataset.k !== x.a) { c.miss(); b.animate([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 250); return c.tip(x.no || "不是這一類，再想想。", false); } c.ok(8); c.tip(x.x, true); b.querySelector(".in").insertAdjacentHTML("beforeend", "<span>" + rich(x.t) + "</span>"); k++; card(); }; });
    card();
  };
  R.sum = function (s, c) { c.el.innerHTML = '<div class="sum"><div><h3>' + rich(s.h) + '</h3><div class="three">' + s.stamps.map(function (x) { return "<b" + (x.length > 2 ? ' class="sm"' : "") + ">" + esc(x) + "</b>"; }).join("") + "</div><p>" + rich(s.p || "") + "</p></div></div>"; c.fin(); };
  var KINDS = Object.keys(R);

  function open(C, n, root, opt) {
    opt = opt || {}; var L = C.levels[n - 1], P = AIS.P(C.id), live = !opt.cls, sc = L.scenes.concat(L.recap ? [Object.assign({ k: "sum", task: "記住這一關的重點" }, L.recap)] : []), i = 0, score = 0, tok = 0, onMiss = null, last = n === C.levels.length;
    function q(s) { return root.querySelector(s); } function qq(s) { return [].slice.call(root.querySelectorAll(s)); }
    root.innerHTML = '<div class="sim' + (opt.cls ? " cls" : "") + '"><div class="sbar">' + (live ? '<a class="back" href="#c/' + C.id + '">‹ ' + C.zi + "｜課程地圖</a>" : "") + '<span class="zi">' + C.zi + "</span><b>第 " + n + " 關　" + esc(L.title) + '</b><ol class="sdots"></ol><span class="sscore">得分 <b>0</b></span><button class="smute" title="語音開關">' + (AIS.S.mute ? "🔇" : "🔊") + '</button></div><div class="smain"><section class="sscr" aria-label="模擬畫面"></section><aside class="scoach"><div class="swho"></div><div class="smis"><h2>任務</h2><p class="smt"></p><div class="sprog"></div><div class="stip"></div></div>' +
      (L.signals ? '<div class="ssig"><h2>' + esc(L.sigTitle || "本關訊號") + "</h2><div>" + L.signals.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></div>" : "") + '<button class="snext" hidden></button></aside></div></div>';
    var scr = q(".sscr");
    q(".smute").onclick = function () { AIS.S.mute = !AIS.S.mute; if (live) AIS.save(); this.textContent = AIS.S.mute ? "🔇" : "🔊"; if (AIS.S.mute) AIS.stop(); };
    function say(l, cb) { if (!l) { cb && cb(); return; } var w = AIS.WHO[l.w]; q(".swho").innerHTML = '<div class="talker" data-w="' + l.w + '"><img alt="" src="' + w.img(l.m) + '" onerror="this.onerror=null;this.src=\'' + w.img() + '\'"></div><div><b>' + w.s + "</b><p>" + esc(l.t) + "</p></div>"; AIS.say(l, cb); }
    function tip(t, good) { q(".stip").innerHTML = t ? '<div class="tp ' + (good ? "ok" : "no") + '">' + rich(t) + "</div>" : ""; }
    function add(p) { score += p; var b = q(".sscore b"); b.textContent = score; b.animate([{ transform: "scale(1.6)", color: "#12824a" }, { transform: "scale(1)" }], 400); }
    function ctx(fin) {
      var my = ++tok;
      return { el: scr, q: q, qq: qq, say: say, tip: tip, alive: function () { return my === tok && root.contains(scr); }, ok: function (p) { add(p); AIS.beep("ok"); }, miss: function () { AIS.beep("no"); onMiss && onMiss(); }, sig: function (k) { var e = qq(".ssig span")[k]; e && e.classList.add("on"); },
        prog: function (g, need, tag) { q(".sprog").innerHTML = need > 12 ? "<small>" + g + " / " + need + "</small>" : new Array(need + 1).join("<i>?</i>"); qq(".sprog i").forEach(function (e, k) { if (k < g) { e.className = "on"; e.textContent = k === g - 1 && tag ? tag : "✓"; } }); if (tag && g) { var e = qq(".sprog i")[g - 1]; e && (e.dataset.t = tag); } },
        fin: fin };
    }
    function next(label, fn) { var b = q(".snext"); b.textContent = label; b.hidden = false; b.onclick = function () { b.hidden = true; fn(); }; b.focus({ preventScroll: true }); }
    function dots() { q(".sdots").innerHTML = sc.map(function (_, k) { return '<li class="' + (k < i ? "done" : k === i ? "on" : "") + '"></li>'; }).join("") + '<li class="g' + (i >= sc.length ? " on" : "") + '"></li>'; }
    function go(k) {
      i = k; dots(); q(".snext").hidden = true; tip(""); q(".sprog").innerHTML = ""; onMiss = null; AIS.stop();
      if (k >= sc.length) { if (live) { P.lesson[n] = 1; P.step[n] = 0; AIS.save(); } return L.game ? game() : null; }
      var s = sc[k]; if (live) { P.step[n] = k; AIS.save(); } q(".smt").textContent = s.task || ""; scr.innerHTML = ""; scr.scrollTop = 0; if (window.innerWidth <= 920 && !opt.cls && root.getBoundingClientRect().top < -40) window.scrollTo(0, root.getBoundingClientRect().top + window.pageYOffset);
      R[s.k](s, ctx(function (auto) { (s.sig || []).forEach(function (x) { var e = qq(".ssig span")[x]; e && e.classList.add("on"); }); if (auto) return opt.onNext ? opt.onNext() : go(k + 1); if (s.done) say(s.done); next(k + 1 < sc.length ? "下一步 ▶" : L.game ? "換你上場：" + L.game.name + " ▶" : "完成", function () { opt.onNext ? opt.onNext() : go(k + 1); }); }));
      if (s.say) say(s.say);
    }

    /* ── 遊戲：ops＝限時完成一連串操作；triage＝限時處置一則一則進來的訊息 ── */
    function game() {
      var G = L.game, shield = G.shield || (G.type === "triage" ? 3 : 5), full = shield, r = -1, t0, raf, lim, start = score, log = [], rounds = G.type === "triage" ? G.items : G.rounds, over = false;
      i = sc.length; dots(); q(".smt").textContent = G.task || G.name; tip(""); q(".sprog").innerHTML = ""; say(G.intro);
      scr.innerHTML = '<div class="g"><div class="ghud"><span class="gn"></span><div class="tbar"><i></i></div><span class="life"></span></div><div class="slot"></div></div>';
      var slot = q(".slot");
      function hud() { q(".gn").textContent = Math.min(r + 1, rounds.length) + " / " + rounds.length; q(".life").textContent = "🛡️".repeat(Math.max(0, shield)) + "▫️".repeat(full - Math.max(0, shield)); }
      function hurt(nn) { shield -= nn || 1; hud(); q(".life").animate([{ transform: "scale(1.5)" }, { transform: "none" }], 300); }
      function clock(sec, out) { cancelAnimationFrame(raf); lim = sec * 1000; t0 = performance.now(); (function tick() { if (!root.contains(slot) || over) return; var left = 1 - (performance.now() - t0) / lim, b = q(".tbar i"); b.style.width = Math.max(0, left * 100) + "%"; b.className = left < .3 ? "low" : ""; if (left <= 0) return out(); raf = requestAnimationFrame(tick); })(); }
      function left() { return Math.max(0, 1 - (performance.now() - t0) / lim); }
      function nextRound() { r++; if (r >= rounds.length || shield <= 0) return end(); hud(); tip(""); q(".sprog").innerHTML = ""; (G.type === "triage" ? tri : ops)(rounds[r]); }
      function ops(s) {
        var c = ctx(function () { cancelAnimationFrame(raf); add(Math.round(left() * 20)); log.push([s.task || "第 " + (r + 1) + " 回合", "ok"]); setTimeout(nextRound, 900); }); c.el = slot;
        c.q = function (x) { return slot.querySelector(x); }; c.qq = function (x) { return [].slice.call(slot.querySelectorAll(x)); };
        onMiss = function () { hurt(); if (shield <= 0) { cancelAnimationFrame(raf); log.push([s.task || "", "no"]); setTimeout(end, 700); } };
        q(".smt").textContent = s.task || G.name; slot.innerHTML = ""; R[s.k](s, c);
        clock(s.limit || G.limit || 75, function () { hurt(2); log.push([s.task || "第 " + (r + 1) + " 回合", "no"]); tip("時間到。" + (s.late || ""), false); AIS.beep("no"); setTimeout(nextRound, 1200); });
      }
      function tri(it) {
        slot.innerHTML = '<div class="card"><div class="ch"><span>' + (it.ic || "✉️") + "</span>" + esc(it.ch || "") + '<em>剛剛</em></div><div class="cb"><b class="who2">' + esc(it.from || "") + "</b>" + rich(it.body) + '</div><div class="srcbox"></div><div class="gacts"><button class="a0">🔍 ' + esc(G.look || "查看來源") + "</button>" + G.acts.map(function (a, k) { return '<button data-a="' + k + '">' + esc(a) + "</button>"; }).join("") + "</div></div>";
        var src = '<div class="src">' + esc(it.src || "").replace(/\n/g, "<br>") + "</div>", safe = G.safe == null ? 0 : G.safe;
        slot.querySelector(".a0").onclick = function () { slot.querySelector(".srcbox").innerHTML = src; this.disabled = true; };
        function ans(a) {
          cancelAnimationFrame(raf); var res, pts = 0, msg;
          if (a === it.a) { res = "ok"; pts = 10 + Math.round(left() * 10); msg = "判斷正確"; }
          else if (a < 0) { res = "no"; msg = "時間到，這一則還躺在那裡"; if (it.a !== safe) hurt(); }
          else if (it.a === safe) { res = "mid"; pts = 3; msg = G.over || "這一則其實沒問題。多查一次不算錯，但每一則都這樣會拖慢工作"; }
          else if (a === safe) { res = "no"; hurt(); msg = G.fail || "被騙過去了"; }
          else { res = "mid"; pts = 5; msg = "方向對，但處置方式不是最合適的"; }
          if (pts) add(pts); AIS.beep(res === "no" ? "no" : "ok"); log.push([it.from || it.ch, res]);
          slot.querySelector(".gacts").remove(); slot.querySelector(".srcbox").innerHTML = src;
          slot.querySelector(".card").insertAdjacentHTML("beforeend", '<div class="res ' + res + '"><b>' + msg + (pts ? "　+" + pts : "") + "</b><p>應該：<b>" + esc(G.acts[it.a]) + "</b>。" + rich(it.why) + "</p><button>" + (r + 1 < rounds.length && shield > 0 ? "下一則" : "看結果") + "</button></div>");
          var b = slot.querySelector(".res button"); b.onclick = nextRound; b.focus({ preventScroll: true });
        }
        [].forEach.call(slot.querySelectorAll(".gacts [data-a]"), function (b) { b.onclick = function () { ans(+b.dataset.a); }; });
        clock(it.limit || G.limit || 25, function () { ans(-1); });
      }
      function end() {
        if (over) return; over = true; cancelAnimationFrame(raf); onMiss = null; tok++;
        var st = shield <= 0 ? 0 : shield / full >= .8 ? 3 : shield / full >= .4 ? 2 : 1;
        if (live && st > (P.stars[n] || 0)) { P.stars[n] = st; AIS.save(); }
        AIS.beep(st ? "win" : "no"); say(st ? G.win : (G.lose || { w: "R", m: "sad", t: "防線被突破了。沒關係，我們再來一次！" })); q(".smt").textContent = st ? "過關！" : "再挑戰一次"; q(".ghud").style.visibility = "hidden";
        slot.innerHTML = '<div class="end"><div class="big">' + AIS.stars(st) + "</div><h3>" + (st ? "過關" : "尚未過關") + "</h3><p>本回合 " + (score - start) + " 分，剩下 " + Math.max(0, shield) + " / " + full + " 面盾牌。" + (st ? "" : "拿到一顆星以上才能解鎖下一關。") + "</p>" +
          (log.length ? "<table>" + log.map(function (x) { return "<tr><td>" + esc(x[0]) + '</td><td class="' + x[1] + '">' + { ok: "完成", mid: "方向對", no: "失誤" }[x[1]] + "</td></tr>"; }).join("") + "</table>" : "") +
          (G.tip ? '<div class="stips"><b>本關重點</b><ul>' + G.tip.map(function (t) { return "<li>" + rich(t) + "</li>"; }).join("") + "</ul></div>" : "") +
          '<p class="eacts">' + (live && st ? '<a class="btn pri" href="#c/' + C.id + (last ? "" : "/l/" + (n + 1)) + '">' + (last ? "回課程地圖，準備測驗" : "前往第 " + (n + 1) + " 關") + "</a>" : "") + '<button class="btn ' + (st ? "ghost" : "pri") + ' again">再玩一次</button>' + (live ? '<a class="btn ghost" href="#c/' + C.id + '">課程地圖</a>' : "") + "</p></div>";
        q(".again").onclick = function () { game(); };
      }
      nextRound();
    }

    if (opt.game) return game();
    var from = opt.scene != null ? opt.scene : (live && !P.lesson[n] ? Math.min(P.step[n] || 0, sc.length - 1) : 0);
    scr.innerHTML = '<div class="sum"><div><p class="kick">' + C.zi + "・第 " + n + " 關</p><h3 class=\"xl\">" + esc(L.title) + "</h3><p>" + rich(L.role || L.sub || "") + '</p><button class="go">' + (from ? "從上次的地方繼續 ▶" : "開始 ▶") + "</button>" + (from ? '<p><button class="lnk">從頭開始</button></p>' : "") + "</div></div>";
    q(".swho").innerHTML = '<div class="talker" data-w="R"><img alt="" src="' + AIS.WHO.R.img("happy") + '"></div><div><b>阿拉蕾</b><p>這一關沒有講義，直接在畫面上動手。我和 Allan 會在旁邊陪你。</p></div>'; q(".smt").textContent = (L.goal || []).join("；"); dots();
    q(".go").onclick = function () { go(from); }; if (q(".lnk")) q(".lnk").onclick = function () { go(0); };
    if (opt.auto) go(from);
  }
  window.Sim = { open: open, KINDS: KINDS };
})();
