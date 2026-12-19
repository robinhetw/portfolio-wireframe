/* Desktop pet: when the Welcome window scrolls away, its monster jumps out of the night sky and wanders
   along the top of the taskbar; back at the top of the page it jumps home. Right click (or long press)
   opens its menu: a cookie, a bug to catch, a joke, a pat, or home. Its eyes follow the pointer.
   Every screen size (about 3/4 size on phones), off with reduced motion, can be switched off in Display settings.
   Decoration only: hidden from screen readers. */
(function () {
  var M = window.R98Monster, bar = document.querySelector(".taskbar");
  if (!M || !bar || !window.requestAnimationFrame) return;
  var ZH = /^zh/.test(document.documentElement.lang);
  function t(en, zh) { return ZH ? zh : en; }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "robin98-pet";
  // 52 x 44 css px; phones (narrow, or short like a phone on its side) get a smaller one: 39 x 33
  var PHONE = window.matchMedia && matchMedia("(max-width: 760px), (max-height: 499px)").matches;
  var P = PHONE ? 3 : 4, CW = 13, CH = 11, PW = CW * P, PH = CH * P;
  var DARK = "#23212c";

  var JOKES = [
    t("I fixed a bug today. It said thanks and invited its friends.", "我今天修好一個 bug，它很感動，邀請了它的朋友來玩。"),
    t("The client wanted it \"simple, but with everything.\" I'm still drawing the button.", "客戶說：「簡單就好，但功能都要有。」那顆按鈕我還在畫。"),
    t("I asked the AI for a joke. It sent three options and a summary.", "我請 AI 講笑話，它給了三個版本，還附上重點摘要。"),
    t("\"Quick sync, 5 minutes.\" I've been out here for a week.", "「開個五分鐘的短會。」我從上週就出來散步到現在。"),
    t("Spec v1, v2, v2-final, v2-final-REAL. I'm on a diet of version numbers.", "規格書 v1、v2、v2-最終、v2-最終真的。我每天都在吃版本號。"),
    t("I'm not lost. I'm doing user research on this taskbar.", "我沒有迷路，我在做工作列的使用者研究。"),
    t("Support ticket: \"It doesn't work.\" Me: \"Which 'it'?\" Them: \"Yes.\"", "客服單：「它壞了。」我：「哪一個它？」對方：「對。」"),
    t("I automated my snack break. Now I need a bot to eat the snacks.", "我把點心時間自動化了，現在還缺一個幫我吃點心的機器人。"),
    t("Works on my machine. My machine is a night sky, though.", "在我的電腦上是好的。不過我的電腦是一片夜空。"),
    t("Deadline is tomorrow? Great, that's my favorite day of the week.", "明天截止？太好了，明天是我一週裡最喜歡的一天。")
  ];
  var jokeBag = [];
  function nextJoke() {
    if (!jokeBag.length) { jokeBag = JOKES.slice(); for (var i = jokeBag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x0 = jokeBag[i]; jokeBag[i] = jokeBag[j]; jokeBag[j] = x0; } }
    return jokeBag.pop();
  }

  /* ---------- sprite ---------- */
  function make(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; e.setAttribute("aria-hidden", "true"); (parent || document.body).appendChild(e); return e; }
  var el = make("div", "pet");
  el.style.width = PW + "px"; el.style.height = PH + "px";
  var cv = make("canvas", "", el); cv.width = CW; cv.height = CH;
  var g = cv.getContext("2d");
  // a solid body (eyes and mouth are painted dark on top, so they show on any background)
  var SOLID = M.BODY.map(function (row, r) {
    return row.split("").map(function (ch, c) {
      if (ch === "X") return "X";
      if ((r === 3 || r === 4) && (c === 3 || c === 4 || c === 8 || c === 9)) return "X";
      if (r === 6 && c >= 5 && c <= 7) return "X";
      return ".";
    }).join("");
  });
  // extra antenna poses: waving (left one swings), straight up
  var WAVE = [["X..........X.", ".X.......X..."], ["..X........X.", "..X.......X.."]];
  var UP = ["..X.......X..", "..X.......X.."];
  var DROOP = [".............", "X...........X"]; // antennae hanging down: scared
  function paint(o) { // o: {ant, antRows, noAnt, look (-1,0,1), up, sit, sleep, blink, mouth, cover, xx}
    g.clearRect(0, 0, CW, CH);
    g.fillStyle = o.ink || M.INK;
    var top = o.sit ? 1 : 0;
    var body = o.sit ? SOLID.slice(0, 8) : SOLID;
    if (!o.noAnt) (o.antRows || M.ANT[o.ant || 0]).forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === "X") g.fillRect(c, r + top, 1, 1); });
    body.forEach(function (row, r) {
      if (o.kick && r === body.length - 1) row = o.kick === 1 ? "XX.XX..XX.XX." : ".XX..XX.XX..X"; // legs kicking in the air
      for (var c = 0; c < row.length; c++) if (row[c] === "X") g.fillRect(c, r + 2 + top, 1, 1);
    });
    g.fillStyle = DARK;
    var dx = o.look || 0, ey = 5 + top - (o.up ? 1 : 0);
    if (o.happy) { [[2, 1], [3, 0], [4, 1]].forEach(function (p) { g.fillRect(p[0], ey + p[1], 1, 1); g.fillRect(p[0] + 6, ey + p[1], 1, 1); }); }
    else if (o.dizzy) { [[2, -1], [3, -1], [4, -1], [2, 0], [4, 0], [2, 1], [3, 1], [4, 1]].forEach(function (p) { g.fillRect(p[0], ey + p[1], 1, 1); g.fillRect(p[0] + 6, ey + p[1], 1, 1); }); }
    else if (o.angry) { g.fillRect(3, ey, 1, 1); g.fillRect(3, ey + 1, 2, 1); g.fillRect(9, ey, 1, 1); g.fillRect(8, ey + 1, 2, 1); }
    else if (o.xx) [[2, -1], [4, -1], [3, 0], [2, 1], [4, 1]].forEach(function (p) { g.fillRect(p[0], 5 + top + p[1], 1, 1); g.fillRect(p[0] + 5, 5 + top + p[1], 1, 1); });
    else if (o.cover) { g.fillRect(2, ey + 1, 3, 1); g.fillRect(8, ey + 1, 3, 1); } // eyes squeezed shut, antennae folded away
    else if (o.sleep || o.blink) { g.fillRect(3 + dx, ey + 1, 2, 1); g.fillRect(8 + dx, ey + 1, 2, 1); }
    else { g.fillRect(3 + dx, ey, 2, 2); g.fillRect(8 + dx, ey, 2, 2); }
    g.fillRect(5, 8 + top, 3, o.mouth ? 2 : 1);
  }

  // a still picture of one diary entry, for the diary window (extras.js)
  var DPOSE = {
    walk: { ant: 1, look: 1 }, look: { look: -1 }, sit: { sit: true }, sleep: { sit: true, sleep: true },
    stretch: { antRows: UP, blink: true, mouth: true }, wave: { antRows: WAVE[0], look: 1 }, dance: { happy: true, mouth: true, look: 1, ant: 1 },
    gaze: { up: true }, star: { up: true, look: -1, antRows: UP },
    cookie: { mouth: true, look: 1 }, bug: { mouth: true, look: -1, ant: 1 }, joke: { happy: true, mouth: true, antRows: UP }, pat: { blink: true, ant: 1 },
    game: { mouth: true, look: 1, antRows: UP },
    thrown: { antRows: UP, happy: true, mouth: true, kick: 1 }, dizzy: { dizzy: true }, stomp: { angry: true, ink: "#e0503a", antRows: UP },
    angry: { angry: true, ink: "#e0503a", ant: 1 }, struggle: { antRows: DROOP, xx: true, mouth: true, kick: 2 }, soot: { angry: true, ink: "#7d4a3a", antRows: DROOP },
    watch: { sit: true, up: true }, cover: { noAnt: true, cover: true }, down: { xx: true }, scared: { antRows: DROOP, up: true },
    flee: { antRows: DROOP, mouth: true, look: 1 }, nod: { happy: true, antRows: UP }, party: { happy: true, mouth: true, look: -1, ant: 1 }
  };
  window.robin98PetSnap = function (id) {
    if (!DPOSE[id]) return "";
    var c = document.createElement("canvas"), keep = g;
    c.width = CW; c.height = CH; g = c.getContext("2d"); paint(DPOSE[id]); g = keep;
    return c.toDataURL();
  };

  /* ---------- diary: what it has done and how often, kept in this browser only (extras.js shows it) ---------- */
  var DKEY = "robin98-diary", diary = { c: {}, best: 0, games: 0, high: 0, walls: 0, bins: 0, ms: 0, first: "", told: 0 }, dTimer = 0, dSaved = 0;
  try { var dj = JSON.parse(localStorage.getItem(DKEY)); if (dj && dj.c) for (var dk in dj) diary[dk] = dj[dk]; } catch (e) {}
  function dWrite() { try { localStorage.setItem(DKEY, JSON.stringify(diary)); } catch (e) {} }
  function dsave() { clearTimeout(dTimer); dTimer = setTimeout(function () { dWrite(); window.dispatchEvent(new CustomEvent("robin98-diary")); }, 400); }
  window.addEventListener("pagehide", dWrite);
  var POSE_LOG = { dance: "dance", wave: "wave", stomp: "stomp", dizzy: "dizzy", angry: "angry", watch: "watch", cover: "cover", down: "down",
                   scared: "scared", flee: "flee", nod: "nod", party: "party", soot: "soot", nap: "sleep" };
  function seen(id) {
    if (!diary.first) { var d = new Date(); diary.first = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
    var fresh = !diary.c[id];
    diary.c[id] = (diary.c[id] || 0) + 1; dsave();
    if (!fresh || id === "walk" || id === "look" || id === "sit" || state === "home") return;
    puff("pet-new", PW / 2 - 14, -28, 1500, t("NEW", "新"));
    // the first new page: say where the diary is (once ever)
    if (!diary.told) tellDiary = true;
  }

  /* ---------- state ---------- */
  var state = "home";          // home | out (jumping down) | roam | back (jumping home)
  var x = 0, y = 0, scale = 1, dir = 1;
  var anim = null;             // current arc
  var act = null, actEnd = 0;  // roaming action: walk | look | sit
  var task = null;             // something to do first: {type: cookie | bug | chomp | pat, ...}
  var targetX = 0, lastMove = performance.now(), hopUntil = 0, nextBlink = 0, blinkUntil = 0, nextZ = 0;
  var holdOut = false, stayHome = false, nextStar = performance.now() + 25000, lookAtX = 0, lookUntil = 0;        // sent home from its menu: stays until the page is back at the top
  var mouseX = -1, mouseY = -1, wasAsleep = false, tellDiary = false;
  var raf = 0, last = 0;

  function enabled() {
    var off = false;
    try { off = localStorage.getItem(KEY) === "off"; } catch (e) {}
    return !reduce && !off;
  }
  function ground() { return bar.getBoundingClientRect().top - PH; }
  var fat = 1, fatBase = 1, popEnd = 0, shrinkT0 = 0, shrinkFrom = 1, shrinkDone = null; // Bug Hunt: it grows as it eats
  function clampX(v) { return Math.max(8, Math.min(window.innerWidth - PW * fat - 8, v)); }
  var stretchY = 1; // taller while stretching; the feet stay on the ground
  function place(lift) {
    el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y - (lift || 0) - PH * (stretchY - 1)) + "px) scale(" + scale + "," + scale * stretchY + ")";
    if (say.classList.contains("on")) {
      say.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - say.offsetWidth - 8, x + PW * scale / 2 - say.offsetWidth / 2))) + "px";
      say.style.top = Math.round(y - (lift || 0) - say.offsetHeight - 10) + "px";
    }
  }
  function show(on) { el.classList.toggle("on", on); M.hide(on); if (!on) { quiet(); clearTask(); closeMenu(); fat = fatBase = 1; shrinkT0 = 0; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- speech balloon (yellow tooltip) ---------- */
  var say = make("div", "pet-say"), sayTimer = 0;
  function speak(text, ms) {
    say.textContent = text;
    say.classList.add("on");
    place();
    clearTimeout(sayTimer);
    sayTimer = setTimeout(quiet, ms || 5000);
  }
  function quiet() { say.classList.remove("on"); clearTimeout(sayTimer); }
  var lastSay = -1e9, pending = null, said = {};
  function talk(text, ms) { speak(text, ms || 4000); lastSay = performance.now(); }
  function once(key, text, ms) { if (said[key] || state !== "roam") return; said[key] = 1; talk(text, ms); }
  say.addEventListener("click", quiet);

  /* ---------- little effects ---------- */
  function puff(cls, dx, dy, ms, text) {
    var h = make("span", cls);
    if (text) h.textContent = text;
    h.style.left = Math.round(x + dx) + "px";
    h.style.top = Math.round(y + dy) + "px";
    setTimeout(function () { h.remove(); }, ms);
  }
  function heart(n) { for (var i = 0; i < (n || 1); i++) (function (i) { setTimeout(function () { puff("pet-heart", PW / 2 - 6 + (i - (n - 1) / 2) * 14, -14, 900); }, i * 120); })(i); }

  /* ---------- jumps ---------- */
  function arc(to, dur, lift, done) {
    anim = { fx: x, fy: y, fs: scale, to: to, t0: performance.now(), dur: dur, lift: lift, done: done };
    start();
  }
  function found(k) { window.dispatchEvent(new CustomEvent("robin98-found", { detail: k })); }   // cheat-code progress (extras.js)
  function jumpOut() {
    var r = M.rect();
    state = "out";
    scale = r.w / PW; x = r.x; y = Math.max(r.y, -r.h); // a fast scroll: drop in from the top edge
    paint({ ant: 0 }); place(); show(true);
    arc(function () { return { x: clampX(r.x + r.w / 2 - PW / 2), y: ground(), s: 1 }; }, 750, 90, function () {
      state = "roam"; hopUntil = performance.now() + 360; if (!cheatAt) cheatAt = performance.now() + 90000; choose(); lastSay = performance.now() - 8000; section = ""; readSection(); check();
      var said = false; try { said = sessionStorage.getItem("robin98-pet-hi") === "1"; sessionStorage.setItem("robin98-pet-hi", "1"); } catch (e) {}
      if (!said) setTimeout(function () { if (state === "roam") talk(t("Hi! I'm out for a walk.", "嗨！我出來散散步。"), 3500); }, 400);
    });
  }
  function jumpBack(fast) {
    state = "back"; act = null; clearTask(); quiet(); closeMenu();
    arc(function () { var r = M.rect(); return { x: r.x, y: r.y, s: r.w / PW }; }, fast ? 450 : 650, 70, function () {
      state = "home"; show(false); stop(); check();
    });
  }
  function snapHome() { anim = null; act = null; state = "home"; show(false); stop(); }

  /* ---------- roaming ---------- */
  // little things it does by itself now and then: stretch and yawn, wave, dance, look at the stars
  var FLOURISH = { stretch: 1600, wave: 2000, dance: 3000, gaze: 2500 }, nextFlourish = performance.now() + rnd(15000, 25000), lastFlourish = "", actStart = 0, sparked = false;
  function choose() {
    var now = performance.now(), p = Math.random();
    actStart = now; sparked = false;
    if (now > nextFlourish && p < .4) {
      var list = Object.keys(FLOURISH).filter(function (k) { return k !== lastFlourish; });
      if (mouseX >= 0 && Math.abs(mouseX - (x + PW / 2)) < 300 && list.indexOf("wave") >= 0 && Math.random() < .5) act = "wave"; // more likely when the pointer is close
      else act = list[Math.floor(Math.random() * list.length)];
      lastFlourish = act; actEnd = now + FLOURISH[act]; nextFlourish = now + rnd(30000, 45000);
      return;
    }
    p = Math.random();
    if (p < .5) { act = "walk"; targetX = clampX(rnd(8, window.innerWidth)); dir = targetX > x ? 1 : -1; actEnd = now + 20000; }
    else if (p < .75) { act = "look"; actEnd = now + rnd(1500, 3000); }
    else { act = "sit"; actEnd = now + rnd(3000, 6000); }
  }

  /* ---------- tasks from the menu ---------- */
  function clearTask() { if (task && task.el) task.el.remove(); if (task && task.cleanup) task.cleanup(); task = null; }
  function feedCookie() {
    clearTask();
    var c = make("span", "pet-cookie");
    var cx = clampX(x + (x > window.innerWidth / 2 ? -1 : 1) * rnd(90, 180));
    task = { type: "cookie", el: c, x: cx, y: ground() - 200, vy: 0 };
  }
  function catchBug() {
    clearTask();
    var b = make("span", "pet-bug");
    var side = x > window.innerWidth / 2 ? -1 : 1, bx = Math.max(4, Math.min(window.innerWidth - 25, x + PW / 2 + side * rnd(220, 340)));
    task = { type: "bug", el: b, x: bx, dir: side, turn: performance.now() + rnd(1000, 2000) };
  }
  function pat() { clearTask(); task = { type: "pat", end: performance.now() + 1600 }; heart(3); }
  function pose(kind, ms, then) { if (task && task.el) task.el.remove(); task = { type: "pose", kind: kind, end: ms ? performance.now() + ms : Infinity, then: then }; if (POSE_LOG[kind]) seen(POSE_LOG[kind]); }
  function endPose(kind) { if (task && task.type === "pose" && task.kind === kind) { task = null; actEnd = 0; } }
  function chomp(then) { task = { type: "chomp", end: performance.now() + 900, then: then }; }
  function goHome() { stayHome = true; jumpBack(false); }

  /* ---------- right-click menu ---------- */
  var menu = make("div", "pet-menu");
  menu.removeAttribute("aria-hidden");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", t("Monster", "小怪獸"));
  [
    ["cookie", t("Feed a cookie", "餵牠吃餅乾")],
    ["bug", t("Catch a bug", "抓蟲給牠吃")],
    ["joke", t("Tell a joke", "說個笑話")],
    ["pat", t("Pat its head", "摸摸頭")],
    ["diary", t("Monster diary", "小怪獸日記")],
    ["sep"],
    ["home", t("Go home", "回家")]
  ].forEach(function (d) {
    if (d[0] === "sep") { make("div", "pet-menu-sep", menu); return; }
    var b = document.createElement("button");
    b.type = "button"; b.className = "pet-menu-item"; b.setAttribute("role", "menuitem"); b.tabIndex = -1;
    b.setAttribute("data-do", d[0]); b.textContent = d[1];
    menu.appendChild(b);
  });
  menu.hidden = true;
  function items() { return Array.prototype.slice.call(menu.querySelectorAll("button")); }
  // until its menu has been opened once, it reminds people now and then that it can do more
  var hintedOnClick = false, menuUsed = false, hints = 0, nextHint = performance.now() + 20000, touchy = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function hint() {
    hints++; nextHint = performance.now() + 60000;
    talk(touchy ? t("Long-press me for a snack or a joke!", "長按我，可以餵我吃東西或聽笑話喔！")
                : t("Right-click me for a snack or a joke!", "對我按右鍵，可以餵我吃東西或聽笑話喔！"), 5000);
  }
  function openMenu(px, py) {
    if (state !== "roam" || (task && task.type === "game")) return;
    menuUsed = true; found("pet-menu");
    quiet();
    menu.hidden = false;
    var w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.round(Math.max(4, Math.min(window.innerWidth - w - 4, px))) + "px";
    menu.style.top = Math.round(Math.max(4, Math.min(ground() - 4, py) - h)) + "px";
    items()[0].focus();
  }
  function closeMenu() { if (!menu.hidden) { menu.hidden = true; if (menu.contains(document.activeElement)) document.activeElement.blur(); } }
  menu.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]");
    if (!b) return;
    var what = b.getAttribute("data-do");
    closeMenu();
    lastMove = performance.now();
    if (what !== "bug") bugStreak = 0;
    if (what === "diary") { window.dispatchEvent(new CustomEvent("robin98-open-diary")); return; }
    if (what !== "home") seen(what);
    if (what === "cookie") feedCookie();
    else if (what === "bug") catchBug();
    else if (what === "joke") speak(nextJoke(), 6000);
    else if (what === "pat") pat();
    else if (what === "home") goHome();
  });
  menu.addEventListener("keydown", function (e) {
    var all = items(), i = all.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); closeMenu(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); all[(i + 1) % all.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); all[(i - 1 + all.length) % all.length].focus(); }
  });
  document.addEventListener("pointerdown", function (e) { if (!menu.hidden && !menu.contains(e.target) && !el.contains(e.target)) closeMenu(); });

  el.addEventListener("contextmenu", function (e) { e.preventDefault(); openMenu(e.clientX, e.clientY); });
  // touch screens: a long press opens the menu too
  var press = 0, pressed = false;
  el.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch") return;
    pressed = false;
    var px = e.clientX, py = e.clientY;
    press = setTimeout(function () { pressed = true; openMenu(px, py); }, 500);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { el.addEventListener(ev, function () { clearTimeout(press); }); });
  el.addEventListener("click", function (e) {
    if (pressed) { pressed = false; return; }
    if (justDragged) { justDragged = false; return; }
    if (state !== "roam") return;
    if (e.detail >= 3) { annoyed(); return; }
    lastMove = performance.now();
    hopUntil = performance.now() + 360;
    heart(1);
    // only clicked so far: point at the menu right away (once), unless it is already talking
    if (!menuUsed && !hintedOnClick && !say.classList.contains("on") && performance.now() - lastSay > 12000) { hintedOnClick = true; setTimeout(function () { if (state === "roam") hint(); }, 500); }
  });

  /* ---------- playing with it: drag, throw, too many clicks ---------- */
  var justDragged = false, drag = null, vx = 0, vy = 0;
  /* the Recycle Bin (the desktop icon, or the one in the phone Start screen): held over it, the monster struggles; let go,
     and in it goes (extras.js takes over) */
  var lastNo = 0;
  function binRect(any) {
    var list = document.querySelectorAll('.desktop-icons .desk-icon[data-open="bin"], .start-menu [data-open="bin"]');
    for (var i = 0; i < list.length; i++) {
      var b = list[i], r = b.querySelector(".di").getBoundingClientRect();
      if (r.width && (any || !b.classList.contains("bin-off"))) return r;
    }
    return null;
  }
  function overBin() {
    var r = binRect(); if (!r) return null;
    var cx = x + PW / 2, cy = y + PH / 2;
    return cx > r.left - 14 && cx < r.right + 14 && cy > r.top - 14 && cy < r.bottom + 14 ? r : null;
  }
  function intoBin(r) {
    state = "into"; holdOut = true; quiet(); found("pet-bin"); diary.bins++; dsave();
    arc(function () { return { x: r.left + r.width / 2 - PW * .15, y: r.top + r.height * .3, s: .3 }; }, 420, 30, function () {
      state = "binned"; el.classList.add("binned");
      window.dispatchEvent(new CustomEvent("robin98-pet-binned"));
    });
  }
  // out again: restored (cross), or blown out of the exploding bin
  function unbin(boom) {
    if (state !== "binned") return;
    var r = binRect(true) || { left: 20, top: ground() - 40, width: 48, height: 48, right: 68 };
    el.classList.remove("binned");
    x = r.left + r.width / 2 - PW * .15; y = r.top + r.height * .3; scale = .3; state = "out";
    arc(function () { return { x: clampX(r.right + (boom ? 240 : 80)), y: ground(), s: 1 }; }, boom ? 950 : 600, boom ? 170 : 60, function () {
      state = "roam"; holdOut = false; act = null; actEnd = 0;
      if (boom) { pose("soot", 2800); talk(t("I told you!", "我說過了！"), 3500); }
      else { puff("pet-vein", PW - 18, -8, 1300); pose("stomp", 1400); talk(t("I don\u2019t like this.", "我不喜歡這樣。"), 3500); }
    });
  }
  el.addEventListener("pointerdown", function (e) {
    if (state !== "roam" || (task && task.type === "game") || fatBase > 1 || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - x, oy: e.clientY - y, moved: false, pts: [] };
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) < 6) return;
      drag.moved = true; clearTimeout(press); closeMenu(); quiet();
      if (task && task.type !== "cookie" && task.type !== "bug") task = null;
      state = "drag"; stretchY = 1; el.classList.add("held");
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    }
    x = e.clientX - drag.ox; y = e.clientY - drag.oy;
    drag.pts.push([performance.now(), e.clientX, e.clientY]);
    if (drag.pts.length > 6) drag.pts.shift();
    lastMove = performance.now();
  });
  function release(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null;
    if (!d.moved) return;
    found("pet-throw");
    justDragged = true; setTimeout(function () { justDragged = false; }, 0);
    el.classList.remove("held", "struggle");
    var br = overBin();
    if (br) { intoBin(br); return; }
    // throw speed from the last few pointer positions
    var a = d.pts[0], b = d.pts[d.pts.length - 1], dt = a && b ? (b[0] - a[0]) / 1000 : 0;
    vx = dt > 0 ? (b[1] - a[1]) / dt : 0; vy = dt > 0 ? (b[2] - a[2]) / dt : 0;
    var sp = Math.hypot(vx, vy); if (sp > 2200) { vx *= 2200 / sp; vy *= 2200 / sp; sp = 2200; }
    seen("thrown"); throwY = peakY = y;
    state = "fall"; bounces = 0; wallHits = 0; nextNote = 0;
    // how it feels about it: mostly happy; cross when thrown hard or again and again
    var now = performance.now();
    throwLog = throwLog.filter(function (t0) { return now - t0 < 60000; }); throwLog.push(now);
    var pHappy = throwLog.length >= 3 ? .2 : Math.hypot(vx, vy) > 1200 ? .4 : .85;
    mood = Math.random() < pHappy ? "happy" : "angry";
  }
  var throwY = 0, peakY = 0;
  var mood = "happy", wallHits = 0, throwLog = [], nextNote = 0;
  function landed() {
    if (wallHits > diary.walls) { diary.walls = wallHits; dsave(); }
    var rise = Math.round(throwY - peakY); if (rise > (diary.high || 0)) { diary.high = rise; dsave(); }   // how far up it went after letting go
    if (wallHits >= 2 || (wallHits >= 1 && bounces >= 3)) {
      pose("dizzy", 1600);
      var d = make("span", "pet-dizzy"); d.style.left = Math.round(x + PW / 2 - 16) + "px"; d.style.top = Math.round(y - 12) + "px";
      setTimeout(function () { d.remove(); }, 1600);
      if (!said["dizzy"]) { said["dizzy"] = 1; talk(t("Everything is spinning...", "頭好暈……"), 2500); }
    } else if (mood === "happy") {
      pose("dance", 1100);
      puff("pet-note", PW / 2 - 14, -16, 1200); setTimeout(function () { puff("pet-note", PW / 2 + 6, -20, 1200); }, 250);
      if (!said["wheee"]) { said["wheee"] = 1; talk(t("Wheee! Again!", "呼～好好玩！"), 2500); }
    } else {
      puff("pet-vein", PW - 18, -8, 1300);
      pose("stomp", 1200, function () {
        act = "walk"; targetX = clampX(x + (mouseX > x + PW / 2 ? -1 : 1) * rnd(160, 240)); dir = targetX > x ? 1 : -1; actEnd = performance.now() + 20000;
      });
      if (!said["putdown"]) { said["putdown"] = 1; talk(t("Hey! Put me down gently!", "不要再丟了啦！"), 2500); }
    }
  }
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  var bounces = 0;
  function annoyed() {
    pose("angry", 1400, function () {
      act = "walk"; targetX = clampX(x + (mouseX > x + PW / 2 ? -1 : 1) * rnd(180, 260)); dir = targetX > x ? 1 : -1; actEnd = performance.now() + 20000;
    });
    puff("pet-bang", PW / 2 - 4, -20, 900, "!");
    if (!said["angry"]) { said["angry"] = 1; talk(t("Hey! One click is enough.", "喂！點一下就夠了啦。"), 3000); }
  }

  /* ---------- reacting to the page ---------- */
  function shootingStar() {
    if (task) return;
    var s = make("span", "pet-star"), fromLeft = Math.random() < .5;
    task = { type: "star", el: s, sx: clampX(x + (fromLeft ? -1 : 1) * rnd(180, 320)), sy: ground() - rnd(260, 360), t0: performance.now(), dur: 1300 };
    s.classList.toggle("flip", !fromLeft);
  }
  // one line and one move per section, the first time the page reaches it
  var SECTIONS = {
    work: ["point", 1500, t("6 case studies up there. I helped carry the folders.", "上面有 6 個案例，資料夾是我幫忙搬的。")],
    process: ["hop", 1200, t("Press the buttons in the chat. The bots don\u2019t bite.", "按對話框裡的按鈕試試，機器人不會咬人。")],
    about: ["readUp", 3000, t("This part is about Robin.", "這段在介紹晨瑋。")],
    refs: ["watch", 0, t("Popcorn time.", "我去拿爆米花。")],
    contact: ["wave", 2200, t("Say hi on LinkedIn!", "可以在 LinkedIn 打聲招呼喔！")]
  };
  var section = "";
  function onSection(id) {
    if (id === section) return;
    section = id;
    var d = SECTIONS[id];
    if (!d || id === "refs" || state !== "roam" || said["sec-" + id]) return; // References: see the player below
    pending = function () {
      if (section !== id || state !== "roam" || said["sec-" + id]) return;
      if (id !== "refs") pose(d[0], d[1]);
      once("sec-" + id, d[2]);
    };
  }
  var taskItems = document.querySelector(".task-items");
  function readSection() {
    var c = document.querySelector(".task-btn[aria-current]");
    onSection(c ? c.getAttribute("href").slice(1) : "");
  }
  if (taskItems && window.MutationObserver) new MutationObserver(readSection).observe(taskItems, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  // looking at the taskbar button under the pointer
  Array.prototype.forEach.call(document.querySelectorAll(".task-btn, .start-btn"), function (b) {
    b.addEventListener("mouseenter", function () { var r = b.getBoundingClientRect(); lookAtX = r.left + r.width / 2; lookUntil = performance.now() + 1500; });
  });
  document.addEventListener("click", function (e) {
    if (state !== "roam") return;
    // an AI demo button: cheer
    var cb = e.target.closest(".chat button");
    if (cb && !cb.classList.contains("chat-more")) {
      hopUntil = performance.now() + 360; lastMove = performance.now();
      puff("pet-ok", PW / 2 - 6, -18, 900, "\u2713");
      if (!said["demo"]) { said["demo"] = 1; talk(t("Nice! Try the other tabs too.", "不錯！其他分頁也可以試試。")); }
      return;
    }
    // résumé download: wave thanks
    var a = e.target.closest("a[href$=\".pdf\"]");
    if (a) { pose("wave", 2200); talk(t("Thanks!", "謝謝！"), 2500); }
  }, true);
  // drawing on the About page: hearts, and a compliment the first time
  document.addEventListener("pointerdown", function (e) {
    if (state !== "roam" || !e.target.closest(".pt-drawing .pt-layer")) return;
    if (performance.now() - (lastDraw || 0) > 4000) heart(1);
    lastDraw = performance.now();
    if (!said["draw"]) { said["draw"] = 1; talk(t("Nice drawing!", "畫得真好！")); }
  });
  var lastDraw = 0;
  // the NSFW folder running away: cover the eyes; the crash screen: fall over
  var icons = document.querySelector(".desktop-icons");
  if (window.MutationObserver) {
    if (icons) new MutationObserver(function () {
      if (state !== "roam") return;
      if (icons.classList.contains("egg-away")) {
        if (!(task && task.kind === "cover")) { pose("cover", 0); if (!said["nsfw"]) { said["nsfw"] = 1; talk(t("I didn\u2019t see anything.", "我什麼都沒看到。"), 3000); } }
      } else endPose("cover");
    }).observe(icons, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(function () {
      var down = !!document.querySelector("body > .bsod");
      el.classList.toggle("lying", down && state === "roam");
      if (state !== "roam") return;
      if (down) { quiet(); pose("down", 0); }
      else if (task && task.kind === "down") { task = null; actEnd = 0; hopUntil = performance.now() + 360; setTimeout(function () { holdOut = false; check(); }, 1500); }
    }).observe(document.body, { childList: true });
  }

  /* ---------- the NSFW folder: scared at each warning, relieved or screaming at the end ---------- */
  var relief = 0;
  function eyesToward(cx) { return cx > x + PW / 2 + 12 ? 1 : cx < x + PW / 2 - 12 ? -1 : 0; }
  window.addEventListener("robin98-egg", function (e) {
    var stage = e.detail;
    if (!enabled()) return;                      // no pet: effects.js shows its own toast
    clearTimeout(relief);
    if (stage === "ask0") {
      holdOut = true;
      if (state === "home") { stayHome = false; jumpOut(); }
      else if (state === "roam") { quiet(); pose("lookUp", 0); task.look = eyesToward(window.innerWidth / 2); }
      return;
    }
    if (state === "home" || state === "back") return;
    var later = state === "roam" ? 0 : 800;       // still landing: react once it is down
    setTimeout(function () {
      if (state !== "roam") return;
      if (stage === "ask1") { pose("scared", 0); task.look = eyesToward(window.innerWidth / 2); }
      else if (stage === "ask2") pose("terrified", 0);
      else if (stage === "go") {
        var dir = x + PW / 2 < window.innerWidth / 2 ? -1 : 1;
        pose("flee", 1500); task.dir = dir;
        talk(t("Noooo~", "不～要～啊～"), 2500);
      } else if (stage === "giveup") {
        pose("nod", 1400);
        talk(t("Wise choice.", "明智的選擇。"), 2500);
        relief = setTimeout(function () { holdOut = false; check(); }, 3500);
      }
    }, later);
    if (stage === "giveup") e.preventDefault();  // the pet says it instead of the toast
  });

  /* ---------- Bug Hunt: unlocked by catching 3 bugs in a row; 30 seconds, the monster follows the pointer ---------- */
  var bugStreak = 0;
  // a Win98 message box; ok() runs only when the first button is pressed
  function msgBox(title, icon, text, labels, ok, done) {
    var d = document.createElement("dialog");
    d.className = "window egg-ask bug-alert";
    d.setAttribute("role", "alertdialog"); d.setAttribute("aria-labelledby", "bug-alert-t"); d.setAttribute("aria-describedby", "bug-alert-p");
    d.innerHTML = '<div class="title-bar"><p class="title-bar-text" id="bug-alert-t">' + title + '</p><div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-a="no" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
      '<div class="msgbox-body"><span class="msgbox-icon ' + icon + '" aria-hidden="true">' + (icon === "info" ? "i" : "!") + '</span><p id="bug-alert-p">' + text + "</p></div>" +
      '<div class="egg-buttons">' + labels.map(function (l, i) { return '<button type="button" class="btn' + (i ? "" : " primary") + '" data-a="' + (i ? "no" : "ok") + '">' + l + "</button>"; }).join("") + "</div>";
    document.body.appendChild(d);
    function end(yes) { d.close(); d.remove(); if (yes && ok) ok(); else if (done) done(); }
    d.addEventListener("click", function (e) { var b = e.target.closest("[data-a]"); if (b) end(b.getAttribute("data-a") === "ok"); });
    d.addEventListener("cancel", function (e) { e.preventDefault(); end(false); });
    d.showModal(); d.querySelector(".btn.primary").focus();
  }
  function gameIntro() {
    if (state !== "roam" || !enabled()) { holdOut = false; return; }
    pose("lookUp", 0); // busy: no section lines while the box is open
    msgBox(t("Bug Hunt", "抓蟲大作戰"), "info",
      t("You have 30 seconds. Move the pointer (or press ← →) and I will follow and eat the bugs. Press Esc to stop early.",
        "30 秒內，移動滑鼠（或按 ← →），我會跟著走去吃蟲，吃越多越好。按 Esc 可以提早結束。"),
      [t("Start!", "開始！"), t("Not now", "下次再玩")], startGame, function () { endPose("lookUp"); holdOut = false; check(); });
  }
  function startGame() {
    if (state !== "roam" || !enabled()) return;
    found("bug-game"); seen("game"); diary.games++;
    holdOut = true; quiet(); clearTask(); closeMenu();
    var hud = make("div", "bug-hud window"); hud.removeAttribute("aria-hidden");
    hud.innerHTML = '<div class="title-bar"><p class="title-bar-text"><span class="pet-bug bh-ic" aria-hidden="true"></span>' + t("Bug Hunt", "抓蟲大作戰") + "</p></div>" +
      '<div class="bh-body"><p class="bh-cell"><span class="bh-label">' + t("Fixed", "修好") + '</span><b class="bh-num bh-score" aria-live="polite">0</b><span class="bh-unit">' + t("bugs", "隻") + "</span></p>" +
      '<p class="bh-cell" aria-hidden="true"><span class="bh-label">' + t("Time", "剩餘") + '</span><b class="bh-num bh-time">30</b><span class="bh-unit">' + t("s", "秒") + "</span></p></div>";
    var now = performance.now(), g = { type: "game", level: 0, extra: 0, t0: now, end: now + 30000, next: now + 900, bugs: [], score: 0, tx: x, hud: hud, shown: "", munch: 0 };
    function move(e) { g.tx = e.clientX - PW * fat / 2; }
    function key(e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); g.tx = (g.tx || x) + (e.key === "ArrowLeft" ? -90 : 90); }
      else if (e.key === "Escape") g.end = 0;
    }
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("keydown", key);
    g.cleanup = function () {
      window.removeEventListener("pointermove", move); window.removeEventListener("keydown", key);
      g.bugs.forEach(function (b) { b.el.remove(); }); g.bugs = []; hud.remove();
    };
    task = g;
  }
  // every 10 bugs: bigger (up to 1.45x) and a little slower; past 30 it only complains
  function full(g, now) {
    if (g.score % 10) return;
    if (g.level < 3) {
      g.level++; fatBase = 1 + .15 * g.level; popEnd = now + 300;
      speak(g.level < 3 ? t(g.level === 1 ? "So full." : "So full...", g.level === 1 ? "吃太飽了。" : "吃太飽了……") : t("Seriously, I\u2019m so full.", "說真的，吃太飽了。"), 2000);
    } else if (g.extra < 2) { g.extra++; popEnd = now + 300; speak(t("Seriously, I\u2019m so full.", "說真的，吃太飽了。"), 2000); }
  }
  function endGame(g) {
    var n = g.score, rec = n > diary.best && diary.best > 0;
    if (n > diary.best) { diary.best = n; dsave(); }
    g.cleanup(); task = null; actEnd = 0;
    pose("dance", 1500);
    talk(t("Fixed " + n + " bug" + (n === 1 ? "" : "s") + " this round!", "本次修好 " + n + " 個 bug！") + (rec ? t(" New record!", "新紀錄！") : ""), 5000);
    msgBox(t("Bug Hunt", "抓蟲大作戰"), "warn", t("Time’s up! You fixed " + n + " bug" + (n === 1 ? "" : "s") + " this round.", "時間到！本次修好 " + n + " 個 bug。"),
      [t("OK", "確定")], null, null);
    setTimeout(function () {
      if (fatBase <= 1) { holdOut = false; check(); return; }
      // burp, then shrink back over 3 seconds; it stays out until it is its normal size
      puff("pet-burp", PW * fat / 2 + 6, -18, 1400, t("Burp~", "嗝～"));
      shrinkFrom = fatBase; shrinkT0 = performance.now();
      shrinkDone = function () { holdOut = false; check(); };
    }, 1600);
  }
  function gameFrame(g, now, dt) {
    var gy = ground() + PH - 15, W = window.innerWidth, left = Math.max(0, Math.ceil((g.end - now) / 1000));
    if (now > g.end) { endGame(g); return null; }
    // spawn: walkers from both edges, fallers from the top; a little faster as time runs out
    if (now > g.next && g.bugs.length < 10) {
      var b = { el: make("span", "pet-bug") }, fall = Math.random() < .4, side = Math.random() < .5 ? -1 : 1;
      if (fall) { b.x = rnd(40, W - 60); b.y = -20; b.vy = 0; b.vx = (Math.random() < .5 ? -1 : 1) * rnd(40, 80); b.falling = true; b.el.classList.add("drop"); }
      else { b.x = side < 0 ? -20 : W; b.y = gy; b.vx = -side * rnd(50, 110); }
      g.bugs.push(b);
      g.next = now + rnd(450, 900) * (.6 + .4 * left / 30);
    }
    var mid = x + PW * fat / 2, reach = 24 * fat;
    g.bugs = g.bugs.filter(function (b) {
      if (b.falling) { b.vy += 500 * dt; b.y += b.vy * dt; if (b.y >= gy) { b.y = gy; b.falling = false; b.el.classList.remove("drop"); } }
      else b.x += b.vx * dt;
      b.el.classList.toggle("flip", b.vx < 0);
      b.el.style.transform = "translate(" + Math.round(b.x) + "px," + Math.round(b.y) + "px)";
      if (b.y > gy - 30 && Math.abs(b.x + 10 - mid) < reach) { b.el.remove(); g.score++; g.munch = now + 260; puff("pet-plus", PW * fat / 2 - 8, -14, 700, "+1"); full(g, now); return false; }
      if (b.x < -40 || b.x > W + 20) { b.el.remove(); return false; }
      return true;
    });
    if (g.score !== g.shownScore) {
      g.shownScore = g.score;
      var sc = g.hud.querySelector(".bh-score"); sc.textContent = g.score;
      sc.classList.remove("pop"); void sc.offsetWidth; sc.classList.add("pop");
    }
    if (left !== g.shownLeft) { g.shownLeft = left; var tm = g.hud.querySelector(".bh-time"); tm.textContent = left; tm.classList.toggle("low", left <= 5); }
    var d0 = clampX(g.tx) - x, walking = Math.abs(d0) > 3;
    if (walking) { dir = d0 > 0 ? 1 : -1; x += dir * Math.min(Math.abs(d0), 320 * (1 - .1 * g.level) * dt); }
    var a = walking ? Math.floor(now / 100) % 2 : 0;
    return { lift: a ? 2 : 0, o: { ant: a, look: walking ? dir : 0, mouth: now < g.munch } };
  }

  /* ---------- the secret code (extras.js): a party ---------- */
  window.addEventListener("robin98-party", function (e) {
    if (!enabled() || (task && task.type === "game")) return;
    e.preventDefault();
    holdOut = true;
    if (state === "home") { stayHome = false; jumpOut(); }
    var tries = 0;
    (function go() {
      if (state !== "roam") { if (++tries < 40) setTimeout(go, 100); else { holdOut = false; check(); } return; }
      quiet();
      pose("party", 6000, function () { holdOut = false; check(); });
      task.el = make("span", "pet-hat");
      talk(t("Party time!", "派對時間！"), 3000);
    })();
  });

  /* ---------- cheat codes: once per visit it tells people where the hints are (after their first easter egg,
     or after 90 s out on the taskbar), and it celebrates when all of them are found ---------- */
  var cheatSay = null, cheatAt = 0, CK = "robin98-pet-cheat";
  function cheatTold() { try { return sessionStorage.getItem(CK) === "1"; } catch (e) { return true; } }
  function cheatMark() { try { sessionStorage.setItem(CK, "1"); } catch (e) {} }
  window.addEventListener("robin98-found-new", function (e) {
    var n = e.detail.n, tot = e.detail.total;
    if (n >= tot) cheatSay = [t("All " + tot + " easter eggs found! You know this site better than I do.", "全部 " + tot + " 個彩蛋都找到了！你比我還熟這個網站。"), true];
    else if (!cheatTold()) { cheatMark(); cheatSay = [t("You found an easter egg! " + (tot - n) + " to go. Hints: the Cheat codes tab in Spec.txt.", "你發現了一個彩蛋！還有 " + (tot - n) + " 個，提示在「規格書.txt」的「金手指」分頁。"), false]; }
  });

  /* ---------- requests from the Task Manager and Command Prompt (extras.js) ---------- */
  // lines other scripts ask for; cancelling the event tells them the monster said it
  window.addEventListener("robin98-pet-say", function (e) {
    if (e.detail !== "bin-off" || state !== "roam") return;
    e.preventDefault();
    talk(t("It\u2019s broken now~", "不能用了八～"), 2500);
  });
  window.addEventListener("robin98-pet-do", function (e) {
    if (e.detail === "unbin" || e.detail === "boom") { unbin(e.detail === "boom"); return; }
    if (state !== "roam" || (task && task.type === "game")) return;
    if (e.detail === "nap") pose("nap", 0);
    else if (e.detail === "wake") { endPose("nap"); hopUntil = performance.now() + 360; }
    else if (e.detail === "happy") { pose("dance", 1500); heart(2); }
  });

  /* ---------- every frame ---------- */
  function frame() {
    var now = performance.now();
    var dt = Math.min(100, now - last) / 1000; last = now;
    if (state !== "home") { diary.ms += dt * 1000; if (now - dSaved > 15000) { dSaved = now; dsave(); } }
    raf = 0;
    if (anim) {
      var tt = Math.max(0, Math.min(1, (now - anim.t0) / anim.dur)), e = tt < .5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
      var to = anim.to();
      x = anim.fx + (to.x - anim.fx) * e;
      y = anim.fy + (to.y - anim.fy) * e - anim.lift * 4 * tt * (1 - tt);
      scale = anim.fs + (to.s - anim.fs) * e;
      paint({ ant: Math.floor(now / 120) % 2 });
      place();
      if (tt >= 1) { var d = anim.done; anim = null; d(); }
    } else if (state === "drag") {
      scale = 1;
      if (drag && overBin()) {
        if (!drag.overBin) { drag.overBin = true; el.classList.add("struggle"); seen("struggle"); if (now - lastNo > 2500) { lastNo = now; speak(t("No! No!", "不要！不要！"), 1500); } }
        paint({ antRows: DROOP, xx: true, mouth: true, kick: Math.floor(now / 60) % 2 + 1 });
      } else {
        if (drag && drag.overBin) { drag.overBin = false; el.classList.remove("struggle"); }
        paint({ antRows: UP, mouth: true, kick: Math.floor(now / 110) % 2 + 1 });
      }
      place();
    } else if (state === "fall") {
      // thrown or dropped: gravity, bouncing off the screen edges and the taskbar
      scale = 1;
      vy += 1800 * dt; x += vx * dt; y += vy * dt;
      if (y < peakY) peakY = y;
      var gnd = ground(), right = window.innerWidth - PW;
      if (x < 0) { x = 0; vx = -vx * .6; wallHits++; } else if (x > right) { x = right; vx = -vx * .6; wallHits++; }
      if (y < 0) { y = 0; vy = -vy * .5; }
      if (y >= gnd) {
        y = gnd;
        if (Math.abs(vy) > 260 && bounces < 3) { vy = -vy * .45; vx *= .7; bounces++; }
        else { vx = vy = 0; state = "roam"; x = clampX(x); actEnd = 0; landed(); check(); }
      }
      if (mood === "happy" && now > nextNote) { nextNote = now + 220; puff("pet-note", PW / 2 - 6, -10, 900); }
      paint(mood === "happy" ? { antRows: UP, happy: true, mouth: true, kick: Math.floor(now / 90) % 2 + 1 }
                             : { antRows: UP, cover: true, kick: Math.floor(now / 90) % 2 + 1 });
      place();
    } else if (state === "roam") {
      // size: grows in steps with a little pop while eating, shrinks back slowly afterwards; the feet stay on the taskbar
      if (shrinkT0) {
        var sk2 = Math.min(1, (now - shrinkT0) / 3000);
        fatBase = shrinkFrom + (1 - shrinkFrom) * sk2;
        if (sk2 >= 1) { shrinkT0 = 0; fatBase = 1; var sd = shrinkDone; shrinkDone = null; if (sd) sd(); }
      }
      var newFat = fatBase + (now < popEnd ? .12 * Math.sin(Math.PI * (popEnd - now) / 300) : 0);
      x -= PW * (newFat - fat) / 2; fat = newFat;
      scale = fat; y = ground() - PH * (fat - 1); stretchY = 1;
      var look = 0, sit = false, ant = 0, lift = 0, mouth = false, blink = false, o2 = null;
      // the References player is playing on screen: sit and watch it
      var rp = document.querySelector(".rp"), rpOn = rp && !rp.classList.contains("paused");
      if (rpOn && !task) {
        pose("watch", 0);
        if (!said["sec-refs"] && !pending) pending = function () { if (document.querySelector(".rp:not(.paused)")) once("sec-refs", SECTIONS.refs[2]); };
      } else if (!rpOn) endPose("watch");
      // standing still and never asked for more: a reminder, at most 3 times, a minute apart
      if (!menuUsed && hints < 3 && !task && !pending && now > nextHint && now - lastMove < 25000 && now - lastSay > 12000 && act !== "walk" && !say.classList.contains("on")) hint();
      if (pending && (!task || task.type === "pose") && !document.querySelector("dialog[open]") && now - lastSay > 12000 && !say.classList.contains("on")) { var pd = pending; pending = null; pd(); }
      if (cheatAt && now > cheatAt && !cheatSay) { cheatAt = Infinity; if (!cheatTold()) { cheatMark(); cheatSay = [t("Looking for easter eggs? Spec.txt has a Cheat codes tab.", "想找彩蛋嗎？「規格書.txt」裡有一個「金手指」分頁。"), false]; } }
      if (cheatSay && !pending && !task && menu.hidden && !document.querySelector("dialog[open]") && now - lastSay > 4000 && !say.classList.contains("on")) {
        var cs = cheatSay; cheatSay = null; talk(cs[0], 6000);
        if (cs[1]) { pose("dance", 3000); heart(2); }
      }
      if (tellDiary && !cheatSay && !pending && !task && menu.hidden && !document.querySelector("dialog[open]") && now - lastSay > 4000 && !say.classList.contains("on")) {
        tellDiary = false; diary.told = 1; dsave();
        talk(touchy ? t("A new page in my diary! Long-press me to read it.", "日記多了一頁！長按我就能看「小怪獸日記」。")
                    : t("A new page in my diary! Right-click me to read it.", "日記多了一頁！對我按右鍵就能看「小怪獸日記」。"), 5000);
      }
      var sleeping = !task && now - lastMove > 25000;
      if (sleeping && !wasAsleep) seen("sleep");
      wasAsleep = sleeping;
      if (task) lastMove = now;
      if (task && task.type === "game") {
        var gf = gameFrame(task, now, dt);
        if (gf) { o2 = gf.o; lift = gf.lift; }
      } else if (task && task.type === "cookie") {
        // the cookie falls to the taskbar, then the monster walks over and eats it
        var floor = ground() + PH - 24;
        if (task.y < floor) { task.vy += 900 * dt; task.y = Math.min(floor, task.y + task.vy * dt); }
        task.el.style.transform = "translate(" + Math.round(task.x) + "px," + Math.round(task.y) + "px)";
        if (task.y >= floor) {
          var goal = task.x + 12 - PW / 2, d0 = goal - x;
          dir = d0 > 0 ? 1 : -1; look = dir;
          if (Math.abs(d0) > 4) { x += dir * Math.min(Math.abs(d0), 110 * dt); ant = Math.floor(now / 160) % 2; lift = ant ? 2 : 0; }
          else { var ck = task.el; chomp(function () { ck.remove(); heart(2); }); task.el = ck; }
        }
      } else if (task && task.type === "bug") {
        // a bug scurries along the taskbar and turns now and then; the monster chases and eats it
        task.x += task.dir * 34 * dt;
        if (task.x < 4 || task.x > window.innerWidth - 25 || now > task.turn) {
          task.dir *= -1; task.turn = now + rnd(1200, 2500);
          task.x = Math.max(4, Math.min(window.innerWidth - 25, task.x));
        }
        task.el.classList.toggle("flip", task.dir < 0);
        task.el.style.transform = "translate(" + Math.round(task.x) + "px," + Math.round(ground() + PH - 15) + "px)";
        var gb = task.x + 10 - PW / 2, db = gb - x;
        dir = db > 0 ? 1 : -1; look = dir;
        if (Math.abs(db) > 6) { x += dir * Math.min(Math.abs(db), 115 * dt); ant = Math.floor(now / 120) % 2; lift = ant ? 2 : 0; }
        else {
          var bg = task.el;
          chomp(function () {
            bg.remove(); bugStreak++;
            if (bugStreak >= 3) { bugStreak = 0; speak(t("Unlocked: Bug Hunt!", "解鎖：抓蟲大作戰！"), 1800); holdOut = true; setTimeout(gameIntro, 1500); }
            else if (bugStreak === 2) speak(t("Bug fixed ✓ One more for a surprise...", "Bug 已修正 ✓ 再抓一隻有驚喜……"), 3000);
            else speak(t("Bug fixed ✓", "Bug 已修正 ✓"), 2500);
          });
          task.el = bg;
        }
      } else if (task && task.type === "chomp") {
        mouth = Math.floor((task.end - now) / 150) % 2 === 0;
        if (task.el) task.el.style.opacity = Math.max(0, (task.end - now) / 900).toFixed(2);
        if (now > task.end) { var then = task.then; task = null; then(); actEnd = 0; }
      } else if (task && task.type === "pose") {
        var k = task.kind, pt;
        if (k === "point") { o2 = { antRows: UP, up: true }; if (now - (task.end - 1500) < 360) lift = 18 * Math.sin(Math.PI * (now - (task.end - 1500)) / 360); }
        else if (k === "hop") { o2 = { ant: Math.floor(now / 90) % 2 }; pt = (now - (task.end - 1200)) % 600; if (pt < 360) lift = 18 * Math.sin(Math.PI * pt / 360); }
        else if (k === "readUp") o2 = { sit: true, up: true };
        else if (k === "watch") { var playing = document.querySelector(".rp:not(.paused)"); o2 = { sit: true, up: true, ant: playing ? Math.floor(now / 400) % 2 : 0 }; }
        else if (k === "wave") o2 = { antRows: WAVE[Math.floor(now / 220) % 2] };
        else if (k === "cover") o2 = { noAnt: true, cover: true };
        else if (k === "down") o2 = { xx: true };
        else if (k === "dance") { var st = Math.floor(now / 180) % 2; o2 = { happy: true, mouth: true, look: st ? 1 : -1, ant: st }; lift = st ? 4 : 0; }
        else if (k === "dizzy") { o2 = { dizzy: true, ant: Math.floor(now / 200) % 2 }; x += Math.sin(now / 90) * .6; }
        else if (k === "stomp") { var sp2 = (task.end - now) % 400; o2 = { angry: true, ink: "#e0503a", antRows: UP }; if (sp2 > 250) lift = 6 * Math.sin(Math.PI * (sp2 - 250) / 150); }
        else if (k === "nod") { var nd = Math.floor(now / 260) % 2; o2 = { happy: true, antRows: UP }; lift = nd ? 3 : 0; }
        else if (k === "scared") { o2 = { antRows: DROOP, up: true, look: task.look || 0 }; x += (Math.floor(now / 60) % 2 ? .8 : -.8); }
        else if (k === "terrified") {
          o2 = { antRows: DROOP, cover: true, mouth: true };
          x += (Math.floor(now / 45) % 2 ? 2 : -2);
          var edge = x + PW / 2 < window.innerWidth / 2 ? 8 : window.innerWidth - PW - 8;
          if (Math.abs(edge - x) > 120) x += (edge > x ? 1 : -1) * 28 * dt;
          if (now > (task.drop || 0)) { task.drop = now + 700; puff("pet-sweat", PW - 14, 2, 800); }
        }
        else if (k === "flee") {
          o2 = { antRows: DROOP, mouth: true, look: task.dir, ant: 0 };
          x += task.dir * 260 * dt; lift = Math.floor(now / 90) % 2 ? 3 : 0;
        }
        else if (k === "angry") o2 = { angry: true, ink: "#e0503a", antRows: UP };
        else if (k === "soot") { o2 = { angry: true, ink: "#7d4a3a", antRows: DROOP }; if (now > (task.smoke || 0)) { task.smoke = now + 500; puff("pet-smoke", PW / 2 - 8 + rnd(-10, 10), -6, 1100); } }
        else if (k === "lookUp") o2 = { up: true, look: task.look || 0 };
        else if (k === "nap") { o2 = { sit: true, sleep: true }; if (now > nextZ) { puff("pet-z", PW - 8, -4, 1600, "z"); nextZ = now + 1000; } }
        else if (k === "party") {
          var pa = Math.floor(now / 160) % 2; o2 = { happy: true, mouth: true, look: pa ? 1 : -1, ant: pa }; lift = pa ? 6 : 0;
          x += (Math.floor(now / 960) % 2 ? 1 : -1) * 24 * dt;
          if (task.el) task.el.style.transform = "translate(" + Math.round(x + PW / 2 - 9) + "px," + Math.round(y - 10 - lift) + "px)";
        }
        if (now > task.end) { var th = task.then; if (task.el) task.el.remove(); task = null; actEnd = 0; if (th) th(); }
      } else if (task && task.type === "star") {
        // a shooting star falls towards the monster; it hops and catches it
        var sp = Math.min(1, (now - task.t0) / task.dur), hx = x + PW / 2 - 4, hy = y - 6;
        var sx = task.sx + (hx - task.sx) * sp, sy = task.sy + (hy - task.sy) * sp;
        task.el.style.transform = "translate(" + Math.round(sx) + "px," + Math.round(sy) + "px)";
        o2 = { up: true, look: task.sx < x ? -1 : 1 };
        if (sp > .7 && !task.hopped) { task.hopped = true; hopUntil = now + 360; }
        if (sp >= 1) { seen("star"); task.el.remove(); task = null; actEnd = 0; puff("pet-spark", PW / 2 - 6, -18, 900, "✦"); }
      } else if (task && task.type === "pat") {
        blink = true; ant = Math.floor(now / 90) % 2;
        if (now > task.end) { task = null; actEnd = 0; }
      } else if (sleeping) { sit = true; if (now > nextZ) { puff("pet-z", PW - 8, -4, 1600, "z"); nextZ = now + 1400; } }
      else {
        if (now > actEnd) { choose(); seen(act); }
        if (act === "walk") {
          x += dir * 42 * dt;
          if ((dir > 0 && x >= targetX) || (dir < 0 && x <= targetX)) { x = targetX; actEnd = 0; }
          ant = Math.floor(now / 250) % 2; lift = ant ? 2 : 0; look = dir;
        } else if (act === "look") look = Math.floor(now / 700) % 2 ? -1 : 1;
        else if (act === "sit") sit = true;
        else if (act === "stretch") {
          var sk = Math.min(1, (now - actStart) / FLOURISH.stretch);
          stretchY = 1 + .12 * Math.sin(Math.PI * sk);
          o2 = { antRows: UP, blink: true, mouth: sk > .15 && sk < .8 };
        } else if (act === "wave") {
          var mx = mouseX >= 0 ? mouseX - (x + PW / 2) : 0;
          o2 = { antRows: WAVE[Math.floor(now / 220) % 2], look: mx > 12 ? 1 : mx < -12 ? -1 : 0 };
        } else if (act === "dance") {
          var dn = Math.floor(now / 180) % 2;
          o2 = { happy: true, mouth: true, look: dn ? 1 : -1, ant: dn }; lift = dn ? 4 : 0;
          x += (Math.floor(now / 720) % 2 ? 1 : -1) * 18 * dt;
        } else if (act === "gaze") {
          o2 = { up: true };
          if (!sparked && now - actStart > 700) { sparked = true; puff("pet-spark", PW / 2 - 6, -22, 1100, "\u2726"); }
        }
        // a shooting star now and then
        if (now > nextStar) { nextStar = now + rnd(30000, 60000); shootingStar(); }
        // eyes follow the pointer when it is near, or a taskbar button being pointed at
        if (now < lookUntil) look = lookAtX > x + PW / 2 + 12 ? 1 : lookAtX < x + PW / 2 - 12 ? -1 : 0;
        else if (act !== "walk" && mouseX >= 0 && Math.abs(mouseX - (x + PW / 2)) < 260 && mouseY > y - 260) {
          var mdx = mouseX - (x + PW / 2);
          look = mdx > 12 ? 1 : mdx < -12 ? -1 : 0;
        }
      }
      if (now < hopUntil) lift = 22 * Math.sin(Math.PI * (1 - (hopUntil - now) / 360));
      if (now > nextBlink) { blinkUntil = now + 150; nextBlink = now + rnd(2500, 5500); }
      x = clampX(x);
      if (o2) { o2.blink = o2.blink || (!o2.xx && !o2.cover && now < blinkUntil); paint(o2); }
      else paint({ ant: ant, look: look, sit: sit, sleep: sleeping, blink: blink || now < blinkUntil, mouth: mouth });
      place(lift);
    }
    if (state !== "home" && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ---------- when to come out and go home ---------- */
  function check() {
    if (!enabled()) { if (state !== "home") snapHome(); return; }
    if (anim || holdOut) return; // finish the jump first (its end calls check() again); stay out during the NSFW story
    var r = M.rect(), atTop = window.scrollY < 30;
    if (atTop) stayHome = false;
    if (state === "home" && !atTop && !stayHome && r.y < 40) { found("pet-out"); jumpOut(); }
    else if (state === "roam" && (atTop || r.y > 140)) jumpBack(window.scrollY < 30 && r.y > 0);
  }
  var queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; check(); }); } }
  window.addEventListener("scroll", function () { lastMove = performance.now(); closeMenu(); queue(); }, { passive: true });
  window.addEventListener("resize", function () { if (state === "roam") x = clampX(x); closeMenu(); queue(); });
  window.addEventListener("mousemove", function (e) { mouseX = e.clientX; mouseY = e.clientY; lastMove = performance.now(); }, { passive: true });
  document.addEventListener("mouseleave", function () { mouseX = -1; });
  ["keydown", "pointerdown"].forEach(function (ev) { window.addEventListener(ev, function () { lastMove = performance.now(); }, { passive: true }); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && state !== "home") start(); });
  window.addEventListener("robin98-pet", queue); // Display settings changed
  check();
})();
