/* The Task Meadow · "Wake up to <season>" photo hero.
   One real Swiss photograph per season, cross-faded and slowly drifting (Ken Burns),
   with a parallax that follows the cursor. A canvas on top carries the season's weather
   (petals, sunlit pollen, falling leaves, snow, fireflies). The cursor is the wind:
   move it and the particles nearby are pushed and swirled, fast moves throw a gust,
   and at night the fireflies drift toward it. */
(function () {
  "use strict";
  var host = document.getElementById("seasonStage");
  if (!host) return;
  var root = document.documentElement;
  var INFO = {
    spring: { word: "spring", place: "Lauterbrunnen in bloom", img: "assets/swiss/season-spring.jpg" },
    summer: { word: "summer", place: "Oeschinensee in the sun", img: "assets/swiss/season-summer.webp" },
    autumn: { word: "autumn", place: "Lavaux in gold", img: "assets/swiss/season-autumn.webp" },
    winter: { word: "winter", place: "Grindelwald under snow", img: "assets/swiss/season-winter.webp" },
    dark: { word: "starlight", place: "Lucerne at night", img: "assets/swiss/season-night.webp" }
  };
  function cur() { var t = root.getAttribute("data-theme"); return INFO[t] ? t : "spring"; }
  var calm = false; // animations always play (site owner)

  // ---------- photo layers ----------
  var photos = document.createElement("div");
  photos.className = "ss-photos"; photos.setAttribute("aria-hidden", "true");
  var layers = {};
  Object.keys(INFO).forEach(function (k) {
    var d = document.createElement("div"); d.className = "ss-ph"; d.setAttribute("data-s", k);
    photos.appendChild(d); layers[k] = d;
  });
  function load(k) { var d = layers[k]; if (!d.style.backgroundImage) d.style.backgroundImage = 'url("' + INFO[k].img + '")'; }
  var grade = document.createElement("div"); grade.className = "ss-grade"; grade.setAttribute("aria-hidden", "true");
  var cv = document.createElement("canvas"); cv.className = "ss-fx"; cv.setAttribute("aria-hidden", "true");
  host.insertBefore(cv, host.firstChild); host.insertBefore(grade, cv); host.insertBefore(photos, grade);
  load(cur());
  window.addEventListener("load", function () { setTimeout(function () { Object.keys(INFO).forEach(load); }, 1200); });

  // ---------- headline + pills ----------
  var word = document.getElementById("ssWord"), place = document.getElementById("ssPlace");
  var pills = Array.prototype.slice.call(document.querySelectorAll(".ss-pills button"));
  function sync() {
    var t = cur();
    load(t);
    Object.keys(layers).forEach(function (k) { layers[k].classList.toggle("on", k === t); });
    if (word) { word.textContent = INFO[t].word + "."; word.classList.remove("pop"); void word.offsetWidth; word.classList.add("pop"); }
    if (place) place.textContent = INFO[t].place;
    pills.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-s") === t ? "true" : "false"); });
    reseed();
  }
  function go(t) {
    var o = document.querySelector('#tpick button[data-t="' + t + '"]');
    if (o) o.click(); else root.setAttribute("data-theme", t);
  }
  pills.forEach(function (b) { b.addEventListener("click", function () { go(b.getAttribute("data-s")); }); });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- weather canvas ----------
  var ctx = cv.getContext("2d"), W = 0, H = 0, DPR = 1, parts = [], running = false, visible = true;
  var ptr = { x: -9999, y: -9999, vx: 0, vy: 0, on: false, t: 0 };
  var par = { x: 0, y: 0, tx: 0, ty: 0 };
  function size() {
    var b = host.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 1.5); W = b.width; H = b.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  var KIND = { spring: "petal", summer: "pollen", autumn: "leaf", winter: "snow", dark: "fly" };
  function target() { var k = KIND[cur()]; var base = k === "snow" ? 150 : k === "fly" ? 46 : k === "pollen" ? 60 : 70; return Math.round(base * Math.min(1, W / 1200 + .3) * (document.documentElement.classList.contains("lite") ? .45 : 1)); }
  function make(k, x, y, burst) {
    var p = { k: k, x: x, y: y, z: rand(.45, 1.25), rot: rand(0, 6.28), vr: rand(-.04, .04), ph: rand(0, 6.28), life: burst ? rand(160, 260) : Infinity };
    if (k === "snow") { p.vx = rand(-.3, .3); p.vy = rand(.4, 1.1) * p.z; p.r = rand(1.2, 3.6) * p.z; if (Math.random() < .4) { p.cr = true; p.r = rand(5, 10) * p.z; p.vr = rand(-.025, .025); } }
    else if (k === "petal") { p.vx = rand(.2, .9); p.vy = rand(.35, .9) * p.z; p.r = rand(5, 8.5) * p.z; p.c = ["#ffc4d6", "#ffd9e4", "#f7a1bd", "#fff0f4"][Math.floor(rand(0, 4))]; }
    else if (k === "leaf") { p.vx = rand(.3, 1.1); p.vy = rand(.6, 1.3) * p.z; p.r = rand(7, 12) * p.z; p.c = ["#e2721b", "#c9431c", "#f0a830", "#a83a1a", "#d98b2b"][Math.floor(rand(0, 5))]; }
    else if (k === "pollen") { p.vx = rand(-.15, .35); p.vy = rand(-.35, .1); p.r = rand(1.2, 3) * p.z; }
    else { p.vx = rand(-.4, .4); p.vy = rand(-.4, .4); p.r = rand(1.6, 2.8); }
    if (burst) { p.vx += ptr.vx * rand(.25, .55); p.vy += ptr.vy * rand(.25, .55) - (k === "snow" || k === "petal" || k === "leaf" ? rand(0, 1.2) : 0); }
    return p;
  }
  function spawnAnywhere(k, top) {
    var y = top ? rand(-60, -10) : rand(0, H);
    if (k === "pollen" || k === "fly") y = rand(H * .25, H);
    return make(k, rand(-40, W + 40), y, false);
  }
  function reseed() {
    if (!W) return;
    var k = KIND[cur()], n = target();
    parts = parts.filter(function (p) { return p.k === k; });
    while (parts.length < n) parts.push(spawnAnywhere(k, false));
    if (!running && !calm && visible) { running = true; requestAnimationFrame(tick); }
    if (calm) draw();
  }
  // sprites: each crystal size and each glow colour is drawn once, then stamped with drawImage (no per-frame paths or gradients)
  var SPR = {};
  function sprite(key, half, paint) {
    var c = SPR[key]; if (c) return c;
    c = document.createElement("canvas"); var px = Math.ceil(half * 2 * DPR) + 2; c.width = c.height = px;
    var g = c.getContext("2d"); g.setTransform(DPR, 0, 0, DPR, px / 2, px / 2); paint(g); c.half = px / 2 / DPR; return (SPR[key] = c);
  }
  function drawOne(p, t) {
    var a = p.life === Infinity ? 1 : Math.min(1, p.life / 60);
    if (p.k === "snow" && p.cr) {
      var rk = Math.round(p.r * 2) / 2, sp = sprite("c" + rk + "@" + DPR, rk + 2, function (g) { g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.lineCap = "round"; crystal(g, rk); });
      var co = Math.cos(p.rot) * DPR, si = Math.sin(p.rot) * DPR;
      ctx.globalAlpha = (.6 + .4 * Math.min(1, p.z)) * a;
      ctx.setTransform(co, si, -si, co, p.x * DPR, p.y * DPR); ctx.drawImage(sp, -sp.half, -sp.half, sp.half * 2, sp.half * 2); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      return;
    }
    if (p.k === "snow") {
      ctx.globalAlpha = (.55 + .45 * Math.min(1, p.z)) * a;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = "#fff"; ctx.fill();
      return;
    }
    if (p.k === "pollen" || p.k === "fly") {
      var glow = p.k === "fly" ? .55 + .45 * Math.sin(t / 380 + p.ph * 3) : .7 + .3 * Math.sin(t / 700 + p.ph);
      var R = p.r * (p.k === "fly" ? 5 : 3.2);
      var col = p.k === "fly" ? "255,236,140" : "255,244,200", gs = sprite(p.k + "@" + DPR, 16, function (g) { var gr = g.createRadialGradient(0, 0, 0, 0, 0, 16); gr.addColorStop(0, "rgba(" + col + ",1)"); gr.addColorStop(.35, "rgba(" + col + ",.35)"); gr.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 16, 0, 6.283); g.fill(); });
      ctx.globalAlpha = glow * a; ctx.drawImage(gs, p.x - R * gs.half / 16, p.y - R * gs.half / 16, R * gs.half / 8, R * gs.half / 8);
      return;
    }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.scale(1, .35 + .65 * Math.abs(Math.cos(p.ph))); // tumbling in 3D
    ctx.globalAlpha = .92 * a; ctx.fillStyle = p.c;
    ctx.beginPath();
    if (p.k === "petal") {
      ctx.moveTo(0, -p.r); ctx.bezierCurveTo(p.r * .9, -p.r * .6, p.r * .7, p.r * .7, 0, p.r);
      ctx.bezierCurveTo(-p.r * .7, p.r * .7, -p.r * .9, -p.r * .6, 0, -p.r);
    } else {
      ctx.moveTo(0, -p.r); ctx.quadraticCurveTo(p.r * .95, -p.r * .2, 0, p.r); ctx.quadraticCurveTo(-p.r * .95, -p.r * .2, 0, -p.r);
    }
    ctx.fill();
    if (p.k === "leaf") { ctx.strokeStyle = "rgba(90,30,10,.45)"; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(0, -p.r * .9); ctx.lineTo(0, p.r * 1.25); ctx.stroke(); }
    ctx.restore();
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
  function draw() {
    var t = performance.now();
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < parts.length; i++) drawOne(parts[i], t);
    ctx.globalAlpha = 1;
  }
  var last = 0;
  function tick(now) {
    if (!visible || calm) { running = false; return; }
    var dt = Math.min(2.5, last ? (now - last) / 16.7 : 1); last = now;
    var k = KIND[cur()], R = 170, breeze = Math.sin(now / 2600) * .25;
    // the wind fades when the cursor rests
    ptr.vx *= .9; ptr.vy *= .9;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      var dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
      if (ptr.on && d2 < R * R) {
        var d = Math.sqrt(d2) || 1, f = 1 - d / R;
        if (p.k === "fly") { p.vx -= dx / d * f * .12; p.vy -= dy / d * f * .12; } // fireflies come closer
        else {
          p.vx += (dx / d * f * 1.1 + ptr.vx * f * .09) * dt;
          p.vy += (dy / d * f * 1.1 + ptr.vy * f * .09) * dt;
          p.vr += (Math.random() - .5) * f * .06; // swirl
        }
      }
      if (p.k === "snow") { p.rot += p.vr * dt; p.vx += (breeze * .02 + Math.sin(now / 900 + p.ph) * .01) * dt; p.vy += (1 * p.z - p.vy) * .02 * dt; p.vx *= .985; }
      else if (p.k === "petal" || p.k === "leaf") {
        var fall = (p.k === "leaf" ? 1.15 : .75) * p.z;
        p.vx += ((breeze + .35) * .03 + Math.sin(now / 700 + p.ph) * .03) * dt; p.vy += (fall - p.vy) * .025 * dt; p.vx *= .98;
        p.ph += .05 * dt; p.rot += p.vr * dt; p.vr *= .995;
      } else if (p.k === "pollen") { p.vx += (Math.sin(now / 1500 + p.ph) * .006 + .002) * dt; p.vy += (Math.cos(now / 1300 + p.ph) * .006 - .002) * dt; p.vx *= .97; p.vy *= .97; }
      else { p.vx += Math.sin(now / 900 + p.ph * 5) * .012 * dt; p.vy += Math.cos(now / 1100 + p.ph * 3) * .012 * dt; p.vx *= .96; p.vy *= .96; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life !== Infinity) p.life -= dt;
      var out = p.y > H + 30 || p.x > W + 60 || p.x < -60 || p.y < -80;
      if (p.k === "pollen" || p.k === "fly") { if (p.y < -20) p.y = H + 10; if (p.y > H + 20) p.y = -10; if (p.x > W + 20) p.x = -10; if (p.x < -20) p.x = W + 10; out = false; }
      if (p.life <= 0 || p.k !== k) parts.splice(i, 1);
      else if (out) { if (p.life === Infinity) parts[i] = spawnAnywhere(k, true); else parts.splice(i, 1); }
    }
    while (parts.length < target()) parts.push(spawnAnywhere(k, true));
    // photo parallax eases toward the cursor
    par.x += (par.tx - par.x) * .06; par.y += (par.ty - par.y) * .06;
    photos.style.transform = "translate3d(" + (par.x * -22).toFixed(1) + "px," + (par.y * -14).toFixed(1) + "px,0)";
    draw();
    requestAnimationFrame(tick);
  }

  if (!calm) {
    host.addEventListener("pointermove", function (e) {
      var b = host.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, now = performance.now();
      if (ptr.on) { var s = Math.max(1, now - ptr.t) / 16.7; ptr.vx = (x - ptr.x) / s; ptr.vy = (y - ptr.y) / s; }
      ptr.x = x; ptr.y = y; ptr.on = true; ptr.t = now;
      par.tx = (x / W - .5) * 2; par.ty = (y / H - .5) * 2;
      // a quick flick throws a gust of the season into the air
      var sp = Math.abs(ptr.vx) + Math.abs(ptr.vy), k = KIND[cur()];
      if (sp > 14 && parts.length < 320) for (var n = Math.min(4, Math.floor(sp / 12)); n > 0; n--) parts.push(make(k, x + rand(-20, 20), y + rand(-20, 20), true));
    });
    host.addEventListener("pointerleave", function () { ptr.on = false; ptr.x = ptr.y = -9999; par.tx = par.ty = 0; });
    host.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a,button")) return;
      var b = host.getBoundingClientRect(), k = KIND[cur()];
      ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top;
      for (var n = 0; n < 18; n++) { ptr.vx = rand(-14, 14); ptr.vy = rand(-14, 6); parts.push(make(k, ptr.x, ptr.y, true)); }
      ptr.vx = ptr.vy = 0;
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !running) { running = true; last = 0; requestAnimationFrame(tick); }
    }).observe(host);
  }
  window.addEventListener("resize", function () { size(); if (calm) draw(); });
  size();
  sync();
})();
