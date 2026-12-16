/* Selected work as a file explorer.
   Desktop: the window keeps its place; the folder tree (left) and the articles (right) scroll inside their own panes.
   Phones: the page scrolls; a sticky "Jump to" list replaces the tree.
   Clicking a title brings that article to the top; scrolling marks the article being read. */
(function () {
  "use strict";
  var root = document.querySelector("#work .explorer");
  if (!root) return;
  var ZH = (document.documentElement.lang || "").indexOf("zh") === 0;
  var tree = root.querySelector(".ex-tree"), pane = root.querySelector(".ex-content");
  var path = root.querySelector(".ex-path"), sel = document.querySelector("#work .ex-sel");
  var links = [].slice.call(tree.querySelectorAll("a.ex-node"));
  var cases = [].slice.call(root.querySelectorAll(".case"));
  var groups = [].slice.call(pane.querySelectorAll(".group-title"));
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia ? matchMedia("(max-width: 759px)") : { matches: false };
  root.classList.add("ex-on");

  function target(a) { return document.getElementById(a.getAttribute("href").slice(1)); }
  function folderOf(el) { var g = el; while (g && !(g.classList && g.classList.contains("group-title"))) g = g.previousElementSibling; return g; }
  function name(el) { return (el.querySelector("h4") || el).textContent.trim(); }
  function casesOf(g) { var out = [], el = g.nextElementSibling; while (el && el.classList.contains("case")) { out.push(el); el = el.nextElementSibling; } return out; }
  function groupName(g) { return g.textContent.trim(); }

  /* + / - boxes in the tree open and close each folder's list */
  [].forEach.call(tree.querySelectorAll(".ex-folder"), function (li) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "ex-tog"; b.tabIndex = -1;
    function set(open) { li.classList.toggle("shut", !open); b.textContent = open ? "\u2212" : "+"; b.setAttribute("aria-expanded", open ? "true" : "false"); b.setAttribute("aria-label", (open ? (ZH ? "收合 " : "Collapse ") : (ZH ? "展開 " : "Expand ")) + li.querySelector("a").textContent.trim()); }
    b.addEventListener("click", function () { set(li.classList.contains("shut")); });
    li.insertBefore(b, li.firstChild); set(true); li._set = set;
  });

  /* mark the current item in tree, address bar, status bar and jump list */
  var current = null, jump = null;
  function mark(el) {
    if (!el || el === current) return;
    current = el;
    var isCase = el.classList.contains("case"), g = isCase ? folderOf(el) : el;
    links.forEach(function (a) { if (target(a) === el) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    path.textContent = "C:\\Robin\\" + (g ? groupName(g) : "") + (isCase ? "\\" + name(el) : "");
    if (sel) sel.textContent = isCase ? (ZH ? "選了 1 個物件" : "1 object selected") : (cases.length + (ZH ? " 個物件" : " objects"));
    if (jump && isCase) jump.value = el.id;
  }

  function go(el) {
    if (!el) return;
    if (phone.matches) {
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    } else {
      var head = pane.querySelector(".ex-head"), off = (head ? head.offsetHeight : 0) + 8;
      var top = el.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - off;
      pane.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    }
    mark(el);
  }
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      var el = target(a); if (!el) return;
      e.preventDefault();
      if (el.classList.contains("group-title")) go(casesOf(el)[0] || el);
      else go(el);
    });
  });

  /* keyboard: arrows move through the visible tree items, left/right close/open a folder */
  tree.addEventListener("keydown", function (e) {
    var vis = links.filter(function (a) { return a.offsetParent !== null; }), i = vis.indexOf(document.activeElement);
    if (i < 0) return;
    var li = document.activeElement.parentNode;
    if (e.key === "ArrowDown" && i < vis.length - 1) { e.preventDefault(); vis[i + 1].focus(); }
    else if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); vis[i - 1].focus(); }
    else if (e.key === "ArrowLeft" && li._set) { e.preventDefault(); li._set(false); }
    else if (e.key === "ArrowRight" && li._set) { e.preventDefault(); li._set(true); }
  });

  /* phones: a sticky "Jump to" list replaces the tree */
  var bar = document.createElement("label");
  bar.className = "ex-jump";
  bar.appendChild(document.createTextNode(ZH ? "跳到：" : "Jump to:"));
  jump = document.createElement("select");
  groups.forEach(function (g) {
    var og = document.createElement("optgroup"); og.label = groupName(g);
    casesOf(g).forEach(function (c) { var o = document.createElement("option"); o.value = c.id; o.textContent = name(c); og.appendChild(o); });
    jump.appendChild(og);
  });
  jump.addEventListener("change", function () { go(document.getElementById(jump.value)); });
  bar.appendChild(jump);
  root.querySelector(".ex-panes").insertBefore(bar, pane);

  /* desktop: room after the last article so every article can reach the top of the pane */
  function spacer() {
    if (phone.matches) { pane.style.paddingBottom = ""; return; }
    var last = cases[cases.length - 1];
    if (!last) { pane.style.paddingBottom = ""; return; }
    var head = pane.querySelector(".ex-head"), room = pane.clientHeight - (head ? head.offsetHeight : 0) - 8 - last.offsetHeight - 24;
    pane.style.paddingBottom = Math.max(24, room) + "px";
  }

  /* follow the reader: the article crossing the upper part of the view is the current one */
  var io = null;
  function watch() {
    if (!("IntersectionObserver" in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) mark(en.target); });
    }, phone.matches ? { rootMargin: "-25% 0px -70% 0px" } : { root: pane, rootMargin: "-20% 0px -70% 0px" });
    cases.forEach(function (c) { io.observe(c); });
  }
  function layout() { spacer(); watch(); }
  layout();
  if (phone.addEventListener) phone.addEventListener("change", layout); else if (phone.addListener) phone.addListener(layout);
  window.addEventListener("resize", spacer);
})();
