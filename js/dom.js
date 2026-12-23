/* Создание элементов: H("div", {class: "x", onclick: f}, дети…) */
window.H = function (tag, at) {
  "use strict";
  var el = document.createElement(tag);
  if (at) Object.keys(at).forEach(function (k) { var v = at[k]; if (v === null || v === undefined || v === false) return; if (k === "html") el.innerHTML = v; else if (k === "text") el.textContent = v; else if (k === "class") el.className = v; else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? "" : v); });
  (function add(c) { if (Array.isArray(c)) c.forEach(add); else if (c !== null && c !== undefined && c !== false) el.append(c); })([].slice.call(arguments, 2));
  return el;
};
