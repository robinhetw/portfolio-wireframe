/* Desktop shell: start menu, taskbar clock, active section on the taskbar */
(function () {
  var ZH = /^zh/.test(document.documentElement.lang);

  /* start menu */
  var btn = document.querySelector(".start-btn");
  var menu = document.getElementById("start-menu");
  if (btn && menu) {
    var links = function () { return Array.prototype.slice.call(menu.querySelectorAll("a, button")).filter(function (x) { return x.offsetParent !== null; }); };
    var setOpen = function (open, focusFirst) {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && focusFirst) links()[0].focus();
    };
    btn.addEventListener("click", function () { setOpen(menu.hidden, true); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a, [data-egg]")) setOpen(false); });
    document.addEventListener("click", function (e) {
      if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) setOpen(false);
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
    var pinned = null, pinUntil = 0, queued = false;
    function setCur(a) { tasks.forEach(function (x) { if (x === a) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); }); }
    function atBottom() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4; }
    function spy() {
      queued = false;
      if (pinned && (Date.now() < pinUntil || atBottom())) { setCur(pinned); return; }
      pinned = null;
      var line = window.innerHeight * .4, cur = null;
      secs.forEach(function (x) { if (x.el.offsetParent !== null && x.el.getBoundingClientRect().top <= line) cur = x.a; });
      setCur(cur);
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(spy); } }
    tasks.forEach(function (a) { a.addEventListener("click", function () { pinned = a; pinUntil = Date.now() + 1200; setCur(a); }); });
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    spy();
  }
})();
