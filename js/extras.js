/* Robin 98 extras: Recycle Bin (designs that were replaced), About Robin 98, a hello in the developer console */
(function () {
  var ZH = /^zh/.test(document.documentElement.lang);
  function t(en, zh) { return ZH ? zh : en; }
  var IMG = (ZH ? "../" : "") + "img/bin/";
  var L = ZH ? "zh" : "en";
  // updated by tools/stamp.js from the git history before each commit
  var BUILD = { commits: 162, days: 7 };

  // the Welcome monster as pixel art (same grid as welcome.js)
  var MON = [
    "..X.......X..", "..X.......X..",
    "...XXXXXXX...", "..XXXXXXXXX..", ".XXXXXXXXXXX.", ".XX..XXX..XX.", ".XX..XXX..XX.",
    ".XXXXXXXXXXX.", ".XXXX...XXXX.", ".XXXXXXXXXXX.", ".XX.XX.XX.XX."
  ];
  function monsterSvg() {
    var r = "";
    MON.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] === "X") r += "<rect x='" + x + "' y='" + y + "' width='1' height='1'/>"; });
    return "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 13 11' shape-rendering='crispEdges'><g fill='#d77757'>" + r + "</g></svg>");
  }

  function closeMenu() {
    var menu = document.getElementById("start-menu"), btn = document.querySelector(".start-btn");
    if (menu && !menu.hidden) { menu.hidden = true; if (btn) btn.setAttribute("aria-expanded", "false"); }
  }
  function makeDialog(cls, id, icon, title, body, buttons) {
    var d = document.createElement("dialog");
    d.className = "window " + cls;
    d.setAttribute("aria-labelledby", id);
    d.innerHTML = '<div class="title-bar"><h2 class="title-bar-text" id="' + id + '"><span class="di" aria-hidden="true">' + (icon === "bin" ? "bin bin-paper" : icon).split(" ").map(function (c) { return '<i class="' + c + '"></i>'; }).join("") + '</span>' + title + "</h2>" +
      '<div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-act="close" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
      body + '<div class="dialog-buttons">' + buttons + "</div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) { var b = e.target.closest("[data-act=close]"); if (b) d.close(); });
    return d;
  }

  /* ---------- Recycle Bin: earlier designs of this site, from the git history ---------- */
  var BIN = [
    { file: "wireframe", name: t("Wireframe.png", "線框稿.png"), date: "2026-12-16",
      text: t("Step one: content and layout in grey boxes, before any style. You can still switch to it in Display settings.",
              "第一步：先用灰階線框排好內容和架構，確定了才加上風格。在「顯示設定」還能切換回這個樣子。") },
    { file: "robin98-v0", name: t("Robin 98 v0.1.png", "Robin 98 v0.1.png"), date: "2026-12-16",
      text: t("The first Win98 round: windows, taskbar and Start menu. The boot screen, desktop icons and pixel font came in the next rounds.",
              "Win98 風格第一輪：視窗、工作列和開始選單。開機畫面、桌面圖示和像素字型是之後幾輪加上的。") },
    { file: "moon-robin", name: t("Robin and moon.png", "知更鳥與月亮.png"), date: "2026-12-17",
      text: t("The Welcome night sky used to have a robin and a pixel moon. They were replaced by an original monster, which is now the desktop pet.",
              "Welcome 的夜空原本是知更鳥和像素月亮，後來換成原創的觸角小怪獸，牠現在也是桌面寵物。") }
  ];
  var bin = null;
  function openBin() {
    closeMenu();
    if (!bin) {
      var items = BIN.map(function (b, i) {
        return '<li><button type="button" class="bin-item" data-i="' + i + '" aria-pressed="false"><span class="bin-thumb" aria-hidden="true" style="background-image:url(' + IMG + b.file + "-" + L + '.png)"></span><span class="bin-name">' + b.name + "</span></button></li>";
      }).join("");
      bin = makeDialog("bin-dlg", "bin-title", "bin", t("Recycle Bin", "資源回收筒"),
        '<div class="bin-body"><ul class="bin-list" aria-label="' + t("Deleted files", "已刪除的檔案") + '">' + items + "</ul>" +
        '<figure class="bin-view"><img alt="" width="640" height="400" /><figcaption><b class="bin-vn"></b><span class="bin-vd"></span><span class="bin-vt"></span></figcaption></figure></div>' +
        '<p class="bin-status" role="status"></p>',
        '<button type="button" class="btn" data-act="empty">' + t("Empty Recycle Bin", "清空資源回收筒") + "</button>" +
        '<button type="button" class="btn primary" data-act="close">' + t("Close", "關閉") + "</button>");
      bin.addEventListener("click", function (e) {
        var it = e.target.closest(".bin-item");
        if (it) show(+it.getAttribute("data-i"));
        if (e.target.closest("[data-act=empty]"))
          bin.querySelector(".bin-status").textContent = t("Can't empty it: these are keepsakes.", "無法清空：這些是紀念品。");
      });
    }
    function show(i) {
      var b = BIN[i];
      bin.querySelectorAll(".bin-item").forEach(function (x, j) { x.setAttribute("aria-pressed", String(j === i)); });
      var img = bin.querySelector(".bin-view img");
      img.src = IMG + b.file + "-" + L + ".png";
      img.alt = t("Screenshot: ", "截圖：") + b.name.replace(/\.png$/, "");
      bin.querySelector(".bin-vn").textContent = b.name;
      bin.querySelector(".bin-vd").textContent = t("Deleted ", "刪除日期：") + b.date;
      bin.querySelector(".bin-vt").textContent = b.text;
    }
    bin.querySelector(".bin-status").textContent = t(BIN.length + " objects", BIN.length + " 個物件");
    show(0);
    bin.showModal();
    bin.querySelector(".bin-item").focus();
  }

  /* ---------- About Robin 98 ---------- */
  var about = null;
  function openAbout() {
    closeMenu();
    if (!about) {
      var rows = [
        [t("Registered to", "登錄給"), t("Chen Wei He (Robin)", "何晨瑋")],
        [t("Built in", "開發"), t(BUILD.days + " days · " + BUILD.commits + " commits", BUILD.days + " 天 · " + BUILD.commits + " 次 commit")],
        [t("Made with", "技術"), t("HTML, CSS and plain JavaScript. No framework, no build step.", "HTML、CSS、原生 JavaScript，沒有框架，也沒有建置步驟")],
        [t("Pair programmer", "協作"), "Claude Code"],
        [t("Font", "字型"), t("Cubic 11 (OFL)", "俐方體 11 號（OFL 授權）")],
        [t("Pixel art", "像素圖"), t("All original, drawn in code", "全部原創，用程式畫出來")]
      ].map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("");
      about = makeDialog("about-dlg", "about-title", "about", t("About Robin 98", "關於 Robin 98"),
        '<div class="dialog-body about-body"><div class="about-art" aria-hidden="true"><img src="' + monsterSvg() + '" alt="" width="78" height="66" /></div>' +
        '<div><p class="about-name">Robin 98</p><p class="about-ver">' + t("Version 1.0", "版本 1.0") + "</p><dl>" + rows + "</dl></div></div>",
        '<button type="button" class="btn primary" data-act="close">' + t("OK", "確定") + "</button>");
    }
    about.showModal();
    about.querySelector(".btn.primary").focus();
  }

  document.querySelectorAll('[data-open="bin"]').forEach(function (b) { b.addEventListener("click", openBin); });
  document.querySelectorAll('[data-open="about"]').forEach(function (b) { b.addEventListener("click", openAbout); });


  /* ---------- secret code ↑ ↑ ↓ ↓ ← ← → → A B: a party ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowleft", "arrowright", "arrowright", "a", "b"], pos = 0;
  window.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
    var k = (e.key || "").toLowerCase();
    pos = k === CODE[pos] ? pos + 1 : (k === "arrowup" ? (pos === 2 ? 2 : 1) : 0);
    if (pos === CODE.length) { pos = 0; party(); }
  });
  function toast(text) {
    var n = document.createElement("div");
    n.className = "egg-toast"; n.setAttribute("role", "status"); n.textContent = text;
    document.body.appendChild(n); setTimeout(function () { n.remove(); }, 2500);
  }
  var partying = false;
  function party() {
    if (partying) return;
    partying = true; setTimeout(function () { partying = false; }, 6000);
    var petTookIt = !window.dispatchEvent(new CustomEvent("robin98-party", { cancelable: true }));
    if (!petTookIt) toast(t("Party mode!", "派對模式啟動！"));
    if (reduce) return;
    var COLORS = ["#d77757", "#000080", "#ffd23f", "#008080", "#ffffff", "#e45fa0", "#5fbf5f"];
    var layer = document.createElement("div");
    layer.className = "confetti"; layer.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 90; i++) {
      var c = document.createElement("i");
      var size = Math.random() < .5 ? 6 : 8;
      c.style.cssText = "left:" + (Math.random() * 100).toFixed(1) + "%;width:" + size + "px;height:" + (size + 4) + "px;background:" + COLORS[i % COLORS.length] +
        ";animation-duration:" + (2.4 + Math.random() * 2).toFixed(2) + "s;animation-delay:" + (Math.random() * 1.2).toFixed(2) + "s;--dx:" + Math.round(Math.random() * 120 - 60) + "px";
      layer.appendChild(c);
    }
    document.body.appendChild(layer);
    setTimeout(function () { layer.remove(); }, 5000);
  }

  /* ---------- the taskbar clock opens a calendar; today has the monster on it ---------- */
  var clock = document.querySelector(".clock"), cal = null, shown = null;
  if (clock) {
    clock.removeAttribute("aria-hidden");
    clock.setAttribute("role", "button"); clock.tabIndex = 0;
    clock.setAttribute("aria-label", t("Date and time", "日期與時間"));
    clock.setAttribute("aria-expanded", "false");
    clock.addEventListener("click", function () { if (cal && !cal.hidden) closeCal(); else openCal(); });
    clock.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); clock.click(); } });
  }
  function openCal() {
    if (!cal) {
      cal = document.createElement("div");
      cal.className = "window cal"; cal.setAttribute("role", "dialog"); cal.setAttribute("aria-labelledby", "cal-title");
      cal.innerHTML = '<div class="title-bar"><p class="title-bar-text" id="cal-title">' + t("Date/Time", "日期／時間") + '</p><div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-cal="x" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
        '<div class="cal-body"><div class="cal-head"><button type="button" class="btn cal-nav" data-cal="-1" aria-label="' + t("Previous month", "上個月") + '"><svg width=\x278\x27 height=\x278\x27 viewBox=\x270 0 4 7\x27 aria-hidden=\x27true\x27><path d=\x27M4 0v7L0 3.5z\x27/></svg></button><p class="cal-month" aria-live="polite"></p><button type="button" class="btn cal-nav" data-cal="1" aria-label="' + t("Next month", "下個月") + '"><svg width=\x278\x27 height=\x278\x27 viewBox=\x270 0 4 7\x27 aria-hidden=\x27true\x27><path d=\x27M0 0v7l4-3.5z\x27/></svg></button></div>' +
        '<table class="cal-grid"><thead><tr></tr></thead><tbody></tbody></table><p class="cal-now"></p></div>';
      (ZH ? ["日", "一", "二", "三", "四", "五", "六"] : ["S", "M", "T", "W", "T", "F", "S"]).forEach(function (d) { var th = document.createElement("th"); th.textContent = d; th.scope = "col"; cal.querySelector("thead tr").appendChild(th); });
      document.body.appendChild(cal);
      cal.addEventListener("click", function (e) {
        var b = e.target.closest("[data-cal]"); if (!b) return;
        var v = b.getAttribute("data-cal");
        if (v === "x") { closeCal(); clock.focus(); return; }
        shown = new Date(shown.getFullYear(), shown.getMonth() + +v, 1); fill();
      });
      cal.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeCal(); clock.focus(); } });
      document.addEventListener("pointerdown", function (e) { if (cal && !cal.hidden && !cal.contains(e.target) && !clock.contains(e.target)) closeCal(); });
    }
    var now = new Date(); shown = new Date(now.getFullYear(), now.getMonth(), 1);
    fill();
    cal.hidden = false; clock.setAttribute("aria-expanded", "true");
    cal.querySelector(".cal-nav").focus();
  }
  function closeCal() { if (cal) cal.hidden = true; if (clock) clock.setAttribute("aria-expanded", "false"); }
  function fill() {
    var now = new Date(), y = shown.getFullYear(), m = shown.getMonth();
    cal.querySelector(".cal-month").textContent = shown.toLocaleDateString(ZH ? "zh-TW" : "en-US", { year: "numeric", month: "long" });
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), html = "", d = 1 - first;
    while (d <= days) {
      html += "<tr>";
      for (var i = 0; i < 7; i++, d++) {
        var today = d === now.getDate() && m === now.getMonth() && y === now.getFullYear();
        html += d < 1 || d > days ? "<td></td>" : today
          ? '<td class="cal-today" aria-current="date"><img src="' + monsterSvg() + '" alt="" width="13" height="11" /><span>' + d + "</span></td>"
          : "<td>" + d + "</td>";
      }
      html += "</tr>";
    }
    cal.querySelector("tbody").innerHTML = html;
    cal.querySelector(".cal-now").textContent = t("Today: ", "今天：") + now.toLocaleDateString(ZH ? "zh-TW" : "en-US", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  }

  /* ---------- right-click on the empty desktop: Arrange Icons, Refresh, Properties ---------- */
  var dm = document.createElement("div");
  dm.className = "pet-menu desk-menu"; dm.setAttribute("role", "menu"); dm.setAttribute("aria-label", t("Desktop", "桌面")); dm.hidden = true;
  [["arrange", t("Arrange Icons", "排列圖示")], ["refresh", t("Refresh", "重新整理")], ["sep"], ["props", t("Properties", "內容")]].forEach(function (d) {
    if (d[0] === "sep") { var sp = document.createElement("div"); sp.className = "pet-menu-sep"; dm.appendChild(sp); return; }
    var b = document.createElement("button");
    b.type = "button"; b.className = "pet-menu-item"; b.setAttribute("role", "menuitem"); b.tabIndex = -1;
    b.setAttribute("data-dm", d[0]); b.textContent = d[1]; dm.appendChild(b);
  });
  document.body.appendChild(dm);
  var icons = document.querySelector(".desktop-icons");
  function dmClose() { dm.hidden = true; }
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest(".window, .taskbar, .start-menu, .pet, .pet-menu, dialog, .cal, a, button, input, textarea, .desk-icon")) return;
    e.preventDefault();
    var ic = icons && getComputedStyle(icons).display !== "none";  // fixed-position: offsetParent is always null
    dm.querySelector("[data-dm=arrange]").disabled = !ic;
    dm.hidden = false;
    var w = dm.offsetWidth, h = dm.offsetHeight;
    dm.style.left = Math.max(4, Math.min(innerWidth - w - 4, e.clientX)) + "px";
    dm.style.top = Math.max(4, Math.min(innerHeight - h - 4, e.clientY)) + "px";
    dm.querySelector("button:not([disabled])").focus();
  });
  document.addEventListener("pointerdown", function (e) { if (!dm.hidden && !dm.contains(e.target)) dmClose(); });
  window.addEventListener("scroll", dmClose, { passive: true });
  dm.addEventListener("keydown", function (e) {
    var all = Array.prototype.slice.call(dm.querySelectorAll("button:not([disabled])")), i = all.indexOf(document.activeElement);
    if (e.key === "Escape") dmClose();
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length].focus(); }
  });
  dm.addEventListener("click", function (e) {
    var b = e.target.closest("[data-dm]"); if (!b || b.disabled) return;
    var what = b.getAttribute("data-dm"); dmClose();
    if (what === "refresh") {
      // like the real thing: everything blinks once
      document.body.classList.add("refreshing");
      window.dispatchEvent(new Event("robin98-refresh"));   // effects.js puts dragged windows back
      setTimeout(function () { document.body.classList.remove("refreshing"); }, 160);
    } else if (what === "arrange") arrange();
    else if (what === "props") { var p = document.querySelector('[data-open="display"]'); if (p) p.click(); }
  });
  // icons hop up, shuffle into a new order and land (FLIP); the order is not saved
  function arrange() {
    var list = Array.prototype.slice.call(icons.children);
    var before = list.map(function (n) { return n.getBoundingClientRect().top; });
    var order = list.slice();
    do { order.sort(function () { return Math.random() - .5; }); } while (order.every(function (n, i) { return n === list[i]; }));
    order.forEach(function (n) { icons.appendChild(n); });
    if (reduce) return;
    list.forEach(function (n, i) {
      var dy = before[i] - n.getBoundingClientRect().top;
      n.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "translate(" + (i % 2 ? 24 : -24) + "px," + (dy / 2 - 30) + "px) rotate(" + (i % 2 ? 12 : -12) + "deg)", offset: .5 }, { transform: "none" }],
        { duration: 700, easing: "steps(7)", delay: i * 60 });
    });
  }

  /* ---------- shared: a Win98 message box on top of other dialogs ---------- */
  function msgBox(title, icon, text, labels, ok) {
    var d = document.createElement("dialog");
    d.className = "window egg-ask app-msg";
    d.setAttribute("role", "alertdialog"); d.setAttribute("aria-labelledby", "app-msg-t"); d.setAttribute("aria-describedby", "app-msg-p");
    d.innerHTML = '<div class="title-bar"><p class="title-bar-text" id="app-msg-t">' + title + '</p><div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-a="no" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
      '<div class="msgbox-body"><span class="msgbox-icon ' + icon + '" aria-hidden="true">' + (icon === "info" ? "i" : "!") + '</span><p id="app-msg-p"></p></div>' +
      '<div class="egg-buttons">' + labels.map(function (l, i) { return '<button type="button" class="btn' + (i ? "" : " primary") + '" data-a="' + (i ? "no" : "ok") + '">' + l + "</button>"; }).join("") + "</div>";
    d.querySelector("#app-msg-p").textContent = text;
    document.body.appendChild(d);
    function end(yes) { d.close(); d.remove(); if (yes && ok) ok(); }
    d.addEventListener("click", function (e) { var b = e.target.closest("[data-a]"); if (b) end(b.getAttribute("data-a") === "ok"); });
    d.addEventListener("cancel", function (e) { e.preventDefault(); end(false); });
    d.showModal(); d.querySelector(".btn.primary").focus();
  }
  function petDo(what) { window.dispatchEvent(new CustomEvent("robin98-pet-do", { detail: what })); }
  function text(el) { return el ? el.textContent.replace(/\s+/g, " ").trim() : ""; }
  // what the page itself says, so these programs never drift from the real content
  function bots() { return Array.prototype.map.call(document.querySelectorAll(".demo-title b"), function (b) { return text(b).replace(/^\d+\.\s*/, ""); }); }
  function cases() { return Array.prototype.map.call(document.querySelectorAll('.ex-node[href^="#case-"] span:last-child'), text); }
  function skills() { return Array.prototype.map.call(document.querySelectorAll("dl.skills dt"), function (dt) { return [text(dt), text(dt.nextElementSibling)]; }); }
  function exe(name) { return (ZH ? name : name.replace(/(^|\s)(\w)/g, function (m, s, c) { return c.toUpperCase(); }).replace(/\s+/g, "")) + ".exe"; }

  /* ---------- Task Manager: what Robin is running ---------- */
  var tm = null, cpuTimer = 0;
  function openTm() {
    closeMenu();
    if (!tm) {
      var first = skills()[0], work = first ? first[1].split(/[、,;；]\s*/).slice(0, 3) : [];
      var procs = bots().map(function (b) { return { name: exe(b), kind: "bot", cpu: 0 }; })
        .concat(work.map(function (w) { return { name: exe(w), kind: "core", cpu: 0 }; }))
        .concat([{ name: t("Coffee.exe", "咖啡.exe"), kind: "coffee", cpu: 97 }]);
      tm = makeDialog("tm-dlg", "tm-title", "tm tm-graph", t("Robin Task Manager", "Robin 工作管理員"),
        '<div class="tm-body"><div class="tm-perf"><canvas width="440" height="64" aria-hidden="true"></canvas><p class="tm-cpu"></p></div>' +
        '<div class="tm-head" aria-hidden="true"><span>' + t("Process", "處理程序") + "</span><span>" + t("Status", "狀態") + "</span><span>CPU</span></div>" +
        '<ul class="tm-list" aria-label="' + t("Processes", "處理程序") + '"></ul><p class="tm-status" role="status"></p></div>',
        '<button type="button" class="btn" data-tm="end">' + t("End Task", "結束工作") + "</button>" +
        '<button type="button" class="btn primary" data-act="close">' + t("Close", "關閉") + "</button>");
      tm.procs = procs; tm.sel = procs.length - 1; tm.hist = [];
      tm.addEventListener("close", function () { clearInterval(cpuTimer); });
      tm.addEventListener("click", function (e) {
        var row = e.target.closest(".tm-row");
        if (row) { tm.sel = +row.getAttribute("data-i"); drawTm(); }
        if (e.target.closest("[data-tm=end]")) endTask();
      });
    }
    tm.querySelector(".tm-status").textContent = "";
    drawTm();
    tm.showModal();
    tm.querySelector('.tm-row[aria-pressed="true"]').focus();
    tick(); clearInterval(cpuTimer); cpuTimer = setInterval(tick, 1000);
  }
  function drawTm() {
    var list = tm.querySelector(".tm-list");
    list.innerHTML = tm.procs.map(function (p, i) {
      return '<li><button type="button" class="tm-row" data-i="' + i + '" aria-pressed="' + (i === tm.sel) + '"><span>' + p.name + "</span><span>" +
        (p.hung ? t("Not responding", "沒有回應") : t("Running", "執行中")) + '</span><span class="tm-c">' + p.cpu + "</span></button></li>";
    }).join("");
  }
  // numbers wobble every second: the coffee takes almost everything
  function tick() {
    var coffee = tm.procs.filter(function (p) { return p.kind === "coffee"; })[0], left = 100;
    tm.procs.forEach(function (p) { if (p.kind !== "coffee") { p.cpu = Math.random() < .3 ? 1 : 0; left -= p.cpu; } });
    if (coffee) coffee.cpu = left;
    var total = coffee ? 100 : 100 - left;
    tm.hist.push(coffee ? 92 + Math.random() * 8 : 2 + Math.random() * 6); if (tm.hist.length > 45) tm.hist.shift();
    tm.querySelectorAll(".tm-c").forEach(function (c, i) { c.textContent = tm.procs[i].cpu; });
    tm.querySelector(".tm-cpu").textContent = t("Processes: ", "處理程序：") + tm.procs.length + "　" + t("CPU usage: ", "CPU 使用率：") + Math.min(100, Math.round(total)) + "%";
    var cv = tm.querySelector("canvas"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#005a00"; for (var x = 0; x < W; x += 20) g.fillRect(x, 0, 1, H); for (var y = 0; y < H; y += 16) g.fillRect(0, y, W, 1);
    g.fillStyle = "#3cff3c";
    tm.hist.forEach(function (v, i) { var px = W - (tm.hist.length - i) * 10, py = Math.round(H - 2 - v / 100 * (H - 4)); g.fillRect(px, py, 10, 2); });
  }
  function endTask() {
    var p = tm.procs[tm.sel], status = tm.querySelector(".tm-status");
    if (!p) return;
    if (p.kind === "bot") msgBox(t("End Task", "結束工作"), "info", t(p.name + " is handling requests and can\u2019t be ended.", "「" + p.name + "」正在處理需求，無法結束。"), [t("OK", "確定")]);
    else if (p.kind === "core") msgBox(t("End Task", "結束工作"), "info", t(p.name + " is one of Robin\u2019s core processes and can\u2019t be ended.", "「" + p.name + "」是晨瑋的核心程序，無法結束。"), [t("OK", "確定")]);
    else msgBox(t("End Task", "結束工作"), "warn", t("Ending " + p.name + " may stop Robin from responding. End it anyway?", "結束「" + p.name + "」可能讓晨瑋停止回應。確定要結束嗎？"),
      [t("End Task", "結束工作"), t("Cancel", "取消")], function () {
        tm.procs.splice(tm.sel, 1); tm.sel = 0;
        tm.procs.forEach(function (q) { if (q.kind !== "coffee") q.hung = true; });
        tm.classList.add("hung"); drawTm(); tick();
        status.textContent = t("Robin is not responding...", "晨瑋沒有回應……");
        petDo("nap");
        setTimeout(function () {
          tm.procs.forEach(function (q) { q.hung = false; });
          tm.procs.push(p); tm.sel = tm.procs.length - 1; p.cpu = 97;
          tm.classList.remove("hung"); drawTm(); tick();
          status.textContent = t(p.name + " restarted by itself.", "「" + p.name + "」已自動重新啟動。");
          petDo("wake");
        }, 3000);
      });
  }

  /* ---------- Command Prompt ---------- */
  var cmd = null, hist = [], hpos = 0;
  function openCmd() {
    closeMenu();
    if (!cmd) {
      cmd = makeDialog("cmd-dlg", "cmd-title", "cmd cmd-type cmd-cur", t("Command Prompt", "命令提示字元"),
        '<div class="cmd-body"><div class="cmd-out" aria-live="polite"></div><form class="cmd-line"><label for="cmd-in">C:\\Robin&gt;</label><input id="cmd-in" autocomplete="off" spellcheck="false" autocapitalize="off" /></form></div>', "");
      cmd.querySelector(".dialog-buttons").remove();
      var input = cmd.querySelector("input");
      cmd.querySelector(".cmd-body").addEventListener("click", function (e) { if (!e.target.closest("a")) input.focus(); });
      cmd.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = input.value.trim(); input.value = "";
        print("C:\\Robin>" + v);
        if (v) { hist.push(v); hpos = hist.length; run(v); }
        cmd.querySelector(".cmd-out").scrollTop = 1e6;
      });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowUp" && hpos > 0) { e.preventDefault(); input.value = hist[--hpos]; }
        else if (e.key === "ArrowDown") { e.preventDefault(); hpos = Math.min(hist.length, hpos + 1); input.value = hist[hpos] || ""; }
      });
      banner();
    }
    cmd.showModal();
    cmd.querySelector("input").focus();
  }
  function print(s, html) {
    var p = document.createElement("p");
    if (html) p.innerHTML = s; else p.textContent = s;
    cmd.querySelector(".cmd-out").appendChild(p);
  }
  function banner() { print("Robin 98 [" + t("Version", "版本") + " 1.0]"); print(t("Type help to see the commands.", "輸入 help 查看可用的指令。")); print(""); }
  var HELP = [
    ["help", t("This list", "這份清單")], ["whoami", t("Who Robin is", "晨瑋是誰")], ["skills", t("Skills", "技能")],
    ["projects", t("Case studies", "精選案例")], ["open 1-6", t("Open a case study", "打開一個案例")], ["bots", t("The AI bots", "AI 機器人")],
    ["contact", t("Where to say hi", "聯絡方式")], ["coffee", t("Make a coffee", "泡杯咖啡")], ["date", t("Today", "今天日期")],
    ["ver", t("Version", "版本")], ["cls", t("Clear the screen", "清除畫面")], ["exit", t("Close", "關閉")]
  ];
  function run(line) {
    var parts = line.split(/\s+/), c = parts[0].toLowerCase(), arg = parts[1];
    if (c === "help" || c === "?") HELP.forEach(function (h) { print(("  " + h[0] + "          ").slice(0, 14) + h[1]); });
    else if (c === "whoami") { print(t("Chen Wei He (Robin)", "何晨瑋（Robin）")); print(text(document.querySelector("#hero .sub"))); }
    else if (c === "skills") skills().forEach(function (s) { print("[" + s[0] + "] " + s[1]); });
    else if (c === "projects" || c === "dir") { cases().forEach(function (n, i) { print("  " + (i + 1) + ". " + n); }); print(t("Type open 1-" + cases().length + " to read one.", "輸入 open 1～" + cases().length + " 打開案例。")); }
    else if (c === "open" || c === "start") {
      var n = parseInt(arg, 10), a = document.querySelector('.ex-node[href="#case-' + n + '"]');
      if (!a) { print(t("Usage: open 1-" + cases().length, "用法：open 1～" + cases().length)); return; }
      print(t("Opening ", "開啟中：") + text(a) + " ..."); setTimeout(function () { cmd.close(); a.click(); }, 400);
    }
    else if (c === "bots") { bots().forEach(function (b, i) { print("  " + (i + 1) + ". " + b); }); print(t("Try them in AI demos: press the buttons in the chat.", "到「AI 示範」按對話框裡的按鈕試試看。")); }
    else if (c === "contact") {
      var li = document.querySelector('.start-menu a[href*="linkedin.com"]'), cv = document.querySelector('.start-menu a[href$=".pdf"]');
      if (li) print('LinkedIn: <a href="' + li.getAttribute("href") + '">' + li.getAttribute("href").replace(/^https:\/\/(www\.)?/, "") + "</a>", true);
      if (cv) print(t("R\u00e9sum\u00e9: ", "履歷：") + '<a href="' + cv.getAttribute("href") + '">' + t("R\u00e9sum\u00e9 (PDF)", "履歷（PDF）") + "</a>", true);
    }
    else if (c === "coffee") { print(t("Brewing... done. The monster is bringing it over.", "沖泡中…… 完成。小怪獸幫你端過去了。")); petDo("happy"); }
    else if (c === "date" || c === "time") print(new Date().toLocaleString(ZH ? "zh-TW" : "en-US", { dateStyle: "full", timeStyle: "short" }));
    else if (c === "ver") print("Robin 98 [" + t("Version", "版本") + " 1.0]");
    else if (c === "cls") { cmd.querySelector(".cmd-out").innerHTML = ""; }
    else if (c === "exit") cmd.close();
    else print(t("'" + parts[0] + "' is not recognized as an internal or external command, operable program or batch file.", "'" + parts[0] + "' 不是內部或外部命令、可執行的程式或批次檔。"));
    print("");
  }

  /* ---------- the spec of this site, as a text file ---------- */
  var SPEC = ZH ? [
    "Robin 98 規格書　v1.0",
    "========================================",
    "",
    "1. 目標",
    "   第一次來的人，在第一個畫面就知道我做什麼；",
    "   往下捲，能看到實際做過的案例，並親手試 AI 機器人。",
    "",
    "2. 使用者與他們要的東西",
    "   - 想快速了解的人：Welcome 的一句話和 3 個數字",
    "   - 想看細節的人：6 個精選案例、5 個可以按的 AI 示範",
    "   - 想聯絡的人：LinkedIn、履歷 PDF",
    "",
    "3. 使用流程",
    "   Welcome → 精選案例 → AI 示範 → 關於我 → 推薦 → 聯絡",
    "   工作列和開始選單可以直接跳到任何一個區塊。",
    "",
    "4. 已定案的決定",
    "   - 一頁式，中英雙語，兩版結構相同",
    "   - 數字只用真實數據",
    "   - 手機版 Welcome 不佔滿第一個畫面，讓人知道下面還有內容",
    "   - 所有連結在原分頁開啟",
    "   - 沒有框架、沒有建置步驟：HTML、CSS、JavaScript",
    "   - 只借 Win98 的風格；圖示與角色原創，字型用開源授權",
    "",
    "5. 驗收條件",
    "   - 所有文字對比達 WCAG AA 4.5:1",
    "   - 320px 寬的手機不出現橫向捲軸",
    "   - 開啟「減少動態效果」時，動畫與桌面寵物都關閉",
    "",
    "6. 版本紀錄",
    "   2026-12-12　灰階線框稿：確定內容與架構",
    "   2026-12-16　Win98 風格第一輪：視窗、工作列、開始選單",
    "   2026-12-17　Welcome 小怪獸、桌面寵物",
    "   2026-12-18　彩蛋：資源回收筒、工作管理員、命令提示字元",
    "   2026-12-18　視窗可從四邊四角縮放，下方視窗不會跟著移動"
  ] : [
    "Robin 98 spec  v1.0",
    "========================================",
    "",
    "1. Goal",
    "   A first-time visitor knows what I do from the first screen.",
    "   Scrolling down shows real case studies and AI bots to try.",
    "",
    "2. Visitors and what they need",
    "   - A quick look: one line and 3 numbers on Welcome",
    "   - The details: 6 case studies, 5 AI demos to press",
    "   - To get in touch: LinkedIn, the r\u00e9sum\u00e9 PDF",
    "",
    "3. Flow",
    "   Welcome -> Selected work -> AI demos -> About -> References -> Contact",
    "   The taskbar and Start menu jump to any section.",
    "",
    "4. Decisions",
    "   - One page, English and Chinese, same structure",
    "   - Real numbers only",
    "   - On phones, Welcome does not fill the first screen,",
    "     so people can see there is more below",
    "   - Every link opens in the same tab",
    "   - No framework, no build step: HTML, CSS, JavaScript",
    "   - Win98 style only; icons and characters are original,",
    "     fonts are open-licensed",
    "",
    "5. Acceptance",
    "   - All text meets WCAG AA contrast (4.5:1)",
    "   - No sideways scrolling on a 320px-wide phone",
    "   - With reduced motion on, animations and the desktop pet are off",
    "",
    "6. History",
    "   2026-12-12  Grey wireframe: content and structure",
    "   2026-12-16  First Win98 round: windows, taskbar, Start menu",
    "   2026-12-17  Welcome monster, desktop pet",
    "   2026-12-18  Easter eggs: Recycle Bin, Task Manager, Command Prompt",
    "   2026-12-18  Resize windows from any edge or corner; the windows below stay put"
  ];
  var spec = null;
  function openSpec() {
    closeMenu();
    if (!spec) {
      spec = makeDialog("spec-dlg", "spec-title", "spec spec-lines spec-pen", t("Spec.txt - Notepad", "規格書.txt - 記事本"),
        '<pre class="spec-text" tabindex="0"></pre>', '<button type="button" class="btn primary" data-act="close">' + t("Close", "關閉") + "</button>");
      spec.querySelector(".spec-text").textContent = SPEC.join("\n");
    }
    spec.showModal();
    spec.querySelector(".spec-text").focus();
  }
  document.querySelectorAll('[data-open="tm"]').forEach(function (b) { b.addEventListener("click", openTm); });
  document.querySelectorAll('[data-open="cmd"]').forEach(function (b) { b.addEventListener("click", openCmd); });
  document.querySelectorAll('[data-open="spec"]').forEach(function (b) { b.addEventListener("click", openSpec); });

  /* ---------- for whoever opens the developer tools ---------- */
  try {
    console.log("%c ", "font-size:1px;padding:33px 39px;background:url(\"" + monsterSvg() + "\") center/78px 66px no-repeat");
    console.log("%c" + t("Hi, engineer! Thanks for looking under the hood.", "嗨，工程師！謝謝你看到這裡。") + "\n%c" +
      t("No framework here: plain HTML, CSS and JavaScript. The pixel art is drawn in code.", "這裡沒有框架，只有 HTML、CSS 和 JavaScript；像素圖都是用程式畫的。"),
      "color:#d77757;font:bold 14px monospace", "color:inherit;font:12px monospace");
  } catch (e) {}
})();
