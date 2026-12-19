/* Robin 98 effects: boot screen, window open animation, tooltips, window controls, display settings (theme) */
(function () {
  var doc = document.documentElement;
  var ZH = /^zh/.test(doc.lang);
  function t(en, zh) { return ZH ? zh : en; }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }


  /* ---------- boot screen (first visit on this browser only; the head script decides) ---------- */
  function runBoot() {
    var boot = document.createElement("div");
    boot.className = "boot";
    boot.setAttribute("aria-hidden", "true");
    boot.innerHTML = '<p class="boot-logo">Robin<b>98</b></p>' +
      '<span class="progress"><span class="progress-fill" style="animation-duration:1100ms"></span></span>' +
      '<p class="boot-skip">' + t("Starting… click or press any key to skip", "啟動中…點一下或按任意鍵略過") + "</p>";
    document.body.appendChild(boot);
    var bootDone = function () {
      if (boot.classList.contains("done")) return;
      boot.classList.add("done");
      doc.classList.remove("booting");
      window.removeEventListener("keydown", bootDone);
      setTimeout(function () { boot.remove(); }, 400);
    };
    boot.addEventListener("click", bootDone);
    window.addEventListener("keydown", bootDone);
    setTimeout(bootDone, 1300);
  }
  if (doc.classList.contains("booting")) {
    try { localStorage.setItem("robin98-booted", "1"); } catch (e) {}
    runBoot();
  }

  /* ---------- windows open as they scroll into view ---------- */
  var windows = $all("main > .window");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.remove("pre-open");
        e.target.classList.add("opened");
        io.unobserve(e.target);
        var w = e.target;
        setTimeout(function () { w.classList.remove("opened"); }, 400); // drop the transition once it has played
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    windows.forEach(function (w) {
      if (w.getBoundingClientRect().top > window.innerHeight) { w.classList.add("pre-open"); io.observe(w); }
    });
  }

  /* ---------- tooltips (extra hints for mouse users; never the only label) ---------- */
  var tip = document.createElement("div");
  tip.className = "tooltip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  document.body.appendChild(tip);
  var tipTimer;
  function hideTip() { clearTimeout(tipTimer); tip.hidden = true; }
  function showTip(el) {
    tip.textContent = el.getAttribute("data-tip");
    tip.style.left = "0px";
    tip.style.top = "0px";
    tip.hidden = false;
    var r = el.getBoundingClientRect();
    var top = r.bottom + 6;
    if (top + tip.offsetHeight > window.innerHeight - 4) top = r.top - tip.offsetHeight - 6;
    var left = Math.min(Math.max(4, r.left), window.innerWidth - tip.offsetWidth - 4);
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  document.addEventListener("mouseover", function (e) {
    var el = e.target.closest && e.target.closest("[data-tip]");
    clearTimeout(tipTimer);
    if (!el) { tip.hidden = true; return; }
    tipTimer = setTimeout(function () { showTip(el); }, 500);
  });
  window.addEventListener("scroll", hideTip, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hideTip(); });
  document.addEventListener("mousedown", hideTip);

  var TIPS = { "ctl-min": t("Minimize", "最小化"), "ctl-max": t("Maximize", "最大化"), "ctl-close": t("Close", "關閉") };
  var RESTORE = t("Restore", "還原");
  // the minimize / maximize button turns into "Restore" while that state is on
  function syncTips(w) {
    var mn = w.querySelector(".ctl-min"), mx = w.querySelector(".ctl-max");
    if (mn) mn.setAttribute("data-tip", w.classList.contains("minimized") ? RESTORE : TIPS["ctl-min"]);
    if (mx) mx.setAttribute("data-tip", w.classList.contains("maximized") ? RESTORE : TIPS["ctl-max"]);
  }
  $all(".title-bar .ctl").forEach(function (c) {
    Object.keys(TIPS).forEach(function (k) { if (c.classList.contains(k)) c.setAttribute("data-tip", TIPS[k]); });
  });
  var startBtn = document.querySelector(".start-btn");
  if (startBtn) startBtn.setAttribute("data-tip", t("Open the start menu", "開啟開始選單"));
  $all(".task-btn, .desk-icon").forEach(function (a) { a.setAttribute("data-tip", a.textContent.trim()); });
  var clock = document.querySelector(".clock");
  function dateTip() {
    if (clock) clock.setAttribute("data-tip", new Date().toLocaleDateString(ZH ? "zh-TW" : "en-US",
      { weekday: "long", year: "numeric", month: "long", day: "numeric" }));
  }
  dateTip();
  setInterval(dateTip, 60000);

  /* ---------- window controls: minimize, maximize, close, drag and resize (tablets and computers, mouse or finger).
     Phones (narrow, or short like a phone on its side) keep only close; the Welcome window has no buttons there. ---------- */
  var wide = window.matchMedia("(min-width: 761px) and (min-height: 500px)");
  var taskbarEl = document.querySelector(".taskbar");
  function parseShift(w) {
    var m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(w.style.transform || "");
    return { x: m ? +m[1] : 0, y: m ? +m[2] : 0 };
  }
  // left edge allowed for a box of this width: fully inside the browser (or flush both sides if wider)
  function clampX(left, width) {
    var vw = document.documentElement.clientWidth;
    return width <= vw ? Math.min(Math.max(left, 0), vw - width) : Math.min(Math.max(left, vw - width), 0);
  }
  // top edge: never above the browser; bottom stops at the taskbar (tall windows: title bar stays above it)
  function clampY(top, height, barH) {
    var avail = window.innerHeight - (taskbarEl ? taskbarEl.offsetHeight : 0);
    var max = height <= avail ? avail - height : avail - barH;
    return Math.min(Math.max(top, 0), Math.max(max, 0));
  }
  /* custom size from the resize edges: --rw / --rh + .resized. --slot-h is the height the window took in the page
     before; the CSS keeps that as its footprint (margin makes up the difference), so the windows below never move */
  var MIN_W = 320, MIN_H = 160;
  // demos.js / player.js lock some heights to the current width; this asks them to measure again (synchronously)
  function relayout() { window.dispatchEvent(new Event("robin98-relayout")); }
  function clearSize(w) {
    if (!w.classList.contains("resized")) return;
    w.classList.remove("resized");
    ["--rw", "--rh", "--slot-h", "--mh"].forEach(function (p) { w.style.removeProperty(p); });
    relayout();   // locks taken at the custom width would keep the window too tall
  }
  // a resized window rolls up in place: same left/top and width, and it keeps its slot (--mh = rolled-up height,
  // so the margin can make up the rest). Without this it would snap to full width and its buttons would jump away.
  function rollUp(w) {
    if (!w.classList.contains("resized") || !w.classList.contains("minimized")) return;
    w.style.removeProperty("--mh");
    w.style.setProperty("--mh", w.getBoundingClientRect().height + "px");
  }
  // rect, not offsetHeight: offsetHeight rounds, and 0.4px off would nudge everything below
  function slotH(w) { return w.getBoundingClientRect().height + (parseFloat(getComputedStyle(w).marginBottom) || 0); }
  function px(n) { return Math.round(n * 100) / 100; }   // no 1e-14 style numbers: parseShift reads these back
  // after a resize, pull dragged windows back inside (left / right)
  function refit() {
    var sized = windows.filter(function (w) { return w.classList.contains("resized"); });
    sized.forEach(function (w) {
      if (!wide.matches || /\b(closed|maximized)\b/.test(w.className)) clearSize(w);
    });
    sized = sized.filter(function (w) { return w.classList.contains("resized"); });
    if (sized.length) {
      // the page reflowed: measure each slot as the window would be now, un-resized, open, with its locks at that width
      var rolled = sized.map(function (w) { return w.classList.contains("minimized"); });
      sized.forEach(function (w) { w.classList.remove("resized", "minimized"); });
      relayout();
      var hs = sized.map(slotH), vw = document.documentElement.clientWidth;
      sized.forEach(function (w, i) {
        if (parseFloat(w.style.getPropertyValue("--rw")) > vw) w.style.setProperty("--rw", vw + "px");
        w.style.setProperty("--slot-h", hs[i] + "px");
        w.classList.add("resized");
        if (rolled[i]) w.classList.add("minimized");
      });
      relayout();
      sized.forEach(rollUp);
    }
    windows.forEach(function (w) {
      if (!w.style.transform) return;
      if (!wide.matches) { w.style.transform = ""; w.style.zIndex = ""; return; }
      var s = parseShift(w), rect = w.getBoundingClientRect();
      var left = clampX(rect.left, rect.width);
      if (left !== rect.left) w.style.transform = "translate(" + (s.x + left - rect.left) + "px, " + s.y + "px)";
    });
  }
  window.addEventListener("resize", refit);
  var zTop = 20;
  var tray = document.querySelector(".tray");
  var restoreBtn = document.createElement("button");
  restoreBtn.type = "button";
  restoreBtn.className = "btn restore-btn";
  restoreBtn.textContent = t("Restore windows", "還原視窗");
  restoreBtn.setAttribute("data-tip", t("Bring back every closed or minimized window", "把關掉或縮小的視窗全部叫回來"));
  restoreBtn.hidden = true;
  if (tray) tray.parentNode.insertBefore(restoreBtn, tray);
  function syncRestore() {
    windows.forEach(syncTips);
    // layout changed: show any window still waiting for its open animation
    windows.forEach(function (w) { w.classList.remove("pre-open"); });
    restoreBtn.hidden = !windows.some(function (w) { return w.classList.contains("minimized") || w.classList.contains("closed"); });
    relayout();   // a window may be showing again: height locks skipped while it was hidden are measured now
  }
  // maximize / un-maximize put the window back in its page slot, which may be out of view: bring its title bar in
  function showBar(w) {
    var bar = w.querySelector(".title-bar"), r = bar && bar.getBoundingClientRect();
    if (!r || !r.height) return;
    var bottom = window.innerHeight - (taskbarEl ? taskbarEl.offsetHeight : 0);
    if (r.top >= 0 && r.bottom <= bottom) return;   // already in view: don't scroll
    w.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });   // lands at section.window's scroll-margin-top
  }
  // every window back as it started: not minimized, maximized, closed or dragged
  function resetWindows() {
    windows.forEach(function (w) {
      w.classList.remove("minimized", "closed", "maximized");
      clearSize(w);
      w.style.transform = "";
      w.style.zIndex = "";
    });
    syncRestore();
  }
  window.addEventListener("robin98-refresh", resetWindows);   // desktop menu > Refresh (extras.js)
  restoreBtn.addEventListener("click", function () {
    resetWindows();
    hideTip();
    var main = document.getElementById("main");
    if (main) main.focus();
  });
  function restore(id) {
    var w = id && document.getElementById(id);
    if (w && w.classList.contains("window")) w.classList.remove("minimized", "closed");
    syncRestore();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) restore(a.getAttribute("href").slice(1));
  }, true);
  window.addEventListener("hashchange", function () { restore(location.hash.slice(1)); });

  windows.forEach(function (w) {
    var bar = w.querySelector(".title-bar");
    if (!bar) return;
    bar.addEventListener("click", function (e) {
      var c = e.target.closest(".ctl");
      if (!c) return;
      if (!wide.matches) {   // phone: close only
        if (!c.classList.contains("ctl-close")) return;
        w.classList.add("closed"); syncRestore(); return;
      }
      if (c.classList.contains("ctl-min")) w.classList.toggle("minimized");
      else if (c.classList.contains("ctl-max")) {
        // maximize opens a rolled-up window too (a maximized title bar alone looked like the content had vanished)
        if (w.classList.toggle("maximized")) w.classList.remove("minimized");
        w.style.transform = ""; clearSize(w);
      }
      else if (c.classList.contains("ctl-close")) w.classList.add("closed");
      rollUp(w);
      syncRestore();
      if (c.classList.contains("ctl-max")) showBar(w);
      if (!tip.hidden) showTip(c);
      hideTip();
    });
    var drag = null;
    bar.addEventListener("pointerdown", function (e) {
      if (!wide.matches || e.button !== 0 || !e.isPrimary || e.target.closest(".ctl")) return;
      w.classList.remove("pre-open", "opened");   // measure the real size, not a mid-animation one
      var s = parseShift(w);
      drag = { x: e.clientX, y: e.clientY, bx: s.x, by: s.y, rect: w.getBoundingClientRect(), barH: bar.offsetHeight };
      w.classList.add("dragging");
      w.style.zIndex = ++zTop;
      e.preventDefault();
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var mx = e.clientX, my = e.clientY;
      // the window stays inside the browser on every side and stops at the taskbar
      var left = clampX(drag.rect.left + mx - drag.x, drag.rect.width);
      var top = clampY(drag.rect.top + my - drag.y, drag.rect.height, drag.barH);
      w.style.transform = "translate(" + (drag.bx + left - drag.rect.left) + "px, " + (drag.by + top - drag.rect.top) + "px)";
    });
    /* resize: 4 edges + 4 corners. The opposite side stays put on screen; left / top moves go into the translate */
    var rs = null;
    "n s e w ne nw se sw".split(" ").forEach(function (d) {
      var z = document.createElement("span");
      z.className = "rz rz-" + d;
      z.setAttribute("aria-hidden", "true");
      z.addEventListener("pointerdown", function (e) {
        if (!wide.matches || e.button !== 0 || !e.isPrimary) return;
        w.classList.remove("pre-open", "opened");
        var r = w.getBoundingClientRect();
        if (!w.classList.contains("resized")) { w.style.setProperty("--slot-h", slotH(w) + "px"); w.natW = r.width; w.natH = r.height; }
        // never forces a jump: a window that starts under the minimum (Contact) can go back to its own size, not below
        rs = { d: d, x: e.clientX, y: e.clientY, l: r.left, t: r.top, r: r.right, b: r.bottom,
          minW: Math.min(MIN_W, w.natW || r.width), minH: Math.min(MIN_H, w.natH || r.height) };
        place(r.left, r.top, r.width, r.height);
        w.classList.add("dragging");
        w.style.zIndex = ++zTop;
        doc.classList.add("rz-busy");   // iframes / text can't take the mouse mid-gesture
        doc.style.cursor = getComputedStyle(z).cursor;
        e.preventDefault();
        e.stopPropagation();
      });
      w.appendChild(z);
    });
    // size it, then shift it so its top-left lands on (L, T) whatever its slot does
    function place(L, T, W, H) {
      w.classList.add("resized");
      w.style.setProperty("--rw", px(W) + "px");
      w.style.setProperty("--rh", px(H) + "px");
      var s = parseShift(w), r = w.getBoundingClientRect();
      w.style.transform = "translate(" + px(s.x + L - r.left) + "px, " + px(s.y + T - r.top) + "px)";
    }
    window.addEventListener("pointermove", function (e) {
      if (!rs) return;
      if (!(e.buttons & 1)) { endDrag(); return; }   // released somewhere we never heard about: don't leave the page unclickable
      var d = rs.d, dx = e.clientX - rs.x, dy = e.clientY - rs.y;
      var vw = document.documentElement.clientWidth, avail = window.innerHeight - (taskbarEl ? taskbarEl.offsetHeight : 0);
      var L = rs.l, T = rs.t, R = rs.r, B = rs.b;
      // only the edges being moved are clamped: inside the browser, not under the taskbar
      if (/e/.test(d)) R = Math.max(Math.min(R + dx, vw), L + rs.minW);
      if (/w/.test(d)) L = Math.min(Math.max(L + dx, 0), R - rs.minW);
      if (/s/.test(d)) B = Math.max(Math.min(B + dy, avail), T + rs.minH);
      if (/n/.test(d)) T = Math.min(Math.max(T + dy, 0), B - rs.minH);
      place(L, T, R - L, B - T);
    });
    function endDrag() {
      if (rs) { rs = null; doc.classList.remove("rz-busy"); doc.style.cursor = ""; w.classList.remove("dragging"); relayout(); }
      if (!drag) return;
      drag = null;
      w.classList.remove("dragging");
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("blur", endDrag);   // mouse released outside the browser
    bar.addEventListener("dblclick", function (e) {
      if (!wide.matches || e.target.closest(".ctl")) return;
      w.style.transform = "";   // double-click the title bar: back to where it was, at its own size
      clearSize(w);
    });
  });
  function syncDrag() { windows.forEach(function (w) { w.classList.toggle("can-drag", wide.matches); }); refit(); }
  syncDrag();
  if (wide.addEventListener) wide.addEventListener("change", syncDrag);

  /* ---------- display settings: Robin 98 or wireframe (a third look is marked coming soon) ---------- */
  var dlg = null;
  var WIREFRAME = ZH ? "../wireframe/zh/index.html" : "wireframe/index.html";   // nothing is saved: it is for this view only
  function buildDialog() {
    dlg = document.createElement("dialog");
    dlg.className = "window";
    dlg.setAttribute("aria-labelledby", "display-title");
    dlg.innerHTML =
      '<div class="title-bar"><h2 class="title-bar-text" id="display-title"><span class="mi mi-hero" aria-hidden="true"></span>' +
        t("Display settings", "顯示設定") + '</h2>' +
        '<div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-act="cancel" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
      '<div class="dialog-body">' +
        '<div class="monitor hero-art" aria-hidden="true"></div>' +
        '<fieldset class="group"><legend>' + t("Look", "外觀") + "</legend>" +
          '<label class="radio"><input type="radio" name="theme" value="98" /> ' + t("Robin 98 (retro)", "Robin 98（復古）") + "</label>" +
          '<label class="radio"><input type="radio" name="theme" value="wire" /> ' + t("Wireframe (how this site was planned)", "線框稿（這個網站的規劃稿）") + "</label>" +
          '<label class="radio disabled"><input type="radio" name="theme" value="night" disabled aria-describedby="soon-note" /> ' + t("Night", "夜間") +
            ' <span class="soon" id="soon-note">' + t("Coming soon", "即將推出") + "</span></label>" +
        "</fieldset>" +
        "<fieldset class=\"group\"><legend>" + t("Desktop pet", "桌面寵物") + "</legend>" +
          "<label class=\"check\"><input type=\"checkbox\" name=\"pet\" /> " + t("Let the Welcome monster roam the taskbar", "讓 Welcome 的小怪獸在工作列上散步") + "</label>" +
        "</fieldset>" +
      "</div>" +
      '<div class="dialog-buttons">' +
        '<button type="button" class="btn primary" data-act="ok">' + t("OK", "確定") + "</button>" +
        '<button type="button" class="btn" data-act="cancel">' + t("Cancel", "取消") + "</button>" +
        '<button type="button" class="btn" data-act="apply">' + t("Apply", "套用") + "</button>" +
      "</div>";
    document.body.appendChild(dlg);
    dlg.addEventListener("change", function () { dlg.classList.toggle("pv-wire", chosen() === "wire"); });
    function chosen() { var r = dlg.querySelector('input[name="theme"]:checked'); return r ? r.value : "98"; }
    function apply() {
      var pet = dlg.querySelector("input[name=pet]").checked;
      try { localStorage.setItem("robin98-pet", pet ? "on" : "off"); } catch (e) {}
      window.dispatchEvent(new Event("robin98-pet"));
      if (chosen() === "wire") { window.dispatchEvent(new CustomEvent("robin98-found", { detail: "wire" })); location.href = WIREFRAME; }
    }
    dlg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "apply") apply();
      else if (act === "ok") { apply(); dlg.close(); }
      else dlg.close();
    });
  }
  function openDisplay() {
    if (!dlg) buildDialog();
    dlg.querySelector('input[value="98"]').checked = true;
    dlg.classList.remove("pv-wire");
    var petOff = false; try { petOff = localStorage.getItem("robin98-pet") === "off"; } catch (e) {}
    dlg.querySelector("input[name=pet]").checked = !petOff;
    var menu = document.getElementById("start-menu");
    if (menu && !menu.hidden) {
      menu.hidden = true;
      if (startBtn) startBtn.setAttribute("aria-expanded", "false");
      if (history.state && history.state.r98start) history.back();
    }
    dlg.showModal();
    dlg.querySelector('input[name="theme"]:checked').focus();
  }
  $all('[data-open="display"]').forEach(function (b) { b.addEventListener("click", openDisplay); });

  /* ---------- easter egg: the NSFW folder floods the screen with pop-ups, then "crashes" ---------- */
  var POPS = [
    [t("Robin 98 security alert", "Robin 98 安全警告"), t("This folder is called NSFW. Open it anyway?", "這個資料夾叫 NSFW，還是要打開嗎？"), "warn", [t("Yes", "是"), t("No", "否")]],
    [t("Are you sure?", "你確定嗎？"), t("Did you really expect something in here?", "你真的以為裡面有東西嗎？"), "info", [t("OK", "確定")]],
    ["NSFW.exe", t("NSFW.exe is not responding.", "NSFW.exe 沒有回應。"), "err", [t("Close", "關閉"), t("Wait", "等待")]],
    [t("Opening…", "開啟中…"), t("Opening 999 windows. Please wait.", "正在打開 999 個視窗，請稍候。"), "info", [t("Cancel", "取消")]],
    [t("Low memory", "記憶體不足"), t("Not enough memory. Try closing a few cows.", "記憶體不足，請關掉幾頭乳牛。"), "warn", [t("OK", "確定")]],
    [t("Download", "下載"), t("A UFO is downloading this folder.", "飛碟正在下載這個資料夾。"), "info", [t("OK", "確定"), t("Cancel", "取消")]],
    [t("Please wait", "請稍候"), t("Please wait while nothing happens.", "請稍候，什麼事都不會發生。"), "info", [t("OK", "確定")]],
    [t("Error", "錯誤"), t("Too many windows. Opening more windows to fix it.", "視窗太多了，正在打開更多視窗來修復。"), "err", [t("OK", "確定")]]
  ];
  var egging = false;
  function popup(layer, x, y, n) {   // returns the new pop-up
    var p = POPS[n % POPS.length];
    var w = document.createElement("div");
    w.className = "window egg-pop";
    w.style.left = x + "px";
    w.style.top = y + "px";
    var btns = p[3].map(function (b, i) { return '<span class="btn' + (i ? "" : " primary") + '">' + b + "</span>"; }).join("");
    w.innerHTML = '<div class="title-bar"><p class="title-bar-text">' + p[0] + '</p><div class="title-bar-controls"><span class="ctl ctl-close"></span></div></div>' +
      '<div class="msgbox-body"><span class="msgbox-icon ' + p[2] + '">' + (p[2] === "info" ? "i" : p[2] === "err" ? "×" : "!") + "</span><p>" + p[1] + "</p></div>" +
      '<div class="egg-buttons">' + btns + "</div>";
    layer.appendChild(w);
    return w;
  }
  function crash(layer) {
    var bsod = document.createElement("div");
    bsod.className = "bsod";
    bsod.setAttribute("role", "alertdialog");
    bsod.setAttribute("aria-modal", "true");
    bsod.setAttribute("aria-label", t("Robin 98 error screen (a joke)", "Robin 98 錯誤畫面（玩笑）"));
    bsod.tabIndex = -1;
    bsod.innerHTML = '<div class="bsod-text"><p class="bsod-title"><span>Robin 98</span></p>' +
      "<p>" + t("Too many windows are open. To continue:", "開啟太多視窗了。要繼續：") + "</p>" +
      "<p>" + t("Click or press any key to restart Robin 98.", "點一下或按任意鍵，重新啟動 Robin 98。") + "</p>" +
      "<p>" + t("Nothing is lost. This is just a joke.", "不會遺失任何東西，這只是個玩笑。") + "</p>" +
      "<p>" + t("Error", "錯誤代碼") + ": 98 : N5FW : M00</p>" +
      '<p class="bsod-go">' + t("Press any key to continue", "按任意鍵繼續") + ' <span class="bsod-cursor">_</span></p></div>';
    document.body.appendChild(bsod);
    if (layer) layer.remove();
    bsod.focus();
    var armed = false;
    setTimeout(function () { armed = true; }, 500);            // ignore the click that is still happening
    function restart(e) {
      if (!armed) return;
      if (e) e.preventDefault();
      bsod.removeEventListener("click", restart);
      window.removeEventListener("keydown", restart, true);
      doc.classList.add("booting");
      window.scrollTo(0, 0);
      runBoot();                                            // back through the start-up screen
      bsod.remove();
      egging = false;
      var main = document.getElementById("main");
      setTimeout(function () { if (main) main.focus({ preventScroll: true }); }, 1400);
    }
    bsod.addEventListener("click", restart);
    window.addEventListener("keydown", restart, true);
  }
  function nsfw() {
    if (egging) return;
    egging = true;
    window.dispatchEvent(new CustomEvent("robin98-found", { detail: "nsfw" }));
    hideTip();
    if (reduce) { crash(null); return; }                     // no flood of moving windows
    var layer = document.createElement("div");
    layer.className = "egg-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    // pop-ups are drawn at 1.5x; keep opening cascades until every part of the screen is covered
    var vw = window.innerWidth, vh = window.innerHeight, S = 1.5, pw = 300 * S, ph = 150 * S, STEP = 22 * S;
    var CELL = 40, cols = Math.ceil(vw / CELL), rows = Math.ceil(vh / CELL), covered = {}, left = cols * rows;
    function cover(el) {   // mark the screen cells this pop-up really covers (its drawn size)
      var b = el.getBoundingClientRect(), x = b.left, y = b.top;
      pw = b.width; ph = b.height;
      for (var cx = Math.max(0, Math.ceil(x / CELL)); cx < Math.min(cols, Math.floor((x + pw) / CELL)); cx++)
        for (var cy = Math.max(0, Math.ceil(y / CELL)); cy < Math.min(rows, Math.floor((y + ph) / CELL)); cy++)
          if (!covered[cx + "," + cy]) { covered[cx + "," + cy] = 1; left--; }
    }
    function openCell() {
      var free = [];
      for (var cx = 0; cx < cols; cx++) for (var cy = 0; cy < rows; cy++) if (!covered[cx + "," + cy]) free.push([cx, cy]);
      return free[Math.floor(Math.random() * free.length)];
    }
    var n = 0, k = 0, stack = 0, sx = 0, sy = 0, extra = 6, t0 = Date.now(), done = false;
    function finish() { if (!done) { done = true; setTimeout(function () { crash(layer); }, 400); } }
    function next() {   // a tick opens a growing batch; the crash comes within 5 s however big the screen is
      var spent = Date.now() - t0, batch = 1 + Math.floor(spent / 500);
      for (var b = 0; b < batch && !done; b++) one();
      if (!done && spent >= 4300) finish();
      if (!done) setTimeout(next, 40);
    }
    // last check: look for any spot still showing the page and drop a pop-up on it
    var de = document.documentElement;
    function holes() {
      var out = [];
      for (var x = 6; x < de.clientWidth; x += 24) for (var y = 6; y < de.clientHeight; y += 24) {
        var e = document.elementFromPoint(x, y);
        if (e && !e.closest(".egg-pop")) out.push([x, y]);
      }
      return out;
    }
    function patch() {
      var h = holes();
      if (!h.length) { finish(); return; }
      for (var i = 0; i < h.length && i < 6; i++) {
        var p = h[Math.floor(Math.random() * h.length)];
        var el = popup(layer, Math.round(p[0] - pw * (.2 + Math.random() * .6)), Math.round(p[1] - ph * (.2 + Math.random() * .6)), n++);
        el.style.animation = "none";
      }
    }
    function one() {
      if (left <= 0 && k === 0 && extra-- <= 0) { patch(); return; }
      if (k === 0) {                                         // new cascade, aimed at a spot still showing the page
        var cell = left > 0 ? openCell() : [Math.random() * cols, Math.random() * rows];
        stack = 4 + Math.floor(Math.random() * 5);
        sx = Math.min(Math.max(cell[0] * CELL - Math.random() * pw * .6, -pw / 3), vw - pw * .6);
        sy = Math.min(Math.max(cell[1] * CELL - Math.random() * ph * .6, -ph / 3), vh - ph * .6);
      }
      var x = Math.round(sx + k * STEP), y = Math.round(sy + k * STEP);
      var el = popup(layer, x, y, n);
      el.style.animation = "none";                           // measure at full size, then play the pop
      cover(el);
      el.style.animation = "";
      n++; k = (k + 1) % stack;
    }
    next();
  }
  /* NSFW folder dodges the mouse for 4-7 s of trying, moving straight left/right/up/down, then lets itself be clicked.
     Keyboard and touch are never blocked. Registered before the egg handler so it can stop the click. */
  $all('.desktop-icons [data-egg="nsfw"]').forEach(function (b) {   // only the desktop folder runs; the taskbar one on phones does not
    if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var dx = 0, dy = 0, start = 0, giveUp = 0, lastNear = 0, lastMove = 0, tired = false, STEP = 64, NEAR = 30;
    var home = b.closest(".desktop-icons"), back;
    // while it is away from its spot it sits above every window (below the taskbar and start menu);
    // 20 s after the last chase it walks back home by itself
    function reset() {
      clearTimeout(back);
      dx = dy = 0; start = 0; tired = false; b.classList.remove("tired"); b.style.transform = "";
      setTimeout(function () { if (!dx && !dy && home) home.classList.remove("egg-away"); }, 700);
    }
    function later() { clearTimeout(back); back = setTimeout(reset, 20000); }
    function pos() {                                    // where the folder is heading (not mid-transition)
      var r = b.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(b).transform);
      return { left: r.left - m.m41 + dx, top: r.top - m.m42 + dy, width: r.width, height: r.height, right: r.right - m.m41 + dx, bottom: r.bottom - m.m42 + dy };
    }
    function near(x, y) {
      var r = pos();
      return x > r.left - NEAR && x < r.right + NEAR && y > r.top - NEAR && y < r.bottom + NEAR ? r : null;
    }
    function dodge(x, y, r) {
      var now = Date.now();
      if (!start || now - lastNear > 3000) { start = now; giveUp = 4000 + Math.random() * 3000; }
      lastNear = now;
      if (now - start > giveUp) { tired = true; b.classList.add("tired"); return; }
      if (now - lastMove < 170) return;
      lastMove = now;
      var maxX = Math.min(innerWidth - 8, 560);              // free to run across the left part of the screen
      var bar = document.querySelector(".taskbar"), maxY = (bar ? bar.getBoundingClientRect().top : innerHeight) - 8;
      var ax = r.left + r.width / 2 - x, ay = r.top + r.height / 2 - y;        // away from the pointer
      var moves = [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]].filter(function (m) {
        var L = r.left + m[0], T = r.top + m[1];
        return L >= 4 && L + r.width <= maxX && T >= 8 && T + r.height <= maxY;
      });
      if (!moves.length) return;
      moves.sort(function (p, q) { return (q[0] * ax + q[1] * ay) - (p[0] * ax + p[1] * ay) + (Math.random() - .5) * STEP * 20; });
      dx += moves[0][0]; dy += moves[0][1];
      if (home) home.classList.add("egg-away");
      later();
      b.style.transform = "translate(" + dx + "px," + dy + "px)";
    }
    document.addEventListener("mousemove", function (e) {
      if (tired || !b.offsetParent) return;
      var r = near(e.clientX, e.clientY);
      if (r) dodge(e.clientX, e.clientY, r);
    });
    document.addEventListener("mousemove", function (e) { if (tired && (dx || dy) && near(e.clientX, e.clientY)) later(); });
    b.addEventListener("click", function (e) {
      if (e.detail === 0) return;                                              // keyboard: always opens
      if (!tired) { e.preventDefault(); e.stopImmediatePropagation(); dodge(e.clientX, e.clientY, pos()); return; }
      setTimeout(reset, 600);
    });
  });
  /* touch screens: tapping the NSFW folder swaps it with a nearby icon (at most two rows away, on screen), 2-4 times,
     then it pants and lets itself be opened. Phones: any tile in the Start screen; tablets: the desktop icons.
     Only the visual order changes (CSS order), so keyboard and screen-reader order stay the same. Keyboard never blocked.
     The Recycle Bin and the Start headers never move. */
  function nsfwHop(b, box, slot, items, active, onArm) {
    var hops = 0, need = 0, last = null, guard = 0, orig = items.concat(slot).map(function (el) { return [el, el.style.getPropertyValue("--o")]; });
    function reset() {
      hops = 0; need = 2 + Math.floor(Math.random() * 3); last = null; b.classList.remove("tired");
      orig.forEach(function (p) { p[0].style.setProperty("--o", p[1]); });
    }
    reset();
    box.addEventListener("click", function (e) {         // a tile that just slid under the finger does not fire
      if (Date.now() < guard && !b.contains(e.target)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    b.addEventListener("click", function (e) {
      if (e.detail === 0 || !active()) return;
      if (hops >= need) { setTimeout(reset, 600); return; }
      var r = slot.getBoundingClientRect(), view = box.getBoundingClientRect(), bar = document.querySelector(".taskbar");
      var bottom = Math.min(view.bottom, bar ? bar.getBoundingClientRect().top : innerHeight, innerHeight), top = Math.max(view.top, 0);
      var pool = items.filter(function (el) {
        if (el === slot || el === last) return false;
        var q = el.getBoundingClientRect();
        return q.height && q.top >= top && q.bottom <= bottom && Math.abs(q.top - r.top) <= r.height * 2.2;
      });
      if (!pool.length) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var other = pool[Math.floor(Math.random() * pool.length)], o = slot.style.getPropertyValue("--o");
      slot.style.setProperty("--o", other.style.getPropertyValue("--o")); other.style.setProperty("--o", o);
      last = other; guard = Date.now() + 300;
      [slot, other].forEach(function (el) { el.classList.remove("hop-flash"); void el.offsetWidth; el.classList.add("hop-flash"); });
      setTimeout(function () { slot.classList.remove("hop-flash"); other.classList.remove("hop-flash"); }, 500);
      if (++hops >= need) b.classList.add("tired");
      if (onArm) onArm(reset);
    });
    return reset;
  }
  if (!reduce) (function () {
    var phone = window.matchMedia("(max-width: 760px), (max-height: 499px)");
    var menu = document.getElementById("start-menu"), sb = menu && menu.querySelector('[data-egg="nsfw"]');
    if (sb) {
      var tiles = Array.prototype.filter.call(menu.querySelectorAll("li[style]"), function (li) {
        return !li.classList.contains("sm-h") && !li.querySelector('[data-open="bin"]') && li !== sb.parentNode;
      });
      var resetMenu = nsfwHop(sb, menu, sb.parentNode, tiles, function () { return phone.matches; });
      new MutationObserver(function () { if (menu.hidden) resetMenu(); }).observe(menu, { attributes: true, attributeFilter: ["hidden"] });
    }
    var desk = document.querySelector(".desktop-icons"), db = desk && desk.querySelector('[data-egg="nsfw"]');
    var mouse = window.matchMedia("(hover: hover) and (pointer: fine)"), wideQ = window.matchMedia("(min-width: 761px) and (min-height: 500px)");
    if (db) {
      var icons = $all(".desktop-icons .desk-icon");
      icons.forEach(function (el, i) { el.style.setProperty("--o", i); });
      var idle;
      nsfwHop(db, desk, db, icons.filter(function (el) { return el !== db && !el.matches('[data-open="bin"]'); }),
        function () { return wideQ.matches && !mouse.matches; },
        function (reset) { clearTimeout(idle); idle = setTimeout(reset, 20000); });
    }
  })();
  /* the other desktop icons do their little move now and then */
  (function () {
    var list = $all(".desktop-icons .desk-icon:not([data-egg])");
    var contact = $all("#contact .icon-links a");
    if (reduce) return;
    (function tick() {
      setTimeout(function () {
        var pool = list.filter(function (e) { return e.offsetParent; }).concat(contact.filter(function (e) { return e.offsetParent; }));
        if (pool.length && !document.hidden) {
          var i = pool[Math.floor(Math.random() * pool.length)];
          i.classList.add("act");
          setTimeout(function () { i.classList.remove("act"); }, 2600);
        }
        tick();
      }, 5000 + Math.random() * 6000);
    })();
  })();
  /* three "are you sure?" boxes before the flood; giving up at any step ends it with a small note */
  var ASKS = [
    [t("Robin 98 security alert", "Robin 98 安全警告"), "warn", t("This folder is not safe for work. Better not.", "這個資料夾不適合在上班時間打開，建議你別看。"), t("OK, I won\u2019t", "好，不看了"), t("I want to see", "我要看")],
    [t("Confirm", "確認"), "info", t("Do you really want to know what\u2019s inside?", "你真的想知道裡面是什麼？"), t("Never mind", "算了"), t("I really do", "真的想")],
    [t("Final warning", "最後確認"), "warn", t("Open it no matter what? At your own risk.", "無論如何都要打開？後果自負。"), t("I give up", "我放棄"), t("Open it anyway", "無論如何都要")]
  ];
  var fine = !reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  // tells the desktop pet (pet.js) how the NSFW story goes; true when the pet took over the reply
  function eggEvent(stage) { return !window.dispatchEvent(new CustomEvent("robin98-egg", { detail: stage, cancelable: true })); }
  function wise() {
    var n = document.createElement("div");
    n.className = "egg-toast"; n.setAttribute("role", "status");
    n.textContent = t("Wise choice.", "明智的選擇。");
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 2000);
  }
  function ask(step) {
    if (egging) return;
    hideTip();
    var q = ASKS[step];
    var d = document.createElement("dialog");
    d.className = "window egg-ask egg-ask-" + (step + 1);
    d.setAttribute("role", "alertdialog");
    d.setAttribute("aria-labelledby", "egg-ask-t");
    d.setAttribute("aria-describedby", "egg-ask-p");
    d.innerHTML = '<div class="title-bar"><p class="title-bar-text" id="egg-ask-t">' + q[0] + '</p><div class="title-bar-controls"><button type="button" class="ctl ctl-close ctl-btn" data-act="no" aria-label="' + t("Close", "關閉") + '"></button></div></div>' +
      '<div class="msgbox-body"><span class="msgbox-icon ' + q[1] + '" aria-hidden="true">' + (q[1] === "info" ? "?" : "!") + '</span><p id="egg-ask-p">' + q[2] + "</p></div>" +
      '<div class="egg-buttons"><button type="button" class="btn primary" data-act="no">' + q[3] + '</button><button type="button" class="btn egg-yes" data-act="yes">' + q[4] + "</button></div>";
    document.body.appendChild(d);
    var yes = d.querySelector(".egg-yes"), dodges = 0, home;
    // the "go on" button hops away from the pointer twice, then comes back and stays
    if (fine) yes.addEventListener("mouseenter", function () {
      if (dodges >= 2) return;
      dodges++;
      clearTimeout(home);
      var spots = [[-150, -46], [60, -50], [-90, 40]];
      var p = spots[(dodges + step) % spots.length];
      yes.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
      home = setTimeout(function () { yes.style.transform = ""; }, 800);
    });
    function end(go) {
      clearTimeout(home);
      d.close(); d.remove();
      if (!go) { if (!eggEvent("giveup")) wise(); return; }
      if (step < ASKS.length - 1) ask(step + 1); else { eggEvent("go"); nsfw(); }
    }
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (b) end(b.dataset.act === "yes");
    });
    d.addEventListener("cancel", function (e) { e.preventDefault(); end(false); });   // Esc = give up
    d.showModal();
    d.querySelector(".btn.primary").focus();
    eggEvent("ask" + step);
  }
  $all('[data-egg="nsfw"]').forEach(function (b) { b.addEventListener("click", function () { ask(0); }); });
})();

