/* Страница преподавателя: разбирает ссылку-отчёт и показывает статистику */
(function () {
  "use strict";
  var h = window.H, box, inp;
  function mm(s) { s = Math.round(s); return s < 60 ? s + " с" : s < 3600 ? Math.floor(s / 60) + " мин" + (s % 60 && s < 600 ? " " + s % 60 + " с" : "") : Math.floor(s / 3600) + " ч " + Math.round(s % 3600 / 60) + " мин"; }
  function dm(n) { var d = DAYS[n - 1]; return d ? d.d.slice(8) + "." + d.d.slice(5, 7) : n ? "после 12.01" : "до 24.12"; }
  function table(head, rows, cls) { return h("div", { class: "tw" }, h("table", { class: cls || "" }, h("thead", null, h("tr", null, head.map(function (x) { return h("th", { text: x }); }))), h("tbody", null, rows.map(function (r) { return h("tr", { class: r.cls || null }, r.map(function (c) { return h("td", typeof c === "object" ? c : { text: c }); })); })))); }
  function sec(t, sub) { var s = h("section", { class: "sheet" }, h("h2", { text: t }), sub ? h("p", { text: sub }) : null); [].slice.call(arguments, 2).forEach(function (c) { if (c) s.appendChild(c); }); box.appendChild(s); return s; }
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : 0; }

  function show(R) {
    box.innerHTML = ""; var all = [], byTop = {}; DAYS.forEach(function (d) { d.blocks.forEach(function (b) { b.tasks.forEach(function (id) { all.push(id); }); }); });
    var rows = all.map(function (id) { var r = R.t[id]; return r && (r.st || r.s > 5) ? Object.assign({ id: id, t: TASKS[id].t, top: TASKS[id].top }, r) : null; }).filter(Boolean), fin = rows.filter(function (r) { return r.st; });
    if (!rows.length && !R.c && !/\d/.test(R.geo)) { sec("Пока пусто", "Ученик ещё не решал задачи."); return; }
    /* трудность: ошибки, подсказки, открытые шаги, проваленная защита */
    rows.forEach(function (r) { r.hard = r.w + r.h * 1.5 + r.sh * 3 + (r.g === 0 ? 2 : 0); (byTop[r.top] = byTop[r.top] || []).push(r); });
    var time = Object.keys(R.D).reduce(function (s, k) { return s + R.D[k]; }, 0), prot = fin.filter(function (r) { return r.st === 3; }).length, days = Object.keys(R.D).filter(function (k) { return R.D[k] > 60; }).length, gk = Object.keys(R.g), gok = gk.reduce(function (s, k) { return s + R.g[k][0]; }, 0), gn = gk.reduce(function (s, k) { return s + R.g[k][1]; }, 0);
    box.appendChild(h("p", { class: "note", text: "Отчёт собран " + new Date(R.at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }));
    box.appendChild(h("div", { class: "nums" }, [[fin.length + " из " + all.length, "задач решено"], [prot, "решил сам и защитил"], [mm(time), "чистое время"], [days, "дней занимался"], [gn ? Math.round(gok / gn * 100) + " %" : "—", "верных на входе"], [R.c ? R.c.filter(function (x) { return x[0]; }).length + " из " + R.c.length : "не писал", "контрольная"]].map(function (x) { return h("div", null, h("b", { text: x[0] }), h("span", { text: x[1] })); })));

    var easy = fin.filter(function (r) { return r.st === 3 && r.hard <= 1; }), tough = rows.filter(function (r) { return r.hard >= 5 || (r.st && r.st < 3); }).sort(function (a, b) { return b.hard - a.hard; }).slice(0, 12);
    var two = h("div", { class: "two" }, h("div", null, h("h3", { text: "Далось легко" }), easy.length ? h("ul", null, easy.map(function (r) { return h("li", { text: r.t + ", " + mm(r.s) }); })) : h("p", { text: "Пока ни одной задачи без ошибок и подсказок." })), h("div", null, h("h3", { text: "Далось тяжело" }), tough.length ? h("ul", null, tough.map(function (r) { return h("li", { text: r.t + ": " + why(r) }); })) : h("p", { text: "Трудных задач нет." })));
    sec("Что легко, что тяжело", "Легко — не больше одной ошибки, без подсказок, защита пройдена. Тяжело — много ошибок, открытые ответы или проваленная защита.", two);

    /* сигналы */
    var sig = [];
    rows.forEach(function (r) { var p = []; if (r.l && r.a > 15) p.push("уходил со страницы (" + r.l + "), всего " + mm(r.a)); if (r.f) p.push("решил быстрее, чем можно прочитать шаги"); if (r.st >= 1 && r.g === 0 && r.w <= 1 && !r.sh) p.push("шаги почти без ошибок, а защита не прошла"); if (p.length) sig.push([r.t, p.join("; ")]); });
    var ctl = {}; if (R.c) R.c.forEach(function (x, i) { var t = CTL[i][0] === "red" ? "Формулы приведения" : TASKS[CTL[i][0]].top; (ctl[t] = ctl[t] || []).push(x[0]); });
    Object.keys(ctl).forEach(function (t) { var hw = (byTop[t] || []).filter(function (r) { return r.st === 3; }).length, n = (byTop[t] || []).length, bad = ctl[t].filter(function (x) { return !x; }).length; if (n && hw / n > 0.7 && bad === ctl[t].length) sig.push([t, "дома почти всё решено чисто, а на контрольной ошибка"]); });
    if (R.ct > 1) sig.push(["Контрольная", "начинал заново, запусков: " + R.ct]);
    sec("На что обратить внимание", "Это поводы спросить, а не доказательства списывания. Уйти со страницы можно и на звонок. Лучшая проверка — попросить решить одну такую задачу вслух.", sig.length ? table(["Задача или тема", "Что заметил сайт"], sig) : h("p", { text: "Ничего подозрительного." }));

    sec("По темам", "", table(["Тема", "Решено", "Защищено", "Среднее время", "Ошибок на задачу", "Подсказок", "Контрольная"], Object.keys(byTop).map(function (t) { var a = byTop[t], n = a.length, s = function (k) { return a.reduce(function (z, r) { return z + r[k]; }, 0); }, tot = all.filter(function (i) { return TASKS[i].top === t; }).length; return [t, a.filter(function (r) { return r.st; }).length + " из " + tot, a.filter(function (r) { return r.st === 3; }).length, mm(s("s") / n), (s("w") / n).toFixed(1).replace(".", ","), s("h"), ctl[t] ? ctl[t].filter(Boolean).length + " из " + ctl[t].length : "—"]; })));
    var m = med(fin.map(function (r) { return r.s; }));
    sec("Каждая задача", "Время считается, пока страница открыта. Жирным — вдвое дольше обычного для этого ученика (" + mm(m) + ").", table(["Дата", "Задача", "Время", "Ошибок", "Подсказок", "Открыл ответ", "Уходил", "Защита", "Заходов"], rows.map(function (r) { return [r.d ? dm(r.d) : "не закончил", r.t, r.s > 2 * m && m ? { html: "<b>" + mm(r.s) + "</b>" } : mm(r.s), r.w, r.h, r.sh, r.l ? r.l + " / " + mm(r.a) : "—", r.g === 1 ? "да" : r.g === 0 ? "нет" : "—", r.n]; })));
    sec("По дням", "", table(["День", "Время", "Закончил задач"], Object.keys(R.D).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return [dm(k), mm(R.D[k]), fin.filter(function (r) { return r.d === k; }).length]; })));
    var tr = Object.keys(R.tr).filter(function (k) { return R.tr[k][0]; }); if (tr.length) sec("Тренажёры", "", table(["Тренажёр", "Решено", "Без ошибок"], tr.map(function (k) { return [TRAIN.filter(function (t) { return t.id === k; })[0].t, R.tr[k][0], R.tr[k][1]]; })));
    if (/\d/.test(R.geo)) { var s = sec("Чек-лист по геометрии", "Так ученик оценил себя сам."), k = 0, gr = GEOL.map(function () { return []; }), no = 0; GEO.forEach(function (g) { g[1].forEach(function (t) { var c = R.geo[k++]; if (c === "-") no++; else gr[+c].push(t); }); }); [2, 1, 3, 0].forEach(function (v) { if (gr[v].length) s.append(h("h3", { text: GEOL[v] + ": " + gr[v].length }), h("ul", null, gr[v].map(function (t) { return h("li", { text: t }); }))); }); if (no) s.appendChild(h("p", { class: "note", text: "Без отметки: " + no })); }
  }
  function why(r) { var a = []; if (r.w) a.push("ошибок " + r.w); if (r.h) a.push("подсказок " + r.h); if (r.sh) a.push("открыл ответов " + r.sh); if (r.g === 0) a.push("защита не прошла"); return a.join(", ") || "не закончил"; }
  function read(s) { REPORT.unpack(s).then(show, bad).catch(bad); }
  function bad() { box.innerHTML = ""; sec("Не получилось прочитать", "Ссылка или код скопированы не полностью. Попроси отправить отчёт ещё раз."); }
  function fromHash() { if (/^#r=/.test(location.hash)) { read(location.hash.slice(3)); } }
  document.addEventListener("DOMContentLoaded", function () {
    box = document.getElementById("rep"); inp = document.getElementById("code");
    document.getElementById("go").onclick = function () { if (inp.value.trim()) read(inp.value); };
    document.getElementById("here").onclick = function () { var s = null; try { s = JSON.parse(localStorage.getItem("ny27-dz")); } catch (e) { /* пусто */ } if (s) show(REPORT.slim(s)); else { box.innerHTML = ""; sec("В этом браузере данных нет", "Откройте страницу на устройстве ученика или вставьте ссылку из отчёта."); } };
    window.addEventListener("hashchange", fromHash); fromHash();
  });
})();
