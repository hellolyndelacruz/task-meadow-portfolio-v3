// Hanging ID badge: drag or throw it to swing on the strap, tap (or Enter/Space) to flip it over.
// The swing runs even with reduced-motion settings, since it only moves when the visitor moves it (plus a faint idle sway).
(function () {
  var badges = Array.prototype.slice.call(document.querySelectorAll("[data-lny]")); if (!badges.length) return;
  var S = badges.map(function (el, i) { return { el: el, card: el.querySelector(".lny-card"), a: 0, v: 0, x: 0, y: 0, vx: 0, vy: 0, x0: 0, y0: 0, drag: false, ph: i * 1.7, sx: 0, sy: 0, moved: 0, last: 0, lt: 0 }; });

  S.forEach(function (s) {
    function flip() { var on = !s.el.classList.contains("flip"); s.el.classList.toggle("flip", on); s.card.setAttribute("aria-pressed", on ? "true" : "false"); s.v += on ? 140 : -140; wake(); }
    s.card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
    s.card.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      s.drag = true; s.sx = e.clientX; s.sy = e.clientY; s.moved = 0; s.last = s.a; s.lt = performance.now(); s.x0 = s.x; s.y0 = s.y; s.vx = s.vy = 0;
      try { s.card.setPointerCapture(e.pointerId); } catch (x) {}
      wake();
    });
    s.card.addEventListener("pointermove", function (e) {
      if (!s.drag) return;
      var dx = e.clientX - s.sx, dy = e.clientY - s.sy; s.moved = Math.max(s.moved, Math.abs(dx), Math.abs(dy));
      if (rope && s === S[0]) {
        // free drag anywhere in the About section; the velocity is kept for the throw
        var now2 = performance.now(), dt2 = Math.max(8, now2 - s.lt) / 1000, nx = s.x0 + dx, ny = s.y0 + dy, b = bounds();
        nx = Math.max(b.x0, Math.min(b.x1, nx)); ny = Math.max(b.y0, Math.min(b.y1, ny));
        s.vx = s.vx * .4 + (nx - s.x) / dt2 * .6; s.vy = s.vy * .4 + (ny - s.y) / dt2 * .6;
        s.x = nx; s.y = ny; s.lt = now2;
        s.v += (-(s.vx * .006) - s.a) * 6 * dt2 * 10; return;
      }
      var len = s.el.getBoundingClientRect().height * .8;
      var t = Math.max(-60, Math.min(60, Math.atan2(dx, len) * 57.3));
      var now = performance.now(), dt = Math.max(8, now - s.lt);
      s.v = (t - s.last) / dt * 1000 * .6; s.last = t; s.lt = now; s.a = t;
    });
    s.card.addEventListener("pointerup", function () { if (!s.drag) return; s.drag = false; if (s.moved < 6) flip(); else if (rope && s === S[0]) { s.vx *= .8; s.vy *= .8; } });
    s.card.addEventListener("pointercancel", function () { s.drag = false; });
  });

  // entrance class for the About badge
  var host = document.querySelector(".abl");
  if (host && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { host.classList.add("in"); io.disconnect(); s0kick(); } }, { threshold: .2 });
    io.observe(host);
  } else if (host) host.classList.add("in");
  function s0kick() { if (S[0]) { S[0].v += 90; wake(); } }

  // ---- soft cloth ribbon (desktop): from the red tape down to the About badge ----
  var rope = null, band = document.querySelector(".xrib-a"), ropeHost = S[0] && S[0].el.closest(".abl");
  var wide = window.matchMedia ? matchMedia("(min-width: 1001px)") : { matches: true };
  function ropeOn() {
    if (!band || !ropeHost || !wide.matches) { if (rope) { rope.svg.remove(); rope = null; } document.documentElement.classList.remove("has-rope"); return; }
    if (rope) return;
    document.documentElement.classList.add("has-rope");
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "lny-rope"); svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = "<defs><path id=\"rpC\"/><clipPath id=\"rpClip\"><path class=\"rp-cl\"/></clipPath>" +
      "<linearGradient id=\"rpMetal\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f4f4f2\"/><stop offset=\".45\" stop-color=\"#a9aaa6\"/><stop offset=\".6\" stop-color=\"#e9e9e6\"/><stop offset=\"1\" stop-color=\"#7d7e7a\"/></linearGradient></defs>" +
      "<g class=\"rp\"><path class=\"rp-fill\"/><path class=\"rp-weave\" clip-path=\"url(#rpClip)\"/><path class=\"rp-shade\" clip-path=\"url(#rpClip)\"/><path class=\"rp-sheen\" clip-path=\"url(#rpClip)\"/>" +
      "<path class=\"rp-st\"/><path class=\"rp-st\"/><path class=\"rp-edge\"/><text><textPath href=\"#rpC\" startOffset=\"30\">" + new Array(16).join("TASK MEADOW ✦ ") + "</textPath></text>" +
      "<g class=\"rp-hw\"><rect x=\"-10\" y=\"-9\" width=\"20\" height=\"13\" rx=\"2.5\" fill=\"url(#rpMetal)\" stroke=\"#6c6d69\" stroke-width=\".8\"/><line x1=\"-7\" y1=\"-5\" x2=\"7\" y2=\"-5\" stroke=\"#6c6d69\" stroke-width=\".6\"/><line x1=\"-7\" y1=\"0\" x2=\"7\" y2=\"0\" stroke=\"#6c6d69\" stroke-width=\".6\"/>" +
      "<circle cx=\"0\" cy=\"11\" r=\"6.5\" fill=\"none\" stroke=\"url(#rpMetal)\" stroke-width=\"2.6\"/><circle cx=\"0\" cy=\"11\" r=\"6.5\" fill=\"none\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\".6\"/></g></g>";
    document.body.appendChild(svg);
    var pts = []; for (var i = 0; i < 18; i++) pts.push({ x: 0, y: 0, ox: 0, oy: 0 });
    rope = { svg: svg, c: svg.querySelector("#rpC"), cl: svg.querySelector(".rp-cl"), fill: svg.querySelector(".rp-fill"), weave: svg.querySelector(".rp-weave"), shade: svg.querySelector(".rp-shade"), sheen: svg.querySelector(".rp-sheen"), st: svg.querySelectorAll(".rp-st"), edge: svg.querySelector(".rp-edge"), hw: svg.querySelector(".rp-hw"), g: svg.querySelector(".rp"), pts: pts, init: false };
  }
  // geometry cache: layout is read at most every 600 ms (and on resize), never between per-frame style writes
  var G = null, SX = window.scrollX, SY = window.scrollY;
  // scroll position is captured in the scroll event (layout is clean there); reading it inside the frame would force a layout
  window.addEventListener("scroll", function () { SX = window.scrollX; SY = window.scrollY; }, { passive: true });
  function measure() {
    SX = window.scrollX; SY = window.scrollY; var sx = SX, sy = SY, r = function (e) { if (!e) return null; var b = e.getBoundingClientRect(); return { l: b.left + sx, t: b.top + sy, w: b.width, h: b.height }; };
    var el = S[0].el; G = { b: r(band), h: r(ropeHost), s: r(sec), w: el.offsetWidth, hh: el.offsetHeight, ot: el.offsetTop, mh: mover ? mover.offsetHeight : 0, t: performance.now() };
  }
  function vr(o) { var l = o.l - SX, t = o.t - SY; return { left: l, top: t, width: o.w, height: o.h, right: l + o.w, bottom: t + o.h }; }
  window.addEventListener("resize", function () { G = null; }, { passive: true });
  function ends() {
    if (!G) measure(); var br = vr(G.b), host = vr(G.h);
    var sx = SX, sy = SY;
    var bx = host.left + host.width / 2 + sx + S[0].x, by = host.top + moveY + G.ot - 10 + sy + S[0].y;
    var cx = br.left + br.width / 2 + sx, cy = br.top + br.height / 2 + sy;
    var ax = bx - 30, ay = cy + (ax - cx) * Math.tan(-3.2 * Math.PI / 180);
    return { ax: ax, ay: ay, bx: bx, by: by };
  }
  function ropeStep(dt, t) {
    if (!rope) return;
    var e = ends(), P = rope.pts, n = P.length, i, k;
    var dist = Math.hypot(e.bx - e.ax, e.by - e.ay); rope.len = Math.max(dist * 1.06, (rope.len || 0) * .985); var L = rope.len / (n - 1);
    if (!rope.init) { for (i = 0; i < n; i++) { var f = i / (n - 1); P[i].x = P[i].ox = e.ax + (e.bx - e.ax) * f; P[i].y = P[i].oy = e.ay + (e.by - e.ay) * f; } rope.init = true; }
    var swing = S[0].v * .0016, wind = Math.sin(t / 900) * .06;
    for (i = 1; i < n - 1; i++) {
      var p = P[i], vx = (p.x - p.ox) * .96, vy = (p.y - p.oy) * .96, w = Math.sin(Math.PI * i / (n - 1));
      p.ox = p.x; p.oy = p.y;
      p.x += vx + (wind + swing) * w * 2; p.y += vy + 900 * dt * dt;
    }
    P[0].x = e.ax; P[0].y = e.ay; P[n - 1].x = e.bx; P[n - 1].y = e.by;
    for (k = 0; k < 24; k++) {
      for (i = 0; i < n - 1; i++) {
        var a2 = P[i], b2 = P[i + 1], dx = b2.x - a2.x, dy = b2.y - a2.y, d = Math.hypot(dx, dy) || 1, diff = (d - L) / d * .5;
        if (i > 0) { a2.x += dx * diff; a2.y += dy * diff; }
        if (i + 1 < n - 1) { b2.x -= dx * diff; b2.y -= dy * diff; }
      }
    }
    // smooth centreline (Catmull-Rom), then build the cloth: width twists a little along the length and narrows into the metal crimp
    var C = [], s, q;
    for (i = 0; i < n - 1; i++) {
      var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
      for (s = 0; s < 4; s++) { q = s / 4; var q2 = q * q, q3 = q2 * q;
        C.push({ x: .5 * (2 * p1.x + (-p0.x + p2.x) * q + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * q2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * q3),
                 y: .5 * (2 * p1.y + (-p0.y + p2.y) * q + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * q2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * q3) }); }
    }
    var tail = P[n - 1], tx = tail.x - P[n - 2].x, ty = tail.y - P[n - 2].y, tl = Math.hypot(tx, ty) || 1;
    var cEnd = { x: tail.x - tx / tl * 16, y: tail.y - ty / tl * 16 };
    C.push(cEnd);
    var m = C.length, Lf = [], Rt = [], S1 = [], S2 = [], W = 24, mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9, tw = t / 2600;
    for (i = 0; i < m; i++) {
      var A = C[Math.max(0, i - 1)], B = C[Math.min(m - 1, i + 1)], nx = -(B.y - A.y), ny = B.x - A.x, nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      var u = i / (m - 1), twist = .82 + .18 * Math.cos(u * 5.2 + tw + S[0].a * .05), endN = u > .9 ? 1 - (u - .9) / .1 * .38 : 1, hw2 = W / 2 * twist * endN;
      var c = C[i];
      Lf.push((c.x + nx * hw2).toFixed(1) + " " + (c.y + ny * hw2).toFixed(1)); Rt.push((c.x - nx * hw2).toFixed(1) + " " + (c.y - ny * hw2).toFixed(1));
      S1.push((c.x + nx * (hw2 - 3.2)).toFixed(1) + " " + (c.y + ny * (hw2 - 3.2)).toFixed(1)); S2.push((c.x - nx * (hw2 - 3.2)).toFixed(1) + " " + (c.y - ny * (hw2 - 3.2)).toFixed(1));
      if (c.x < mnx) mnx = c.x; if (c.y < mny) mny = c.y; if (c.x > mxx) mxx = c.x; if (c.y > mxy) mxy = c.y;
    }
    var poly = "M" + Lf.join("L") + "L" + Rt.reverse().join("L") + "Z", cen = "M" + C.map(function (c) { return c.x.toFixed(1) + " " + c.y.toFixed(1); }).join("L");
    rope.c.setAttribute("d", cen); rope.cl.setAttribute("d", poly); rope.fill.setAttribute("d", poly); rope.edge.setAttribute("d", poly);
    rope.weave.setAttribute("d", cen); rope.shade.setAttribute("d", cen); rope.sheen.setAttribute("d", cen);
    rope.st[0].setAttribute("d", "M" + S1.join("L")); rope.st[1].setAttribute("d", "M" + S2.join("L"));
    var ang = Math.atan2(ty, tx) * 57.3 - 90;
    rope.hw.setAttribute("transform", "translate(" + (tail.x - tx / tl * 10).toFixed(1) + " " + (tail.y - ty / tl * 10).toFixed(1) + ") rotate(" + ang.toFixed(1) + ")");
    // keep the SVG only as big as the ribbon, so the shadow stays cheap
    var pad = 40, L0 = Math.floor(mnx - pad), T0 = Math.floor(mny - pad), Wd = Math.ceil(mxx - mnx + pad * 2), Ht = Math.ceil(mxy - mny + pad * 2);
    rope.svg.style.left = L0 + "px"; rope.svg.style.top = T0 + "px";
    rope.svg.setAttribute("width", Wd); rope.svg.setAttribute("height", Ht); rope.svg.setAttribute("viewBox", L0 + " " + T0 + " " + Wd + " " + Ht);
  }
  ropeOn();
  if (wide.addEventListener) wide.addEventListener("change", function () { ropeOn(); wake(); });
  window.addEventListener("scroll", function () { wake(); }, { passive: true });

  // follow the reader down the About column (desktop only), eased so the badge drifts rather than snaps
  var mover = ropeHost && ropeHost.querySelector(".abl-move"), moveY = 0, moveV = 0;
  function follow(dt) {
    if (!mover) return;
    if (!rope) { if (moveY) { moveY = 0; mover.style.transform = ""; } return; }
    if (!G) measure(); var hr = vr(G.h), room = Math.max(0, hr.height - G.mh - 10);
    var target = Math.max(0, Math.min(room, 110 - hr.top));
    var k = 60, c = 2 * Math.sqrt(k) * .75;
    moveV += ((target - moveY) * k - moveV * c) * dt; moveY += moveV * dt;
    if (Math.abs(target - moveY) < .3 && Math.abs(moveV) < .3) { moveY = target; moveV = 0; }
    S[0].v += -moveV * dt * 2.2;
    mover.style.transform = "translate3d(0," + moveY.toFixed(1) + "px,0)";
  }
  // where the badge may fly: the whole About section, measured from its resting spot
  var sec = ropeHost && ropeHost.closest("section");
  function bounds() {
    if (!G) measure(); var sr = vr(G.s), hr = vr(G.h);
    var w = G.w, h = G.hh, restL = hr.left + hr.width / 2 - w / 2, restT = hr.top + moveY + G.ot;
    return { x0: sr.left + 12 - restL, x1: sr.right - 12 - (restL + w), y0: Math.min(0, Math.max(sr.top + 60, 70) - restT), y1: Math.max(0, Math.min(sr.bottom, window.innerHeight) - 16 - (restT + h)) }; // the walls never drag it above its resting spot
  }
  function fly(s, dt) {
    if (s.drag || !rope || s !== S[0] || away()) return;
    // the lanyard pulls the badge home like elastic; walls of the section bounce it back
    var k = 6, c = 3.4;
    s.vx += (-s.x * k - s.vx * c) * dt; s.vy += (-s.y * k - s.vy * c + 260) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    var b = bounds();
    if (s.x < b.x0) { s.x = b.x0; s.vx = Math.abs(s.vx) * .35; }
    if (s.x > b.x1) { s.x = b.x1; s.vx = -Math.abs(s.vx) * .35; }
    if (s.y < b.y0) { s.y = b.y0; s.vy = Math.abs(s.vy) * .35; }
    if (s.y > b.y1) { s.y = b.y1; s.vy = -Math.abs(s.vy) * .35; }
    // settle: the small gravity term leaves a resting sag; ease it out when nearly still
    if (Math.abs(s.vx) + Math.abs(s.vy) < 4 && Math.hypot(s.x, s.y) < 20) { s.x *= .9; s.y *= .9; }
    // spin follows the sideways speed
    s.v += (-(s.vx * .006) - s.a * .3) * dt * 30;
  }
  var run = false, prev = 0, visible = true;
  // the badge belongs to About: once the section is mostly out of view it goes straight home (never mid-drag)
  function home() {
    S.forEach(function (s) { if (s.drag) return; s.x = s.y = s.vx = s.vy = 0; s.el.style.transform = "rotate(" + s.a.toFixed(2) + "deg)"; });
    moveY = moveV = 0; if (mover) mover.style.transform = "";
  }
  function away() { if (!G || !sec) return false; var r = vr(G.s); return r.top > window.innerHeight * .55 || r.bottom < window.innerHeight * .2; }
  function tick(t) {
    var dt = Math.min(.033, (t - (prev || t)) / 1000); prev = t;
    if (!G || t - G.t > 600) measure();
    if (away()) home();
    S.forEach(function (s) {
      if (!s.drag) { var rest = Math.sin(t / 1500 + s.ph) * 1.2; s.v += (-(s.a - rest) * 36 - s.v * 5) * dt; s.a += s.v * dt; }
      fly(s, dt || .016);
      s.a = Math.max(-25, Math.min(25, s.a));
      s.el.style.transform = (s.x || s.y ? "translate(" + s.x.toFixed(1) + "px," + s.y.toFixed(1) + "px) " : "") + "rotate(" + s.a.toFixed(2) + "deg)";
      s.card.style.transform = "rotateY(" + Math.max(-8, Math.min(8, s.v * .025)).toFixed(2) + "deg)";
    });
    follow(dt || .016);
    ropeStep(dt || .016, t);
    if (run && visible) requestAnimationFrame(tick); else run = false;
  }
  function wake() { if (!run) { run = true; prev = 0; requestAnimationFrame(tick); } }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; if (visible) wake(); else home(); }); }).observe(ropeHost || badges[0]);
  } else wake();
})();
