// Certificates: a gallery grid of framed prints and a lightbox for full-size viewing (swipe, arrows, keys, thumbnails)
(function () {
  var rail = document.querySelector("#certificates .certs"); if (!rail) return;
  var cards = Array.prototype.slice.call(rail.querySelectorAll(".cert")); if (!cards.length) return;
  var n = cards.length, pad = function (x) { return (x < 10 ? "0" : "") + x; };

  // ---- gallery: every certificate as a framed print in a responsive grid (3 / 2 / 1 columns) ----
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var info = cards.map(function (c) {
    var a = c.querySelector(".cert-img"), img = a && a.querySelector("img"), b = c.querySelector(".cert-body");
    var t = function (s) { var el = b.querySelector(s); return el ? el.textContent.trim() : ""; };
    return { href: a.getAttribute("href"), img: img ? img.getAttribute("src") : null, alt: img ? img.alt : "", w: img ? img.getAttribute("width") : 1414, h: img ? img.getAttribute("height") : 1000,
      title: t("h3"), from: t(".from"), date: t(".date"), cid: t(".cid"), pdf: /\.pdf$/i.test(a.getAttribute("href")),
      tags: [].map.call(b.querySelectorAll(".tags span"), function (s) { return s.textContent.trim(); }) };
  });
  var grid = document.createElement("ol"); grid.className = "cgg"; grid.setAttribute("aria-label", "Certificates");
  info.forEach(function (d, i) {
    var li = document.createElement("li"); li.className = "cgg-card"; li.style.setProperty("--i", i);
    li.innerHTML = '<button type="button" class="cgg-thumb" aria-label="View the ' + esc(d.title) + ' certificate full size">' +
        (d.img ? '<img src="' + esc(d.img) + '" alt="" width="' + d.w + '" height="' + d.h + '" loading="lazy" decoding="async">' : '<span class="cgg-ph"><i class="fa-solid fa-award"></i></span>') +
        '<span class="cgg-zoom" aria-hidden="true"><i class="fa-solid fa-magnifying-glass-plus"></i> View</span></button>' +
      '<div class="cgg-meta"><p class="cgg-no" aria-hidden="true">' + pad(i + 1) + "</p><h3>" + esc(d.title) + "</h3>" +
        '<p class="cgg-from">' + esc(d.from) + "</p>" + (d.date ? '<p class="cgg-date">' + esc(d.date) + "</p>" : "") +
        (d.tags.length ? '<p class="cgg-tags">' + d.tags.map(esc).join(" · ") + "</p>" : "") +
        (d.cid ? '<p class="cgg-cid">' + esc(d.cid) + "</p>" : "") +
        '<p class="cgg-acts"><a href="' + esc(d.href) + '" target="_blank" rel="noopener">' + (d.pdf ? '<i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Open the PDF' : "Open the original") + ' <span aria-hidden="true">↗</span></a></p></div>';
    li.querySelector(".cgg-thumb").addEventListener("click", function () { openAt(i, this); });
    grid.appendChild(li);
  });
  rail.parentNode.insertBefore(grid, rail); rail.hidden = true;
  var line = rail.parentNode.querySelector(".string"); if (line) line.hidden = true;
  // cards rise in as the grid comes on screen
  if ("IntersectionObserver" in window && !reduce) {
    grid.classList.add("pre");
    var gio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { grid.classList.remove("pre"); gio.disconnect(); } }, { threshold: .08 });
    gio.observe(grid);
  }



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

  function openAt(i, from) {
    track.style.transition = "none"; go(i); void track.offsetWidth; track.style.transition = "";
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    // the print grows out of the thumbnail that was clicked
    var to = track.children[i] && track.children[i].querySelector(".cgl-shot img"), src = from && from.querySelector("img");
    if (!to || !src || reduce || !to.animate) return;
    var a = src.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!b.width || !b.height) return;
    to.style.transformOrigin = "0 0";
    to.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")", opacity: .7 }, { transform: "none", opacity: 1 }],
      { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
  }
})();

// Credentials jump row: "Education" opens the Education tab in About
(function () {
  var a = document.querySelector(".cred-jump [data-edu]"), t = document.getElementById("abmT3"); if (!a || !t) return;
  a.addEventListener("click", function (e) {
    e.preventDefault(); t.click();
    var card = t.closest(".ab-card") || t, reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: card.getBoundingClientRect().top + scrollY - 90, behavior: reduce ? "auto" : "smooth" });
    setTimeout(function () { t.focus({ preventScroll: true }); }, reduce ? 0 : 700);
  });
})();
