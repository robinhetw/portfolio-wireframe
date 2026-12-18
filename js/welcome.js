/* Welcome window as a terminal box: a small pixel night scene (an original antenna monster that bobs,
   twinkling stars around it, random shooting stars), the text typed in on load, and link lists. */
(function () {
  var hero = document.getElementById("hero");
  var cv = hero && hero.querySelector(".term-sky");
  if (!cv || !cv.getContext) return;
  var doc = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var g = cv.getContext("2d");
  var H = 35, W = 200, S = 4, K = 2; // K: monster pixel size in canvas pixels

  /* ---------- sprites ---------- */
  // own design: dome head, two antennae (two frames), tall eyes, wide mouth, scalloped feet
  var BODY = [
    "...XXXXXXX...",
    "..XXXXXXXXX..",
    ".XXXXXXXXXXX.",
    ".XX..XXX..XX.",
    ".XX..XXX..XX.",
    ".XXXXXXXXXXX.",
    ".XXXX...XXXX.",
    ".XXXXXXXXXXX.",
    ".XX.XX.XX.XX."
  ];
  var ANT = [[".X.........X.", "..X.......X.."], ["..X.......X..", "..X.......X.."]];
  var INK = "#d77757";
  var EYES = [[3, 3], [4, 3], [3, 4], [4, 4], [8, 3], [9, 3], [8, 4], [9, 4]]; // [col,row] in BODY
  var STAR = [".x.", "xxx", ".x."];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  // stars close around the monster (offsets from its centre), plus faint specks spread across the sky
  var ring = [[-30, -9, 1], [-22, 9, 0], [-16, -14, 0], [22, -13, 1], [31, 4, 0], [19, 11, 1], [-36, 1, 0], [37, -7, 0]]
    .map(function (r) { return { dx: r[0], dy: r[1], big: !!r[2], ph: rnd(0, 6.3), per: rnd(1.8, 4) }; });
  var specks = [];
  for (var i = 0; i < 8; i++) specks.push({ fx: Math.random(), y: Math.round(rnd(2, H - 3)), ph: rnd(0, 6.3), per: rnd(2.5, 5) });

  function fit() {
    S = window.innerWidth < 760 ? 3 : 4;
    var ps = getComputedStyle(cv.parentNode);
    var cw = cv.parentNode.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    W = Math.max(60, Math.floor(cw / S));
    cv.width = W; cv.height = H;
    cv.style.width = W * S + "px"; cv.style.height = H * S + "px";
    draw(performance.now());
  }

  function rows(list, x, y, col) {
    g.fillStyle = col;
    for (var r = 0; r < list.length; r++) for (var c = 0; c < list[r].length; c++)
      if (list[r][c] !== ".") g.fillRect(x + c * K, y + r * K, K, K);
  }
  function star(rowsS, x, y, col) {
    g.fillStyle = col;
    for (var r = 0; r < rowsS.length; r++) for (var c = 0; c < rowsS[r].length; c++) if (rowsS[r][c] === "x") g.fillRect(x + c, y + r, 1, 1);
  }

  var meteor = null, nextMeteor = performance.now() + rnd(3000, 8000), last = performance.now();
  var blinkUntil = 0, nextBlink = performance.now() + rnd(2500, 5000);

  function draw(now) {
    var dt = Math.min(100, now - last) / 1000; last = now;
    g.clearRect(0, 0, W, H);
    var mw = 13 * K, mh = 11 * K;
    var mx = Math.round((W - mw) / 2), base = H - mh - 2;
    var cx = mx + mw / 2, cy = base + mh / 2;
    // faint specks
    specks.forEach(function (s) {
      g.globalAlpha = reduce ? .35 : .2 + .25 * (.5 + .5 * Math.sin(now / 1000 * 6.283 / s.per + s.ph));
      var x = Math.round(s.fx * (W - 2));
      if (Math.abs(x - cx) < 44) x = (x + 90) % (W - 2);
      g.fillStyle = "#b8b4c6"; g.fillRect(x, s.y, 1, 1);
    });
    // twinkling stars around the monster
    ring.forEach(function (s) {
      g.globalAlpha = reduce ? .85 : .35 + .65 * (.5 + .5 * Math.sin(now / 1000 * 6.283 / s.per + s.ph));
      var x = Math.round(cx + s.dx), y = Math.round(cy + s.dy);
      if (s.big) star(STAR, x - 1, y - 1, "#e6e4ee"); else { g.fillStyle = "#c8c4d6"; g.fillRect(x, y, 1, 1); }
    });
    g.globalAlpha = 1;
    // shooting star: random, at most one at a time, 8-20 s apart
    if (!reduce) {
      if (!meteor && now > nextMeteor) {
        var ang = rnd(.38, .6), sp = rnd(70, 100);
        meteor = { x: rnd(W * .35, W - 4), y: rnd(0, 5), vx: -Math.cos(ang) * sp, vy: Math.sin(ang) * sp, len: Math.round(rnd(6, 12)) };
      }
      if (meteor) {
        meteor.x += meteor.vx * dt; meteor.y += meteor.vy * dt;
        var hyp = Math.hypot(meteor.vx, meteor.vy), ux = -meteor.vx / hyp, uy = -meteor.vy / hyp;
        for (var k = meteor.len; k >= 0; k--) {
          g.globalAlpha = 1 - k / (meteor.len + 1);
          g.fillStyle = k === 0 ? "#ffffff" : "#bcd0ff";
          g.fillRect(Math.round(meteor.x + ux * k), Math.round(meteor.y + uy * k), 1, 1);
        }
        g.globalAlpha = 1;
        if (meteor.x < -meteor.len || meteor.y > H + meteor.len) { meteor = null; nextMeteor = now + rnd(8000, 20000); }
      }
    }
    // monster: steps up and down every 0.5 s, antennae swap every 0.35 s, blinks now and then
    if (petOut) return; // the monster is out on the desktop (pet.js)
    var up = !reduce && Math.floor(now / 500) % 2 === 1;
    var ant = reduce ? 0 : Math.floor(now / 350) % 2;
    var my = base + (up ? -K : 0);
    rows(ANT[ant], mx, my, INK);
    rows(BODY, mx, my + 2 * K, INK);
    if (!reduce && now > nextBlink) { blinkUntil = now + 160; nextBlink = now + rnd(2500, 5500); }
    if (now < blinkUntil) { g.fillStyle = INK; EYES.forEach(function (e) { g.fillRect(mx + e[0] * K, my + (e[1] + 2) * K, K, K); }); }
  }

  /* hooks for the desktop pet (pet.js): where the monster is on screen, and hide it while it is out */
  var petOut = false;
  window.R98Monster = {
    BODY: BODY, ANT: ANT, EYES: EYES, INK: INK,
    rect: function () {
      var b = cv.getBoundingClientRect(), mw = 13 * K, mh = 11 * K;
      return { x: b.left + Math.round((W - mw) / 2) * S, y: b.top + (H - mh - 2) * S, w: mw * S, h: mh * S };
    },
    hide: function (h) { petOut = h; draw(performance.now()); }
  };

  var running = false, visible = true;
  function loop(now) { if (!running) return; draw(now); requestAnimationFrame(loop); }
  function setRun() {
    var go = !reduce && visible && !document.hidden;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    else if (!go) running = false;
  }
  fit();
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(cv.parentNode);   // the Welcome window can be resized on its own
  document.addEventListener("visibilitychange", setRun);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; setRun(); }).observe(cv);
  setRun();

  /* ---------- lists: hover or focus shows the ❯, arrow keys move, bot rows open their demo tab ---------- */
  var links = Array.prototype.slice.call(hero.querySelectorAll(".tlist a, .tcard"));
  function mark(n) { links.forEach(function (a, i) { a.parentNode.classList.toggle("on", i === n); }); }
  mark(0);
  links.forEach(function (a, i) {
    a.addEventListener("mouseenter", function () { mark(i); });
    a.addEventListener("focus", function () { mark(i); });
    if (a.dataset.demo) a.addEventListener("click", function () {
      var tab = document.querySelector(".demo-tabs [aria-controls=\"" + a.dataset.demo + "\"]");
      if (tab) tab.click();
    });
  });
  hero.querySelector(".tbox-r").addEventListener("mouseleave", function () { if (links.indexOf(document.activeElement) < 0) mark(0); });
  hero.addEventListener("keydown", function (e) {
    var i = links.indexOf(document.activeElement);
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && i > -1) {
      e.preventDefault();
      links[(i + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length].focus();
    }
  });

  /* ---------- typing: the real text is in the page from the start; untyped letters are only transparent ---------- */
  var lines = Array.prototype.slice.call(hero.querySelectorAll("[data-type]"));
  if (reduce) return;

  var parts = [], total = 0;
  lines.forEach(function (el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (node) {
      var rest = document.createElement("span");
      rest.className = "tt-rest";
      rest.textContent = node.data;
      node.parentNode.insertBefore(rest, node.nextSibling);
      total += node.data.length;
      parts.push({ node: node, rest: rest, el: el });
      node.data = "";
    });
  });
  hero.classList.add("typing");
  var cur = document.createElement("span");
  cur.className = "tt-cur"; cur.setAttribute("aria-hidden", "true");
  var nameEl = lines[0], nameLen = nameEl.textContent.length;
  var p = 0, step = Math.max(10, Math.min(30, 1400 / Math.max(1, total - nameLen))), nameStep = Math.max(70, Math.min(140, 1300 / Math.max(1, nameLen))), timer, done = false;

  function finish() {
    if (done) return; done = true;
    clearTimeout(timer);
    parts.forEach(function (q) { q.node.data += q.rest.textContent; q.rest.remove(); });
    cur.remove();
    hero.classList.remove("typing");
    document.removeEventListener("keydown", skipKey, true);
    hero.removeEventListener("click", skipClick, true);
  }
  function skipKey(e) { if (e.key !== "Tab" && e.key !== "Shift") finish(); }
  function skipClick(e) { if (!done) { finish(); if (!e.target.closest("a")) e.preventDefault(); } }

  function tick() {
    var q = parts[p];
    if (!q) { cur.remove(); setTimeout(finish, 200); return; }
    var txt = q.rest.textContent;
    if (!txt.length) {
      q.rest.remove(); p++;
      var nx = parts[p];
      timer = setTimeout(tick, nx && nx.el !== q.el ? (q.el === nameEl ? 450 : 200) : 0);
      return;
    }
    q.node.data += txt.charAt(0);
    q.rest.textContent = txt.slice(1);
    q.node.parentNode.insertBefore(cur, q.rest);
    timer = setTimeout(tick, q.el === nameEl ? nameStep : step);
  }
  function start() {
    document.addEventListener("keydown", skipKey, true);
    hero.addEventListener("click", skipClick, true);
    timer = setTimeout(tick, 350);
  }
  // wait for the boot screen to finish
  if (doc.classList.contains("booting") && window.MutationObserver) {
    var mo = new MutationObserver(function () { if (!doc.classList.contains("booting")) { mo.disconnect(); start(); } });
    mo.observe(doc, { attributes: true, attributeFilter: ["class"] });
  } else start();
})();
