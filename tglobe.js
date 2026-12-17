/* Tools reel (WebGL): one long, seamless 3D film ribbon carrying every tool flows through
   the page in slow waves, the tools sliding along it like a reel. Hover a tool to slow the reel
   and name it. "View all tools" (or a click on a tool) feeds the whole ribbon into the tablet's
   screen like film into a projector, and the tools burst out of the screen where it went in. */
(function () {
  "use strict";
  var box = document.getElementById("toolGlobe"), stage = document.getElementById("kioskStage"), sec = document.getElementById("tools");
  if (!box || !stage || !sec) return;
  var tiles = Array.prototype.slice.call(document.querySelectorAll("#ksGrid .ks-tile"));
  var N = tiles.length, btn = box.querySelector(".tg-open"), hint = box.querySelector(".tg-hint"), back = document.getElementById("tgBack");
  var holder = box.querySelector(".tg-stage"), cv = box.querySelector(".tg-gl"), grid = document.getElementById("ksGrid");
  var hoverTool = -1, HINT0 = hint ? hint.textContent : "";
  var feeding = false, feedT = 0, busy = false, tx = 0, ty = 0;

  // ---------- reel -> tablet ----------
  // 1) the long ribbon coils into a spinning spiral over the tablet  2) the tools stream down the spiral
  // into the screen one by one, each landing in its own slot  3) the tail drains and a scan shows them all
  var PA = .7, PB = 1.6, PC = .35, landed = {}, nLanded = 0, lastCell = null, pickTile = null, flowB0 = null;
  function land(id) {
    if (landed[id]) return; landed[id] = 1; nLanded++;
    var t = tiles[id]; t.classList.add("landed");
    if (!t.animate) return;
    var g = grid.getBoundingClientRect(), r = t.getBoundingClientRect();
    var dx = g.left + g.width / 2 - (r.left + r.width / 2), dy = g.top + g.height / 2 + spH * .5 * CT - (r.top + r.height / 2);
    t.animate([
      { opacity: 0, transform: "translate3d(" + dx.toFixed(0) + "px," + dy.toFixed(0) + "px,0) scale(.35) rotate(-12deg)", boxShadow: "0 30px 40px rgba(0,0,0,.55)" },
      { opacity: 1, offset: .2 },
      { opacity: 1, transform: "translate3d(0,-6px,0) scale(1.04)", boxShadow: "0 18px 26px rgba(0,0,0,.45)", offset: .75 },
      { opacity: 1, transform: "none", boxShadow: "0 0 0 rgba(0,0,0,0)" }
    ], { duration: 520, easing: "cubic-bezier(.25,.9,.3,1)" });
        var cnt = document.getElementById("ksCount"); if (cnt) cnt.textContent = nLanded;
  }
  function finale() {
    tiles.forEach(function (t, i) { if (!landed[i]) land(i); });
    grid.classList.remove("feed-wait");
    tiles.forEach(function (t) { t.classList.remove("landed"); });
    var panel = stage.querySelector(".ks-panel");
    var scr = stage.querySelector(".ks-screen");
    if (document.body.animate) document.querySelectorAll("#tools .ks-cat").forEach(function (b, i) {
      b.animate([{ opacity: 0, transform: "translate3d(-30px,0,0)", filter: "brightness(2.2)" }, { opacity: 1, transform: "none", filter: "brightness(1)" }], { duration: 520, delay: i * 50, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards" });
    });
    var cnt = document.getElementById("ksCount"); if (cnt) cnt.textContent = N;
    if (pickTile) { var p = pickTile; setTimeout(function () { p.classList.add("tg-pick"); }, 900); }
    // hide the reel at once: once feeding stops it would spring back to its idle shape across the tablet
    box.classList.remove("feeding"); sec.classList.add("tg-done"); busy = false;
  }
  function desk(tile) {
    if (busy) return; busy = true; pickTile = tile || null;
    landed = {}; nLanded = 0; lastCell = null; flowB0 = null;
    var c = document.querySelector('.ks-cat[data-f="' + (tile ? tile.dataset.cat : "all") + '"]');
    tiles.forEach(function (t) { t.classList.remove("tg-pick", "landed"); });
    sec.classList.add("tg-on"); box.classList.add("feeding"); btn.setAttribute("aria-expanded", "true");
    stage.classList.remove("in");
    grid.classList.add("feed-wait");
    if (c) c.click();
    var cnt = document.getElementById("ksCount"); setTimeout(function () { if (cnt && busy) cnt.textContent = "0"; }, 500);
    var kiosk = document.getElementById("kiosk");
    if (kiosk.animate) kiosk.animate([{ opacity: 0, transform: "perspective(1600px) translate3d(0,50px,-180px) rotateX(10deg) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 650, easing: "cubic-bezier(.2,.9,.25,1)" });
    var r = stage.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * .35) window.scrollBy({ top: r.top - 90, behavior: "smooth" });
    if (!gl) { tiles.forEach(function (t, i) { setTimeout(function () { land(i); }, i * 60); }); return setTimeout(finale, N * 60 + 300); }
    // lay the canvas over the tablet and aim the spiral at the middle of its tool wall
    setTimeout(function () {
      var wrapR = box.parentNode.getBoundingClientRect(), g = grid.getBoundingClientRect();
      holder.style.height = Math.max(440, g.height + 240) + "px";
      var top = g.top + g.height / 2 - wrapR.top - holder.offsetHeight / 2;
      box.style.top = top + "px";
      size();
      var cr = cv.getBoundingClientRect();
      tx = g.left + g.width / 2 - (cr.left + cr.width / 2); ty = (cr.top + cr.height / 2) - (g.top + g.height / 2);
      spR = Math.min(g.width * .42, 300); spH = Math.min(g.height * .9, 560);
      feeding = true; feedT = 0; start();
    }, 220);
  }
  function decode(jobs) {
    var t0 = performance.now();
    jobs.forEach(function (j) { if (j.el) j.txt = j.el.dataset.full || (j.el.dataset.full = j.el.textContent); });
    (function dec(now) {
      var el = now - t0, live = false;
      jobs.forEach(function (j) {
        if (!j.el) return;
        var k = (el - j.t0) / 480; if (k >= 1) { if (j.el.textContent !== j.txt) j.el.textContent = j.txt; return; }
        live = true; if (k < 0) return;
        var n = Math.floor(j.txt.length * k), out = j.txt.slice(0, n);
        for (var c = n; c < j.txt.length; c++) out += j.txt[c] === " " ? " " : GLY[(Math.random() * GLY.length) | 0];
        j.el.textContent = out;
      });
      if (live) requestAnimationFrame(dec);
    })(t0);
  }
  var GLY = "01<>/\\#$%&*+=?ABCDEFXYZ";
  function warp() {
    var panel = stage.querySelector(".ks-panel"); if (!panel) return;
    var w = document.createElement("span"); w.className = "tg-warp"; w.setAttribute("aria-hidden", "true");
    var g = grid.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    w.style.left = (g.left + g.width / 2 - pr.left) + "px"; w.style.top = (g.top + g.height / 2 - pr.top) + "px";
    panel.appendChild(w); setTimeout(function () { w.remove(); }, 1400);
  }
  function burst(pick) {
    if (!document.body.animate) { if (pick) pick.classList.add("tg-pick"); return; }
    var panel = stage.querySelector(".ks-panel"), pr = panel.getBoundingClientRect(), SCAN = 950;
    var sc = document.createElement("span"); sc.className = "tg-scan"; sc.setAttribute("aria-hidden", "true"); panel.appendChild(sc);
    setTimeout(function () { sc.remove(); }, SCAN + 200);
    document.querySelectorAll("#tools .ks-cat").forEach(function (b, i) {
      b.animate([{ opacity: 0, transform: "translate3d(-30px,0,0)", filter: "brightness(2.2)" }, { opacity: 1, transform: "none", filter: "brightness(1)" }], { duration: 520, delay: i * 50, easing: "cubic-bezier(.2,.9,.25,1)", fill: "backwards" });
    });
    var jobs = [];
    tiles.forEach(function (t) {
      var r = t.getBoundingClientRect(), d = Math.max(0, (r.top + r.height / 2 - pr.top) / pr.height) * SCAN;
      t.animate([
        { opacity: 0, clipPath: "inset(0 0 100% 0)", filter: "brightness(3) saturate(0)", transform: "translate3d(0,6px,0) scale(.97)", boxShadow: "0 0 0 1px rgba(120,210,255,0)" },
        { opacity: 1, clipPath: "inset(0 0 0% 0)", filter: "brightness(1.9) saturate(.6)", transform: "none", boxShadow: "0 0 0 1px rgba(130,215,255,.95), 0 0 26px rgba(90,190,255,.55)", offset: .45 },
        { opacity: 1, clipPath: "inset(0 0 0% 0)", filter: "brightness(1) saturate(1)", transform: "none", boxShadow: "0 0 0 1px rgba(130,215,255,0), 0 0 0 rgba(90,190,255,0)" }
      ], { duration: 720, delay: d, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
      var b = t.querySelector(".kt-txt b"); if (b) jobs.push({ el: b, txt: b.dataset.full || (b.dataset.full = b.textContent), t0: d + 120 });
    });
    // names decode out of noise
    var t0 = performance.now();
    (function dec(now) {
      var el = now - t0, live = false;
      jobs.forEach(function (j) {
        var k = (el - j.t0) / 520; if (k >= 1) { if (j.el.textContent !== j.txt) j.el.textContent = j.txt; return; }
        live = true; if (k < 0) return;
        var n = Math.floor(j.txt.length * k), out = j.txt.slice(0, n);
        for (var c = n; c < j.txt.length; c++) out += j.txt[c] === " " ? " " : GLY[(Math.random() * GLY.length) | 0];
        j.el.textContent = out;
      });
      if (live) requestAnimationFrame(dec);
    })(t0);
    if (pick) setTimeout(function () { pick.classList.add("tg-pick"); }, SCAN + 500);
  }
  btn.addEventListener("click", function () { desk(null); });
  if (back) back.addEventListener("click", function () {
    var k = document.getElementById("kiosk");
    function swap() { sec.classList.remove("tg-on", "tg-done"); btn.setAttribute("aria-expanded", "false"); box.style.top = ""; holder.style.height = ""; feedT = 0; if (gl) { size(); start(); } box.scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (!k.animate) return swap();
    k.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "perspective(1600px) translate3d(0,40px,-260px) rotateX(-12deg) scale(.8)", filter: "blur(8px)" }], { duration: 450, easing: "cubic-bezier(.5,0,.75,0)" }).onfinish = swap;
  });

  var LITE = document.documentElement.classList.contains("lite");
  // reduced motion: the reel holds still (hover still names each tool); its last frame is kept on screen
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (LITE && hint) hint.textContent = "Tap to open every tool I use, sorted by pocket.";
  var gl = !LITE && cv && (cv.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true }) || cv.getContext("experimental-webgl"));
  if (!gl) {
    // phones and low-power devices: the same reel as a light CSS film strip, built from the Tool Desk tiles
    box.classList.add("nogl");
    var strip = document.createElement("div"); strip.className = "tg-strip"; strip.setAttribute("aria-hidden", "true");
    var cells = tiles.map(function (t) { return '<span class="tg-cell" style="--c:' + (t.style.getPropertyValue("--c") || "#333") + '"><span class="tg-ci' + (t.querySelector(".kt-logo") ? " lg" : "") + '">' + t.querySelector(".kt-ico").innerHTML + '</span><b>' + t.querySelector(".kt-txt b").textContent + "</b></span>"; }).join("");
    strip.innerHTML = '<div class="tg-run">' + cells + cells + "</div>";
    strip.addEventListener("click", function () { desk(null); });
    box.insertBefore(strip, btn);
    return;
  }

  // ---------- matrices (column-major) ----------
  // ---------- matrices (column-major) ----------
  function mul(a, b) { var o = new Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2), nf = 1 / (n - fa); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) * nf, -1, 0, 0, 2 * fa * n * nf, 0]; }
  function rX(r) { var c = Math.cos(r), s = Math.sin(r); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function rY(r) { var c = Math.cos(r), s = Math.sin(r); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function rZ(r) { var c = Math.cos(r), s = Math.sin(r); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function sc(s) { return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]; }

  // ---------- shaders ----------
  function prog(vs, fs) {
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p;
  }
  var VS = "attribute vec3 p,n;attribute vec3 t;uniform mat4 mv,pr;varying vec3 vT,vN,vP;" +
    "void main(){vec4 q=mv*vec4(p,1.);vP=q.xyz;vN=mat3(mv)*n;vT=t;gl_Position=pr*q;}";
  // the film: a real 35mm celluloid strip. Printed frames, glossy acetate highlight, dark matte base
  // on the back, soft depth falloff. No neon.
  var RIB = prog(VS,
    "precision mediump float;uniform sampler2D tex;uniform float hov,ready,cnt,time,boost,dz;varying vec3 vT,vN,vP;" +
    "void main(){float id=mod(floor(vT.x),cnt);vec2 cell=vec2(mod(id,6.),floor(id/6.));" +
    "vec2 uv=(cell+vec2(clamp(fract(vT.x),.002,.998),vT.y))/6.;" +
    "vec3 c=mix(vec3(.13,.12,.11),texture2D(tex,uv).rgb,ready);" +
    "vec3 nn=normalize(vN);if(!gl_FrontFacing)nn=-nn;vec3 v=normalize(-vP),L=normalize(vec3(-.35,.6,.75));" +
    "float df=max(dot(nn,L),0.);float lit=.45+.55*df;" +
    "vec3 h=normalize(L+v);float sp=pow(max(dot(nn,h),0.),60.)*.55+pow(max(dot(nn,h),0.),8.)*.08;" +
    "float fr=pow(1.-abs(dot(nn,v)),4.)*.18;" +
    "vec3 col=c*lit*vec3(1.,.98,.94)+vec3(sp+fr);" +
    // the back of real film: clear amber acetate, the printed frames showing through faded and mirrored
    "if(!gl_FrontFacing){float lum=dot(c,vec3(.3,.59,.11));vec3 base=mix(vec3(.86,.66,.42),vec3(.98,.86,.66),lum);" +
    "base=mix(base,c,.22);col=base*(.62+.38*df)+vec3(sp*.7+fr);}" +
    "if(abs(id-hov)<.5)col*=1.12;" +
    "float fog=smoothstep(-dz-700.,-dz+200.,vP.z);col*=.55+.45*fog;" +
    "float a=smoothstep(0.,.06,vT.z)*smoothstep(1.,.94,vT.z);gl_FragColor=vec4(col*a,a);}");
  // a soft neon halo around the film (additive)
  var GLOW = prog(VS,
    "precision mediump float;uniform float boost;varying vec3 vT,vN,vP;" +
    "void main(){float d=abs(vT.y*2.-1.);float g=pow(smoothstep(1.,.4,d),2.)*smoothstep(.36,.47,d)*(.28+boost*.6);" +
    "float a=smoothstep(0.,.06,vT.z)*smoothstep(1.,.94,vT.z);gl_FragColor=vec4(vec3(.3,.78,1.)*g*a,0.);}");
  // sparks shed by the film
  var PTS = prog("attribute vec4 p;uniform mat4 mv,pr;uniform float sz;varying float va;" +
    "void main(){vec4 q=mv*vec4(p.xyz,1.);gl_Position=pr*q;gl_PointSize=sz/max(-q.z,1.);va=p.w;}",
    "precision mediump float;varying float va;void main(){float r=length(gl_PointCoord-.5);float g=smoothstep(.5,0.,r);g*=g;" +
    "gl_FragColor=vec4((vec3(.4,.85,1.)*g+vec3(1.)*pow(g,4.)*.7)*va,0.);}");

  // ---------- textures ----------
  // ---------- textures ----------
  function texFrom(src, cb) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 30, 50, 255]));
    function up(img) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); } catch (e) { return; }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      cb && cb();
    }
    if (typeof src === "string") { var im = new Image(); im.onload = function () { up(im); }; im.src = src; } else up(src);
    return t;
  }
  // the reel: one atlas cell per tool (6 x 6 grid of 320 x 140)
  // the reel: one atlas cell per tool (6 x 6 grid of 320 x 140)
  var CW = 320, CH = 140, atlas = null, atlasReady = 0;
  function rr(x, y, w, h, r) { var c = ctx2; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  var ac = document.createElement("canvas"); ac.width = CW * 6; ac.height = CH * 6; var ctx2 = ac.getContext("2d");
  function iconOf(t) {
    var ico = t.querySelector(".kt-ico"), cs = getComputedStyle(t);
    var c = (t.style.getPropertyValue("--c") || "#334").trim(), fg = (t.style.getPropertyValue("--fg") || "#fff").trim(), ring = (t.style.getPropertyValue("--ring") || "").trim();
    var logo = ico.classList.contains("kt-logo"); // full-colour brand logo on a white tile
    var o = { c: logo ? "#ffffff" : c, fg: fg, ring: logo ? c : ring, pad: logo || ico.classList.contains("pad") };
    var use = ico.querySelector("use"), img = ico.querySelector("img"), fa = ico.querySelector("i");
    return new Promise(function (res) {
      function done(im) { o.img = im; res(o); }
      if (use) {
        var sym = document.getElementById((use.getAttribute("href") || "").slice(1));
        if (!sym) return res(o);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + sym.getAttribute("viewBox") + '" style="color:' + fg + '" fill="' + fg + '">' + sym.innerHTML + "</svg>";
        var im = new Image(); im.onload = function () { done(im); }; im.onerror = function () { res(o); };
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      } else if (img) {
        var im2 = new Image(); im2.onload = function () { o.raster = true; done(im2); }; im2.onerror = function () { res(o); }; im2.src = img.src;
      } else if (fa) {
        var bs = getComputedStyle(fa, "::before"); o.glyph = (bs.content || "").replace(/["']/g, ""); o.font = getComputedStyle(fa).fontWeight + " 46px " + getComputedStyle(fa).fontFamily; res(o);
      } else res(o);
    });
  }
  function buildAtlas() {
    var nameFont = getComputedStyle(document.querySelector(".ks-tile .kt-txt b") || document.body).fontFamily;
    Promise.all(tiles.map(iconOf)).then(function (icons) {
      var c = ctx2;
      tiles.forEach(function (t, i) {
        var x = (i % 6) * CW, y = Math.floor(i / 6) * CH, ic = icons[i];
        var g = c.createLinearGradient(0, y, 0, y + CH); g.addColorStop(0, "#14171d"); g.addColorStop(.5, "#252a34"); g.addColorStop(1, "#14171d");
        c.fillStyle = g; c.fillRect(x, y, CW, CH);
        c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(x, y, 2, CH);
        c.fillStyle = "rgba(255,255,255,.88)";
        for (var k = 0; k < CW; k += 22) { rr(x + k + 6, y + 7, 11, 8, 2.5); c.fill(); rr(x + k + 6, y + CH - 15, 11, 8, 2.5); c.fill(); }
        // icon
        var ix = x + 22, iy = y + 32, s = 76;
        c.save(); rr(ix, iy, s, s, 18); c.fillStyle = ic.c; c.fill();
        if (ic.ring) { c.lineWidth = 4; c.strokeStyle = ic.ring; c.stroke(); }
        c.clip();
        if (ic.img && ic.raster) { var m = ic.pad ? s * .16 : 0; try { c.drawImage(ic.img, ix + m, iy + m, s - 2 * m, s - 2 * m); } catch (e) {} }
        else if (ic.img) c.drawImage(ic.img, ix + 17, iy + 17, s - 34, s - 34);
        else if (ic.glyph) { c.fillStyle = ic.fg; c.font = ic.font; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(ic.glyph, ix + s / 2, iy + s / 2 + 2); c.textAlign = "left"; }
        c.restore();
        // words
        var name = t.querySelector(".kt-txt b").textContent;
        var pocket = ((document.querySelector('.ks-cat[data-f="' + t.dataset.cat + '"] b') || {}).textContent || "").toUpperCase();
        // the full name, never truncated: shrink to fit, or set it on two lines
        c.fillStyle = "#fff"; c.textBaseline = "alphabetic";
        var maxW = CW - 116 - 12, fs = 32, lines = [name];
        c.font = "700 " + fs + "px " + nameFont;
        while (c.measureText(name).width > maxW && fs > 25) { fs -= 1; c.font = "700 " + fs + "px " + nameFont; }
        if (c.measureText(name).width > maxW && name.indexOf(" ") > 0) {
          var cut = name.lastIndexOf(" "); lines = [name.slice(0, cut), name.slice(cut + 1)]; fs = 26; c.font = "700 26px " + nameFont;
          while ((c.measureText(lines[0]).width > maxW || c.measureText(lines[1]).width > maxW) && fs > 20) { fs -= 1; c.font = "700 " + fs + "px " + nameFont; }
        }
        if (lines.length > 1) { c.fillText(lines[0], x + 116, y + 58); c.fillText(lines[1], x + 116, y + 58 + fs + 2); }
        else c.fillText(name, x + 116, y + 72);
        c.fillStyle = "rgba(255,255,255,.72)"; c.font = "700 15px " + nameFont;
        c.fillText(pocket.split("").join(String.fromCharCode(8202)), x + 117, y + (lines.length > 1 ? 112 : 102));
      });
      atlas = texFrom(ac, function () { atlasReady = 1; start(); });
    });
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(buildAtlas);

  // ---------- the ribbon path ----------
  var M = 420, HW = 38, CELLW = HW * 2 * CW / CH; // world width of one tool on the ribbon
  var rbuf = gl.createBuffer(), ridx = gl.createBuffer(), data = new Float32Array((M + 1) * 2 * 9), idx = [];
  for (var q = 0; q < M; q++) { var v0 = q * 2; idx.push(v0, v0 + 1, v0 + 2, v0 + 2, v0 + 1, v0 + 3); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ridx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  var C = new Float32Array((M + 1) * 3), U = new Float32Array(M + 1), Z = new Float32Array(M + 1), WD = new Float32Array(M + 1);
  var FR = new Float32Array((M + 1) * 9), gdata = new Float32Array((M + 1) * 2 * 9), gbuf = gl.createBuffer(), kmNow = 0;
  // sparks
  var NP = 200, SP = [], pdata = new Float32Array(NP * 4), pbuf = gl.createBuffer();
  for (var pi = 0; pi < NP; pi++) SP.push({ life: 0, age: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  function spark(p) {
    var i = 8 + Math.floor(Math.random() * (M - 16)); if (Z[i] > .92) i = Math.floor(Math.random() * M * .6);
    var o = i * 9, sg = Math.random() < .5 ? -1 : 1, off = HW * WD[i] * (1 + Math.random() * .25) * sg;
    p.x = C[i * 3] + FR[o + 3] * off; p.y = C[i * 3 + 1] + FR[o + 4] * off; p.z = C[i * 3 + 2] + FR[o + 5] * off;
    var along = (Math.random() * 80 - 20) * (feeding ? 4 : 1), out = (Math.random() * 30 + 8) * sg;
    p.vx = FR[o] * along + FR[o + 3] * out + (Math.random() - .5) * 20; p.vy = FR[o + 1] * along + FR[o + 4] * out + (Math.random() - .5) * 20; p.vz = FR[o + 2] * along + FR[o + 5] * out + (Math.random() - .5) * 20;
    p.age = 0; p.life = .7 + Math.random() * 1.2;
  }
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  // idle: a long ribbon rolling through the page in slow 3D waves
  function idle(s, t, o) {
    var x = -1250 + 2500 * s;
    var loop = 0;
    o[0] = x - loop * 210 * Math.sin((s - .5) / .07 * 1.6);
    o[1] = 95 * Math.sin(Math.PI * 2 * s * 1.15 + t * .35) - 10 + loop * 120 * (1 - Math.cos((s - .5) / .07 * 1.6)) * .5;
    o[2] = 320 * Math.cos(Math.PI * 2 * s * .8 + t * .28) - 160 + loop * 160;
  }
  // spiral: a vortex of film over the tablet, converging into the middle of the tool wall
  var spR = 300, RD = new Float32Array((M + 1) * 2);
  // a tornado: a conical helix around a vertical axis, wide at the top, narrowing to a tip
  // in the tool wall, seen a little from above so each loop opens into an ellipse
  var spH = 520, TILT = .3, CT = Math.cos(TILT), ST = Math.sin(TILT);
  function spiral(q, time, o, i) {
    var th = q * 4.2 * Math.PI * 2 - time * 1.6, r = 14 + spR * Math.pow(1 - q, 1.15);
    // the funnel's lower half wanders gently, like a real twister
    var sw = q * q, x = r * Math.cos(th) + Math.sin(time * 1.1 + q * 2.6) * 26 * sw, z = r * Math.sin(th) + Math.cos(time * .9 + q * 2.2) * 18 * sw, y = spH * (.5 - q);
    o[0] = tx + x; o[1] = ty + y * CT - z * ST; o[2] = y * ST + z * CT;
  }
  var flow = 0, speed = RM ? 0 : .2, fitNow = 1, drainNow = 0;
  function buildRibbon(time) {
    var A = [0, 0, 0], F = [0, 0, 0];
    var km = kmNow, shift = drainNow;
    for (var i = 0; i <= M; i++) {
      var s = i / M, z = Math.min(s, .9), w = 1;
      idle(s, time, A);
      if (km > 0) {
        var q = s + shift * 1.02;
        spiral(Math.min(q, 1), time, F, i);
        A[0] += (F[0] - A[0]) * km; A[1] += (F[1] - A[1]) * km; A[2] += (F[2] - A[2]) * km;
        var inn = clamp((q - .9) / .1); w = 1 - (.35 * q + inn * .4) * km;
        z = Math.max(z, q >= 1 ? 1 : .9 + inn * .1 * km);
      }
      C[i * 3] = A[0]; C[i * 3 + 1] = A[1]; C[i * 3 + 2] = A[2]; Z[i] = z; WD[i] = w;
    }
    var len = 0;
    for (i = 0; i <= M; i++) {
      var a0 = Math.max(0, i - 1), a1 = Math.min(M, i + 1);
      var tx_ = C[a1 * 3] - C[a0 * 3], ty_ = C[a1 * 3 + 1] - C[a0 * 3 + 1], tz_ = C[a1 * 3 + 2] - C[a0 * 3 + 2], tl = Math.hypot(tx_, ty_, tz_) || 1;
      tx_ /= tl; ty_ /= tl; tz_ /= tl;
      if (i > 0) len += Math.hypot(C[i * 3] - C[i * 3 - 3], C[i * 3 + 1] - C[i * 3 - 2], C[i * 3 + 2] - C[i * 3 - 1]);
      var bx = -ty_ * tx_, by = 1 - ty_ * ty_, bz = -ty_ * tz_, bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
      if (kmNow > 0) {
        // the film stands upright on the tornado (width along its tilted vertical axis)
        var kk = kmNow * kmNow; bx = bx * (1 - kk); by = by * (1 - kk) + CT * kk; bz = bz * (1 - kk) + ST * kk;
        var dp = bx * tx_ + by * ty_ + bz * tz_; bx -= dp * tx_; by -= dp * ty_; bz -= dp * tz_;
        bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
      }
      var nx = ty_ * bz - tz_ * by, ny = tz_ * bx - tx_ * bz, nz = tx_ * by - ty_ * bx;
      // the film twists gently about its own length as it travels
      var tw = .6 * Math.sin(Math.PI * 2 * (i / M) * .7 + time * .5) * (1 - kmNow), cs = Math.cos(tw), sn = Math.sin(tw);
      var bx2 = bx * cs + nx * sn, by2 = by * cs + ny * sn, bz2 = bz * cs + nz * sn;
      nx = nx * cs - bx * sn; ny = ny * cs - by * sn; nz = nz * cs - bz * sn; bx = bx2; by = by2; bz = bz2;
      var fo = i * 9; FR[fo] = tx_; FR[fo + 1] = ty_; FR[fo + 2] = tz_; FR[fo + 3] = bx; FR[fo + 4] = by; FR[fo + 5] = bz;
      var u = len / CELLW - flow; U[i] = u;
      var hw = HW * WD[i];
      for (var side = 0; side < 2; side++) {
        var sg = side ? -1 : 1, o = (i * 2 + side) * 9;
        data[o] = C[i * 3] + bx * hw * sg; data[o + 1] = C[i * 3 + 1] + by * hw * sg; data[o + 2] = C[i * 3 + 2] + bz * hw * sg;
        data[o + 3] = nx; data[o + 4] = ny; data[o + 5] = nz;
        data[o + 6] = u; data[o + 7] = side ? 1 : 0; data[o + 8] = Z[i];
        var gw = hw * 2.4;
        gdata[o] = C[i * 3] + bx * gw * sg; gdata[o + 1] = C[i * 3 + 1] + by * gw * sg; gdata[o + 2] = C[i * 3 + 2] + bz * gw * sg;
        gdata[o + 3] = nx; gdata[o + 4] = ny; gdata[o + 5] = nz; gdata[o + 6] = u; gdata[o + 7] = side ? 1 : 0; gdata[o + 8] = Z[i];
      }
    }
  }

  // ---------- render loop ----------
  var W = 0, H = 0, DPR = 1, live = false, running = false, last = 0, lastDraw = 0;
  var mx = 0, my = 0, tmx = 0, tmy = 0, px = -1, py = -1, MVP = null, MV = null, PR = null;
  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }
  function loc(p, n) { var m = p.__l || (p.__l = {}); return n in m ? m[n] : (m[n] = gl.getAttribLocation(p, n)); }
  function uni(p, n) { var m = p.__u || (p.__u = {}); return n in m ? m[n] : (m[n] = gl.getUniformLocation(p, n)); }
  function frame(now) {
    if (!(live || feeding)) { running = false; return; }
    var dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    var time = RM && !feeding ? 8 : now / 1000; // reduced motion: one fixed, readable pose
    if (feeding) feedT += dt;
    var want = feeding ? 1.2 : hoverTool >= 0 ? .04 : RM ? 0 : .2; speed += (want - speed) * Math.min(1, dt * 4);
    var pb = clamp((feedT - PA) / PB);
    if (feeding && feedT >= PA) { if (flowB0 === null) flowB0 = flow; flow = flowB0 + (N + .2) * ease(pb); }
    else flow += speed * dt;
    drainNow = feeding ? ease(clamp((feedT - PA - PB) / PC)) : 0;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    if (!W) size();
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    var fov = 30 * Math.PI / 180, D = (H / 2) / Math.tan(fov / 2), km = feeding ? ease(clamp(feedT / PA)) : 0;
    var fit = Math.min(1, W / (W < 700 ? 900 : 1250), H / 600);
    fitNow = fit + (1 - fit) * km; kmNow = km;
    var boost = feeding ? Math.min(1, feedT / .4) : 0;
    PR = persp(fov, W / H, 50, D + 3000);
    var world = mul(tr(0, 0, -D), mul(rX((.07 + my * .1) * (1 - km)), mul(rY(mx * .25 * (1 - km)), sc(fitNow))));
    buildRibbon(time);
    gl.useProgram(RIB); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ridx);
    var a0 = loc(RIB, "p"), a1 = loc(RIB, "n"), a2 = loc(RIB, "t");
    gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 3, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 3, gl.FLOAT, false, 36, 24);
    gl.uniformMatrix4fv(uni(RIB, "mv"), false, new Float32Array(world)); MV = world;
    gl.uniformMatrix4fv(uni(RIB, "pr"), false, new Float32Array(PR));
    gl.uniform1f(uni(RIB, "time"), time); gl.uniform1f(uni(RIB, "boost"), boost); gl.uniform1f(uni(RIB, "dz"), D);
    gl.uniform1f(uni(RIB, "hov"), feeding ? -1 : hoverTool); gl.uniform1f(uni(RIB, "ready"), atlasReady); gl.uniform1f(uni(RIB, "cnt"), N);
    gl.activeTexture(gl.TEXTURE0); if (atlas) gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(uni(RIB, "tex"), 0);
    gl.drawElements(gl.TRIANGLES, M * 6, gl.UNSIGNED_SHORT, 0);
    [a1, a2].forEach(function (l) { if (l >= 0) gl.disableVertexAttribArray(l); });
    gl.depthMask(true);
    MVP = mul(PR, world);
    if (px >= 0 && !feeding) pick();
    if (feeding && feedT >= PA && feedT < PA + PB + .05) {
      // every tool that slides into the middle of the spiral lands on the tablet
      var cell = Math.floor(U[Math.round(M * .965)]);
      if (lastCell === null) lastCell = cell;
      while (lastCell > cell) { lastCell--; land(((lastCell + 1) % N + N) % N); }
    }
    if (feeding && feedT > PA + PB + PC) { feeding = false; finale(); }
    requestAnimationFrame(frame);
  }
  // which tool is under the cursor: nearest front-most point of the ribbon's centre line
  function pick() {
    var best = -1, bestZ = -1e9, m = MVP, f = (H / 2) / Math.tan(15 * Math.PI / 180);
    for (var i = 0; i <= M; i += 2) {
      if (Z[i] < .05 || Z[i] > .95) continue;
      var x = C[i * 3], y = C[i * 3 + 1], z = C[i * 3 + 2];
      var cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      var sx = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / cw * .5 + .5) * W, sy = (1 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / cw * .5 + .5)) * H;
      var vz = MV[2] * x + MV[6] * y + MV[10] * z + MV[14];
      var rad = HW * fitNow * f / -vz * 1.1;
      if (Math.hypot(sx - px, sy - py) < rad && vz > bestZ) { bestZ = vz; best = i; }
    }
    var t = best < 0 ? -1 : ((Math.floor(U[best]) % N) + N) % N;
    if (t !== hoverTool) {
      hoverTool = t; holder.classList.toggle("on-tool", t >= 0);
      if (hint) hint.textContent = t >= 0 ? tiles[t].querySelector(".kt-txt b").textContent + " · click to open its pocket" : HINT0;
    }
  }
  holder.addEventListener("pointermove", function (e) {
    var b = cv.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top;
    tmx = (px / W - .5) * 2; tmy = (py / H - .5) * 2;
    start();
  });
  holder.addEventListener("pointerleave", function () { px = py = -1; tmx = tmy = 0; hoverTool = -1; holder.classList.remove("on-tool"); if (hint) hint.textContent = HINT0; });
  holder.addEventListener("click", function () { if (hoverTool >= 0) desk(tiles[hoverTool]); });
  window.addEventListener("resize", function () { size(); });
  function start() { if ((live || feeding) && !running) { running = true; last = 0; requestAnimationFrame(frame); } }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { live = es[0].isIntersecting; if (live) size(); start(); }, { rootMargin: "100px 0px" }).observe(holder);
  else { live = true; start(); }
})();
