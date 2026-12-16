/* The Task Meadow · seasonal falling effects, site-wide
   spring: blossom petals · summer: floating sun motes · autumn: leaves · winter: snow · night: fireflies.
   Like the hero, the cursor is the wind: nearby particles are pushed and swirled, a quick flick throws
   a gust, a click on an empty spot tosses a handful, and at night the fireflies drift toward it.
   Light on purpose: one canvas, a few dozen particles, paused when the tab is hidden.
   Off by default for prefers-reduced-motion; visitors can switch it in the theme picker. */
(function () {
  "use strict";
  var root = document.documentElement, KEY = "swiss-fx";
  var reduce = false; // animations always play (site owner)
  function enabled() { var v = null; try { v = localStorage.getItem(KEY); } catch (e) {} return v ? v === "on" : !reduce; }

  var cv = document.createElement("canvas"); cv.id = "seasonFx"; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = 1, parts = [], mode = "", raf = 0, last = 0;

  var CFG = {
    spring: { n: 26, colors: ["#f7b6c8", "#fbd3de", "#f39ab4", "#fff0f4"] },
    summer: { n: 28, colors: ["#ffd75e", "#ffe9a3", "#ffc23d"] },
    autumn: { n: 20, colors: ["#d2691e", "#c0392b", "#e0a03a", "#a0522d", "#b5651d"] },
    winter: { n: 70, colors: ["#ffffff"] },
    dark: { n: 26, colors: ["#ffe98a", "#fff2b0", "#d8ff9a"] }
  };
  if (document.documentElement.classList.contains("lite")) Object.keys(CFG).forEach(function (k) { CFG[k].n = Math.ceil(CFG[k].n * .4); });
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    dpr = 1;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(top) {
    var c = CFG[mode], p = { c: c.colors[(Math.random() * c.colors.length) | 0], x: rnd(0, W), ph: rnd(0, 6.28), rot: rnd(0, 6.28), wx: 0, wy: 0, life: Infinity };
    if (mode === "spring") { p.s = rnd(5, 9); p.vy = rnd(22, 42); p.vx = rnd(8, 22); p.sw = rnd(14, 30); p.vr = rnd(-1.4, 1.4); }
    else if (mode === "autumn") { p.s = rnd(8, 14); p.vy = rnd(30, 55); p.vx = rnd(-6, 14); p.sw = rnd(20, 45); p.vr = rnd(-2, 2); }
    else if (mode === "winter") { p.s = rnd(1.2, 3.6); p.vy = rnd(18, 48); p.vx = rnd(-6, 6); p.sw = rnd(6, 18); p.vr = 0;
      if (Math.random() < .4) { p.cr = true; p.s = rnd(4.5, 9); p.vy = rnd(16, 34); p.vr = rnd(-.9, .9); } }
    else if (mode === "dark") { p.s = rnd(1.6, 2.8); p.vy = rnd(-6, 6); p.vx = rnd(-6, 6); p.sw = rnd(10, 22); p.vr = 0; p.tw = rnd(2, 4); }
    else { p.s = rnd(1.5, 3.2); p.vy = -rnd(6, 16); p.vx = rnd(-4, 4); p.sw = rnd(8, 20); p.vr = 0; p.tw = rnd(1, 3); }
    p.y = top ? (p.vy > 0 ? -20 : H + 20) : rnd(0, H);
    if (mode === "dark" && top) { p.y = rnd(0, H); p.x = Math.random() < .5 ? -10 : W + 10; }
    return p;
  }

  function petal(p) {
    ctx.fillStyle = p.c; ctx.beginPath();
    ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, 6.283); ctx.fill();
  }
  function leaf(p) {
    var s = p.s; ctx.fillStyle = p.c; ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * .9, -s * .2, 0, s); ctx.quadraticCurveTo(-s * .9, -s * .2, 0, -s); ctx.fill();
    ctx.strokeStyle = "rgba(80,40,10,.35)"; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(0, -s * .8); ctx.lineTo(0, s * 1.15); ctx.stroke();
  }
  function crystal(c, r) { // six-armed snowflake with little side branches
    c.beginPath();
    for (var a = 0; a < 6; a++) {
      var ca = Math.cos(a * 1.0472), sa = Math.sin(a * 1.0472), bx = ca * r * .55, by = sa * r * .55, b = r * .3;
      c.moveTo(0, 0); c.lineTo(ca * r, sa * r);
      c.moveTo(bx, by); c.lineTo(bx + Math.cos(a * 1.0472 + .7) * b, by + Math.sin(a * 1.0472 + .7) * b);
      c.moveTo(bx, by); c.lineTo(bx + Math.cos(a * 1.0472 - .7) * b, by + Math.sin(a * 1.0472 - .7) * b);
    }
    c.stroke();
  }
  function flake(p) {
    if (p.cr) { ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 1.4; ctx.lineCap = "round"; crystal(ctx, p.s); ctx.strokeStyle = "rgba(120,160,200,.35)"; ctx.lineWidth = .6; crystal(ctx, p.s * .98); return; }
    ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.strokeStyle = "rgba(100,140,180,.35)"; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill(); ctx.stroke();
  }
  function mote(p, t) {
    var a = .45 + .45 * Math.sin(t * p.tw + p.ph);
    ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill();
    ctx.globalAlpha = a * .25; ctx.beginPath(); ctx.arc(0, 0, p.s * 2.6, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
  }

  var heroOn = false, hero = document.getElementById("seasonStage");
  if (hero && "IntersectionObserver" in window) new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting; if (heroOn) ctx.clearRect(0, 0, W, H); else if (mode && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }).observe(hero);
  function frame(now) {
    if (heroOn) { raf = 0; last = 0; return; } // the hero has its own scene; sleep until it scrolls away
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - (last || now)) / 1000, .05); last = now;
    var t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    var k = dt * 60, R = 160, fly = mode === "dark";
    ptr.vx *= Math.pow(.9, k); ptr.vy *= Math.pow(.9, k);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      // the cursor is the wind
      if (false && ptr.on) { // pointer push turned off: nothing moves on hover
        var dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          var d = Math.sqrt(d2) || 1, f = 1 - d / R;
          if (fly) { p.wx -= dx / d * f * 7 * k; p.wy -= dy / d * f * 7 * k; }
          else { p.wx += (dx / d * f * 66 + ptr.vx * f * 5.4) * k; p.wy += (dy / d * f * 66 + ptr.vy * f * 5.4) * k; p.vr += (Math.random() - .5) * f * 3 * k; }
        }
      }
      var damp = Math.pow(fly ? .96 : .975, k); p.wx *= damp; p.wy *= damp;
      p.y += (p.vy + p.wy) * dt; p.x += (p.vx + p.wx + Math.sin(t + p.ph) * p.sw) * dt; p.rot += p.vr * dt;
      if (p.life !== Infinity && (p.life -= dt) <= 0) { parts.splice(i, 1); continue; }
      if (p.y > H + 30 || p.y < -60 || p.x > W + 40 || p.x < -40) {
        if (fly) { p.x = (p.x + W) % W; p.y = (p.y + H) % H; }
        else if (p.life === Infinity) { parts[i] = make(true); continue; } else { parts.splice(i, 1); continue; }
      }
      ctx.save(); ctx.translate(p.x, p.y);
      if (p.life !== Infinity && p.life < 1) ctx.globalAlpha = p.life;
      if (mode === "summer" || fly) mote(p, t);
      else {
        ctx.rotate(p.rot);
        if (mode === "spring") { ctx.scale(1, .6 + .4 * Math.abs(Math.sin(t * 1.6 + p.ph))); petal(p); }
        else if (mode === "autumn") { ctx.scale(.55 + .45 * Math.abs(Math.cos(t * 1.2 + p.ph)), 1); leaf(p); }
        else flake(p);
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }

  // ---------- wind from the cursor, gusts and handfuls ----------
  var ptr = { x: -9999, y: -9999, vx: 0, vy: 0, on: false, t: 0 };
  function toss(x, y, n, vx, vy) {
    if (!mode || parts.length > 260) return;
    for (var j = 0; j < n; j++) {
      var p = make(false); p.x = x + rnd(-14, 14); p.y = y + rnd(-14, 14); p.life = rnd(2.6, 4.2);
      p.wx = (vx || 0) * rnd(15, 33) + rnd(-260, 260); p.wy = (vy || 0) * rnd(15, 33) + rnd(-300, 80);
      parts.push(p);
    }
  }
  document.addEventListener("pointermove", function (e) {
    var now = performance.now();
    if (ptr.on) { var sp = Math.max(1, now - ptr.t) / 16.7; ptr.vx = (e.clientX - ptr.x) / sp; ptr.vy = (e.clientY - ptr.y) / sp; }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; ptr.t = now;
    var speed = Math.abs(ptr.vx) + Math.abs(ptr.vy);
    if (false && speed > 16 && !heroOn && mode !== "dark") toss(ptr.x, ptr.y, Math.min(3, Math.floor(speed / 14)), ptr.vx * .03, ptr.vy * .03);
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { ptr.on = false; ptr.x = ptr.y = -9999; });
  document.addEventListener("pointerdown", function (e) {
    if (heroOn || !mode || e.button > 0) return;
    if (e.target.closest && e.target.closest("a, button, input, textarea, select, label, [role='button'], .iac-p, .tg-stage, #seasonStage, .ks-tile")) return;
    toss(e.clientX, e.clientY, 16, 0, 0);
  }, { passive: true });

  function stop() { cancelAnimationFrame(raf); raf = 0; last = 0; ctx.clearRect(0, 0, W, H); }
  function start() {
    var t = root.getAttribute("data-theme");
    stop(); parts = [];
    mode = CFG[t] && enabled() ? t : "";
    cv.style.display = mode ? "" : "none";
    if (!mode) return;
    var n = Math.round(CFG[mode].n * (W < 760 ? .5 : 1));
    for (var i = 0; i < n; i++) parts.push(make(false));
    if (!document.hidden) raf = requestAnimationFrame(frame);
  }

  resize(); start();
  window.addEventListener("resize", function () { resize(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (mode && !raf) { last = 0; raf = requestAnimationFrame(frame); } });
  new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // on/off switch at the bottom of the theme picker
  var pick = document.getElementById("tpick");
  if (pick) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "tp-fx"; b.setAttribute("role", "switch");
    b.innerHTML = '<span><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Seasonal effects</span><span class="tp-sw2" aria-hidden="true"></span>';
    var sync = function () { b.setAttribute("aria-checked", enabled() ? "true" : "false"); };
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      try { localStorage.setItem(KEY, enabled() ? "off" : "on"); } catch (er) {}
      sync(); start();
    });
    pick.appendChild(b); sync();
  }
})();
