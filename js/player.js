/* Robin Player: the references play as short pixel-art scenes with the quote as a subtitle.
   Plays on its own while on screen; play/pause, stop, previous, next and the seek bar let people choose.
   The quotes themselves stay in the page (#refs .refs) for screen readers and search. */
(function () {
  "use strict";
  var rp = document.querySelector(".rp");
  if (!rp) return;
  var ZH = (document.documentElement.lang || "").indexOf("zh") === 0;
  function t(en, zh) { return ZH ? zh : en; }
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var stage = rp.querySelector(".rp-stage"), screen = rp.querySelector(".rp-screen");
  var shots = Array.prototype.slice.call(rp.querySelectorAll(".shot"));
  var lineEl = rp.querySelector(".rp-line"), whoEl = rp.querySelector(".rp-who");
  var seek = rp.querySelector(".rp-seek"), fill = rp.querySelector(".rp-fill");
  var status = rp.querySelector(".rp-status"), playBtn = rp.querySelector('[data-rp="play"]');
  var canvas = rp.querySelector(".rp-noise"), ctx = canvas.getContext("2d");

  // scenes: title card, then one per quote (text read from the page)
  var scenes = [{ dur: 4200, line: "", who: "", name: t("Title", "片頭") }];
  Array.prototype.slice.call(document.querySelectorAll("#refs blockquote.ref")).forEach(function (q) {
    var p = q.querySelector("p"), f = q.querySelector("footer"), b = f && f.querySelector("b");
    var role = f ? f.textContent.replace(b ? b.textContent : "", "").replace(/\s+/g, " ").trim() : "";
    scenes.push({
      dur: 9000,
      line: ZH ? "「" + p.textContent.trim() + "」" : "“" + p.textContent.trim() + "”",
      who: (b ? b.textContent.trim() : "") + (role ? " · " + role : ""),
      name: b ? b.textContent.trim() : ""
    });
  });
  var N = Math.min(scenes.length, shots.length);

  // the subtitle box keeps the height of the longest quote, so the player never grows or shrinks between scenes
  var subEl = lineEl.parentNode;
  function lockSub() {
    if (!subEl.getClientRects().length) return;   // window minimized / closed: measure when it shows again
    var probe = subEl.cloneNode(true);
    probe.style.cssText = "position:absolute;visibility:hidden;left:-9999px;top:0;min-height:0;width:" + subEl.getBoundingClientRect().width + "px";
    subEl.parentNode.appendChild(probe);
    var pl = probe.querySelector(".rp-line"), pw = probe.querySelector(".rp-who"), max = 0;
    scenes.forEach(function (sc) { pl.textContent = sc.line; pw.textContent = sc.who; max = Math.max(max, probe.offsetHeight); });
    probe.parentNode.removeChild(probe);
    if (max) subEl.style.minHeight = Math.ceil(max) + "px";
    titleFit();
  }
  // title card: scaled up to fill the screen height (stage + subtitle strip); its plain dark sides may be cropped,
  // the emblem and text (centre 240px of 384) always stay in view
  function titleFit() {
    var k = parseFloat(stage.style.getPropertyValue("--k")) || 1;
    var W = screen.clientWidth - 4, H = SH * k + subEl.offsetHeight;
    var kt = Math.min(H / SH, W / 240);
    kt = kt >= 2 ? Math.floor(kt) : Math.max(.5, Math.floor(kt * 4) / 4);
    rp.style.setProperty("--rp-kt", kt);
    rp.style.setProperty("--rp-tx", Math.round(SW / 2 * (k - kt)) + "px");
    rp.style.setProperty("--rp-dy", Math.round((H - SH * kt) / 2) + "px");
  }
  lockSub();
  window.addEventListener("resize", lockSub);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockSub);

  // the START on the title card works too
  var startEl = rp.querySelector(".rp-start");
  if (startEl) { startEl.style.cursor = "pointer"; startEl.parentNode.style.pointerEvents = "auto"; startEl.addEventListener("click", function () { go(1, true); if (!playing) { userPaused = false; setPlaying(true); } }); }
  // seek bar: one button per scene
  var segs = [];
  for (var s = 0; s < N; s++) (function (i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", (i + 1) + ". " + scenes[i].name);
    b.addEventListener("click", function () { go(i, true); });
    seek.appendChild(b);
    segs.push(b);
  })(s);

  var cur = 0, elapsed = 0, playing = false, userPaused = false, inView = false, last = 0, raf = 0, noiseT = 0;

  // integer zoom that fits the width AND leaves the whole player window inside the browser height
  var SW = 384, SH = 144, bar = document.querySelector(".taskbar");
  function fit() {
    if (!screen.getClientRects().length) return;   // hidden: a 0px width would pick the smallest zoom
    var w = screen.clientWidth - 4;
    var chrome = rp.closest(".window").offsetHeight - stage.offsetHeight * (parseFloat(getComputedStyle(stage).getPropertyValue("--k")) || 1);
    var h = window.innerHeight - (bar ? bar.offsetHeight : 0) - Math.max(chrome, 200) - 16;
    var k = Math.min(w / SW, h / SH);
    k = k >= 2 ? Math.floor(k) : Math.max(.5, Math.floor(k * 4) / 4);
    stage.style.setProperty("--k", k);
    if (typeof titleFit === "function") titleFit();
  }
  window.addEventListener("resize", fit);
  fit();
  // its window was resized or put back (effects.js): measure again now, not on the next ResizeObserver tick
  window.addEventListener("robin98-relayout", function () { lockSub(); fit(); });
  if (window.ResizeObserver) new ResizeObserver(fit).observe(screen); else window.addEventListener("resize", fit);

  function setStatus() {
    var sc = scenes[cur];
    status.textContent = (playing ? t("Playing", "播放中") : t("Paused", "已暫停")) + " · " + (cur + 1) + "/" + N + " · " + sc.name;
  }
  function draw() {
    var sc = scenes[cur], n = sc.line.length;
    var chars = playing && !reduce ? Math.max(0, Math.min(n, Math.floor((elapsed - 500) / 38))) : n;
    if (lineEl.textContent.length !== chars) lineEl.textContent = sc.line.slice(0, chars);
    whoEl.textContent = chars >= n && n ? sc.who : "";
    fill.style.width = "calc((100% - 4px) * " + ((cur + Math.min(1, elapsed / sc.dur)) / N) + ")";
    segs.forEach(function (b, i) { if (i === cur) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  }
  function show(i) {
    cur = (i + N) % N; elapsed = 0;
    shots.forEach(function (el, j) { el.classList.toggle("on", j === cur); });
    rp.classList.toggle("rp-title", cur === 0);       // title card fills the whole screen, subtitle area included
    lineEl.textContent = ""; whoEl.textContent = "";
    draw(); setStatus();
  }
  // short TV static between scenes
  function noise(done) {
    if (reduce) { done(); return; }
    rp.classList.add("noisy");
    var end = performance.now() + 180;
    clearInterval(noiseT);
    noiseT = setInterval(function () {
      // dark signal-loss look: navy ground, dotted horizontal streaks in blues, a few bright dots
      var cw = canvas.width, ch = canvas.height, im = ctx.createImageData(cw, ch), d = im.data;
      var C = [[4, 4, 26], [16, 26, 110], [40, 70, 190], [110, 140, 240], [220, 230, 255]];
      for (var p = 0; p < d.length; p += 4) { d[p] = 4; d[p + 1] = 4; d[p + 2] = 26; d[p + 3] = 255; }
      for (var y = 0; y < ch; y++) {
        if (Math.random() < .45) continue;
        var runs = 1 + (Math.random() * 3 | 0);
        for (var r = 0; r < runs; r++) {
          var x0 = Math.random() * cw | 0, len = 6 + (Math.random() * cw * .5 | 0), lv = Math.random();
          var col = C[lv < .45 ? 1 : lv < .8 ? 2 : lv < .95 ? 3 : 4];
          for (var x = x0; x < Math.min(cw, x0 + len); x += 2) { var o = (y * cw + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; }
        }
      }
      ctx.putImageData(im, 0, 0);
      if (performance.now() > end) { clearInterval(noiseT); rp.classList.remove("noisy"); done(); }
    }, 30);
  }
  function go(i, withNoise) {
    if (withNoise) noise(function () { show(i); }); else show(i);
  }
  function loop(now) {
    raf = 0;
    if (!playing) return;
    if (!rp.classList.contains("noisy")) {
      elapsed += Math.min(100, now - last);
      if (elapsed >= scenes[cur].dur) { go(cur + 1, true); }
      draw();
    }
    last = now;
    raf = requestAnimationFrame(loop);
  }
  function setPlaying(on) {
    playing = on;
    rp.classList.toggle("paused", !on);
    playBtn.setAttribute("aria-label", on ? t("Pause", "暫停") : t("Play", "播放"));
    playBtn.firstElementChild.className = "rp-ic " + (on ? "ic-pause" : "ic-play");
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    draw(); setStatus();
  }

  rp.addEventListener("click", function (e) {
    var b = e.target.closest("[data-rp]");
    if (!b) return;
    var a = b.getAttribute("data-rp");
    if (a === "play") { userPaused = playing; setPlaying(!playing); }
    else if (a === "stop") { userPaused = true; setPlaying(false); go(0, false); }
    else if (a === "prev") go(elapsed > 1500 ? cur : cur - 1, true);
    else if (a === "next") go(cur + 1, true);
  });

  // transcript: shows the quotes as text, for people who would rather read than watch
  var tx = rp.querySelector(".rp-tx"), txt = document.getElementById("refs-text");
  if (tx && txt) tx.addEventListener("click", function () {
    var open = tx.getAttribute("aria-expanded") !== "true";
    tx.setAttribute("aria-expanded", open ? "true" : "false");
    txt.classList.toggle("open", open);
  });

  // reduced motion: start on the first quote, still, with the full subtitle; nothing plays by itself
  show(reduce ? 1 : 0);
  setPlaying(false);
  if (reduce) return;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (inView && !userPaused && !playing) setPlaying(true);
      else if (!inView && playing) setPlaying(false);
    }, { threshold: .35 }).observe(screen);
  } else setPlaying(true);
})();
