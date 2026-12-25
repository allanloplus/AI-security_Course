/* 課後測驗與通過證明（canvas 繪製，可下載 PNG 或列印） */
(function () {
  "use strict";
  var $ = AIS.$, $$ = AIS.$$, esc = AIS.esc, rich = AIS.rich, PASS = 80;

  function open(c, el) {
    var P = AIS.P(c.id);
    if (P.exam && P.exam.score >= PASS) return passed(c, el, P.exam, null);
    var qs = AIS.shuffle(c.quiz.pool).slice(0, c.quiz.draw).map(function (q) { return { q: q, o: AIS.shuffle(q.o.map(function (t, k) { return [t, k]; })) }; });
    el.innerHTML = '<section class="exam"><div class="lhead"><a class="back" href="#c/' + c.id + '">' + c.zi + '｜課程地圖</a><h1><span class="pt">課後測驗</span>' + esc(c.title) + "</h1></div><p class=\"lead\">共 " + qs.length + " 題單選，由題庫隨機抽出，" + PASS + ' 分通過。通過後可填寫資料並產生通過證明。</p><form id="f">' +
      qs.map(function (x, i) { return '<fieldset><legend><span>' + (i + 1) + "</span>" + rich(x.q.q) + "</legend>" + x.o.map(function (o) { return '<label><input type="radio" name="q' + i + '" value="' + o[1] + '"><span>' + rich(o[0]) + "</span></label>"; }).join("") + "</fieldset>"; }).join("") +
      '<p class="warn" id="w" hidden></p><button class="btn pri big" type="submit">交卷</button></form></section>';
    $("#f").onsubmit = function (e) {
      e.preventDefault(); var ok = 0, blank = [], wrong = [];
      qs.forEach(function (x, i) { var v = (this.elements["q" + i] || {}).value; if (v === "" || v == null) blank.push(i + 1); else if (+v === x.q.a) ok++; else wrong.push(x); }, this);
      if (blank.length) { var w = $("#w"); w.hidden = false; w.textContent = "還有第 " + blank.join("、") + " 題沒有作答。"; $$("fieldset")[blank[0] - 1].scrollIntoView({ behavior: "smooth", block: "center" }); return; }
      var score = Math.round(ok / qs.length * 100);
      if (score >= PASS) { P.exam = { score: score, date: AIS.today(), no: Cert.no(c.id) }; AIS.save(); AIS.beep("win"); passed(c, el, P.exam, qs); }
      else { AIS.beep("no"); failed(c, el, score, wrong); }
    };
  }
  function failed(c, el, score, wrong) {
    var lv = {}; wrong.forEach(function (x) { if (x.q.lv) lv[x.q.lv] = (lv[x.q.lv] || 0) + 1; });
    el.innerHTML = '<section class="exam"><div class="result"><div class="talker"><img alt="" src="assets/char/arale-sad.webp"></div><h3>這次 ' + score + " 分，還差一點</h3><p>" + PASS + " 分通過。答錯的題目集中在下面幾關，建議複習後再考一次。未通過時不顯示解答。</p><ul class=\"weak\">" +
      Object.keys(lv).sort().map(function (k) { return '<li><a href="#c/' + c.id + "/l/" + k + '">第 ' + k + " 關　" + esc(c.levels[k - 1].title) + "</a><span>答錯 " + lv[k] + " 題</span></li>"; }).join("") +
      '</ul><p class="acts"><button class="btn pri" id="re">重新測驗</button><a class="btn ghost" href="#c/' + c.id + '">課程地圖</a></p></div></section>';
    $("#re").onclick = function () { open(c, el); }; scrollTo(0, 0);
  }
  function passed(c, el, ex, qs) {
    var me = AIS.S.me;
    el.innerHTML = '<section class="exam"><div class="lhead"><a class="back" href="#c/' + c.id + '">' + c.zi + '｜課程地圖</a><h1><span class="pt">測驗通過</span>' + esc(c.title) + '</h1></div><div class="result"><div class="talker"><img alt="" src="assets/char/arale-thumb.webp"></div><h3>恭喜通過，成績 ' + ex.score + " 分</h3><p>填寫下列資料產生通過證明。資料只在你的瀏覽器裡產生證明，不會上傳。</p>" +
      form(me) + '<div id="out"></div>' + (qs ? '<details class="ans"><summary>查看題目與解答</summary><ol>' + qs.map(function (x) { return "<li><p>" + rich(x.q.q) + '</p><p class="a">答案：' + rich(x.q.o[x.q.a]) + "</p><p>" + rich(x.q.x || "") + "</p></li>"; }).join("") + "</ol></details>" : "") +
      '<p class="acts"><a class="btn ghost" href="#c/' + c.id + '">課程地圖</a><a class="btn ghost" href="#home">學程首頁</a></p></div></section>';
    bind(function (d) { d.score = ex.score; d.date = ex.date; d.no = ex.no; d.course = c; return Cert.draw(d); }, "AI資安_" + c.zi + "_通過證明");
    scrollTo(0, 0);
  }
  function form(me) {
    return '<form class="who" id="who">' + [["name", "姓名", 1], ["co", "公司名稱", 1], ["dept", "單位", 0], ["job", "職稱", 0]].map(function (f) { return "<label>" + f[1] + (f[2] ? "" : "（選填）") + '<input name="' + f[0] + '" value="' + esc(me[f[0]] || "") + '"' + (f[2] ? " required" : "") + ' maxlength="40" autocomplete="off"></label>'; }).join("") + '<button class="btn pri" type="submit">產生通過證明</button></form>';
  }
  function bind(draw, file) {
    $("#who").onsubmit = function (e) {
      e.preventDefault(); var d = {}; ["name", "co", "dept", "job"].forEach(function (k) { d[k] = this.elements[k].value.trim(); }, this); AIS.S.me = d; AIS.save();
      draw(Object.assign({}, d)).then(function (url) {
        $("#out").innerHTML = '<img class="cert" alt="通過證明" src="' + url + '"><p class="acts"><a class="btn pri" download="' + file + "_" + esc(d.name) + '.png" href="' + url + '">下載 PNG</a><button class="btn ghost" id="pr">列印或另存 PDF</button></p><p class="hint" style="font-size:14px;color:#667">手機或內嵌頁面上若按鈕沒有反應，請長按上方的證明圖片選擇「儲存圖片」。</p>';
        $("#pr").onclick = function () { var w = window.open(""); if (!w) return; w.document.write('<title>通過證明</title><style>@page{size:A4 landscape;margin:0}body{margin:0}img{width:100%}</style><img src="' + url + '" onload="print()">'); w.document.close(); };
        $("#out").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
  }
  /* 學程修畢證明：五門課全部通過 */
  function series(el) {
    var ids = AIS_ORDER, all = ids.every(function (id) { var e = AIS.P(id).exam; return e && e.score >= PASS; });
    if (!all) { location.hash = "#home"; return; }
    var S = AIS.S; S.series = S.series || { date: AIS.today(), no: Cert.no("S") }; AIS.save();
    var avg = Math.round(ids.reduce(function (s, id) { return s + AIS.P(id).exam.score; }, 0) / ids.length);
    el.innerHTML = '<section class="exam"><div class="lhead"><a class="back" href="#home">學程首頁</a><h1><span class="pt">學程修畢</span>AI 資安風險實戰學程</h1></div><div class="result"><div class="talker"><img alt="" src="assets/char/arale-thumb.webp"></div><h3>知・攻・護・守・治　五門課全數通過</h3><p>平均成績 ' + avg + " 分。填寫資料產生學程修畢證明。</p>" + form(S.me) + '<div id="out"></div></div></section>';
    bind(function (d) { d.score = avg; d.date = S.series.date; d.no = S.series.no; d.series = ids.map(function (id) { return AIS_COURSES[id]; }); return Cert.draw(d); }, "AI資安風險實戰學程_修畢證明");
  }

  /* ── 證明書 ── */
  function load(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function draw(d) {
    var W = 1684, H = 1191, F = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif", cv = document.createElement("canvas"); cv.width = W; cv.height = H; var x = cv.getContext("2d");
    var col = d.series ? "#0e8f9a" : d.course.color, title = d.series ? "AI 資安風險實戰學程" : d.course.zi + "｜" + d.course.title;
    var fonts = document.fonts && document.fonts.load ? Promise.all(["900 60px 'Noto Sans TC'", "700 30px 'Noto Sans TC'", "400 30px 'Noto Sans TC'"].map(function (f) { return document.fonts.load(f, "通過修畢證明書茲課程學程測驗成績日期編號講師顧問知攻護守治" + title + d.name + d.co + d.dept + d.job); })).catch(function () { }) : Promise.resolve();
    return Promise.all([load(CERT_IMG["allan-full"]), load(CERT_IMG["arale-thumb"]), load(CERT_IMG["allan-smile"]), fonts]).then(function (r) {
      x.fillStyle = "#fff"; x.fillRect(0, 0, W, H);
      /* 左側色帶與課程字 */
      x.fillStyle = col; x.fillRect(0, 0, 384, H); x.fillStyle = "rgba(255,255,255,.14)";
      for (var g = 0; g < 9; g++) x.fillRect(0, 60 + g * 132, 384, 2); for (g = 1; g < 4; g++) x.fillRect(g * 96, 0, 2, H);
      x.fillStyle = "#ffc93c"; x.fillRect(384, 0, 10, H);
      function t(s, px, py, font, c, al) { x.font = font + " " + F; x.fillStyle = c || "#16202b"; x.textAlign = al || "left"; x.fillText(s, px, py); }
      function fit(s, px, py, w, wt, size, c) { do { x.font = wt + " " + size + "px " + F; } while (x.measureText(s).width > w && --size > 18); x.fillStyle = c || "#16202b"; x.textAlign = "left"; x.fillText(s, px, py); }
      if (d.series) ["知", "攻", "護", "守", "治"].forEach(function (z, k) { t(z, 192, 150 + k * 84, "900 64px", "rgba(255,255,255,.92)", "center"); });
      else t(d.course.zi, 192, 250, "900 220px", "rgba(255,255,255,.95)", "center");
      if (r[0]) x.drawImage(r[0], 30, d.series ? 560 : 420, 330, 330 * r[0].height / r[0].width);
      var L = 470;
      t(d.series ? "學程修畢證明書" : "通過證明書", L, 186, "900 88px"); t(d.series ? "Certificate of Program Completion" : "Certificate of Completion", L + 4, 236, "500 30px", "#5a6675");
      x.fillStyle = col; x.fillRect(L, 268, 1110, 6);
      t("茲證明", L, 342, "500 32px", "#5a6675"); fit(d.name, L, 438, 700, "900", 86);
      fit([d.co, d.dept, d.job].filter(Boolean).join("　"), L, 498, 1100, "500", 34, "#39434f");
      if (d.series) {
        t("修畢「AI 資安風險實戰學程」五門課程並全數通過課後測驗，特此證明。", L, 580, "700 33px");
        d.series.forEach(function (c, k) { t(c.zi, L + 28, 640 + k * 38, "900 26px", c.color, "center"); t(c.title + "（" + c.hours + " 小時）", L + 62, 640 + k * 38, "400 25px", "#39434f"); });
      } else {
        fit("完成「" + d.course.title + "」並通過課後測驗，特此證明。", L, 584, 1110, "700", 36);
        t("AI 資安風險實戰學程　" + d.course.zi + "　" + d.course.hours + " 小時課程", L, 640, "500 27px", "#39434f");
        var o = d.course.outcome || [], line = "", yy = 690; x.font = "400 24px " + F;
        ("課程涵蓋：" + o.join("、")).split("").forEach(function (ch) { if (x.measureText(line + ch).width > 1100) { t(line, L, yy, "400 24px", "#5a6675"); yy += 34; line = ""; } line += ch; }); if (line && yy < 770) t(line, L, yy, "400 24px", "#5a6675");
      }
      [[d.series ? "平均成績" : "測驗成績", d.score + " 分"], [d.series ? "修畢日期" : "通過日期", d.date], ["證明編號", d.no]].forEach(function (a, i) { t(a[0], L + [0, 270, 590][i], 850, "500 24px", "#5a6675"); t(a[1], L + [0, 270, 590][i], 896, "900 36px"); });
      x.fillStyle = "#cfd6de"; x.fillRect(L, 926, 1110, 2);
      if (r[2]) { x.save(); x.beginPath(); x.arc(L + 50, 990, 48, 0, 7); x.fillStyle = "#ffc93c"; x.fill(); x.clip(); x.drawImage(r[2], L + 9, 948, 82, 82 * r[2].height / r[2].width); x.restore(); }
      x.save(); x.font = "italic 700 54px Georgia,'Times New Roman',serif"; x.fillStyle = "#1c2a4a"; x.fillText("Allan Lo", L + 118, 1012); x.restore();
      x.fillStyle = "#16202b"; x.fillRect(L, 1046, 380, 2); t("講師　Allan Lo 顧問", L, 1084, "700 26px"); t("www.123hi.org", L + 270, 1084, "400 22px", "#5a6675");
      if (r[1]) x.drawImage(r[1], 1370, 900, 240, 252);
      t("本證明為課程完成證明，非資安專業證照或驗證證書。", L, 1140, "400 20px", "#5a6675");
      return cv.toDataURL("image/png");
    });
  }
  function no(id) { var a = new Uint8Array(3); crypto.getRandomValues(a); var d = new Date(); return "AIS" + id + d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + [].map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("").toUpperCase(); }
  window.Cert = { draw: draw, no: no };
  window.Exam = { open: open, series: series, PASS: PASS };
})();
