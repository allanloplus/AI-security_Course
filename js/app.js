/* 路由、學程首頁、課程地圖、工具箱 */
(function () {
  "use strict";
  var $ = AIS.$, esc = AIS.esc, rich = AIS.rich, S = AIS.S, main = $("#main");
  window.AIS_ORDER = ["K", "A", "P", "D", "G"];
  var META = { K: ["知", "AI 風險全景圖", 3], A: ["攻", "AI 紅隊助手實作", 6], P: ["護", "企業 AI 應用安全檢測", 6], D: ["守", "AI 藍隊工作坊", 6], G: ["治", "事故應變與 AI 治理", 6] };
  function course(id) { return (window.AIS_COURSES || {})[id]; }
  function prog(c) {
    var p = AIS.P(c.id), n = c.levels.length, done = 0;
    for (var i = 1; i <= n; i++) { if (p.lesson[i]) done++; if (p.stars[i]) done++; }
    var pass = p.exam && p.exam.score >= Exam.PASS; return { pct: Math.round((done + (pass ? 2 : 0)) / (n * 2 + 2) * 100), pass: pass, p: p };
  }
  function passedAll() { return AIS_ORDER.every(function (id) { var c = course(id); return c && prog(c).pass; }); }

  function home() {
    document.body.style.setProperty("--c", "#0e8f9a"); document.title = "AI 資安風險實戰學程";
    main.innerHTML = '<section class="hero slim"><div class="htxt"><p class="kicker">AI 資安風險實戰學程　｜　Allan 講師 × AI 小助理阿拉蕾</p><h1>一場 94 小時的事故，五個本來擋得住的地方</h1><p class="lead"><b>範例科技</b>被一封 AI 寫的釣魚信攻破，94 小時後全公司停擺。五門課，是這條攻擊路徑上五個本來擋得住的地方。先按「播放事故」，再點五個盾牌。</p><p class="acts"><a class="btn pri big" href="#c/' + next() + '">' + (anyProg() ? "繼續學習" : "從「知」開始") + '</a>' + (passedAll() ? '<a class="btn ghost big" href="#series">學程修畢證明</a>' : "") + '</p></div></section>' +
      '<iframe class="mapf" id="mapf" src="map.html" title="攻防全景圖：一場 94 小時的事故與五個攔截點" scrolling="no"></iframe>' +
      '<h2 class="sech">五門課的進度</h2>' +
      '<section class="grid5">' + AIS_ORDER.map(function (id, k) {
        var c = course(id), m = META[id];
        if (!c) return '<div class="ccard off" style="--c:#98a2ad"><span class="zi">' + m[0] + "</span><h2>" + m[1] + "</h2><p>製作中</p></div>";
        var g = prog(c);
        return '<a class="ccard" href="#c/' + id + '" style="--c:' + c.color + '"><span class="zi">' + c.zi + "</span><small>第 " + (k + 1) + " 章　" + c.hours + " 小時課程</small><h2>" + esc(c.title) + "</h2><p>" + esc(c.sub) + '</p><span class="pbar"><i style="width:' + g.pct + '%"></i></span><em>' + (g.pass ? "已通過測驗　" + g.p.exam.score + " 分" : g.pct ? "進度 " + g.pct + "%" : "尚未開始") + "</em></a>";
      }).join("") + "</section>" +
      '<section class="cast"><h2>登場人物</h2><ul>' + [["A", "主講與講評，每一關的最後把關。"], ["R", "AI 小助理，示範操作、陪你闖關。"], ["D", "攻擊者，手上有 AI，專找公司的破綻。"], ["H", "範例科技主管，樂觀，相信 AI 不會出錯。"], ["J", "稽核員，只看證據，凡事要有依據。"], ["F", "第一線同仁，想用 AI 把事情做快一點。"], ["M", "第一線同仁，遇到問題常常不敢說。"]].map(function (x) { var w = AIS.WHO[x[0]]; return '<li><img alt="" src="' + w.img() + '"><b>' + w.s + "</b><span>" + x[1] + "</span></li>"; }).join("") + "</ul></section>" +
      '<section class="foot2"><div><h2>學程修畢證明</h2><p>五門課的課後測驗全部通過，就能產生「AI 資安風險實戰學程」修畢證明。</p>' + (passedAll() ? '<a class="btn pri" href="#series">產生學程修畢證明</a>' : '<p class="chips5">' + AIS_ORDER.map(function (id) { var c = course(id); return '<span class="' + (c && prog(c).pass ? "on" : "") + '">' + META[id][0] + "</span>"; }).join("") + "</p>") + '</div><div><h2>設定</h2><label class="chk"><input type="checkbox" id="free"' + (S.free ? " checked" : "") + '>自由選章（講師授課用，解鎖全部關卡與測驗）</label><p><a class="btn ghost" href="slides.html">開啟講師簡報</a></p><p><button class="btn ghost" id="reset">清除我的學習進度</button></p><p class="bnote">學習進度只存在這台電腦的瀏覽器，不會上傳。</p></div></section>';
    $("#free").onchange = function () { S.free = this.checked; AIS.save(); };
    $("#reset").onclick = function () { if (confirm("確定要清除所有學習進度與測驗成績嗎？")) { S.c = {}; delete S.series; AIS.save(); home(); } };
  }
  function anyProg() { return AIS_ORDER.some(function (id) { var c = course(id); return c && prog(c).pct; }); }
  function next() { for (var i = 0; i < AIS_ORDER.length; i++) { var c = course(AIS_ORDER[i]); if (c && !prog(c).pass) return c.id; } return "K"; }

  function about() {
    main.innerHTML = '<section class="doc"><a class="back" href="#home">學程首頁</a><h1>學程說明</h1><h2>五門課</h2><div class="b-tablew"><table class="b-table"><thead><tr><th>分類</th><th>課程</th><th>時數</th><th>對象</th></tr></thead><tbody>' +
      AIS_ORDER.map(function (id) { var c = course(id), m = META[id]; return "<tr><td><b>" + m[0] + "</b></td><td>" + esc(c ? c.title + "：" + c.sub : m[1]) + "</td><td>" + m[2] + " 小時</td><td>" + esc(c ? c.who : "") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      "<h2>怎麼學</h2><ul><li>每門課有四關。每一關都是模擬現場：你扮演故事裡的當事人，直接在模擬的信箱、AI 對話視窗、終端機與設定畫面上操作，Allan 與阿拉蕾在旁邊解說；走完之後有一個限時的闖關遊戲，拿到一顆星以上就解鎖下一關。</li><li>四關都過了，可以挑戰情境演練與課後測驗。測驗 80 分通過，通過後產生通過證明。</li><li>每門課的「工具箱」收錄課堂用的提示詞、表單與檢核表，可以直接複製帶回公司修改。</li><li>實體課程的講師可以在首頁勾選「自由選章」，並在課程中使用「簡報模式」投影板書。</li></ul>" +
      "<h2>演練的安全邊界</h2><ul><li>課程中所有檢測與攻擊手法，只能用在課程提供的演練環境，或已取得書面授權的系統。</li><li>範例科技股份有限公司與課程中的人員、位址、數據皆為虛構。</li></ul>" +
      "<h2>語音</h2><p>Allan 講師目前使用合成語音（雲哲），阿拉蕾使用曉雨。沒有語音檔的句子會改用瀏覽器內建語音。</p></section>";
  }

  function map(c) {
    var g = prog(c), p = g.p, n = c.levels.length, allStar = true;
    for (var i = 1; i <= n; i++) if (!p.stars[i]) allStar = false;
    main.innerHTML = '<section class="cmap"><div class="chead"><span class="zi">' + c.zi + '</span><div><a class="back" href="#home">學程首頁</a><h1>' + esc(c.title) + "</h1><p>" + esc(c.sub) + "　｜　" + c.hours + " 小時課程　｜　" + esc(c.who) + "</p></div></div>" +
      '<p class="lead">' + rich(c.intro) + '</p><ol class="lv">' + c.levels.map(function (L, k) {
        var id = k + 1, open = S.free || id === 1 || p.stars[id - 1], gopen = S.free || p.lesson[id];
        return '<li class="' + (open ? "" : "lock") + '"><span class="no">' + id + "</span><div><h2>" + esc(L.title) + "</h2><p>" + esc(L.sub || "") + '</p><p class="acts">' +
          (open ? '<a class="btn pri" href="#c/' + c.id + "/l/" + id + '">' + (p.lesson[id] ? "再走一次" : L.scenes ? "進入現場" : "開始上課") + "</a>" : '<span class="btn off">先通過上一關</span>') +
          (gopen && open ? '<a class="btn ghost" href="#c/' + c.id + "/g/" + id + '">闖關：' + esc(L.game.name) + "</a>" : '<span class="btn off">闖關：' + esc(L.game.name) + "</span>") + AIS.stars(p.stars[id] || 0) + "</p></div></li>";
      }).join("") + "</ol>" +
      '<div class="extra">' + (c.drills || []).map(function (d, k) { var ok = S.free || allStar; return '<div class="xcard"><small>情境演練</small><h2>' + esc(d.title) + "</h2><p>" + esc(d.sub || "") + "</p>" + (ok ? '<a class="btn ghost" href="#c/' + c.id + "/d/" + (k + 1) + '">' + (p.drill[k + 1] != null ? "再演練一次（最佳 " + p.drill[k + 1] + " 分）" : "開始演練") + "</a>" : '<span class="btn off">四關都過關後開放</span>') + "</div>"; }).join("") +
      '<div class="xcard"><small>工具箱</small><h2>提示詞、表單與檢核表</h2><p>共 ' + (c.kit || []).length + ' 項，可直接複製帶回公司修改。</p><a class="btn ghost" href="#c/' + c.id + '/kit">打開工具箱</a></div>' +
      '<div class="xcard exam"><small>課後測驗</small><h2>' + (g.pass ? "已通過　" + p.exam.score + " 分" : "抽 " + c.quiz.draw + " 題，80 分通過") + "</h2><p>" + (g.pass ? "可以重新產生通過證明。" : "通過後產生通過證明。") + "</p>" + (S.free || allStar || g.pass ? '<a class="btn pri" href="#c/' + c.id + '/exam">' + (g.pass ? "查看通過證明" : "開始測驗") + "</a>" : '<span class="btn off">四關都過關後開放</span>') + "</div></div></section>";
  }
  function kit(c) {
    var cats = []; (c.kit || []).forEach(function (k) { if (cats.indexOf(k.cat) < 0) cats.push(k.cat); });
    main.innerHTML = '<section class="doc kit"><a class="back" href="#c/' + c.id + '">' + c.zi + "｜課程地圖</a><h1>工具箱</h1><p class=\"lead\">課堂上用到的提示詞、表單與檢核表。方括號【】裡的內容請換成自己公司的資訊。</p>" +
      cats.map(function (cat) { return "<h2>" + esc(cat) + "</h2>" + c.kit.map(function (k, i) { return k.cat !== cat ? "" : '<details><summary>' + esc(k.title) + (k.use ? "<span>" + esc(k.use) + "</span>" : "") + '</summary><pre id="k' + i + '">' + esc(k.body) + '</pre><button class="btn ghost" data-i="' + i + '">複製</button></details>'; }).join(""); }).join("") + "</section>";
    main.onclick = function (e) { var b = e.target.closest("button[data-i]"); if (b) AIS.copy(c.kit[+b.dataset.i].body, b); };
  }

  function route() {
    AIS.stop(); main.onclick = null; var h = location.hash.replace(/^#/, "") || "home", a = h.split("/");
    document.body.className = "";
    if (a[0] === "c" && course(a[1])) {
      var c = course(a[1]), k = +a[3]; document.body.style.setProperty("--c", c.color); document.title = c.zi + "｜" + c.title + "　AI 資安風險實戰學程";
      var sim = c.levels[k - 1] && c.levels[k - 1].scenes;
      if (a[2] === "l" && sim) Sim.open(c, k, main); else if (a[2] === "g" && sim) Sim.open(c, k, main, { game: true });
      else if (a[2] === "l" && c.levels[k - 1]) Lesson.open(c, k, main);
      else if (a[2] === "g" && c.levels[k - 1]) Game.open(c, k, main);
      else if (a[2] === "d" && (c.drills || [])[k - 1]) Drill.open(c, k, main);
      else if (a[2] === "exam") Exam.open(c, main);
      else if (a[2] === "kit") kit(c);
      else map(c);
    } else if (a[0] === "about") about(); else if (a[0] === "series") Exam.series(main); else home();
    scrollTo(0, 0); main.focus({ preventScroll: true });
  }
  window.addEventListener("message", function (e) { var f = $("#mapf"); if (f && e.data && e.data.mapH) f.style.height = Math.ceil(e.data.mapH) + 2 + "px";  if (f && e.source === f.contentWindow && e.data && typeof e.data.go === "string" && /^c\/[A-Z](\/[a-z0-9\/]*)?$/.test(e.data.go)) location.hash = "#" + e.data.go; });
  window.addEventListener("hashchange", route); route();
})();
