/* Kit — случайные числа, запись формул, шаги задач и рисунки (строки SVG). DOM не нужен: работает и в Node для проверки. */
(function (G) {
  "use strict";
  var K = {};
  K.ri = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  K.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  K.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = K.ri(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  K.nz = function (a, b) { var v; do { v = K.ri(a, b); } while (!v); return v; };
  K.gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; };
  K.lcm = function (a, b) { return a / K.gcd(a, b) * b; };
  K.round = function (v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p + (v >= 0 ? 1e-9 : -1e-9)) / p; };

  /* запись */
  K.n = function (v, d) { return String(K.round(v, d === undefined ? 6 : d)).replace("-", "−").replace(".", ","); };
  K.fix = function (v, d) { return K.round(v, d).toFixed(d).replace("-", "−").replace(".", ","); };
  K.sp = function (v) { return v < 10000 ? String(v) : String(v).replace(/\B(?=(\d{3})+$)/g, " "); };
  K.i = function (s) { return "<i>" + s + "</i>"; };
  K.fr = function (a, b) { return '<span class="fr"><span>' + a + "</span><span>" + b + "</span></span>"; };
  K.mix = function (w, a, b) { return '<span class="mix">' + w + K.fr(a, b) + "</span>"; };
  K.rt = function (s) { return '<span class="rt">√<span>' + s + "</span></span>"; };
  K.sup = function (s, p) { return s + "<sup>" + p + "</sup>"; };
  K.par = function (v) { return v < 0 ? "(" + K.n(v) + ")" : K.n(v); };
  K.f = function (html) { return '<span class="m">' + html + "</span>"; };
  K.F = function (html) { return '<div class="mm">' + html + "</div>"; };
  /* многочлен по коэффициентам от старшего: poly([1,-4,3]) → x² − 4x + 3 */
  K.poly = function (c, v) {
    v = v || "<i>x</i>"; var n = c.length - 1, out = "";
    c.forEach(function (k, j) {
      if (!k) return; var p = n - j, a = Math.abs(k);
      out += out ? (k < 0 ? " − " : " + ") : (k < 0 ? "−" : "");
      out += (p && a === 1 ? "" : K.n(a)) + (p ? v + (p > 1 ? "<sup>" + p + "</sup>" : "") : "");
    });
    return out || "0";
  };
  /* + 3 / − 3 */
  K.pm = function (v) { return (v < 0 ? "− " : "+ ") + K.n(Math.abs(v)); };
  /* (x − a) или x */
  K.br = function (a) { return a ? "(<i>x</i> " + K.pm(-a) + ")" : "<i>x</i>"; };
  /* k√r */
  K.kr = function (k, r) { return r === 1 ? K.n(k) : (k === 1 ? "" : k === -1 ? "−" : K.n(k)) + K.rt(r); };
  /* √n = k√r */
  K.simp = function (n) { for (var k = Math.floor(Math.sqrt(n)); k > 0; k--) if (n % (k * k) === 0) return [k, n / (k * k)]; };
  /* сокращённая дробь строкой HTML */
  K.frac = function (a, b) { var g = K.gcd(a, b); a /= g; b /= g; if (b < 0) { a = -a; b = -b; } return b === 1 ? K.n(a) : (a < 0 ? "−" : "") + K.fr(Math.abs(a), b); };

  /* шаги. В C первый вариант — верный, движок перемешает */
  function st(kind, q, a, hint, o) { var s = { kind: kind, q: q, a: a, hint: hint }; if (o) Object.keys(o).forEach(function (k) { s[k] = o[k]; }); return s; }
  K.N = function (q, a, hint, o) { return st("num", q, a, hint, o); };
  K.S = function (q, a, hint, o) { return st("set", q, a, hint, o); };
  K.P = function (q, a, hint, o) { return st("pair", q, a, hint, o); };
  K.C = function (q, opts, hint, o) { return st("choice", q, opts, hint, o); };
  K.M = function (q, opts, good, hint, o) { return st("multi", q, good, hint, Object.assign({ opts: opts }, o || {})); };
  K.O = function (q, lines, hint, o) { return st("order", q, lines, hint, o); };
  K.A = function (q, ang, hint, o) { return st("angle", q, ang, hint, o); };
  K.PT = function (q, plot, test, need, hint, o) { return st("points", q, test, hint, Object.assign({ plot: plot, need: need }, o || {})); };

  K.uniq = function (opts) { var s = []; opts.forEach(function (o) { if (s.indexOf(o) < 0) s.push(o); }); return s; };

  /* ---- чтение ответа ученика ---- */
  K.parse = function (s) {
    s = String(s).replace(/[°%]/g, "").replace(/\s*(мм|см|км|м|руб|р|₽)\.?\s*$/i, "").trim();
    if (!s || /[xх]/i.test(s)) return NaN;
    s = s.replace(/(\d)\s+(?=\d{3}(\D|$))/g, "$1");
    var mx = s.match(/^([-−–]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mx) return (mx[1] ? -1 : 1) * (+mx[2] + mx[3] / mx[4]);
    var r = G.Formula.tryCompile(s); return r.error ? NaN : r.f(0);
  };
  K.near = function (a, b, tol) { return Math.abs(a - b) <= (tol || 1e-6); };
  /* true | false | "сообщение" (сообщение не считается ошибкой, если step.soft) */
  K.check = function (s, v) {
    var t, i;
    if (s.kind === "num") {
      t = K.parse(v); if (isNaN(t)) return { msg: "Нужно число. Дробь пиши так: 3/4, корень так: 2√3 или 2sqrt(3)" };
      if (K.near(t, s.a, s.tol)) return { ok: true };
      if (s.trap) for (i = 0; i < s.trap.length; i++) if (K.near(t, s.trap[i][0])) return { bad: s.trap[i][1] };
      if (K.near(t, -s.a, s.tol)) return { bad: "Число то, а знак проверь." };
      return { bad: "" };
    }
    if (s.kind === "set" || s.kind === "pair") {
      var arr = String(v).replace(/[()]/g, "").split(/;|\sи\s/).map(function (x) { return x.trim(); }).filter(Boolean).map(K.parse);
      if (!arr.length || arr.some(isNaN)) return { msg: "Напиши числа через точку с запятой, например: −1; 3" };
      var need = s.a.slice();
      if (arr.length !== need.length) return { bad: arr.length < need.length ? "Чисел должно быть больше." : "Здесь есть лишнее число." };
      if (s.kind === "set") { arr.sort(function (a, b) { return a - b; }); need.sort(function (a, b) { return a - b; }); }
      if (arr.every(function (x, j) { return K.near(x, need[j], s.tol); })) return { ok: true };
      if (s.kind === "pair" && K.near(arr[0], need[1]) && K.near(arr[1], need[0])) return { bad: "Числа верные, но порядок другой: сначала x, потом y." };
      if (arr.every(function (x) { return need.some(function (y) { return K.near(x, -y); }); })) return { bad: "Проверь знаки." };
      return { bad: "" };
    }
    if (s.kind === "choice") return v === 0 ? { ok: true } : { bad: (s.why && s.why[v]) || "" };
    if (s.kind === "multi") return JSON.stringify(v.slice().sort()) === JSON.stringify(s.a.slice().sort()) ? { ok: true } : { bad: v.length < s.a.length ? "Отмечено не всё или есть лишнее." : "" };
    if (s.kind === "order") return v.every(function (x, j) { return x === j; }) ? { ok: true } : { bad: "" };
    if (s.kind === "angle") return Math.abs(((v - s.a) % 360 + 540) % 360 - 180) < 3 ? { ok: true } : { bad: "" };
    if (s.kind === "points") {
      if (v.some(function (p) { return !s.a(p[0], p[1]); })) return { bad: "Есть точка не на своём месте. Подставь её x в формулу и проверь y." };
      if (v.length < s.need) return { msg: "Верно, но точек мало. Нужно не меньше " + s.need + "." };
      if (s.must && s.must.some(function (m) { return !v.some(function (p) { return p[0] === m[0] && p[1] === m[1]; }); })) return { bad: s.mustMsg || "Не хватает вершины." };
      return { ok: true };
    }
    return { bad: "" };
  };
  K.show = function (s) {
    if (s.ans) return s.ans;
    if (s.kind === "num") return K.n(s.a, 4);
    if (s.kind === "set") return s.a.slice().sort(function (a, b) { return a - b; }).map(function (x) { return K.n(x, 4); }).join("; ");
    if (s.kind === "pair") return "(" + s.a.map(function (x) { return K.n(x, 4); }).join("; ") + ")";
    if (s.kind === "choice") return s.a[0];
    if (s.kind === "multi") return s.a.map(function (j) { return s.opts[j]; }).join("; ");
    if (s.kind === "order") return s.a.join(" → ");
    if (s.kind === "angle") return s.a + "°";
    return "точки графика";
  };

  /* ---- рисунки ---- */
  var INK = "#17224a", BLUE = "#2b62d9", RED = "#d23a5e", GRN = "#1b8a5e", ORG = "#e8721c", GRY = "#8b95b5";
  K.col = { ink: INK, blue: BLUE, red: RED, green: GRN, orange: ORG, gray: GRY };
  function lbl(x, y, s, c, o) { o = o || {}; return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" fill="' + (c || INK) + '" font-size="' + (o.s || 14) + '" font-weight="' + (o.w || 600) + '" text-anchor="' + (o.a || "middle") + '" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">' + s + "</text>"; }
  K.lbl = lbl;
  /* plot({x:[-5,5], y:[-4,4], fns:[{f,c,dash}], pts:[[x,y,label,color]], h:[y], v:[x], w}) */
  K.plot = function (o) {
    var u = o.u || 28, X0 = o.x[0], X1 = o.x[1], Y0 = o.y[0], Y1 = o.y[1], W = (X1 - X0) * u, H = (Y1 - Y0) * u, s = "", i;
    var X = function (x) { return (x - X0) * u; }, Y = function (y) { return (Y1 - y) * u; };
    var g = ""; for (i = Math.ceil(X0); i <= X1; i++) g += "M" + X(i) + " 0V" + H; for (i = Math.ceil(Y0); i <= Y1; i++) g += "M0 " + Y(i) + "H" + W;
    s += '<path d="' + g + '" stroke="#dbe2f3" stroke-width="1"/>';
    s += '<path d="M0 ' + Y(0) + "H" + W + "M" + X(0) + " 0V" + H + '" stroke="' + INK + '" stroke-width="1.5"/>';
    s += '<path d="M' + W + " " + Y(0) + "l-9 -4v8zM" + X(0) + ' 0l-4 9h8z" fill="' + INK + '"/>';
    if (!o.mini) {
      s += lbl(X(1), Y(0) + 15, "1", GRY, { s: 12 }) + lbl(X(0) - 9, Y(1) + 4, "1", GRY, { s: 12 }) + lbl(X(0) - 8, Y(0) + 15, "0", GRY, { s: 12 });
      s += lbl(W - 9, Y(0) - 9, "x", INK, { s: 14 }) + lbl(X(0) + 12, 13, "y", INK, { s: 14 });
    }
    (o.fill || []).forEach(function (p) { s += '<rect x="' + X(p[0]) + '" y="' + (Y(0) - 4) + '" width="' + (p[1] - p[0]) * u + '" height="8" fill="' + (p[2] || ORG) + '" opacity=".75"/>'; });
    (o.h || []).forEach(function (y) { s += '<path d="M0 ' + Y(y) + "H" + W + '" stroke="' + BLUE + '" stroke-width="2"/>'; });
    (o.v || []).forEach(function (x) { s += '<path d="M' + X(x) + " 0V" + H + '" stroke="' + GRY + '" stroke-width="2" stroke-dasharray="6 5"/>'; });
    (o.segs || []).forEach(function (q) { s += '<path d="M' + X(q[0]) + " " + Y(q[1]) + "L" + X(q[2]) + " " + Y(q[3]) + '" stroke="' + (q[4] || GRY) + '" stroke-width="2" stroke-dasharray="5 4"/>'; });
    (o.fns || []).forEach(function (F) {
      if (typeof F === "function") F = { f: F };
      var d = "", pen = false, n = Math.round(W), py = null;
      for (var j = 0; j <= n; j++) {
        var x = X0 + (X1 - X0) * j / n, y = F.f(x), Yp = Y(y);
        if (!isFinite(y) || Yp < -H || Yp > 2 * H || (py !== null && Math.abs(Yp - py) > H)) { pen = false; py = null; continue; }
        d += (pen ? "L" : "M") + X(x).toFixed(1) + " " + Yp.toFixed(1); pen = true; py = Yp;
      }
      s += '<path d="' + d + '" fill="none" stroke="' + (F.c || ORG) + '" stroke-width="' + (F.w || 3) + '" stroke-linejoin="round" stroke-linecap="round"' + (F.dash ? ' stroke-dasharray="7 6"' : "") + "/>";
    });
    (o.pts || []).forEach(function (p) {
      var c = p[3] || INK; s += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="' + (o.mini ? 4 : 5) + '" fill="' + (p[4] ? "#fff" : c) + '" stroke="' + c + '" stroke-width="2.5"/>';
      if (p[2]) s += lbl(X(p[0]) + 10, Y(p[1]) - 9, p[2], c, { a: "start" });
    });
    return '<svg class="fig' + (o.mini ? " fig--mini" : "") + '" viewBox="0 0 ' + W + " " + H + '" style="max-width:' + (o.w || W) + 'px" data-x0="' + X0 + '" data-y1="' + Y1 + '" data-u="' + u + '">' + s + "</svg>";
  };
  K.mini = function (f, o) { o = o || {}; return K.plot({ x: o.x || [-4, 4], y: o.y || [-3, 3], u: 20, mini: true, fns: [].concat(f), pts: o.pts, v: o.v }); };

  /* geo({p:{A:[0,0],B:[4,0],C:[0,3]}, s:["AB","BC"], l:{AB:"5"}, r:["CAB"], a:{ABC:"30°"}, hide:"H", dash:["CH"]}) — угол ABC с вершиной B */
  K.geo = function (o) {
    var P = o.p, ks = Object.keys(P), xs = ks.map(function (k) { return P[k][0]; }), ys = ks.map(function (k) { return P[k][1]; });
    if (o.circle) { var q = o.circle; xs.push(q[0] - q[2], q[0] + q[2]); ys.push(q[1] - q[2], q[1] + q[2]); }
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
    var k = Math.min(270 / (x1 - x0 || 1), 180 / (y1 - y0 || 1)), pad = 34, W = (x1 - x0) * k + 2 * pad, H = (y1 - y0) * k + 2 * pad;
    var c = {}, s = "", cx = 0, cy = 0;
    ks.forEach(function (n) { c[n] = [pad + (P[n][0] - x0) * k, H - pad - (P[n][1] - y0) * k]; cx += c[n][0] / ks.length; cy += c[n][1] / ks.length; });
    if (o.circle) s += '<circle cx="' + (pad + (o.circle[0] - x0) * k) + '" cy="' + (H - pad - (o.circle[1] - y0) * k) + '" r="' + o.circle[2] * k + '" fill="none" stroke="' + GRY + '" stroke-width="2"/>';
    if (o.poly) s += '<polygon points="' + o.poly.split("").map(function (n) { return c[n].join(","); }).join(" ") + '" fill="#fff3e6"/>';
    function seg(n, d) { var a = c[n[0]], b = c[n[1]]; s += '<path d="M' + a.map(f1).join(" ") + "L" + b.map(f1).join(" ") + '" stroke="' + (d ? BLUE : INK) + '" stroke-width="2.5" stroke-linecap="round"' + (d ? ' stroke-dasharray="6 6"' : "") + "/>"; }
    function f1(v) { return v.toFixed(1); }
    (o.s || []).forEach(function (n) { seg(n); }); (o.dash || []).forEach(function (n) { seg(n, true); });
    function dir(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; }
    (o.r || []).forEach(function (t) { var v = c[t[1]], a = dir(v, c[t[0]]), b = dir(v, c[t[2]]), z = 13; s += '<path d="M' + f1(v[0] + a[0] * z) + " " + f1(v[1] + a[1] * z) + "L" + f1(v[0] + (a[0] + b[0]) * z) + " " + f1(v[1] + (a[1] + b[1]) * z) + "L" + f1(v[0] + b[0] * z) + " " + f1(v[1] + b[1] * z) + '" fill="none" stroke="' + INK + '" stroke-width="1.8"/>'; });
    Object.keys(o.a || {}).forEach(function (t) {
      var v = c[t[1]], a = dir(v, c[t[0]]), b = dir(v, c[t[2]]), z = 24, cr = a[0] * b[1] - a[1] * b[0], m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(m[0], m[1]) || 1;
      s += '<path d="M' + f1(v[0] + a[0] * z) + " " + f1(v[1] + a[1] * z) + "A" + z + " " + z + " 0 0 " + (cr > 0 ? 1 : 0) + " " + f1(v[0] + b[0] * z) + " " + f1(v[1] + b[1] * z) + '" fill="none" stroke="' + ORG + '" stroke-width="2.5"/>';
      s += lbl(v[0] + m[0] / l * 43, v[1] + m[1] / l * 43 + 5, o.a[t], ORG, { s: 13 });
    });
    Object.keys(o.l || {}).forEach(function (n) {
      var a = c[n[0]], b = c[n[1]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = dir(a, b), nx = -d[1], ny = d[0], side = (mx - cx) * nx + (my - cy) * ny;
      if (side < 0) { nx = -nx; ny = -ny; } s += lbl(mx + nx * 17, my + ny * 15 + 5, o.l[n], BLUE);
    });
    ks.forEach(function (n) { if ((o.hide || "").indexOf(n) >= 0) return; var a = c[n], dx = a[0] - cx, dy = a[1] - cy, l = Math.hypot(dx, dy); if (l < 12) { dx = 0.7; dy = 1; l = 1.2; } s += lbl(a[0] + dx / l * 17, a[1] + dy / l * 17 + 5, n); });
    return '<svg class="fig" viewBox="0 0 ' + W.toFixed(0) + " " + H.toFixed(0) + '" style="max-width:' + W.toFixed(0) + 'px">' + s + "</svg>";
  };
  /* прямоугольный треугольник: прямой угол C, катеты BC = a (вертикальный), AC = b */
  K.rtri = function (a, b, l, o) { return K.geo(Object.assign({ p: { A: [0, 0], C: [b, 0], B: [b, a] }, s: ["AB", "BC", "CA"], poly: "ABC", r: ["ACB"], l: l || {} }, o || {})); };

  /* окружность: circle({pts:[{a:30,l:"α",c}], sin:true, cos:true, marks:true}) */
  K.circle = function (o) {
    var R = 112, C = 165, s = "", rad = Math.PI / 180;
    function xy(a, r) { return [C + Math.cos(a * rad) * (r || R), C - Math.sin(a * rad) * (r || R)]; }
    s += '<path d="M8 ' + C + "H322M" + C + ' 8V322" stroke="' + INK + '" stroke-width="1.4"/><path d="M324 ' + C + "l-9 -4v8zM" + C + ' 6l-4 9h8z" fill="' + INK + '"/>';
    s += '<circle cx="' + C + '" cy="' + C + '" r="' + R + '" fill="none" stroke="' + GRY + '" stroke-width="2"/>';
    s += lbl(318, C - 9, "cos", INK, { s: 12 }) + lbl(C + 17, 16, "sin", INK, { s: 12 });
    if (o.ticks) (o.ticks === true ? [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330] : o.ticks).forEach(function (a) { var p = xy(a), q = xy(a, R + 21); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + INK + '"/>'; if (o.names) s += lbl(q[0], q[1] + 4, a + "°", GRY, { s: 11 }); });
    if (o.signs) [["+", 45], ["−", 135], ["−", 225], ["+", 315]].forEach(function (z, i) { var p = xy(z[1], 58); s += lbl(p[0], p[1] + 7, o.signs[i], ORG, { s: 24 }); });
    (o.pts || []).forEach(function (t) {
      var p = xy(t.a), c = t.c || BLUE;
      if (t.arc) { var rr = t.arc, e = xy(t.a, rr), big = t.a > 180 ? 1 : 0; s += '<path d="M' + (C + rr) + " " + C + "A" + rr + " " + rr + " 0 " + big + " 0 " + e[0] + " " + e[1] + '" fill="none" stroke="' + c + '" stroke-width="2"/>'; }
      s += '<path d="M' + C + " " + C + "L" + p[0] + " " + p[1] + '" stroke="' + c + '" stroke-width="2.5"/>';
      if (t.sin !== false) s += '<path d="M' + p[0] + " " + p[1] + "V" + C + '" stroke="' + RED + '" stroke-width="4"/>';
      if (t.cos !== false) s += '<path d="M' + C + " " + C + "H" + p[0] + '" stroke="' + GRN + '" stroke-width="4"/>';
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="' + c + '"/>';
      if (t.l) { var q = xy(t.a, R + 26); s += lbl(q[0], q[1] + 5, t.l, c, { s: 13 }); }
    });
    return '<svg class="fig fig--circle" viewBox="0 0 330 330" style="max-width:330px">' + s + "</svg>";
  };

  /* реестр */
  G.TASKS = {}; G.QUIZ = {}; G.DAYS = [];
  G.T = function (id, o) { o.id = id; if (G.TASKS[id]) throw new Error("дубль " + id); G.TASKS[id] = o; };
  G.Q = function (pool, list) { G.QUIZ[pool] = (G.QUIZ[pool] || []).concat(list); };
  G.K = K;
})(typeof window !== "undefined" ? window : globalThis);
