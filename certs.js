// Certificates: an editorial gallery (one featured certificate + an index) and a lightbox for full-size viewing (swipe, arrows, keys, thumbnails)
(function () {
  var rail = document.querySelector("#certificates .certs"); if (!rail) return;
  var cards = Array.prototype.slice.call(rail.querySelectorAll(".cert")); if (!cards.length) return;
  var n = cards.length, pad = function (x) { return (x < 10 ? "0" : "") + x; };

  // ---- editorial gallery: one featured certificate, the rest as an index beside it ----
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
  var info = cards.map(function (c) {
    var a = c.querySelector(".cert-img"), img = a && a.querySelector("img"), b = c.querySelector(".cert-body");
    var t = function (s) { var el = b.querySelector(s); return el ? el.textContent.trim() : ""; };
    return { href: a.getAttribute("href"), img: img ? img.getAttribute("src") : null, alt: img ? img.alt : "", paper: a.querySelector(".cp-inner"),
      title: t("h3"), from: t(".from"), date: t(".date"), cid: t(".cid"), pdf: /\.pdf$/i.test(a.getAttribute("href")),
      tags: [].map.call(b.querySelectorAll(".tags span"), function (s) { return s.textContent.trim(); }) };
  });
  var gx = document.createElement("div"); gx.className = "cgx";
  gx.innerHTML = '<figure class="cgx-feat"><button type="button" class="cgx-shot" aria-label="View this certificate full size"></button>' +
    '<figcaption class="cgx-cap" aria-live="polite"></figcaption></figure>' +
    '<div class="cgx-side"><p class="cgx-kick">The collection · ' + pad(n) + ' certificates</p><ol class="cgx-index" role="tablist" aria-label="Certificates" aria-orientation="vertical"></ol></div>';
  rail.parentNode.insertBefore(gx, rail); rail.hidden = true;
  var line = rail.parentNode.querySelector(".string"); if (line) line.hidden = true;
  var shot = gx.querySelector(".cgx-shot"), cap = gx.querySelector(".cgx-cap"), list = gx.querySelector(".cgx-index"), feat = gx.querySelector(".cgx-feat");
  shot.id = "cgxPanel"; shot.setAttribute("role", "tabpanel");
  info.forEach(function (d, i) {
    var li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.id = "cgxTab" + i; b.setAttribute("aria-controls", "cgxPanel");
    b.innerHTML = '<span class="cgx-th" aria-hidden="true">' + (d.img ? '<img src="' + d.img + '" alt="" loading="lazy">' : '<i class="fa-solid fa-award"></i>') + "</span>" +
      '<span class="cgx-no" aria-hidden="true">' + pad(i + 1) + '</span><span class="cgx-t"><b>' + esc(d.title) + "</b><small>" + esc(d.from) + "</small></span>";
    b.addEventListener("click", function () { show(i, true); if (window.matchMedia && matchMedia("(max-width: 900px)").matches) feat.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
    li.appendChild(b); list.appendChild(li);
  });
  var tabs = [].slice.call(list.querySelectorAll("button")), sel = -1;
  list.addEventListener("keydown", function (e) {
    var k = e.key, i = tabs.indexOf(document.activeElement); if (i < 0) return;
    var j = k === "ArrowDown" || k === "ArrowRight" ? (i + 1) % n : k === "ArrowUp" || k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
    if (j < 0) return; e.preventDefault(); tabs[j].focus(); show(j, true);
  });
  function paint(i) {
    var d = info[i];
    shot.innerHTML = d.img ? '<img src="' + d.img + '" alt="' + esc(d.alt) + '">' : '<span class="cgx-paper">' + (d.paper ? d.paper.innerHTML : "") + "</span>";
    shot.classList.toggle("is-paper", !d.img);
    cap.innerHTML = '<p class="cgx-num">No. ' + pad(i + 1) + " <span>of " + pad(n) + "</span></p><h3>" + esc(d.title) + "</h3>" +
      '<p class="cgx-from">' + esc(d.from) + (d.date ? " · " + esc(d.date) : "") + "</p>" +
      (d.tags.length ? '<p class="cgx-tags">' + d.tags.map(esc).join(" · ") + "</p>" : "") +
      (d.cid ? '<p class="cgx-cid">' + esc(d.cid) + "</p>" : "") +
      '<p class="cgx-acts"><button type="button" class="cgx-view">View full size</button>' +
      '<a href="' + esc(d.href) + '" target="_blank" rel="noopener">' + (d.pdf ? "Open the PDF" : "Open the original") + ' <span aria-hidden="true">↗</span></a></p>';
    cap.querySelector(".cgx-view").addEventListener("click", function () { openAt(sel); });
  }
  var swapT = 0, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function show(i, anim) {
    if (i === sel) return; sel = i;
    tabs.forEach(function (b, k) { b.setAttribute("aria-selected", k === i ? "true" : "false"); b.tabIndex = k === i ? 0 : -1; });
    shot.setAttribute("aria-labelledby", "cgxTab" + i);
    if (!anim || reduce) { paint(i); return; }
    clearTimeout(swapT); feat.classList.add("is-out");
    swapT = setTimeout(function () { paint(i); feat.classList.remove("is-out"); }, 260);
  }
  shot.addEventListener("click", function () { openAt(sel); });
  show(0, false);


  // ---- lightbox ----
  var data = cards.map(function (c) {
    var a = c.querySelector(".cert-img"), img = a && a.querySelector("img"), b = c.querySelector(".cert-body");
    var txt = function (s) { var el = b.querySelector(s); return el ? el.textContent.trim() : ""; };
    var date = txt(".date");
    return { href: a ? a.getAttribute("href") : "#", img: img ? img.getAttribute("src") : null, alt: img ? img.alt : "", paper: a ? a.querySelector(".cp-inner") : null,
      title: txt("h3"), from: txt(".from"), date: date, cid: txt(".cid"), pdf: /\.pdf$/i.test(a ? a.getAttribute("href") : ""),
      tags: Array.prototype.map.call(b.querySelectorAll(".tags span"), function (t) { return t.textContent.trim(); }) };
  });
  var dlg = document.createElement("dialog"); dlg.className = "cgl"; dlg.setAttribute("aria-label", "Certificate gallery");
  dlg.innerHTML = '<div class="cgl-panel"><button type="button" class="cgl-x" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><div class="cgl-stage"><div class="cgl-track"></div></div>' +
    '<div class="cgl-bar"><button type="button" class="cgl-arrow cgl-p" aria-label="Previous certificate"><i class="fa-solid fa-arrow-left"></i></button><div class="cgl-thumbs"></div><button type="button" class="cgl-arrow cgl-n" aria-label="Next certificate"><i class="fa-solid fa-arrow-right"></i></button></div></div>';
  document.body.appendChild(dlg);
  var track = dlg.querySelector(".cgl-track"), thumbs = dlg.querySelector(".cgl-thumbs"), cur = 0;
  data.forEach(function (d, i) {
    var s = document.createElement("article"); s.className = "cgl-slide"; s.setAttribute("aria-roledescription", "slide");
    var shot = d.img ? '<a class="cgl-shot" href="' + d.href + '" target="_blank" rel="noopener"><img src="' + d.img + '" alt="' + d.alt.replace(/"/g, "&quot;") + '" loading="lazy"></a>'
                     : '<a class="cgl-shot paper" href="' + d.href + '" target="_blank" rel="noopener">' + (d.paper ? d.paper.outerHTML : "") + "</a>";
    var meta = d.from + (d.date ? " · " + d.date : "");
    s.innerHTML = '<p class="cgl-kick">Certificate ' + (i + 1) + " of " + n + "</p>" + shot + '<h3 class="cgl-title">' + d.title + '</h3><p class="cgl-meta">' + meta + "</p>" +
      (d.tags.length ? '<ul class="cgl-tags">' + d.tags.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" : "") +
      (d.cid ? '<p class="cgl-cid">' + d.cid + "</p>" : "") +
      '<a class="cgl-go" href="' + d.href + '" target="_blank" rel="noopener">' + (d.pdf ? "Open the PDF certificate" : "View full certificate") + ' <span aria-hidden="true">↗</span></a>';
    track.appendChild(s);
    var t = document.createElement("button"); t.type = "button"; t.setAttribute("aria-label", "Show " + d.title);
    t.innerHTML = d.img ? '<img src="' + d.img + '" alt="" loading="lazy">' : '<span class="tp">' + d.title + "</span>";
    if (!d.img) t.classList.add("tp-btn");
    t.addEventListener("click", function () { go(i); });
    thumbs.appendChild(t);
  });
  var tbs = thumbs.querySelectorAll("button"), pP = dlg.querySelector(".cgl-p"), pN = dlg.querySelector(".cgl-n");
  function go(i) {
    cur = Math.max(0, Math.min(n - 1, i));
    track.style.transform = "translateX(" + (-cur * 100) + "%)";
    Array.prototype.forEach.call(tbs, function (b, k) { b.classList.toggle("on", k === cur); });
    tbs[cur].scrollIntoView({ block: "nearest", inline: "center" });
    pP.disabled = cur === 0; pN.disabled = cur === n - 1;
  }
  pP.addEventListener("click", function () { go(cur - 1); });
  pN.addEventListener("click", function () { go(cur + 1); });
  dlg.querySelector(".cgl-x").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1); });
  // swipe inside the gallery
  var stage = dlg.querySelector(".cgl-stage"), tx = null, ty = 0, swiped = false;
  stage.addEventListener("pointerdown", function (e) { tx = e.clientX; ty = e.clientY; });
  stage.addEventListener("pointerup", function (e) {
    if (tx === null) return; var dx = e.clientX - tx, dy = e.clientY - ty; tx = null;
    swiped = Math.abs(dx) > 10;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { go(cur + (dx < 0 ? 1 : -1)); }
  });
  stage.addEventListener("click", function (e) { if (swiped && e.target.closest("a")) e.preventDefault(); swiped = false; });

  function openAt(i) {
    track.style.transition = "none"; go(i); void track.offsetWidth; track.style.transition = "";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
})();
