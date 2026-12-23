/* Страницы, ход задачи, вопросы на входе, защита решения, учёт времени */
(function () {
  "use strict";
  var K = window.K, h = window.H, KEY = "ny27-dz", TEACH = /[?&]uchitel\b/.test(location.search);
  var root, S = load(), live = null; /* live — то, что сейчас решают: {pause, resume, stop} */

  function blank() { return { v: 1, t: {}, g: {}, D: {}, tr: {}, geo: {}, c: null, seen: 0 }; }
  function load() { if (TEACH) return blank(); try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.t) return s; } catch (e) { /* приватный режим */ } return blank(); }
  function save() { if (!TEACH) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ничего */ } }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function open(d) { return TEACH || d.d <= today(); }
  function dayIdx() { var t = today(), i = DAYS.findIndex(function (d) { return d.d === t; }); return i < 0 ? (t < DAYS[0].d ? 0 : 21) : i + 1; }
  function rec(id) { return S.t[id] || (S.t[id] = { st: 0, s: 0, w: 0, h: 0, sh: 0, l: 0, a: 0, g: -1, f: 0, d: 0, n: 0 }); }
  function ids(d) { return d.blocks.reduce(function (a, b) { return a.concat(b.tasks); }, []); }
  function st(id) { return S.t[id] ? S.t[id].st : 0; }
  function prog(d) { var a = ids(d), extra = (d.list ? 1 : 0) + (d.final ? 1 : 0), dn = a.filter(function (i) { return st(i) > 0; }).length + (d.list && geoDone() ? 1 : 0) + (d.final && S.c ? 1 : 0); return { done: dn, all: a.length + extra }; }
  function geoAll() { return GEO.reduce(function (s, g) { return s + g[1].length; }, 0); }
  function geoDone() { return Object.keys(S.geo).length >= geoAll(); }
  function score() { return Object.keys(S.t).reduce(function (s, i) { return s + [0, 1, 2, 3][S.t[i].st]; }, 0); }
  function dm(s) { var a = s.split("-"); return +a[2] + " " + (a[1] === "12" ? "декабря" : "января"); }
  function plural(k, a, b, c) { var x = k % 100, y = k % 10; return k + " " + (x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c); }

  /* ---------- уход со страницы ---------- */
  var awayAt = 0;
  function leave() { if (awayAt || !live) return; awayAt = Date.now(); document.body.classList.add("away"); }
  function back() { if (!awayAt) return; var dt = (Date.now() - awayAt) / 1000; awayAt = 0; document.body.classList.remove("away"); if (live && dt > 2) live.back(dt); }
  document.addEventListener("visibilitychange", function () { if (document.hidden) leave(); else back(); });
  window.addEventListener("blur", leave); window.addEventListener("focus", back);
  /* экран телефона не гаснет, пока решают на бумаге */
  var lock = null;
  function wake(on) { if (!on) { if (lock) lock.release().catch(function () {}); lock = null; return; } if (navigator.wakeLock && !lock) navigator.wakeLock.request("screen").then(function (l) { lock = l; l.addEventListener("release", function () { lock = null; }); }, function () {}); }
  var LIMIT = navigator.wakeLock || !("ontouchstart" in window) ? 15 : 90;

  /* ---------- учёт времени ---------- */
  function clock(cb) { var idle = Date.now(), t = setInterval(function () { if (!document.hidden && !awayAt && Date.now() - idle < 600000) cb(); }, 1000), ev = ["pointerdown", "keydown", "scroll"], f = function () { idle = Date.now(); }; ev.forEach(function (e) { window.addEventListener(e, f, { passive: true }); }); return function () { clearInterval(t); ev.forEach(function (e) { window.removeEventListener(e, f); }); }; }
  function addDay() { var i = dayIdx(); S.D[i] = (S.D[i] || 0) + 1; }

  function toast(s) { var t = h("div", { class: "toast", role: "status", html: s }); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200); }
  function noCopy(el) { ["copy", "cut", "contextmenu", "dragstart"].forEach(function (e) { el.addEventListener(e, function (x) { x.preventDefault(); }); }); }

  /* ================= один шаг ================= */
  function stepView(s, o) { /* o: {ok(), wrong(), hint(), shown(), quiet} */
    var el = h("div", { class: "step" }), bad = 0, fb = h("div", { class: "fb", "aria-live": "polite" }), body = h("div", { class: "step__in" });
    el.appendChild(h("div", { class: "step__q", html: s.q }));
    if (s.fig) el.appendChild(h("div", { class: "figbox", html: s.fig }));
    if (s.probe) el.appendChild(probe(s.probe));
    el.appendChild(body); el.appendChild(fb);
    function say(r) {
      if (r.ok) { el.classList.add("is-ok"); return o.ok(s); }
      if (r.msg) { fb.className = "fb"; fb.textContent = r.msg; return; }
      if (o.quiet) return o.wrong(s);
      bad++; o.wrong(s); fb.className = "fb fb--bad"; fb.textContent = r.bad || ["Не сходится. Проверь вычисления.", "Пока нет. Прочитай вопрос ещё раз.", "Снова мимо. Открой подсказку."][Math.min(bad - 1, 2)];
      el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
      if (bad >= 3 && !el._sh) { el._sh = 1; tools.appendChild(h("button", { type: "button", class: "btn btn--line", text: "Показать ответ шага", onclick: function () { o.shown(s); } })); }
    }
    function text(kind) {
      var inp = h("input", { class: "inp", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Ответ", placeholder: kind === "num" ? "число" : "числа через ;", onkeydown: function (e) { if (e.key === "Enter") go(); } });
      inp.addEventListener("paste", function (e) { e.preventDefault(); toast("Вставка отключена. Набери ответ руками."); });
      inp.addEventListener("drop", function (e) { e.preventDefault(); });
      function go() { say(K.check(s, inp.value)); }
      var keys = h("div", { class: "keys" }, ["−", "/", "√", ",", ";"].map(function (c) { return h("button", { type: "button", class: "key", text: c, "aria-label": "Вставить " + c, onclick: function () { var a = inp.selectionStart, b = inp.selectionEnd; inp.value = inp.value.slice(0, a) + c + inp.value.slice(b); inp.focus(); inp.setSelectionRange(a + 1, a + 1); } }); }));
      body.append(h("div", { class: "row" }, inp, s.suf ? h("span", { class: "suf", text: s.suf }) : null, h("button", { type: "button", class: "btn", text: "Проверить", onclick: go })), keys);
      if (window.matchMedia("(hover: hover)").matches && o.focus) setTimeout(function () { inp.focus({ preventScroll: true }); }, 30);
    }
    var kinds = {
      num: function () { text("num"); }, set: function () { text("set"); }, pair: function () { text("set"); },
      choice: function () {
        var box = h("div", { class: "opts" + (s.pics ? " opts--pics" : "") });
        K.shuffle(s.a.map(function (_, i) { return i; })).forEach(function (i, k) { var b = h("button", { type: "button", class: "opt", html: s.a[i], "aria-label": s.pics ? "Вариант " + (k + 1) : null, onclick: function () { if (i !== 0) { b.disabled = true; b.classList.add("no"); } say(K.check(s, i)); } }); box.appendChild(b); });
        body.appendChild(box);
      },
      multi: function () {
        var on = [], box = h("div", { class: "opts" });
        K.shuffle(s.opts.map(function (_, i) { return i; })).forEach(function (i) { var b = h("button", { type: "button", class: "opt", "aria-pressed": "false", html: s.opts[i], onclick: function () { var k = on.indexOf(i); if (k < 0) on.push(i); else on.splice(k, 1); b.classList.toggle("on", k < 0); b.setAttribute("aria-pressed", k < 0); } }); box.appendChild(b); });
        body.append(box, h("button", { type: "button", class: "btn", text: "Проверить", onclick: function () { say(on.length ? K.check(s, on) : { msg: "Отметь хотя бы один вариант." }); } }));
      },
      order: function () {
        var seq = [], box = h("div", { class: "opts" }), line = h("ol", { class: "seq" }), idx; do { idx = K.shuffle(s.a.map(function (_, i) { return i; })); } while (idx.every(function (x, i) { return x === i; }));
        var bs = idx.map(function (i) { return h("button", { type: "button", class: "opt", html: s.a[i], onclick: function () { seq.push(i); this.disabled = true; line.appendChild(h("li", { html: s.a[i] })); if (seq.length === s.a.length) { var r = K.check(s, seq); say(r); if (!r.ok) reset(); } } }); });
        function reset() { seq = []; line.innerHTML = ""; bs.forEach(function (b) { b.disabled = false; }); }
        body.append(h("p", { class: "note", text: "Нажимай по порядку." }), box, line, h("button", { type: "button", class: "btn btn--line", text: "Начать порядок заново", onclick: reset })); bs.forEach(function (b) { box.appendChild(b); });
      },
      angle: function () {
        var v = 0, pic = h("div", { class: "drag", tabindex: "0", role: "slider", "aria-label": "Точка на окружности", "aria-valuemin": 0, "aria-valuemax": 355, "aria-valuenow": 0 });
        function draw() { pic.innerHTML = K.circle({ ticks: true, pts: (s.ghost ? [{ a: s.ghost, l: "α", c: K.col.orange }] : []).concat([{ a: v, sin: false, cos: false }]) }); pic.setAttribute("aria-valuenow", v); }
        function at(e) { var r = pic.querySelector("svg").getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height / 2 - e.clientY; v = (Math.round(Math.atan2(y, x) * 180 / Math.PI / 5) * 5 + 360) % 360; draw(); }
        var dn = false; pic.addEventListener("pointerdown", function (e) { dn = true; pic.setPointerCapture(e.pointerId); at(e); }); pic.addEventListener("pointermove", function (e) { if (dn) at(e); }); pic.addEventListener("pointerup", function () { dn = false; });
        pic.addEventListener("keydown", function (e) { var k = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); v = (v + k + 360) % 360; draw(); } });
        draw(); body.append(pic, h("button", { type: "button", class: "btn", text: "Проверить", onclick: function () { var r = K.check(s, v); if (!r.ok) r.bad = "Сейчас точка стоит на " + v + "°."; say(r); } }));
      },
      points: function () {
        var P = [], pic = h("div", { class: "grid" });
        function draw(f) { pic.innerHTML = K.plot(Object.assign({}, s.plot, { pts: P.map(function (q) { return [q[0], q[1], "", K.col.orange]; }), fns: f ? [f] : [] })); }
        pic.addEventListener("click", function (e) { var g = pic.querySelector("svg"), r = g.getBoundingClientRect(), u = +g.dataset.u * r.width / g.viewBox.baseVal.width, x = Math.round((e.clientX - r.left) / u + +g.dataset.x0), y = Math.round(+g.dataset.y1 - (e.clientY - r.top) / u), i = P.findIndex(function (q) { return q[0] === x && q[1] === y; }); if (i < 0) P.push([x, y]); else P.splice(i, 1); draw(); });
        draw(); body.append(pic, h("button", { type: "button", class: "btn", text: "Проверить точки", onclick: function () { if (!P.length) return say({ msg: "Поставь точки на сетке." }); var r = K.check(s, P); if (r.ok && s.f) draw(s.f); say(r); } }));
      }
    };
    kinds[s.kind]();
    var tools = h("div", { class: "tools" });
    if (!o.quiet) { tools.appendChild(h("button", { type: "button", class: "btn btn--line", text: "Подсказка", onclick: function () { o.hint(s); this.replaceWith(h("div", { class: "hint", html: s.hint })); } })); el.appendChild(tools); }
    if (TEACH) el.appendChild(h("div", { class: "key-ans", html: "Ответ: " + K.show(s) }));
    return el;
  }
  function probe(p) {
    var box = h("div", { class: "lab" }), pic = h("div"), y0 = p.y[0], y1 = p.y[1], out = h("output"), inp = h("input", { type: "range", min: y0, max: y1, step: 0.25, value: y0 + 0.5, "aria-label": "m" });
    function draw() { out.textContent = K.n(+inp.value); pic.innerHTML = K.plot({ x: p.x, y: p.y, u: 24, fns: [p.f], h: [+inp.value], pts: (p.holes || []).map(function (q) { return [q[0], q[1], "", K.col.orange, true]; }) }); }
    inp.addEventListener("input", draw); box.append(pic, h("label", { class: "sl" }, h("span", { html: "<i>m</i>" }), inp, out)); draw(); return box;
  }

  /* ================= вопросы на время ================= */
  function timed(q, sec, box, done) { /* q = [текст, варианты, пояснение] */
    var left = sec, over = false, bar = h("i"), el = h("div", { class: "quiz" }, h("div", { class: "bar" }, bar), h("div", { class: "step__q", html: q[0] })), ops = h("div", { class: "opts" });
    K.shuffle(q[1].map(function (_, i) { return i; })).forEach(function (i) { ops.appendChild(h("button", { type: "button", class: "opt", html: q[1][i], "data-i": i, onclick: function () { end(i); } })); });
    el.appendChild(ops); if (TEACH) el.appendChild(h("div", { class: "key-ans", html: "Ответ: " + q[1][0] })); box.innerHTML = ""; box.appendChild(el);
    var t = setInterval(function () { left -= 0.1; bar.style.width = Math.max(0, left / sec * 100) + "%"; if (left <= 0) end(-1); }, 100);
    function end(i) {
      if (over) return; over = true; clearInterval(t);
      [].forEach.call(ops.children, function (b) { b.disabled = true; if (b.dataset.i === "0") b.classList.add("yes"); else if (+b.dataset.i === i) b.classList.add("no"); });
      el.appendChild(h("div", { class: "fb " + (i === 0 ? "fb--ok" : "fb--bad"), html: (i === 0 ? "Верно." : i === -1 ? "Время вышло." : i === -2 ? "Ты ушёл со страницы, вопрос не засчитан." : "Неверно.") + (q[2] ? " " + q[2] : "") }));
      el.appendChild(h("button", { type: "button", class: "btn", text: "Дальше", onclick: function () { done(i === 0); } }));
      el.lastChild.focus();
    }
    return { kill: function () { over = true; clearInterval(t); }, fail: function () { end(-2); } };
  }

  /* ================= вход в блок: три вопроса ================= */
  function gateKey(d, bi) { return d.n + "." + bi; }
  function gateOpen(d, bi) { var g = S.g[gateKey(d, bi)]; return g && Date.now() - (g.p || 0) < 3 * 3600e3; }
  function drawQ(d, b) {
    var own = K.shuffle(b.gate.reduce(function (a, p) { return a.concat(QUIZ[p]); }, [])), old = []; DAYS.forEach(function (x) { if (x.n < d.n) x.blocks.forEach(function (y) { y.gate.forEach(function (p) { if (b.gate.indexOf(p) < 0) old = old.concat(QUIZ[p]); }); }); });
    var fs = own.slice(0, old.length ? 2 : 3); if (old.length) fs.push(K.pick(old)); var qs = [], guard = 0;
    fs.forEach(function (f) { var q; do { q = f(); } while (qs.some(function (z) { return z[0] === q[0]; }) && guard++ < 50); qs.push(q); }); return qs;
  }
  function gate(box, d, bi, done) {
    var b = d.blocks[bi], g = S.g[gateKey(d, bi)] || (S.g[gateKey(d, bi)] = { ok: 0, n: 0, r: 0, p: 0 }), cur = null;
    round();
    function round() {
      var qs = drawQ(d, b), i = 0, good = 0; g.r++;
      box.innerHTML = ""; box.append(h("h2", { text: "Три вопроса на входе" }), h("p", { class: "lead", text: "На каждый 30 секунд. Нужно ответить верно хотя бы на два. Последний вопрос бывает из прошлых дней." }), h("div", { class: "qbox" }, h("button", { type: "button", class: "btn", text: "Поехали", onclick: next })));
      function next() {
        if (i === qs.length) return finish(); var q = qs[i++]; box.querySelector(".lead").textContent = "Вопрос " + i + " из 3";
        cur = timed(q, 30, box.querySelector(".qbox"), function (ok) { g.n++; if (ok) { good++; g.ok++; } save(); next(); });
      }
      live = { back: function () { if (cur) cur.fail(); }, stop: function () { if (cur) cur.kill(); } };
      function finish() {
        var pass = good >= 2 || g.r % 4 === 3; if (pass) g.p = Date.now(); save(); live = null; box.innerHTML = "";
        box.append(h("h2", { text: good >= 2 ? "Вход открыт" : pass ? "Пропускаю, но с условием" : "Пока рано" }), h("p", { class: "lead", text: good >= 2 ? "Верных ответов: " + good + " из 3." : pass ? "Три раунда подряд не получились. Перечитай теорию под задачей и решай по шагам." : "Верных ответов: " + good + " из 3. Загляни в теорию и попробуй снова, вопросы будут другие." }));
        if (pass) box.appendChild(h("button", { type: "button", class: "btn", text: "К задаче", onclick: done })); else box.append(theory(b.th, true), h("button", { type: "button", class: "btn", text: "Ещё три вопроса", onclick: round }));
        window.scrollTo(0, 0);
      }
    }
  }
  function theory(id, opened) { var el = h("details", { class: "theory" }, h("summary", { text: "Теория и примеры" }), h("div", { class: "theory__in", html: THEORY[id] })); if (opened) el.open = true; el.addEventListener("toggle", function () { if (el.open) mountLabs(el); }); if (opened) setTimeout(function () { mountLabs(el); }, 0); return el; }

  /* ================= задача ================= */
  function runTask(box, id, o) { /* o: {hw, th, next, done} */
    var T = TASKS[id], r = o.hw ? rec(id) : { st: 0, s: 0, w: 0, h: 0, sh: 0, l: 0, a: 0, g: -1, f: 0, d: 0, n: 0 }, stopClock, cur = null, run;
    start();
    function start(msg) {
      var t = T.make(), i = 0; run = { s: 0, w: 0, h: 0, sh: 0 }; r.n++; cur = null; if (stopClock) stopClock(); wake(true);
      stopClock = clock(function () { r.s++; run.s++; if (o.hw) addDay(); if (run.s % 5 === 0) save(); });
      live = { stop: stop, back: function (dt) { r.l++; r.a += Math.round(dt); save(); if (TEACH) return; if (dt > LIMIT) start("Тебя не было " + (dt < 90 ? Math.round(dt) + " с" : Math.round(dt / 60) + " мин") + ". Числа в задаче обновились, начинай с первого шага."); } };
      box.innerHTML = "";
      var steps = h("div", { class: "steps" }), dots = h("div", { class: "dots", "aria-hidden": "true" }, t.steps.map(function () { return h("i"); }));
      var card = h("article", { class: "card" }, h("div", { class: "card__top" }, h("span", { text: T.top }), dots), h("h2", { text: T.t }), h("div", { class: "q", html: t.q }), t.fig ? h("div", { class: "figbox", html: t.fig }) : null, steps);
      noCopy(card); if (msg) box.appendChild(h("div", { class: "warn", text: msg })); box.appendChild(card);
      if (o.th) box.appendChild(theory(o.th)); next();
      function next() {
        if (i === t.steps.length) return guard();
        var s = t.steps[i]; dots.children[i].className = "now";
        var v = stepView(s, {
          focus: true, ok: function () { close(true); }, wrong: function () { run.w++; r.w++; save(); }, hint: function () { run.h++; r.h++; save(); },
          shown: function () { run.sh++; r.sh++; save(); close(false); }
        });
        v.insertBefore(h("div", { class: "step__n", text: "Шаг " + (i + 1) + " из " + t.steps.length }), v.firstChild); steps.appendChild(v);
        if (i) v.scrollIntoView({ block: "nearest", behavior: "smooth" });
        function close(ok) {
          var keep = v.querySelector(".grid"), line = h("div", { class: "did" + (ok ? "" : " did--sh") }, h("div", { html: s.q }), h("b", { html: (ok ? "" : "ответ: ") + (s.kind === "points" ? "" : K.show(s)) })); if (keep) line.appendChild(keep);
          v.replaceWith(line); dots.children[i].className = ok ? "ok" : "sh"; i++; next();
        }
      }
      function guard() {
        var g = h("div", { class: "guard" }), q = t.guard, sec = T.gt || t.gt || 40; steps.appendChild(g);
        g.append(h("h3", { text: "Защита решения" }), h("p", { text: "Один короткий вопрос на ту же мысль, " + sec + " секунд. Так видно, что решал ты." }), h("div", { class: "qbox" }, h("button", { type: "button", class: "btn", text: "Защитить", onclick: function () {
          var ql = [q[0], q[1], q[2]]; cur = timed(ql, sec, g.querySelector(".qbox"), fin); live.back = function (dt) { r.l++; r.a += Math.round(dt); cur.fail(); };
        } }))); g.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
      function fin(ok) {
        stop(); var clean = !run.sh, was = r.st, s2 = clean ? (ok ? 3 : 2) : 1; r.st = Math.max(was, s2); r.g = r.g === 1 ? 1 : ok ? 1 : 0; if (run.s < t.steps.length * 6) r.f = 1; if (!r.d) r.d = dayIdx(); save();
        if (o.done) return o.done(clean && ok && !run.w);
        var up = r.st - was, res = h("div", { class: "result result--" + s2 }, h("h2", { text: ["", "Решено с открытыми ответами", "Решено, но защита не прошла", "Решено и защищено"][s2] }),
          h("p", { text: s2 === 3 ? (up > 0 ? "Плюс " + plural(up, "мандарин", "мандарина", "мандаринов") + "." : "Повторение засчитано.") : s2 === 2 ? "Шаги верные, а короткий вопрос не получился. Реши ещё раз с другими числами, чтобы закрепить." : "Ответы некоторых шагов ты открыл. Повтори задачу с другими числами: ход решения теперь известен." }),
          h("p", { class: "note", text: "Время: " + mmss(run.s) + ". Ошибок: " + run.w + ". Подсказок: " + run.h + "." }),
          h("div", { class: "row" }, s2 < 3 ? h("button", { type: "button", class: "btn", text: "Ещё раз, другие числа", onclick: function () { start(); window.scrollTo(0, 0); } }) : null, o.next ? h("a", { class: "btn" + (s2 < 3 ? " btn--line" : ""), href: o.next[0], text: o.next[1] }) : null));
        card.appendChild(res); hud(); res.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
    function stop() { if (stopClock) stopClock(); if (cur) cur.kill(); wake(false); live = null; save(); }
  }
  function mmss(s) { return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }

  /* ================= страницы ================= */
  function home() {
    document.title = "Новогодняя домашка · 9 класс";
    var td = today(), cur = DAYS.filter(function (d) { return d.d <= td && d.blocks.length && prog(d).done < prog(d).all; }), next = cur.filter(function (d) { return d.d === td; })[0] || cur[0];
    var lit = DAYS.filter(function (d) { return d.blocks.length && prog(d).done === prog(d).all; }).length, total = DAYS.filter(function (d) { return d.blocks.length; }).length;
    var house = h("div", { class: "house" }), sign = h("div", { class: "sign", "aria-hidden": "true" }, "2027".split("").map(function (c, i) { return h("span", { class: lit >= (i + 1) * 4 ? "on" : "", text: c }); }));
    DAYS.forEach(function (d) {
      var o = open(d), p = prog(d), cl = !o ? "lock" : d.rest ? "rest" : p.done === p.all ? "done" : p.done ? "part" : "todo";
      var w = h(o ? "a" : "div", { class: "win win--" + cl + (d.d === td ? " win--now" : ""), href: o ? "#/d/" + d.n : null, "aria-label": dm(d.d) + ", " + d.t + (o ? d.rest ? "" : ", сделано " + p.done + " из " + p.all : ", закрыто"), title: o ? d.t : "Откроется " + dm(d.d) }, h("b", { text: d.d.slice(8).replace(/^0/, "") }), h("span", { class: "sil", "aria-hidden": "true", text: d.ic }), !d.rest && o && p.done < p.all ? h("small", { text: p.done + "/" + p.all }) : null);
      house.appendChild(w);
    });
    var left = h("div", { class: "hero" }, h("h1", { text: "Зажги весь дом до 12 января" }), h("p", { text: "Каждое окно — один день. Решил задачи дня, и в окне загорается свет. Через каждые четыре окна на крыше загорается цифра." }),
      next ? h("a", { class: "btn btn--big", href: "#/d/" + next.n, text: (next.d === td ? "Сегодня: " : "Дальше: ") + next.t }) : h("p", { class: "note", text: td < DAYS[0].d ? "Первое окно откроется 24 декабря." : "На сегодня всё. Новое окно откроется завтра." }),
      h("p", { class: "note", text: "Горит окон: " + lit + " из " + total }));
    root.append(h("section", { class: "top" }, left, h("div", { class: "tower" }, sign, house, h("div", { class: "snowbank" }))));
    root.append(h("section", { class: "sheet" }, h("h2", { text: "Как всё устроено" }), h("ol", { class: "rules" },
      h("li", { html: "<b>Вход.</b> Перед каждым блоком три быстрых вопроса на время." }), h("li", { html: "<b>Решение по шагам.</b> Считай на бумаге, сюда вписывай промежуточные результаты. Фотографировать тетрадь не нужно." }), h("li", { html: "<b>Защита.</b> После задачи один короткий вопрос на ту же мысль." }), h("li", { html: "<b>Не уходи со страницы.</b> Если тебя нет дольше 15 секунд, числа меняются и задача начинается сначала." })),
      h("p", { html: "Ошибаться можно сколько угодно, на это есть подсказки. Сайт запоминает время, попытки, подсказки и уходы со страницы. Всё это видят преподаватель и мама в отчёте. Числа у каждой задачи случайные, поэтому готового ответа в интернете нет." })));
    var tr = h("div", { class: "tiles" }); TRAIN.forEach(function (t) { var o = open(DAYS[t.from - 1]), c = S.tr[t.id]; tr.appendChild(h(o ? "a" : "div", { class: "tile" + (o ? "" : " tile--lock"), href: o ? "#/tr/" + t.id : null }, h("b", { text: t.t }), h("span", { text: o ? t.s : "Откроется " + dm(DAYS[t.from - 1].d) }), c ? h("small", { text: "Решено " + c[0] + ", чисто " + c[1] }) : null)); });
    root.append(h("section", { class: "sheet" }, h("h2", { text: "Тренажёры без конца" }), tr));
    root.append(h("section", { class: "sheet sheet--row" }, h("div", null, h("h2", { text: "Отчёт для преподавателя и мамы" }), h("p", { text: "Одна ссылка вместо фотографий. Внутри время, попытки и темы, которые дались легко или тяжело." })), h("button", { type: "button", class: "btn", text: "Отправить отчёт", onclick: share }), h("a", { class: "btn btn--line", href: "#/geo", text: "Чек-лист по геометрии" })));
    snow();
  }
  function share() {
    REPORT.pack(S).then(function (code) {
      var web = /^http/.test(location.protocol), url = web ? new URL("teacher.html", location.href.split(/[?#]/)[0]).href + "#r=" + code : code, txt = "Отчёт по новогодней домашке, " + new Date().toLocaleDateString("ru-RU");
      if (web && navigator.share && "ontouchstart" in window) return navigator.share({ title: txt, text: txt, url: url }).catch(function () {});
      var ta = h("textarea", { class: "code", readonly: true, text: url }), dlg = h("dialog", { class: "dlg" }, h("h2", { text: web ? "Ссылка на отчёт" : "Код отчёта" }), h("p", { text: web ? "Отправь её преподавателю и маме." : "Сайт открыт как файл, поэтому вместо ссылки код. Его вставляют на странице teacher.html." }), ta, h("div", { class: "row" }, h("button", { type: "button", class: "btn", text: "Скопировать", onclick: function () { ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).catch(function () { document.execCommand("copy"); }).then(function () { toast("Скопировано"); }); } }), h("button", { type: "button", class: "btn btn--line", text: "Закрыть", onclick: function () { dlg.close(); dlg.remove(); } })));
      document.body.appendChild(dlg); dlg.showModal();
    });
  }
  function head(back, title, sub) { return h("header", { class: "ph" }, h("a", { href: back[0], class: "back", text: "← " + back[1] }), h("h1", { text: title }), sub ? h("p", { text: sub }) : null); }
  var STN = ["не решена", "открывал ответы", "без защиты", "защищена"];
  function dayPage(n) {
    var d = DAYS[n - 1]; if (!d || !open(d)) { location.hash = "#/"; return; } document.title = dm(d.d) + " · " + d.t;
    var cnt = ids(d).length; root.appendChild(head(["#/", "К дому"], d.t, dm(d.d) + (cnt ? ", " + plural(cnt, "задача", "задачи", "задач") + (d.final ? " и контрольная" : "") : "")));
    if (d.rest) root.appendChild(h("section", { class: "sheet" }, h("p", { class: "lead", text: d.rest }), h("a", { class: "btn btn--line", href: "#/", text: "К дому" })));
    d.blocks.forEach(function (b, bi) {
      var list = h("div", { class: "list" }); b.tasks.forEach(function (id) { var s = st(id); list.appendChild(h("a", { class: "item item--" + s, href: "#/t/" + d.n + "/" + id }, h("span", { class: "item__t", text: TASKS[id].t }), h("span", { class: "lvl", "aria-label": "сложность " + TASKS[id].lvl + " из 3", text: "●●●".slice(0, TASKS[id].lvl) + "○○○".slice(TASKS[id].lvl) }), h("span", { class: "item__s", text: STN[s] }))); });
      root.appendChild(h("section", { class: "sheet" }, h("h2", { html: b.t }), theory(b.th, !b.tasks.some(st)), list));
    });
    if (d.list) root.appendChild(h("section", { class: "sheet sheet--row" }, h("div", null, h("h2", { text: "Чек-лист по геометрии" }), h("p", { text: "Отметь честно, что знаешь, а что нет. Оценок за это не будет, по нему составят план занятий." })), h("a", { class: "btn", href: "#/geo", text: geoDone() ? "Поменять отметки" : "Заполнить" })));
    if (d.final) root.appendChild(h("section", { class: "sheet sheet--row" }, h("div", null, h("h2", { text: "Контрольная под куранты" }), h("p", { text: "14 вопросов по всем темам. Без подсказок, на каждый одна попытка, результат в конце. Понадобятся бумага и примерно 50 минут." })), h("a", { class: "btn", href: "#/ctl", text: S.c ? "Посмотреть результат" : "Начать" })));
  }
  function taskPage(n, id) {
    var d = DAYS[n - 1]; if (!d || !open(d) || !TASKS[id]) { location.hash = "#/"; return; } var a = ids(d), i = a.indexOf(id), bi = d.blocks.findIndex(function (b) { return b.tasks.indexOf(id) >= 0; }); if (bi < 0) { location.hash = "#/d/" + n; return; }
    document.title = TASKS[id].t; root.appendChild(head(["#/d/" + n, d.t], "", "")); root.lastChild.querySelector("h1").remove();
    var box = h("div", { class: "arena" }); root.appendChild(box);
    var nx = a[i + 1] ? ["#/t/" + n + "/" + a[i + 1], "Следующая задача"] : ["#/d/" + n, "К списку дня"];
    function go() { runTask(box, id, { hw: true, th: d.blocks[bi].th, next: nx }); }
    if (gateOpen(d, bi) || TEACH) go(); else { var g = h("section", { class: "sheet" }); box.appendChild(g); gate(g, d, bi, function () { box.innerHTML = ""; go(); }); }
  }
  function trainPage(id) {
    var t = TRAIN.filter(function (x) { return x.id === id; })[0]; if (!t || !open(DAYS[t.from - 1])) { location.hash = "#/"; return; } document.title = t.t; root.appendChild(head(["#/", "К дому"], t.t, t.s)); var box = h("div", { class: "arena" }), c = S.tr[id] || (S.tr[id] = [0, 0]); root.appendChild(box); var cur = null; next();
    function count(ok) { c[0]++; if (ok) c[1]++; save(); next(); }
    function next() {
      box.innerHTML = ""; box.appendChild(h("p", { class: "note", text: "Решено " + c[0] + ", чисто " + c[1] }));
      if (t.quiz) { var s = h("section", { class: "sheet" }), q = h("div", { class: "qbox" }); s.appendChild(q); box.append(s, theory("red")); cur = timed(REDQ(), 40, q, count); live = { back: function () { if (cur) cur.fail(); }, stop: function () { cur.kill(); } }; }
      else { var b = h("div"); box.appendChild(b); runTask(b, K.pick(t.tasks), { done: count }); }
    }
  }
  function geoPage() {
    document.title = "Чек-лист по геометрии"; root.appendChild(head(["#/", "К дому"], "Чек-лист по геометрии", "Темы, которые встречаются на ОГЭ. Отмечай честно: это не оценка, а план на второе полугодие.")); var k = 0, cnt = h("p", { class: "note" });
    function upd() { cnt.textContent = "Отмечено " + Object.keys(S.geo).length + " из " + geoAll(); } root.appendChild(cnt); upd();
    GEO.forEach(function (g) { var sec = h("section", { class: "sheet" }, h("h2", { text: g[0] })); g[1].forEach(function (t) { var i = k++, row = h("fieldset", { class: "geo" }, h("legend", { text: t })), op = h("div", { class: "geo__o" }); GEOL.forEach(function (l, v) { var inp = h("input", { type: "radio", name: "g" + i, id: "g" + i + v, onchange: function () { S.geo[i] = v; save(); upd(); } }); if (S.geo[i] === v) inp.checked = true; op.append(inp, h("label", { for: "g" + i + v, class: "g" + v, text: l })); }); row.appendChild(op); sec.appendChild(row); }); root.appendChild(sec); });
    root.appendChild(h("a", { class: "btn", href: "#/", text: "Готово" }));
  }
  function ctlPage() {
    document.title = "Контрольная под куранты"; root.appendChild(head(["#/d/19", "Практика и контрольная"], "Контрольная под куранты")); var box = h("div", { class: "arena" }); root.appendChild(box); if (!open(DAYS[18])) { location.hash = "#/"; return; }
    if (S.c) return result(); var A = [], i = 0;
    box.appendChild(h("section", { class: "sheet" }, h("p", { class: "lead", text: "Подсказок и теории не будет. Одна попытка на вопрос. Уйдёшь со страницы дольше чем на 15 секунд — вопрос сменится. Результат придёт в конце, пройти можно один раз." }), h("button", { type: "button", class: "btn", text: "Начать", onclick: function () { S.ct = (S.ct || 0) + 1; save(); ask(); } })));
    function ask() {
      if (i === CTL.length) { S.c = A; save(); return result(); } var c = CTL[i], s, q = "", fig = "", top, sec = 0, lv = 0, stopC;
      if (c[0] === "red") { var r = REDQ(); s = { kind: "choice", q: "", a: r[1] }; q = r[0]; top = "Формулы приведения"; } else { var t = TASKS[c[0]].make(); s = t.steps[c[1]]; q = t.q; fig = t.fig; top = TASKS[c[0]].top; s = Object.assign({}, s, { q: /^\+/.test(c[2] || "") ? c[2].slice(1) + s.q : c[2] || s.q, trap: null }); }
      box.innerHTML = ""; var card = h("article", { class: "card" }, h("div", { class: "card__top" }, h("span", { text: "Вопрос " + (i + 1) + " из " + CTL.length })), h("div", { class: "q", html: q }), fig ? h("div", { class: "figbox", html: fig }) : null, stepView(s, { quiet: true, focus: true, ok: function () { end(1); }, wrong: function () { end(0); } })); noCopy(card); box.appendChild(card);
      stopC = clock(function () { sec++; addDay(); }); wake(true); live = { stop: function () { stopC(); }, back: function (dt) { lv++; if (dt > LIMIT && !TEACH) { stopC(); var keep = i; i = keep; A.lv = (A.lv || 0) + 1; ask(); toast("Вопрос сменился: тебя долго не было."); } } };
      function end(ok) { stopC(); live = null; A.push([top, ok, sec, lv + (A.lv || 0)]); A.lv = 0; i++; ask(); }
    }
    function result() { wake(false); live = null; box.innerHTML = ""; var ok = S.c.filter(function (x) { return x[1]; }).length, l = h("ul", { class: "ctl" }); S.c.forEach(function (x) { l.appendChild(h("li", { class: x[1] ? "ok" : "no" }, h("span", { text: x[0] }), h("b", { text: x[1] ? "верно" : "ошибка" }))); }); box.appendChild(h("section", { class: "sheet" }, h("h2", { text: "Верно " + ok + " из " + S.c.length }), h("p", { text: "Темы с ошибками разберёте на занятии 12 января. Осталось отправить отчёт." }), l, h("button", { type: "button", class: "btn", text: "Отправить отчёт", onclick: share }))); }
  }

  function snow() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; var c = h("canvas", { class: "snow", "aria-hidden": "true" }); root.prepend(c); var x = c.getContext("2d"), P = [], W, H;
    function size() { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; } size(); for (var i = 0; i < 70; i++) P.push([Math.random() * W, Math.random() * H, 0.8 + Math.random() * 2, 0.2 + Math.random() * 0.6]);
    (function f() { if (!c.isConnected) return; if (c.offsetWidth !== W) size(); x.clearRect(0, 0, W, H); x.fillStyle = "rgba(255,255,255,.75)"; P.forEach(function (p) { p[1] += p[3]; p[0] += Math.sin(p[1] / 40) * 0.25; if (p[1] > H) { p[1] = -4; p[0] = Math.random() * W; } x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); }); requestAnimationFrame(f); })();
  }
  function hud() { document.getElementById("hud").innerHTML = (TEACH ? '<span class="tag">Режим преподавателя: ответы видны, ничего не сохраняется</span>' : "") + '<span class="mand" title="Мандарины за решённые задачи"><i></i>' + score() + "</span>"; }
  function route() { if (live) live.stop(); live = null; wake(false); [].forEach.call(document.querySelectorAll("dialog"), function (d) { d.remove(); }); var a = location.hash.replace(/^#\/?/, "").split("/"); root.innerHTML = ""; window.scrollTo(0, 0); hud(); root.className = a[0] ? "" : "home"; ({ d: function () { dayPage(+a[1]); }, t: function () { taskPage(+a[1], a[2]); }, tr: function () { trainPage(a[1]); }, geo: geoPage, ctl: ctlPage }[a[0]] || home)(); }
  document.addEventListener("DOMContentLoaded", function () { root = document.getElementById("app"); route(); window.addEventListener("hashchange", route); });
})();
