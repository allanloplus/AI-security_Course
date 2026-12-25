/* 情境演練：分階段投放事件，每個決定都有後果，結束後產生復盤報告 */
(function () {
  "use strict";
  var $ = AIS.$, esc = AIS.esc, rich = AIS.rich, C, k, D, P, root, at, pts, M, log;

  function open(c, idx, el) {
    C = c; k = idx; D = c.drills[idx - 1]; P = AIS.P(c.id); root = el; at = 0; pts = 0; log = []; M = {};
    (D.meters || []).forEach(function (m) { M[m.k] = m.v; });
    el.innerHTML = '<section class="drill"><div class="lhead"><a class="back" href="#c/' + c.id + '">' + c.zi + '｜課程地圖</a><h1><span class="pt">情境演練</span>' + esc(D.title) + '</h1><span class="gstat" id="dpos"></span></div><ul class="meters" id="meters"></ul><div class="say" id="say"></div><div class="play" id="play"></div></section>';
    meters(); AIS.bubble($("#say"), D.intro);
    $("#play").innerHTML = '<div class="ghow"><p><b>你的角色：</b>' + rich(D.role) + "</p><p>" + rich(D.sub || "") + "</p><p>共 " + D.rounds.length + ' 個決策點。選項沒有標準答案的提示，選了就會有後果。</p><button class="btn pri" id="go">開始演練</button></div>';
    $("#go").onclick = function () { AIS.stop(); turn(); };
  }
  function meters(delta) {
    $("#meters").innerHTML = (D.meters || []).map(function (m) {
      var v = Math.max(0, Math.min(100, M[m.k])), d = delta && delta[m.k];
      return "<li><span>" + esc(m.n) + '</span><div class="bar"><i style="width:' + v + '%" class="' + (v < 35 ? "low" : v < 65 ? "mid" : "hi") + '"></i></div><b>' + v + (d ? '<em class="' + (d > 0 ? "up" : "down") + '">' + (d > 0 ? "+" : "") + d + "</em>" : "") + "</b></li>";
    }).join("");
  }
  function turn() {
    if (at >= D.rounds.length) return end(); var r = D.rounds[at], li = 0;
    $("#dpos").textContent = "決策 " + (at + 1) + " / " + D.rounds.length; meters();
    $("#play").innerHTML = '<div class="scene">' + (r.time ? "<time>" + esc(r.time) + "</time>" : "") + rich(r.scene) + '</div><div id="dq"></div>';
    function q() {
      AIS.stop();
      $("#dq").innerHTML = '<h3 class="gq">' + rich(r.q) + '</h3><div class="opts">' + AIS.shuffle(r.o.map(function (o, j) { return '<button data-j="' + j + '">' + rich(o.t) + "</button>"; })).join("") + "</div>";
      $("#dq .opts").onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return; var o = r.o[+b.dataset.j]; pts += o.g; log.push([r, o]);
        Object.keys(o.d || {}).forEach(function (m) { M[m] += o.d[m]; }); meters(o.d); AIS.beep(o.g === 2 ? "ok" : o.g ? "tick" : "no");
        $("#dq").innerHTML = '<div class="fb ' + (o.g === 2 ? "ok" : o.g ? "mid" : "no") + '"><b>' + ["後果嚴重", "還有更好的做法", "處置得當"][o.g] + '</b><p class="chose">你的決定：' + rich(o.t) + "</p><p>" + rich(o.x) + '</p><button class="btn pri" id="nx">' + (at < D.rounds.length - 1 ? "下一個事件" : "看復盤報告") + "</button></div>";
        $("#nx").onclick = function () { at++; turn(); }; $("#nx").scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
    }
    (function line() {
      if (!r.lines || li >= r.lines.length) return q();
      AIS.bubble($("#say"), r.lines[li++], function () { setTimeout(line, 300); });
      $("#dq").innerHTML = '<button class="btn ghost" id="skip">跳過對話</button>'; $("#skip").onclick = function () { li = 1e9; q(); };
    })();
  }
  function end() {
    var pct = Math.round(pts / (D.rounds.length * 2) * 100), g = pct >= 80 ? "good" : pct >= 50 ? "mid" : "bad";
    if (pct > (P.drill[k] || 0)) { P.drill[k] = pct; AIS.save(); }
    $("#dpos").textContent = "演練結束"; meters(); AIS.beep(g === "bad" ? "no" : "win"); AIS.bubble($("#say"), D.end[g]);
    var check = (D.check || []).map(function (x) { return "□ " + x; }).join("\n");
    $("#play").innerHTML = '<div class="result"><h3>復盤報告　決策得分 ' + pct + ' 分</h3><div class="b-tablew"><table class="b-table"><thead><tr><th>事件</th><th>你的決定</th><th>評價</th><th>說明</th></tr></thead><tbody>' + log.map(function (x) { return "<tr><td>" + rich(x[0].q) + "</td><td>" + rich(x[1].t) + '</td><td class="g' + x[1].g + '">' + ["後果嚴重", "尚可", "得當"][x[1].g] + "</td><td>" + rich(x[1].x) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      (check ? '<div class="tips"><b>帶回公司的檢查表</b><pre id="chk">' + esc(check) + '</pre><button class="btn ghost" id="cp">複製檢查表</button></div>' : "") +
      '<p class="acts"><button class="btn pri" id="re">重新演練</button><a class="btn ghost" href="#c/' + C.id + '">課程地圖</a></p><p class="bnote">演練成績不影響課後測驗與通過證明。</p></div>';
    $("#re").onclick = function () { open(C, k, root); }; var cp = $("#cp"); if (cp) cp.onclick = function () { AIS.copy(check, cp); };
  }
  window.Drill = { open: open };
})();
