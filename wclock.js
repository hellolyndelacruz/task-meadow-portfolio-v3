// Realistic analog world clocks (brushed-steel bezel, glass, enamel hands, quartz second hand; dark face at night).
// window.TMClock builds and ticks them. Used by the loading intro (here) and by the clock wall in Contact (tzwall.js).
window.TMClock = (function () {
  // shared gradients and the hand shadow, defined once and kept for the whole visit
  function defs() {
    if (document.getElementById("wcDefs")) return;
    var d = document.createElement("div");
    d.innerHTML = '<svg id="wcDefs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="wcBezel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".28" stop-color="#b9c1c9"/><stop offset=".5" stop-color="#eef1f4"/><stop offset=".72" stop-color="#7d8790"/><stop offset="1" stop-color="#d9dee3"/></linearGradient>' +
      '<linearGradient id="wcLip" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f2f4f6"/><stop offset="1" stop-color="#5e666e"/></linearGradient>' +
      '<radialGradient id="wcDay" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fffefa"/><stop offset=".75" stop-color="#f3eee2"/><stop offset="1" stop-color="#e2dac8"/></radialGradient>' +
      '<radialGradient id="wcNight" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#2a3a52"/><stop offset=".8" stop-color="#16202f"/><stop offset="1" stop-color="#0c131d"/></radialGradient>' +
      '<radialGradient id="wcVig" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>' +
      '<linearGradient id="wcGlare" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="wcCap" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#c9a043"/><stop offset="1" stop-color="#7a5a17"/></radialGradient>' +
      '<filter id="wcShadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="1.1" dy="1.8" stdDeviation=".8" flood-color="#000" flood-opacity=".38"/></filter>' +
      '</defs></svg>';
    document.body.appendChild(d.firstChild);
  }

  var FACE;
  function face() {
    if (FACE) return FACE;
    var s = '<circle cx="50" cy="50" r="49.5" fill="url(#wcBezel)"/><circle cx="50" cy="50" r="46" fill="url(#wcLip)"/>' +
      '<circle class="wc-face" cx="50" cy="50" r="44.6"/><circle class="wc-nf" cx="50" cy="50" r="44.6" fill="url(#wcNight)"/><circle cx="50" cy="50" r="44.6" fill="url(#wcVig)"/><g class="wc-ink">';
    for (var i = 0; i < 60; i++) {
      var h = i % 5 === 0, a = i * 6 * Math.PI / 180, r1 = 41.6, r2 = h ? 35.4 : 39.2;
      s += '<line x1="' + (50 + r1 * Math.sin(a)).toFixed(2) + '" y1="' + (50 - r1 * Math.cos(a)).toFixed(2) + '" x2="' + (50 + r2 * Math.sin(a)).toFixed(2) + '" y2="' + (50 - r2 * Math.cos(a)).toFixed(2) + '" stroke-width="' + (h ? 2.1 : .7) + '"/>';
    }
    for (var n = 1; n <= 12; n++) {
      var b = n * 30 * Math.PI / 180;
      s += '<text x="' + (50 + 28.4 * Math.sin(b)).toFixed(2) + '" y="' + (50 - 28.4 * Math.cos(b) + 3.3).toFixed(2) + '">' + n + '</text>';
    }
    s += '<text class="wc-brand" x="50" y="37">TASK MEADOW</text><text class="wc-ap" x="50" y="68">AM</text></g>' +
      // hands: hour and minute in black enamel, the seconds in red with a counterweight, all casting a soft shadow
      '<g filter="url(#wcShadow)">' +
      '<g class="wc-h"><path d="M48.3 56 L48.9 30 L50 27.5 L51.1 30 L51.7 56 Z"/></g>' +
      '<g class="wc-m"><path d="M48.8 57 L49.3 15 L50 12.5 L50.7 15 L51.2 57 Z"/></g>' +
      '<g class="wc-s"><line x1="50" y1="61" x2="50" y2="10.5" stroke="#d2382c" stroke-width=".9" stroke-linecap="round"/><circle cx="50" cy="58" r="2.3" fill="#d2382c"/></g>' +
      '</g><circle cx="50" cy="50" r="2.7" fill="url(#wcCap)"/><circle cx="50" cy="50" r=".9" fill="#3a2a10"/>' +
      // the glass: a curved glare and a thin rim highlight
      '<path d="M14 40 A37 37 0 0 1 72 14 A60 60 0 0 0 14 40 Z" fill="#fff" opacity=".18"/>' +
      '<ellipse cx="38" cy="30" rx="27" ry="17" transform="rotate(-28 38 30)" fill="url(#wcGlare)" opacity=".55"/>' +
      '<circle cx="50" cy="50" r="44.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".5"/>';
    return (FACE = s);
  }

  // c: { tz, label (html), extra (html under the time), cls }
  function make(c) {
    defs();
    var el = document.createElement("div");
    el.className = "wc" + (c.cls ? " " + c.cls : "");
    el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + face() + '</svg>' +
      '<div class="wc-plate"><b>' + c.label + '</b><span class="wc-dt"></span>' + (c.extra || "") + '</div>';
    c.el = el; c.h = el.querySelector(".wc-h"); c.m2 = el.querySelector(".wc-m"); c.s = el.querySelector(".wc-s");
    c.ap = el.querySelector(".wc-ap"); c.dt = el.querySelector(".wc-dt"); c.lastS = -1; c.turns = 0;
    var o = { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: false, weekday: "short" };
    try { c.fmt = new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: c.tz }, o)); } catch (e) { c.fmt = new Intl.DateTimeFormat("en-US", o); }
    return el;
  }

  function set(g, deg) { g.style.transform = "rotate(" + deg.toFixed(2) + "deg)"; }
  function tick(list) {
    var now = new Date();
    list.forEach(function (c) {
      var p = {}; c.fmt.formatToParts(now).forEach(function (x) { p[x.type] = x.value; });
      var H = (+p.hour) % 24, M = +p.minute, S = +p.second;
      if (S < c.lastS) c.turns++; c.lastS = S;
      set(c.h, (H % 12 + M / 60) * 30); set(c.m2, (M + S / 60) * 6); set(c.s, (c.turns * 60 + S) * 6);
      c.el.classList.toggle("night", H < 6 || H >= 18);
      c.ap.textContent = H < 12 ? "AM" : "PM";
      c.dt.innerHTML = '<span class="wc-wd">' + p.weekday + " </span>" + ((H % 12) || 12) + ":" + p.minute + " " + (H < 12 ? "AM" : "PM");
    });
  }
  return { make: make, tick: tick };
})();