/* ---------- AI demos landscape: clouds and grass in CSS; cow, birds and a UFO in JS ---------- */
(function () {
  var scene = document.querySelector(".scene");
  if (!scene || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ground = scene.querySelector(".ground");
  var live = false, started = false;
  var cowBusy = false, cowQueued = false, ufoBusy = false;
  var grazes = 0, abductAt = 2 + Math.floor(Math.random() * 2);   // the UFO comes on the 2nd or 3rd visit
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function W() { return scene.clientWidth; }
  function H() { return scene.clientHeight; }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        live = e.isIntersecting;
        scene.classList.toggle("live", live);
        if (live && !started) { started = true; begin(); }
      });
    }).observe(scene);
  } else { live = true; scene.classList.add("live"); started = true; begin(); }

  // an actor is a sprite moved with transform; sprites face left, so heading right flips them
  function make(cls) {
    var el = document.createElement("span");
    el.className = "actor " + cls;
    scene.appendChild(el);
    el.st = { x: 0, y: 0, f: 1, k: 1 };
    return el;
  }
  function paint(el) {
    var s = el.st;
    el.style.transform = "translate(" + s.x + "px," + s.y + "px) scale(" + (s.f * s.k) + "," + s.k + ")";
  }
  function place(el, x, y, f) {
    el.style.transition = "none";
    el.st.x = x; el.st.y = y; el.st.f = f; el.st.k = 1;
    paint(el); el.offsetWidth;
  }
  function go(el, x, y, speed, done, ease, k) {
    var s = el.st, secs = Math.max(Math.hypot(x - s.x, y - s.y) / speed, .3);
    el.style.transition = "transform " + secs + "s " + (ease || "linear");
    s.x = x; s.y = y; if (k != null) s.k = k;
    paint(el);
    setTimeout(done || function () {}, secs * 1000);
  }

  /* cow: walks in from a random side and grazes. The UFO visit (2nd or 3rd) stays close and centred;
     other visits pick a random depth: further back = smaller, higher up (just in front of the hills) and slower,
     and the cow grazes at 1-2 random spots before walking out the other side */
  function visitCow() {
    if (!live) return;
    if (cowBusy) { cowQueued = true; return; }
    cowBusy = true;
    grazes++;
    var takeIt = grazes >= abductAt && !ufoBusy;      // if the UFO is busy, it tries again next visit
    var cow = make("cow walk"), gw = cow.offsetWidth, gh = cow.offsetHeight;
    var d = takeIt ? 1 : Math.random(), k = Math.round((.35 + .65 * d) * 20) / 20;
    var hills = scene.querySelector(".hills"), back = hills.offsetTop + hills.offsetHeight - 6;   // just in front of the hills
    var front = ground.offsetTop + ground.offsetHeight * .44 + gh / 2;                     // near cow: same line as before
    var feet = back + (front - back) * d;
    var y = Math.round(feet - gh / 2 - gh * k / 2), speed = 45 * k;
    var fromLeft = Math.random() < .5, f = fromLeft ? -1 : 1;
    cow.style.zIndex = d < .5 ? 0 : 1;                  // far cows behind near ones
    cow.st.k = k;
    place(cow, fromLeft ? -gw : W(), y, f); cow.st.k = k; paint(cow);
    function spot(lo, hi) { return Math.round((W() - gw) * (lo + Math.random() * (hi - lo))); }
    var stops = takeIt ? [Math.round((W() - gw) / 2)]
      : (Math.random() < .5 ? [spot(.15, .85)] : (fromLeft ? [spot(.1, .45), spot(.55, .9)] : [spot(.55, .9), spot(.1, .45)]));
    function next(i) {
      if (i >= stops.length) {
        cow.className = "actor cow walk";
        go(cow, fromLeft ? W() + 4 : -gw - 4, y, speed, function () { cowDone(cow); });
        return;
      }
      cow.className = "actor cow walk";
      go(cow, stops[i], y, speed, function () {
        cow.className = "actor cow eat";
        if (takeIt) { grazes = 0; abductAt = 2 + Math.floor(Math.random() * 2); abduct(cow); return; }
        setTimeout(function () { next(i + 1); }, 3000 + Math.random() * 2500);
      });
    }
    next(0);
  }
  function cowDone(cow) {
    cow.remove();
    cowBusy = false;
    if (cowQueued) { cowQueued = false; setTimeout(visitCow, 3000); }
  }

  /* UFO: sometimes flies past, sometimes beams the grazing cow up */
  function ufoFlyBy() {
    if (!live || ufoBusy) return;
    ufoBusy = true;
    var u = make("ufo"), uw = u.offsetWidth, fromLeft = Math.random() < .5, y = rnd(.05, .3) * H();
    place(u, fromLeft ? -uw : W(), y, 1);
    go(u, fromLeft ? W() + 4 : -uw - 4, y - rnd(-20, 40), 110, function () { u.remove(); ufoBusy = false; });
  }
  function abduct(cow) {
    ufoBusy = true;
    scene.classList.add("storm");                     // dark clouds roll in
    var u = make("ufo"), uw = u.offsetWidth, uh = u.offsetHeight;
    var gw = cow.offsetWidth, gh = cow.offsetHeight, gx = cow.st.x, gy = cow.st.y;
    var cx = gx + gw / 2, uy = Math.max(8, H() * .1), fromLeft = Math.random() < .5;
    place(u, fromLeft ? -uw : W(), uy, 1);
    go(u, cx - uw / 2, uy, 90, function () {
      var beam = document.createElement("span");
      beam.className = "beam";
      var top = uy + uh - 3, bw = gw * 1.4;
      beam.style.width = bw + "px";
      beam.style.height = gy + gh - top + "px";
      beam.style.transform = "translate(" + (cx - bw / 2) + "px," + top + "px)";
      scene.insertBefore(beam, u);
      setTimeout(function () {
        cow.className = "actor cow walk still";      // stops grazing, lifted up
        go(cow, gx, uy + uh - gh / 2, 60, function () {
          cowDone(cow);
          beam.remove();
          var away = Math.random() < .5;
          setTimeout(function () {
            go(u, away ? W() + 10 : -uw - 10, -uh - 20, 160, function () { u.remove(); ufoBusy = false; scene.classList.remove("storm"); }, "ease-in");
          }, 400);
        }, "ease-in", .12);                             // shrinks on the way up
      }, 600);
    });
  }

  /* small birds and pigeons cross the sky from either side */
  function flyer() {
    if (live) {
      var eagle = Math.random() < .3, n = eagle ? 1 : 3 + Math.floor(Math.random() * 3);
      var fromLeft = Math.random() < .5, y = rnd(.06, .4) * H(), drift = rnd(-25, 25);
      for (var i = 0; i < n; i++) {                   // small birds come as a loose flock of 3–5
        var b = make(eagle ? "pigeon" : "bird"), bw = b.offsetWidth;
        var back = i * rnd(16, 26), dy = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * rnd(6, 11);
        b.style.animationDelay = -rnd(0, .25) + "s";
        place(b, fromLeft ? -bw - back : W() + back, y + dy, fromLeft ? -1 : 1);
        go(b, fromLeft ? W() + 4 : -bw - 4, y + dy + drift, eagle ? 55 : 80, (function (el) { return function () { el.remove(); }; })(b));
      }
    }
    setTimeout(flyer, rnd(6000, 16000));
  }

  // cow: first after 5 s, then 1–2 visits at random times each minute; UFO fly-by: about half the minutes
  function begin() {
    setTimeout(visitCow, 5000);
    setTimeout(visitCow, rnd(20000, 30000));
    setTimeout(flyer, rnd(2000, 6000));
    setInterval(function () {
      var n = 2 + Math.floor(Math.random() * 2);       // 2–3 cow visits a minute
      for (var i = 0; i < n; i++) setTimeout(visitCow, Math.random() * 50000);
      if (Math.random() < .5) setTimeout(ufoFlyBy, Math.random() * 50000);
    }, 60000);
  }
})();
