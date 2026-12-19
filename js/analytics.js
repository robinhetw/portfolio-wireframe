/* Visitor counts with Google Analytics 4. Only on the live domain; the library loads after the page has,
   so it never slows the first screen. ?notrack in the address turns it off in this browser (for the
   site owner's own visits), ?track turns it back on. Events: résumé download, LinkedIn, language switch,
   AI demo tried, case opened, monster diary, cheat codes, easter eggs found, phone Start screen opened. */
(function () {
  var ID = "G-9T5ZQ7ELEJ", KEY = "robin98-notrack";   // personal GA4 measurement ID; empty = off
  var q = location.search;
  try {
    if (/[?&]notrack\b/.test(q)) localStorage.setItem(KEY, "1");
    if (/[?&]track\b/.test(q)) localStorage.removeItem(KEY);
    if (/[?&](no)?track\b/.test(q)) history.replaceState(null, "", location.pathname + location.hash);
    if (localStorage.getItem(KEY) === "1") return;
  } catch (e) {}
  if (!ID || location.hostname !== "chenweihe.work") return;

  var lang = /^zh/.test(document.documentElement.lang) ? "zh" : "en";
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("js", new Date());
  gtag("config", ID, { site_lang: lang });
  function send(name, params) { params = params || {}; params.site_lang = lang; gtag("event", name, params); }

  function load() {
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(load, 0);
  else window.addEventListener("load", function () { setTimeout(load, 0); });

  // where on the page a link was clicked
  function place(el) {
    if (el.closest(".desktop-icons")) return "desktop";
    if (el.closest(".start-menu")) return "start_menu";
    if (el.closest("#contact")) return "contact";
    if (el.closest("#hero")) return "welcome";
    return "page";
  }
  var tried = {};
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]"), href = a ? a.getAttribute("href") : "";
    if (a && /files\/.+\.pdf$/i.test(href)) send("resume_download", { resume_lang: /Resume_/.test(href) ? "en" : "zh", place: place(a) });
    else if (a && /linkedin\.com/.test(href)) send("linkedin_click", { place: place(a) });
    else if (a && a.closest(".lang")) send("language_switch", { to: lang === "en" ? "zh" : "en" });
    else if (a && /^#case-\d+$/.test(href)) send("case_open", { case_id: href.slice(1) });
    var d = e.target.closest(".demo button");
    if (d) { var id = d.closest(".demo").id; if (!tried[id]) { tried[id] = 1; send("demo_try", { demo: id }); } }   // once per demo per visit
    if (e.target.closest("#spec-tab1")) send("cheats_open");
  }, true);
  // phones: the full-screen Start screen opened (Start on wider screens is the small menu and is not counted)
  var startBtn = document.querySelector(".start-btn"), phone = window.matchMedia("(max-width: 760px), (max-height: 499px)");
  if (startBtn) startBtn.addEventListener("click", function () { setTimeout(function () { if (phone.matches && startBtn.getAttribute("aria-expanded") === "true") send("start_open"); }, 0); });
  window.addEventListener("robin98-open-diary", function () { send("diary_open", { from: "pet_menu" }); });
  document.addEventListener("click", function (e) { if (e.target.closest('[data-open="diary"]')) send("diary_open", { from: "start_menu" }); }, true);
  window.addEventListener("robin98-found-new", function (e) { if (e.detail && e.detail.id) send("egg_found", { egg: e.detail.id, found: e.detail.n }); });   // first time in this browser only
})();
