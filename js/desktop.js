/* Desktop shell: start menu, taskbar clock, active section on the taskbar */
(function () {
  var ZH = /^zh/.test(document.documentElement.lang);

  /* start menu */
  var btn = document.querySelector(".start-btn");
  var menu = document.getElementById("start-menu");
  if (btn && menu) {
    var links = function () { return Array.prototype.slice.call(menu.querySelectorAll("a, button")).filter(function (x) { return x.offsetParent !== null; }); };
    // phones: Start is a full-screen Start screen, and the phone Back button closes it (one history entry while open)
    var phone = window.matchMedia("(max-width: 760px), (max-height: 499px)");
    var setOpen = function (open, focusFirst, keepHistory) {
      if (open === !menu.hidden) return;
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && focusFirst && !phone.matches) links()[0].focus();   // phones: no item looks picked before a tap
      if (open && phone.matches) { try { history.pushState({ r98start: 1 }, ""); } catch (e) {} }
      else if (!open && !keepHistory && history.state && history.state.r98start) history.back();
    };
    window.addEventListener("popstate", function () {
      if (!menu.hidden) setOpen(false, false, true);
      else if (history.state && history.state.r98start) history.back();   // left behind by a link in Start: skip it
    });
    btn.addEventListener("click", function () { setOpen(menu.hidden, true); });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false, false, true);   // a link moves the page on: its own history entry follows
      else if (e.target.closest("[data-egg]")) setOpen(false);
    });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target) && !e.target.closest(".pet, .pet-menu, .pet-say, dialog")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (menu.hidden) return;
      var all = links(), i = all.indexOf(document.activeElement);
      if (e.key === "Escape") { setOpen(false); btn.focus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); all[(i + 1) % all.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); all[(i - 1 + all.length) % all.length].focus(); }
    });
    menu.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== btn) setOpen(false);
    });
  }

  /* clock: visitor's local time */
  var clock = document.querySelector(".clock");
  if (clock) {
    var tick = function () {
      clock.textContent = new Date().toLocaleTimeString(ZH ? "zh-TW" : "en-US", { hour: "numeric", minute: "2-digit" });
    };
    tick();
    setInterval(tick, 15000);
  }

  /* taskbar button of the section on screen looks pressed.
     The section crossing a line 40% down the screen wins; a button that was just clicked stays pressed
     while the page scrolls to it, and for as long as the page sits at the bottom (short last windows). */
  var tasks = Array.prototype.slice.call(document.querySelectorAll(".task-btn[href^=\"#\"]"));
  if (tasks.length) {
    var secs = tasks.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) }; })
      .filter(function (x) { return x.el; });
    var pinned = null, pinUntil = 0, pinY = null, queued = false;   // pinY: a maximized window stays pressed until the page is scrolled away from where it was
    function setCur(a) { tasks.forEach(function (x) { if (x === a) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); }); }
    function atBottom() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4; }
    function spy() {
      queued = false;
      if (pinned && (Date.now() < pinUntil || atBottom() || (pinY !== null && Math.abs(window.scrollY - pinY) < 60))) { setCur(pinned); return; }
      pinned = null; pinY = null;
      // two windows side by side (References + Contact) share a top: the wider one wins
      var line = window.innerHeight * .4, cur = null, curR = null;
      secs.forEach(function (x) {
        if (x.el.offsetParent === null) return;
        var r = x.el.getBoundingClientRect();
        if (r.top > line) return;
        // same row = same layout top (offsetTop ignores the slide-in transform, which ends without a scroll event)
        if (curR && Math.abs(x.el.offsetTop - curR.top) < 2 && x.el.offsetWidth <= curR.width) return;
        cur = x.a; curR = { top: x.el.offsetTop, width: x.el.offsetWidth };
      });
      setCur(cur);
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(spy); } }
    tasks.forEach(function (a) { a.addEventListener("click", function () { pinned = a; pinUntil = Date.now() + 1200; pinY = null; setCur(a); }); });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    // maximize / minimize / close / restore move the layout without a scroll event: check again.
    // A window that was just maximized keeps its button pressed, like a clicked taskbar button.
    if (window.MutationObserver) {
      var mo = new MutationObserver(function (list) {
        list.forEach(function (m) {
          var x = secs.filter(function (s) { return s.el === m.target; })[0];
          if (!x) return;
          var cl = m.target.classList;
          if (cl.contains("maximized") && !/\bmaximized\b/.test(m.oldValue || "")) { pinned = x.a; pinUntil = 0; pinY = window.scrollY; requestAnimationFrame(function () { if (pinned === x.a) pinY = window.scrollY; }); }
          else if (pinned === x.a && ((!cl.contains("maximized") && /\bmaximized\b/.test(m.oldValue || "")) || /\b(minimized|closed)\b/.test(m.target.className))) { pinned = null; pinY = null; }
        });
        queue();
      });
      secs.forEach(function (x) { mo.observe(x.el, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }); });
    }
    spy();
  }
})();
