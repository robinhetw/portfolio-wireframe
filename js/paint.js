/* Robin Draw: the About window works like an old paint program.
   The text stays real page text; drawing happens on a transparent layer on top (2px pixels),
   so Reset (or Undo) always brings the content back. Nothing is saved. */
(function () {
  "use strict";
  var root = document.querySelector('[data-js="paint"]');
  if (!root) return;
  var paper = root.querySelector(".pt-paper");
  var ZH = (document.documentElement.lang || "").indexOf("zh") === 0;
  function t(en, zh) { return ZH ? zh : en; }
  var PX = 2;   // one paint pixel = 2 CSS pixels

  /* ---------- tool icons: 16x16 pixel drawings made at load ---------- */
  function icon(draw) {
    var c = document.createElement("canvas"); c.width = c.height = 16;
    var g = c.getContext("2d");
    function r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    draw(r);
    return "url(" + c.toDataURL() + ")";
  }
  var K = "#000", Wh = "#fff", G = "#808080", LG = "#c0c0c0";
  var ICONS = {
    select: icon(function (r) { var rows = [1, 2, 3, 4, 5, 6, 7, 8, 5, 3, 2, 2, 1]; rows.forEach(function (n, y) { r(3, 1 + y, 1, 1, K); if (n > 1) r(4, 1 + y, n - 1, 1, Wh); r(3 + n, 1 + y, 1, 1, K); }); r(7, 10, 2, 4, K); r(8, 11, 1, 2, Wh); }),
    pencil: icon(function (r) { for (var i = 0; i < 9; i++) { r(4 + i, 11 - i, 3, 1, i < 7 ? "#f0c020" : "#f08aa0"); r(4 + i, 12 - i, 1, 1, K); r(6 + i, 10 - i, 1, 1, "#a07810"); } r(2, 12, 2, 2, K); r(3, 12, 2, 1, "#e8c890"); }),
    brush: icon(function (r) { r(9, 1, 2, 8, "#8a5a2a"); r(10, 1, 1, 8, "#c08040"); r(8, 8, 4, 2, LG); r(7, 10, 6, 2, "#2050d0"); r(8, 12, 4, 2, "#2050d0"); r(9, 14, 2, 1, "#2050d0"); }),
    spray: icon(function (r) { r(8, 5, 6, 9, G); r(9, 6, 4, 7, LG); r(9, 3, 4, 2, K); r(10, 2, 2, 1, K); [[2, 2], [4, 4], [1, 6], [5, 1], [3, 8], [6, 6], [1, 3]].forEach(function (p) { r(p[0], p[1], 1, 1, "#d02020"); }); }),
    eraser: icon(function (r) { for (var i = 0; i < 6; i++) { r(3 + i, 9 - i, 8, 1, i < 2 ? "#f08aa0" : "#f8c8d0"); } r(3, 10, 8, 2, "#c06080"); r(2, 12, 10, 1, K); }),
    fill: icon(function (r) { r(3, 5, 8, 8, K); r(4, 6, 6, 6, LG); r(4, 6, 6, 2, Wh); r(10, 4, 2, 2, K); r(11, 8, 3, 5, "#2050d0"); r(12, 13, 1, 2, "#2050d0"); }),
    picker: icon(function (r) { for (var i = 0; i < 8; i++) { r(3 + i, 12 - i, 2, 2, i < 3 ? "#5ad8ff" : LG); } r(10, 2, 4, 4, K); r(11, 3, 2, 2, G); r(2, 13, 2, 2, K); }),
    line: icon(function (r) { for (var i = 0; i < 11; i++) r(2 + i, 13 - i, 2, 1, K); }),
    rect: icon(function (r) { r(2, 4, 12, 1, K); r(2, 11, 12, 1, K); r(2, 4, 1, 8, K); r(13, 4, 1, 8, K); }),
    ellipse: icon(function (r) { r(5, 3, 6, 1, K); r(5, 12, 6, 1, K); r(3, 4, 2, 1, K); r(11, 4, 2, 1, K); r(3, 11, 2, 1, K); r(11, 11, 2, 1, K); r(2, 5, 1, 6, K); r(13, 5, 1, 6, K); })
  };
  var TOOLS = [
    ["select", t("Select (text)", "選取（文字）"), t("Select and copy the text. Pick a tool to draw.", "可以選取、複製文字。選一個工具就能在白框裡畫畫。")],
    ["picker", t("Pick colour", "滴管"), t("Click a painted spot to take its colour.", "點一下畫過的地方，取用它的顏色。")],
    ["pencil", t("Pencil", "鉛筆"), t("Draw thin lines. Right button uses the second colour.", "畫細線。按右鍵用第二個顏色。")],
    ["brush", t("Brush", "刷子"), t("Draw thick lines. Pick a size below.", "畫粗線，下方可選粗細。")],
    ["spray", t("Airbrush", "噴槍"), t("Hold to spray dots.", "按住不放就會噴出點點。")],
    ["eraser", t("Eraser", "橡皮擦"), t("Rub out paint. The text stays.", "擦掉畫上去的顏色，文字不會被擦掉。")],
    ["fill", t("Fill", "油漆桶"), t("Fill an area with colour.", "把一塊區域填滿顏色。")],
    ["line", t("Line", "直線"), t("Drag to draw a straight line.", "拖曳畫出直線。")],
    ["rect", t("Rectangle", "矩形"), t("Drag to draw a box.", "拖曳畫出方框。")],
    ["ellipse", t("Ellipse", "橢圓"), t("Drag to draw an ellipse.", "拖曳畫出橢圓。")]
  ];
  var COLORS = ["#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080", "#808040", "#004040", "#0080ff", "#004080", "#4000ff", "#804000",
    "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ffff80", "#00ff80", "#80ffff", "#8080ff", "#ff0080", "#ff8040"];

  /* ---------- build the program around the paper ---------- */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var menu = el("div", "pt-menu");
  menu.setAttribute("role", "menubar");
  var editBtn = el("button", "pt-menu-btn", t("<u>E</u>dit", "編輯(<u>E</u>)"));
  editBtn.type = "button"; editBtn.setAttribute("role", "menuitem"); editBtn.setAttribute("aria-haspopup", "true"); editBtn.setAttribute("aria-expanded", "false");
  var drop = el("div", "pt-drop"); drop.setAttribute("role", "menu"); drop.hidden = true;
  var undoItem = el("button", "pt-drop-item", "<span>" + t("Undo", "復原") + "</span><kbd>Ctrl+Z</kbd>");
  var resetItem = el("button", "pt-drop-item", "<span>" + t("Reset (clear all drawing)", "重設（清除所有塗鴉）") + "</span>");
  [undoItem, resetItem].forEach(function (b) { b.type = "button"; b.setAttribute("role", "menuitem"); b.tabIndex = -1; drop.appendChild(b); });
  var menuWrap = el("div", "pt-menu-wrap"); menuWrap.appendChild(editBtn); menuWrap.appendChild(drop); menu.appendChild(menuWrap);

  var side = el("div", "pt-side");
  var tools = el("div", "pt-tools"); tools.setAttribute("role", "toolbar"); tools.setAttribute("aria-label", t("Tools", "工具"));
  var toolBtns = {};
  TOOLS.forEach(function (d) {
    var b = el("button", "pt-tool pt-t-" + d[0]); b.type = "button"; b.setAttribute("aria-label", d[1]); b.setAttribute("data-tip", d[1]); b.setAttribute("aria-pressed", "false");
    var i = el("span", "pt-ic"); i.style.backgroundImage = ICONS[d[0]]; b.appendChild(i);
    b.addEventListener("click", function () { setTool(d[0]); });
    tools.appendChild(b); toolBtns[d[0]] = b;
  });
  var sizes = el("div", "pt-sizes"); sizes.setAttribute("role", "radiogroup"); sizes.setAttribute("aria-label", t("Size", "粗細"));
  var sizeBtns = [1, 2, 3].map(function (n) {
    var b = el("button", "pt-size pt-s" + n); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-label", t("Size ", "粗細 ") + n);
    var bar = el("span"); bar.style.height = (n * 2) + "px"; b.appendChild(bar);
    b.addEventListener("click", function () { setSize(n); });
    sizes.appendChild(b); return b;
  });
  side.appendChild(tools); side.appendChild(sizes);

  var work = el("div", "pt-work");
  root.insertBefore(work, paper); work.appendChild(paper);
  var main = el("div", "pt-main"); root.insertBefore(main, work); main.appendChild(side); main.appendChild(work);
  root.insertBefore(menu, main);

  var bottom = el("div", "pt-bottom");
  var cur = el("div", "pt-current"); cur.setAttribute("aria-hidden", "true");
  var fgSw = el("span", "pt-fg"), bgSw = el("span", "pt-bg"); cur.appendChild(bgSw); cur.appendChild(fgSw);
  var pal = el("div", "pt-palette"); pal.setAttribute("role", "group"); pal.setAttribute("aria-label", t("Colours (right click: second colour)", "調色盤（右鍵：第二個顏色）"));
  COLORS.forEach(function (c, i) {
    var b = el("button", "pt-color" + ([8, 9, 22, 23].indexOf(i) >= 0 ? " pt-c-extra" : "")); b.type = "button"; b.style.background = c; b.setAttribute("aria-label", c);
    b.addEventListener("click", function () { setColor(c, 0); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); setColor(c, 1); });
    pal.appendChild(b);
  });
  bottom.appendChild(cur); bottom.appendChild(pal);
  root.appendChild(bottom);
  var status = el("p", "pt-status"); status.setAttribute("aria-live", "polite"); root.appendChild(status);
  root.classList.add("pt-on");

  /* ---------- drawing layer ---------- */
  var cv = el("canvas", "pt-layer"); cv.setAttribute("aria-hidden", "true"); paper.appendChild(cv);
  var ctx = cv.getContext("2d");
  function fit() {
    var w = Math.max(1, Math.ceil(paper.clientWidth / PX)), h = Math.max(1, Math.ceil(paper.clientHeight / PX));
    if (w === cv.width && h === cv.height) return;
    var keep = null;
    if (cv.width && cv.height) { keep = document.createElement("canvas"); keep.width = cv.width; keep.height = cv.height; keep.getContext("2d").drawImage(cv, 0, 0); }
    cv.width = w; cv.height = h;
    if (keep) ctx.drawImage(keep, 0, 0);
  }
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(paper); else window.addEventListener("resize", fit);

  var tool = "select", size = 2, colors = ["#000000", "#ffffff"], undo = [], drawing = null, lastPaint = 0;
  function snap() { undo.push(ctx.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 20) undo.shift(); syncMenu(); }
  function doUndo() {
    var d = undo.pop();
    if (!d) return;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.putImageData(d, 0, 0); syncMenu();
  }
  function doReset() { snap(); ctx.clearRect(0, 0, cv.width, cv.height); syncMenu(); }
  function syncMenu() { undoItem.disabled = !undo.length; }
  syncMenu();

  function setTool(n) {
    tool = n;
    Object.keys(toolBtns).forEach(function (k) { toolBtns[k].setAttribute("aria-pressed", k === n ? "true" : "false"); });
    root.classList.toggle("pt-drawing", n !== "select");
    root.setAttribute("data-tool", n);
    TOOLS.forEach(function (d) { if (d[0] === n) status.textContent = d[2]; });
  }
  function setSize(n) { size = n; sizeBtns.forEach(function (b, i) { b.setAttribute("aria-checked", i + 1 === n ? "true" : "false"); }); }
  function setColor(c, which) { colors[which] = c; fgSw.style.background = colors[0]; bgSw.style.background = colors[1]; }
  setTool("select"); setSize(2); setColor("#000000", 0); setColor("#ffffff", 1);

  function dot(x, y, s, c) { ctx.fillStyle = c; ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s); }
  function line(x0, y0, x1, y1, s, c, erase) {
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (;;) {
      if (erase) ctx.clearRect(x0 - (s >> 1), y0 - (s >> 1), s, s); else dot(x0, y0, s, c);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function ellipse(x0, y0, x1, y1, c) {
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) / 2, ry = Math.abs(y1 - y0) / 2;
    var n = Math.max(12, Math.ceil((rx + ry) * 4)), px = null, py = null;
    for (var i = 0; i <= n; i++) {
      var a = (i / n) * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      if (px !== null) line(px, py, x, y, 1, c); px = x; py = y;
    }
  }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function flood(x, y, c) {
    var w = cv.width, h = cv.height, im = ctx.getImageData(0, 0, w, h), d = im.data, i0 = (y * w + x) * 4;
    var tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3], f = hex(c);
    if (ta === 255 && tr === f[0] && tg === f[1] && tb === f[2]) return;
    var stack = [x, y];
    while (stack.length) {
      var py = stack.pop(), px = stack.pop(), i = (py * w + px) * 4;
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
      d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; d[i + 3] = 255;
      stack.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
    }
    ctx.putImageData(im, 0, 0);
  }
  function at(e) { var r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / PX), Math.floor((e.clientY - r.top) / PX)]; }
  var sprayT = 0;
  function spray(x, y, c) { var rad = 3 + size * 3; for (var k = 0; k < 6 + size * 3; k++) { var a = Math.random() * Math.PI * 2, d = Math.random() * rad; dot(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, c); } }

  cv.addEventListener("contextmenu", function (e) { if (tool !== "select") e.preventDefault(); });
  cv.addEventListener("pointerdown", function (e) {
    if (tool === "select" || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    lastPaint = Date.now();
    var p = at(e), c = colors[e.button === 2 ? 1 : 0];
    if (tool === "picker") {
      var px = ctx.getImageData(p[0], p[1], 1, 1).data;
      if (px[3]) setColor("#" + [px[0], px[1], px[2]].map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""), e.button === 2 ? 1 : 0);
      return;
    }
    snap();
    if (tool === "fill") { flood(p[0], p[1], c); return; }
    drawing = { x: p[0], y: p[1], sx: p[0], sy: p[1], c: c, base: (tool === "line" || tool === "rect" || tool === "ellipse") ? ctx.getImageData(0, 0, cv.width, cv.height) : null };
    if (tool === "pencil") dot(p[0], p[1], 1, c);
    else if (tool === "brush") dot(p[0], p[1], size * 2, c);
    else if (tool === "eraser") ctx.clearRect(p[0] - size * 2, p[1] - size * 2, size * 4, size * 4);
    else if (tool === "spray") { spray(p[0], p[1], c); sprayT = setInterval(function () { if (drawing) spray(drawing.x, drawing.y, c); }, 40); }
  });
  cv.addEventListener("pointermove", function (e) {
    if (!drawing) return;
    var p = at(e), d = drawing;
    if (tool === "pencil") line(d.x, d.y, p[0], p[1], 1, d.c);
    else if (tool === "brush") line(d.x, d.y, p[0], p[1], size * 2, d.c);
    else if (tool === "eraser") line(d.x, d.y, p[0], p[1], size * 4, null, true);
    else if (d.base) {
      ctx.putImageData(d.base, 0, 0);
      if (tool === "line") line(d.sx, d.sy, p[0], p[1], 1, d.c);
      else if (tool === "rect") { var x0 = Math.min(d.sx, p[0]), y0 = Math.min(d.sy, p[1]), x1 = Math.max(d.sx, p[0]), y1 = Math.max(d.sy, p[1]); line(x0, y0, x1, y0, 1, d.c); line(x0, y1, x1, y1, 1, d.c); line(x0, y0, x0, y1, 1, d.c); line(x1, y0, x1, y1, 1, d.c); }
      else ellipse(d.sx, d.sy, p[0], p[1], d.c);
    }
    d.x = p[0]; d.y = p[1];
  });
  function stop() { drawing = null; clearInterval(sprayT); }
  cv.addEventListener("pointerup", stop);
  cv.addEventListener("pointercancel", stop);

  /* ---------- Edit menu ---------- */
  function openMenu(on, focusFirst) {
    drop.hidden = !on; editBtn.setAttribute("aria-expanded", on ? "true" : "false"); editBtn.classList.toggle("open", on);
    if (on && focusFirst) (undoItem.disabled ? resetItem : undoItem).focus();
  }
  editBtn.addEventListener("click", function () { openMenu(drop.hidden, false); });
  editBtn.addEventListener("keydown", function (e) { if (e.key === "ArrowDown") { e.preventDefault(); openMenu(true, true); } });
  drop.addEventListener("keydown", function (e) {
    var items = [undoItem, resetItem].filter(function (b) { return !b.disabled; }), i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
    if (e.key === "Escape") { openMenu(false); editBtn.focus(); }
  });
  undoItem.addEventListener("click", function () { doUndo(); openMenu(false); editBtn.focus(); });
  resetItem.addEventListener("click", function () { doReset(); openMenu(false); editBtn.focus(); status.textContent = t("Drawing cleared. The content is back.", "已清除塗鴉，內容恢復原樣。"); });
  document.addEventListener("mousedown", function (e) { if (!drop.hidden && !menuWrap.contains(e.target)) openMenu(false); });
  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === "z" && !e.shiftKey && undo.length && (Date.now() - lastPaint < 60000 || root.contains(document.activeElement))) { e.preventDefault(); doUndo(); }
    if (e.altKey && k === "e" && root.contains(document.activeElement)) { e.preventDefault(); openMenu(true, true); }
  });
})();