// Loading intro: the client time zones Lyn most often works with (US Pacific, Central and Eastern, the UK and
// Australia) beside the globe, next to her own Manila time.
(function () {
  var loader = document.getElementById("loader"); if (!loader || !document.documentElement.classList.contains("loading")) return;
  var left = [
    { tz: "America/Los_Angeles", city: "Los Angeles", z: "PT" },
    { tz: "America/Chicago", city: "Chicago", z: "CT", m: "hide-m" },
    { tz: "America/New_York", city: "New York", z: "ET" }
  ];
  var right = [
    { tz: "Europe/London", city: "London", z: "UK" },
    { tz: "Asia/Manila", city: "Manila", z: "PH", lyn: true },
    { tz: "Australia/Sydney", city: "Sydney", z: "AU" }
  ];
  var wrap = document.createElement("div"); wrap.className = "wclk"; wrap.setAttribute("aria-hidden", "true");
  var all = left.concat(right);
  [left, right].forEach(function (list, k) {
    var col = document.createElement("div"); col.className = "wc-col wc-" + (k ? "r" : "l");
    list.forEach(function (c) {
      c.label = c.lyn ? "Lyn · Manila" : c.city + '<span class="wc-z"> · ' + c.z + "</span>";
      c.extra = c.lyn ? '<em><i></i>Online</em>' : "";
      c.cls = (c.lyn ? "wc-lyn" : "") + (c.m ? " " + c.m : "");
      col.appendChild(TMClock.make(c));
    });
    wrap.appendChild(col);
  });
  loader.appendChild(wrap);
  TMClock.tick(all);
  wrap.classList.add("ready");
  var iv = setInterval(function () {
    if (!document.documentElement.classList.contains("loading")) { clearInterval(iv); wrap.remove(); return; }
    TMClock.tick(all);
  }, 1000);
})();
