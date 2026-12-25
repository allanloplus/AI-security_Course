/* 板書：把結構化資料畫成舞台上的畫面。所有文字都會跳脫，**粗體** 會轉成重點字 */
(function () {
  "use strict";
  var r = AIS.rich, e = AIS.esc;
  function h(b) { return (b.tag ? '<span class="btag">' + e(b.tag) + "</span>" : "") + (b.h ? "<h3>" + r(b.h) + "</h3>" : ""); }
  function note(b) { return b.note ? '<p class="bnote">' + r(b.note) + "</p>" : ""; }
  function li(x) { return Array.isArray(x) ? "<li><b>" + r(x[0]) + "</b><span>" + r(x[1]) + "</span></li>" : "<li><span>" + r(x) + "</span></li>"; }
  var K = {
    title: function (b) { return '<div class="b-title">' + (b.tag ? '<span class="btag">' + e(b.tag) + "</span>" : "") + "<h2>" + r(b.h) + "</h2>" + (b.p ? "<p>" + r(b.p) + "</p>" : "") + "</div>"; },
    list: function (b) { return h(b) + '<ul class="b-list">' + b.items.map(li).join("") + "</ul>" + note(b); },
    cards: function (b) { return h(b) + '<ul class="b-cards n' + b.items.length + '">' + b.items.map(function (x) { return "<li><b>" + r(x[0]) + "</b><p>" + r(x[1]) + "</p></li>"; }).join("") + "</ul>" + note(b); },
    quad: function (b) { return h(b) + '<ul class="b-quad">' + b.items.map(function (x, i) { return '<li class="q' + i + '">' + (x[2] ? "<em>" + e(x[2]) + "</em>" : "") + "<b>" + r(x[0]) + "</b><p>" + r(x[1]) + "</p></li>"; }).join("") + "</ul>" + note(b); },
    flow: function (b) { return h(b) + '<ol class="b-flow">' + b.items.map(function (x) { return "<li><b>" + r(Array.isArray(x) ? x[0] : x) + "</b>" + (Array.isArray(x) && x[1] ? "<p>" + r(x[1]) + "</p>" : "") + "</li>"; }).join("") + "</ol>" + note(b); },
    table: function (b) { return h(b) + '<div class="b-tablew"><table class="b-table"><thead><tr>' + b.head.map(function (x) { return "<th>" + r(x) + "</th>"; }).join("") + "</tr></thead><tbody>" + b.rows.map(function (row) { return "<tr>" + row.map(function (x) { return "<td>" + r(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" + note(b); },
    compare: function (b) {
      function side(s, d) { return '<div class="' + (s.tone || d) + '"><b>' + r(s.h) + "</b><ul>" + s.items.map(function (x) { return "<li>" + r(x) + "</li>"; }).join("") + "</ul></div>"; }
      return h(b) + '<div class="b-compare">' + side(b.l, "bad") + side(b.r, "good") + "</div>" + note(b);
    },
    term: function (b) { return h(b) + '<pre class="b-term" aria-label="終端機畫面">' + b.lines.map(function (x) { return '<span class="' + (/^\$ /.test(x) ? "cmd" : /^# /.test(x) ? "cm" : /^! /.test(x) ? "warn" : "") + '">' + e(x.replace(/^! /, "")) + "</span>"; }).join("\n") + "</pre>" + note(b); },
    chat: function (b) {
      var N = { u: "你", ai: "Claude", sys: "系統設定", doc: "外部內容", bad: "攻擊者" };
      return h(b) + '<div class="b-chat">' + b.msgs.map(function (m) { return '<div class="m ' + m[0] + '"><i>' + N[m[0]] + "</i><p>" + r(m[1]) + "</p></div>"; }).join("") + "</div>" + note(b);
    },
    mail: function (b) { return h(b) + '<div class="b-mail"><dl><dt>寄件者</dt><dd>' + e(b.from) + "</dd><dt>主旨</dt><dd>" + e(b.subj) + '</dd></dl><div class="body">' + r(b.body) + "</div>" + (b.marks ? '<ul class="marks">' + b.marks.map(function (x) { return "<li>" + r(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>" + note(b); },
    doc: function (b) { return h(b) + '<div class="b-doc">' + (b.title ? "<b>" + r(b.title) + "</b>" : "") + b.lines.map(function (x) { return Array.isArray(x) ? "<p><i>" + r(x[0]) + "</i>" + r(x[1]) + "</p>" : "<p>" + r(x) + "</p>"; }).join("") + "</div>" + note(b); },
    big: function (b) { return '<div class="b-big">' + (b.h ? "<h3>" + r(b.h) + "</h3>" : "") + "<strong>" + r(b.n) + "</strong><p>" + r(b.p) + "</p></div>" + note(b); }
  };
  window.Board = { html: function (b) { if (typeof b === "string") return b; return (K[b.k] || K.title)(b); }, kinds: Object.keys(K) };
})();
