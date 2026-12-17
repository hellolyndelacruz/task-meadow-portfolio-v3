// Contact: an airport-terminal clock wall. Lyn's Manila clock is fixed; the other four are the visitor's to choose
// (remembered in localStorage), each with its date, the difference from Manila and a previous/next-day chip.
// A collapsed meeting planner converts one date and time across all five clocks. All zone maths go through
// IANA names and Intl.DateTimeFormat, so daylight saving is handled by the browser's own time zone data.
(function () {
  var host = document.getElementById("tzWall"); if (!host || !window.TMClock) return;
  var row = host.querySelector(".tzw-clocks"), note = host.querySelector(".tzw-note b");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MNL = "Asia/Manila", KEY = "tm-tzwall", DEF = ["la", "ny", "lon", "syd"];
  var mine = ""; try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}

  var CITIES = [
    ["Americas", [["la", "Los Angeles", "America/Los_Angeles", "PT"], ["van", "Vancouver", "America/Vancouver", "PT"], ["den", "Denver", "America/Denver", "MT"],
      ["chi", "Chicago", "America/Chicago", "CT"], ["ny", "New York", "America/New_York", "ET"], ["tor", "Toronto", "America/Toronto", "ET"]]],
    ["Europe & Middle East", [["lon", "London", "Europe/London", "UK"], ["par", "Paris", "Europe/Paris", "FR"], ["ber", "Berlin", "Europe/Berlin", "DE"],
      ["zrh", "Zurich", "Europe/Zurich", "CH"], ["dxb", "Dubai", "Asia/Dubai", "AE"]]],
    ["Asia", [["sin", "Singapore", "Asia/Singapore", "SG"], ["hkg", "Hong Kong", "Asia/Hong_Kong", "HK"], ["tyo", "Tokyo", "Asia/Tokyo", "JP"], ["sel", "Seoul", "Asia/Seoul", "KR"]]],
    ["Oceania", [["syd", "Sydney", "Australia/Sydney", "AU"], ["mel", "Melbourne", "Australia/Melbourne", "AU"], ["bne", "Brisbane", "Australia/Brisbane", "AU"], ["akl", "Auckland", "Pacific/Auckland", "NZ"]]]
  ];
  var BY = {}, ORDER = [];
  function okZone(tz) { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch (e) { return false; } }
  if (mine && okZone(mine)) { BY.local = { id: "local", city: "Your time", tz: mine, z: ({ Calcutta: "Kolkata", Saigon: "Ho Chi Minh", Kiev: "Kyiv", Rangoon: "Yangon", Katmandu: "Kathmandu" })[mine.split("/").pop()] || mine.split("/").pop().replace(/_/g, " "), local: true }; ORDER.push("local"); }
  CITIES.forEach(function (g) { g[1].forEach(function (c) { if (okZone(c[2])) { BY[c[0]] = { id: c[0], city: c[1], tz: c[2], z: c[3], group: g[0] }; ORDER.push(c[0]); } }); });

  // ---- zone maths ----
  var fmtCache = {};
  function partsOf(tz, d) {
    var f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }));
    var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { y: +p.year, mo: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, wd: p.weekday };
  }
  function off(tz, d) { var p = partsOf(tz, d); return Math.round((Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(d.getTime() / 6e4) * 6e4) / 6e4); } // minutes ahead of UTC
  function dayNo(p) { return Date.UTC(p.y, p.mo - 1, p.d) / 864e5; }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function dateTxt(p) { return p.wd + ", " + MON[p.mo - 1] + " " + p.d; }
  function timeTxt(p) { return ((p.h % 12) || 12) + ":" + (p.mi < 10 ? "0" : "") + p.mi + " " + (p.h < 12 ? "AM" : "PM"); }
  function diffTxt(m) {
    if (m === 0) return "Same time as Manila";
    var a = Math.abs(m), h = Math.floor(a / 60), r = a % 60;
    return (m < 0 ? "−" : "+") + h + "h" + (r ? " " + r + "m" : "") + " vs Manila";
  }
  function dayChip(dd) { return dd < 0 ? "Previous day" : dd > 0 ? "Next day" : ""; }
  // a wall-clock time in a zone -> the instant; flags times that never happen (spring forward) or happen twice (fall back)
  function wallToUtc(y, mo, d, h, mi, tz) {
    var g = Date.UTC(y, mo - 1, d, h, mi), oa = off(tz, new Date(g - 432e5)), ob = off(tz, new Date(g + 432e5));
    var hits = [g - oa * 6e4, g - ob * 6e4].filter(function (t, i, a) { return a.indexOf(t) === i; }).filter(function (t) {
      var p = partsOf(tz, new Date(t)); return p.y === y && p.mo === mo && p.d === d && p.h === h && p.mi === mi; }).sort(function (a, b) { return a - b; });
    if (hits.length === 2) return { t: hits[0], ambiguous: true };
    if (hits.length === 1) return { t: hits[0] };
    return { t: g - oa * 6e4, gap: true }; // the old offset lands just past the skipped hour
  }

  // ---- state ----
  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!Array.isArray(s) || s.length !== 4) return DEF.slice();
    var seen = {};
    return s.map(function (id, i) { if (!BY[id] || seen[BY[id].tz]) id = DEF[i]; seen[BY[id].tz] = 1; return id; });
  }
  function save() { try { if (sel.join() === DEF.join()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(sel)); } catch (e) {} }
  var sel = load();

  // ---- the clocks ----
  var list = [], slots = [];
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function label(c) { return esc(c.city) + '<span class="wc-z"> · ' + esc(c.z) + "</span>"; }
  function build(i, id) {
    var c = BY[id], o = { tz: c.tz, label: label(c), cls: "tzw-c" };
    var el = TMClock.make(o), plate = el.querySelector(".wc-plate"), b = plate.querySelector("b");
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "tzw-pick"; btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = "<b>" + b.innerHTML + '</b><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
    btn.setAttribute("aria-label", "Clock " + (i + 1) + ": " + c.city + ". Change city");
    plate.replaceChild(btn, b);
    var meta = document.createElement("span"); meta.className = "tzw-meta"; meta.innerHTML = '<span class="tzw-date"></span><span class="tzw-off"></span><span class="tzw-day"></span>';
    plate.appendChild(meta);
    btn.addEventListener("click", function () { if (menuOpen && menuSlot === i) closeMenu(false); else { if (menuOpen) closeMenu(true); openMenu(i); } });
    o.btn = btn; o.meta = meta; o.id = id; o.slot = i;
    return o;
  }
  sel.forEach(function (id, i) { var o = build(i, id); o.el.style.setProperty("--k", i); row.appendChild(o.el); slots.push(o); list.push(o); });
  var lyn = { tz: MNL, label: 'Lyn · Manila<span class="wc-z"> · PH</span>', cls: "wc-lyn tzw-c", extra: '<span class="tzw-fixed"><i class="fa-solid fa-thumbtack" aria-hidden="true"></i> My local time</span>' };
  var lynEl = TMClock.make(lyn); lynEl.style.setProperty("--k", 4);
  var lm = document.createElement("span"); lm.className = "tzw-meta"; lm.innerHTML = '<span class="tzw-date"></span>'; lynEl.querySelector(".wc-plate").appendChild(lm); lyn.meta = lm;
  row.appendChild(lynEl); list.push(lyn);
  row.removeAttribute("aria-hidden");
  [].forEach.call(row.querySelectorAll("svg"), function (s) { s.setAttribute("aria-hidden", "true"); });

  function paintMeta(now) {
    var m = partsOf(MNL, now), mOff = off(MNL, now), mDay = dayNo(m);
    list.forEach(function (o) {
      var p = partsOf(o.tz, now);
      o.meta.querySelector(".tzw-date").textContent = dateTxt(p);
      if (o === lyn) return;
      var d = off(o.tz, now) - mOff, dd = dayNo(p) - mDay, chip = o.meta.querySelector(".tzw-day");
      o.meta.querySelector(".tzw-off").textContent = diffTxt(d);
      chip.textContent = dayChip(dd); chip.hidden = !dd; chip.className = "tzw-day" + (dd < 0 ? " prev" : dd > 0 ? " next" : "");
    });
  }
  var lastMin = -1;
  function tick() { var now = new Date(); TMClock.tick(list); if (now.getMinutes() !== lastMin) { lastMin = now.getMinutes(); paintMeta(now); } }

  function setSlot(i, id) {
    var o = slots[i], c = BY[id]; if (!c || o.id === id) return;
    o.id = id; sel[i] = id; save();
    o.el.classList.remove("tzw-swap"); void o.el.offsetWidth; if (!reduce) o.el.classList.add("tzw-swap");
    var go = function () {
      o.tz = c.tz; o.fmt = new Intl.DateTimeFormat("en-US", { timeZone: c.tz, hour: "numeric", minute: "2-digit", second: "2-digit", hour12: false, weekday: "short" });
      o.btn.querySelector("b").innerHTML = label(c); o.btn.setAttribute("aria-label", "Clock " + (i + 1) + ": " + c.city + ". Change city");
      o.el.classList.add("tzw-move"); TMClock.tick(list); lastMin = -1; tick(); syncReset(); meetSync();
      setTimeout(function () { o.el.classList.remove("tzw-move"); }, 900);
    };
    reduce ? go() : setTimeout(go, 180);
    setTimeout(function () { o.el.classList.remove("tzw-swap"); }, 700);
    if (live) live.textContent = "Clock " + (i + 1) + " now shows " + c.city + ".";
  }

  // ---- reset ----
  var head = host.querySelector(".tzw-head"), reset = document.createElement("button");
  reset.type = "button"; reset.className = "tzw-reset"; reset.innerHTML = '<i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span>Reset</span>';
  reset.setAttribute("aria-label", "Reset the clocks to Los Angeles, New York, London and Sydney");
  head.appendChild(reset);
  function syncReset() { reset.disabled = sel.join() === DEF.join(); }
  reset.addEventListener("click", function () { DEF.forEach(function (id, i) { if (slots[i].id !== id) setSlot(i, id); }); syncReset(); });
  syncReset();
  var live = document.createElement("p"); live.className = "sr-only tzw-live-msg"; live.setAttribute("aria-live", "polite"); host.appendChild(live);
  var hint = document.createElement("small"); hint.className = "tzw-hint"; hint.innerHTML = '<i class="fa-regular fa-hand-pointer" aria-hidden="true"></i> Tap a city to change it';
  var sub = head.querySelector("small"); if (sub) sub.insertAdjacentElement("afterend", hint);

  // ---- the city picker: one listbox, opened under whichever plate was clicked ----
  var menu = document.createElement("div"); menu.className = "tzw-menu"; menu.hidden = true;
  menu.innerHTML = '<p class="tzw-menu-h" id="tzwMenuH">Choose a city</p><div class="tzw-opts" role="listbox" aria-labelledby="tzwMenuH" tabindex="-1"></div>';
  host.appendChild(menu);
  var box = menu.querySelector(".tzw-opts"), menuOpen = false, menuSlot = -1, opts = [];
  function fillMenu(i) {
    var now = new Date(), mOff = off(MNL, now), used = {}, html = "", grp = "";
    sel.forEach(function (id, k) { if (k !== i) used[BY[id].tz] = BY[id].city; });
    used[MNL] = "Manila";
    ORDER.forEach(function (id) {
      var c = BY[id], g = c.local ? "Your device" : c.group;
      if (g !== grp) { html += '<p class="tzw-grp" role="presentation">' + g + "</p>"; grp = g; }
      var p = partsOf(c.tz, now), taken = used[c.tz], on = sel[i] === id;
      html += '<div class="tzw-opt' + (on ? " on" : "") + '" role="option" id="tzwOpt-' + id + '" data-id="' + id + '" aria-selected="' + on + '"' + (taken ? ' aria-disabled="true"' : "") + ">" +
        "<b>" + esc(c.city) + (c.local ? ' <small>' + esc(c.z) + "</small>" : "") + "</b>" +
        '<span class="tzw-ot">' + timeTxt(p) + "</span>" +
        '<span class="tzw-oo">' + (taken ? (taken === c.city ? "On the wall" : "Same time as " + esc(taken)) : diffTxt(off(c.tz, now) - mOff).replace(" vs Manila", "")) + "</span></div>";
    });
    box.innerHTML = html; opts = [].slice.call(box.querySelectorAll(".tzw-opt"));
  }
  function place(i) {
    var b = slots[i].btn.getBoundingClientRect(), h = host.getBoundingClientRect(), w = Math.min(300, h.width - 16);
    var left = Math.max(8, Math.min(h.width - w - 8, b.left - h.left + b.width / 2 - w / 2));
    menu.style.width = w + "px"; menu.style.left = left + "px"; menu.style.top = (b.bottom - h.top + 8) + "px";
    menu.style.setProperty("--ax", Math.max(18, Math.min(w - 18, b.left - h.left + b.width / 2 - left)) + "px");
  }
  var act = -1;
  function focusOpt(k) {
    if (k < 0 || k >= opts.length) return; act = k;
    opts.forEach(function (o, j) { o.classList.toggle("act", j === k); });
    box.setAttribute("aria-activedescendant", opts[k].id); opts[k].scrollIntoView({ block: "nearest" });
  }
  function step(dir) { var k = act; for (var n = 0; n < opts.length; n++) { k = (k + dir + opts.length) % opts.length; if (opts[k].getAttribute("aria-disabled") !== "true") return focusOpt(k); } }
  function openMenu(i) {
    menuSlot = i; fillMenu(i); place(i); menu.hidden = false; menuOpen = true;
    slots.forEach(function (o, k) { o.btn.setAttribute("aria-expanded", k === i ? "true" : "false"); o.el.classList.toggle("picking", k === i); });
    box.setAttribute("aria-label", "City for clock " + (i + 1));
    requestAnimationFrame(function () { menu.classList.add("in"); });
    var k = opts.findIndex(function (o) { return o.classList.contains("on"); }); focusOpt(k < 0 ? 0 : k);
    box.focus({ preventScroll: true });
  }
  function closeMenu(keep) {
    if (!menuOpen) return; menuOpen = false; menu.classList.remove("in");
    var i = menuSlot; slots.forEach(function (o) { o.btn.setAttribute("aria-expanded", "false"); o.el.classList.remove("picking"); });
    setTimeout(function () { if (!menuOpen) menu.hidden = true; }, reduce ? 0 : 200);
    if (!keep && slots[i]) slots[i].btn.focus({ preventScroll: true });
  }
  function choose(el) { if (!el || el.getAttribute("aria-disabled") === "true") return; var i = menuSlot; closeMenu(false); setSlot(i, el.getAttribute("data-id")); }
  box.addEventListener("click", function (e) { choose(e.target.closest(".tzw-opt")); });
  box.addEventListener("pointermove", function (e) { var o = e.target.closest(".tzw-opt"); if (o && o.getAttribute("aria-disabled") !== "true") focusOpt(opts.indexOf(o)); });
  box.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowDown") { e.preventDefault(); step(1); } else if (k === "ArrowUp") { e.preventDefault(); step(-1); }
    else if (k === "Home") { e.preventDefault(); act = -1; step(1); } else if (k === "End") { e.preventDefault(); act = 0; step(-1); }
    else if (k === "Enter" || k === " ") { e.preventDefault(); choose(opts[act]); }
    else if (k === "Escape") { e.preventDefault(); closeMenu(false); } else if (k === "Tab") closeMenu(true);
  });
  document.addEventListener("pointerdown", function (e) { if (menuOpen && !menu.contains(e.target) && !e.target.closest(".tzw-pick")) closeMenu(true); });
  addEventListener("resize", function () { if (menuOpen) place(menuSlot); });

  // the visitor's 9 AM to 5 PM, written in Manila time
  function hm(d, tz) { return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(d).replace(":00", ""); }
  var nowD = new Date(), inManila = mine && off(mine, nowD) === off(MNL, nowD);
  if (note) {
    if (mine && !inManila) {
      var a = new Date(); a.setHours(9, 0, 0, 0); var b = new Date(a.getTime() + 8 * 36e5);
      note.innerHTML = "Your 9 AM to 5 PM is " + hm(a, MNL) + " to " + hm(b, MNL) + " for me in Manila, and I can work those hours.";
    } else note.textContent = "US, UK or Australian hours: I can work whichever business day you keep.";
  }

  // ---- meeting planner (collapsed by default) ----
  var mt = host.querySelector(".tzw-meet"), mCity, mDate, mTime, mList, mNote, mRef = 0;
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function meetNow() {
    var tz = all()[mRef].tz, p = partsOf(tz, new Date());
    mDate.value = p.y + "-" + pad2(p.mo) + "-" + pad2(p.d); mTime.value = pad2(p.h) + ":" + pad2(p.mi); meetCalc();
  }
  function all() { return slots.map(function (o) { return BY[o.id]; }).concat([{ city: "Manila", tz: MNL, lyn: true }]); }
  function meetSync() {
    if (!mCity) return;
    var A = all(), v = mCity.value;
    mCity.innerHTML = A.map(function (c, k) { return '<option value="' + k + '">' + esc(c.city === "Your time" ? "Your time (" + c.z + ")" : c.city) + "</option>"; }).join("");
    mCity.value = v && +v < A.length ? v : String(mRef); mRef = +mCity.value; meetCalc();
  }
  function meetCalc() {
    if (!mDate || !mDate.value || !mTime.value) return;
    var A = all(), ref = A[mRef], d = mDate.value.split("-").map(Number), t = mTime.value.split(":").map(Number);
    var r = wallToUtc(d[0], d[1], d[2], t[0], t[1], ref.tz), at = new Date(r.t), rp = partsOf(ref.tz, at), rDay = Date.UTC(d[0], d[1] - 1, d[2]) / 864e5;
    var wall = timeTxt({ h: t[0], mi: t[1] });
    mNote.textContent = r.gap ? wall + " doesn’t happen in " + ref.city + " on that date (the clocks spring forward), so this uses " + timeTxt(rp) + "." :
      r.ambiguous ? wall + " happens twice in " + ref.city + " on that date (the clocks fall back). This uses the first one." : "";
    mNote.hidden = !mNote.textContent;
    mList.innerHTML = A.map(function (c, k) {
      var p = partsOf(c.tz, at), dd = dayNo(p) - rDay, chip = dd < 0 ? "Previous day" : dd > 0 ? "Next day" : "";
      return '<li class="' + (k === mRef ? "ref" : "") + (c.lyn ? " lyn" : "") + '"><b>' + esc(c.lyn ? "Lyn · Manila" : c.city) + "</b>" +
        '<span class="mt-t">' + timeTxt(p) + '</span><span class="mt-d">' + dateTxt(p) + "</span>" +
        (chip ? '<span class="mt-c ' + (dd < 0 ? "prev" : "next") + '">' + chip + "</span>" : "") + "</li>";
    }).join("");
  }
  if (mt) {
    mCity = mt.querySelector("#mtCity"); mDate = mt.querySelector("#mtDate"); mTime = mt.querySelector("#mtTime");
    mList = mt.querySelector("#mtList"); mNote = mt.querySelector("#mtNote");
    meetSync(); meetNow();
    mCity.addEventListener("change", function () {
      // keep the same moment, shown from the new city's point of view
      var A = all(), d = mDate.value.split("-").map(Number), t = mTime.value.split(":").map(Number);
      var at = new Date(wallToUtc(d[0], d[1], d[2], t[0], t[1], A[mRef].tz).t); mRef = +mCity.value;
      var p = partsOf(A[mRef].tz, at); mDate.value = p.y + "-" + pad2(p.mo) + "-" + pad2(p.d); mTime.value = pad2(p.h) + ":" + pad2(p.mi); meetCalc();
    });
    mDate.addEventListener("input", meetCalc); mTime.addEventListener("input", meetCalc);
    mt.querySelector("#mtNow").addEventListener("click", meetNow);
    mt.addEventListener("toggle", function () { if (mt.open) meetCalc(); });
  }

  // tick only while the wall is on screen
  var iv = 0;
  function run(on) { clearInterval(iv); iv = 0; if (on) { tick(); iv = setInterval(tick, 1000); } }
  tick();
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    run(es[0].isIntersecting); if (es[0].isIntersecting) host.classList.add("on");
  }, { threshold: .15 }).observe(host); else { host.classList.add("on"); run(true); }
  window.__tzwall = { wallToUtc: wallToUtc, partsOf: partsOf, setSlot: setSlot, sel: sel };
})();
