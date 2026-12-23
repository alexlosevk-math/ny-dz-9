/* Лаборатории внутри теории: <div data-lab="…"> */
(function () {
  "use strict";
  var K = window.K, h = window.H, n = K.n, X = "<i>x</i>";
  function slider(name, min, max, step, val, fn) {
    var out = h("output"), inp = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": name });
    inp.addEventListener("input", function () { out.textContent = n(+inp.value); fn(); });
    out.textContent = n(val);
    var el = h("label", { class: "sl" }, h("span", { html: "<i>" + name + "</i>" }), inp, out);
    el.v = function () { return +inp.value; }; return el;
  }
  function tabs(items, fn) {
    var box = h("div", { class: "tabs" }), cur = 0;
    items.forEach(function (t, i) { box.appendChild(h("button", { type: "button", class: "tab" + (i ? "" : " on"), html: t, onclick: function () { cur = i; [].forEach.call(box.children, function (c, j) { c.classList.toggle("on", j === i); }); fn(); } })); });
    box.v = function () { return cur; }; return box;
  }
  var BASE = [[X + "<sup>2</sup>", function (x) { return x * x; }], [K.rt(X), function (x) { return x < 0 ? NaN : Math.sqrt(x); }], ["|" + X + "|", Math.abs], [X + "<sup>3</sup>", function (x) { return x * x * x; }]];
  var L = {
    shift: function (box) {
      var pic = h("div"), cap = h("p", { class: "cap" }), t = tabs(BASE.map(function (b) { return b[0]; }), draw), b = slider("b", -4, 4, 1, 3, draw), c = slider("c", -4, 4, 1, -2, draw), z = tabs(["без минусов", "−f", "f(−x)"], draw);
      function draw() {
        var f = BASE[t.v()][1], B = b.v(), C = c.v(), s = z.v() === 1 ? -1 : 1, r = z.v() === 2 ? -1 : 1;
        pic.innerHTML = K.plot({ x: [-7, 7], y: [-5, 5], u: 26, fns: [{ f: f, c: K.col.gray, dash: true, w: 2 }, { f: function (x) { return s * f(r * x + B) + C; } }] });
        cap.innerHTML = K.f("<i>y</i> = " + (s < 0 ? "−" : "") + "<i>f</i>(" + (r < 0 ? "−" : "") + X + (B ? " " + K.pm(B) : "") + ")" + (C ? " " + K.pm(C) : "")) + ". Серым — исходный график.";
      }
      box.append(t, pic, cap, b, c, z); draw();
    },
    modul: function (box) {
      var pic = h("div"), t = tabs(["<i>f</i>(x)", "2<i>f</i>(x)", "½<i>f</i>(x)", "|<i>f</i>(x)|", "<i>f</i>(|x|)"], draw), a = slider("h", -3, 3, 1, 2, draw), k = slider("k", -4, 2, 1, -3, draw);
      function draw() {
        var A = a.v(), C = k.v(), f = function (x) { return (x - A) * (x - A) + C; }, g = [f, function (x) { return 2 * f(x); }, function (x) { return f(x) / 2; }, function (x) { return Math.abs(f(x)); }, function (x) { return f(Math.abs(x)); }][t.v()];
        pic.innerHTML = K.plot({ x: [-7, 7], y: [-7, 6], u: 24, fns: [{ f: f, c: K.col.gray, dash: true, w: 2 }, g] });
      }
      box.append(t, pic, h("p", { class: "cap", html: "Серым — исходная парабола с вершиной (h; k). Двигай вершину и переключай формулы." }), a, k); draw();
    },
    parab: function (box) {
      var pic = h("div"), cap = h("p", { class: "cap" }), a = slider("a", -3, 3, 0.5, 1, draw), b = slider("b", -6, 6, 1, -4, draw), c = slider("c", -5, 5, 1, 3, draw);
      function draw() {
        var A = a.v(), B = b.v(), C = c.v();
        if (!A) { pic.innerHTML = K.plot({ x: [-7, 7], y: [-6, 6], u: 26, fns: [function (x) { return B * x + C; }] }); cap.innerHTML = "При a = 0 квадрат исчезает, и вместо параболы получается прямая."; return; }
        var f = function (x) { return A * x * x + B * x + C; }, x0 = -B / 2 / A, y0 = f(x0), D = B * B - 4 * A * C, pts = [[0, C, "c", K.col.green], [x0, y0, "", K.col.red]];
        if (D >= 0) [-1, 1].forEach(function (s) { pts.push([(-B + s * Math.sqrt(D)) / 2 / A, 0, "", K.col.blue]); });
        pic.innerHTML = K.plot({ x: [-7, 7], y: [-6, 6], u: 26, fns: [f], v: [x0], pts: pts });
        cap.innerHTML = K.f("<i>y</i> = " + K.poly([A, B, C])) + "<br><b style='color:#d23a5e'>Вершина</b> (" + n(x0, 2) + "; " + n(y0, 2) + "), D = " + n(D, 2) + ": " + (D > 0 ? "<b style='color:#2b62d9'>два корня</b>" : D === 0 ? "один корень" : "корней нет") + ", ось y — в точке <b style='color:#1b8a5e'>(0; " + n(C) + ")</b>.";
      }
      box.append(pic, cap, a, b, c); draw();
    },
    circle: function (box) {
      var pic = h("div"), cap = h("p", { class: "cap" }), a = slider("α", -90, 360, 5, 50, draw);
      function draw() { var A = a.v(), r = A * Math.PI / 180; pic.innerHTML = K.circle({ ticks: true, names: true, pts: [{ a: A }] }); cap.innerHTML = "<b style='color:#d23a5e'>sin " + n(A) + "° = " + n(Math.sin(r), 2) + "</b> — высота, <b style='color:#1b8a5e'>cos " + n(A) + "° = " + n(Math.cos(r), 2) + "</b> — расстояние вбок."; }
      box.append(pic, cap, a); draw();
    },
    red: function (box) {
      var F = [[90, -1], [90, 1], [180, -1], [180, 1], [270, -1], [270, 1], [360, -1]], pic = h("div"), t = tabs(F.map(function (f) { return f[0] + "° " + (f[1] > 0 ? "+" : "−") + " α"; }), draw), a = slider("α", 10, 40, 5, 25, draw);
      function draw() { var f = F[t.v()], A = a.v(); pic.innerHTML = K.circle({ pts: [{ a: A, l: "α", c: K.col.orange }, { a: f[0] + f[1] * A, l: "?" }] }); }
      box.append(t, pic, h("p", { class: "cap", html: "Красный — синус, зелёный — косинус. Найди у синей точки отрезок той же длины, что у оранжевой." }), a); draw();
    }
  };
  window.mountLabs = function (root) { [].forEach.call(root.querySelectorAll("[data-lab]"), function (el) { if (!el._on) { el._on = 1; el.classList.add("lab"); L[el.dataset.lab](el); } }); };
})();
