/* Wireframe: mobile menu toggle */
(function () {
  var header = document.querySelector("header");
  var btn = header && header.querySelector(".menu-btn");
  if (!btn) return;
  var openLabel = btn.getAttribute("aria-label");
  var closeLabel = btn.getAttribute("data-close-label") || openLabel;
  function setOpen(open) {
    header.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? closeLabel : openLabel);
    btn.textContent = open ? "✕" : "☰";
  }
  btn.addEventListener("click", function () {
    setOpen(!header.classList.contains("open"));
  });
  header.querySelectorAll("nav a").forEach(function (a) {
    a.addEventListener("click", function () { setOpen(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("open")) {
      setOpen(false);
      btn.focus();
    }
  });
})();
