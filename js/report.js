/* Упаковка отчёта в ссылку: JSON → сжатие → base64url */
(function () {
  "use strict";
  var F = ["st", "s", "w", "h", "sh", "l", "a", "g", "f", "d", "n"];
  function b64(u) { var s = ""; u.forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function un(s) { s = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(s, function (c) { return c.charCodeAt(0); }); }
  function pipe(u, T) { return new Response(new Blob([u]).stream().pipeThrough(new T("deflate-raw"))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function slim(S) {
    var t = {}; Object.keys(S.t).forEach(function (k) { t[k] = F.map(function (f) { return S.t[k][f]; }); });
    var g = {}; Object.keys(S.g).forEach(function (k) { g[k] = [S.g[k].ok, S.g[k].n, S.g[k].r]; });
    var tot = GEO.reduce(function (s, x) { return s + x[1].length; }, 0), geo = ""; for (var i = 0; i < tot; i++) geo += S.geo[i] === undefined ? "-" : S.geo[i];
    return { v: 1, t: t, g: g, D: S.D, tr: S.tr, geo: geo, c: S.c && S.c.map(function (x) { return x.slice(1); }), ct: S.ct || 0, at: Date.now() };
  }
  window.REPORT = {
    slim: function (S) { return REPORT.fat(slim(S)); },
    pack: function (S) { var u = new TextEncoder().encode(JSON.stringify(slim(S))); return window.CompressionStream ? pipe(u, CompressionStream).then(function (z) { return "z" + b64(z); }) : Promise.resolve("p" + b64(u)); },
    fat: function (R) { Object.keys(R.t).forEach(function (k) { var o = {}; F.forEach(function (f, i) { o[f] = R.t[k][i]; }); R.t[k] = o; }); return R; },
    unpack: function (s) { s = s.trim().replace(/^.*#r=/, "").replace(/\s+/g, ""); var u = un(s.slice(1)); return (s[0] === "z" ? pipe(u, DecompressionStream) : Promise.resolve(u)).then(function (b) { return REPORT.fat(JSON.parse(new TextDecoder().decode(b))); }); }
  };
})();
