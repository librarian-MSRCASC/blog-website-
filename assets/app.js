(function () {
  "use strict";

  var PAPERS = window.PAPERS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ""); }
  function words(s) { return String(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }

  /* Prefix matching: "ba" finds BA but not BBA or "Bachelor"; "b.com" finds BCom. */
  function index(p) {
    var nameWords = words(p.name);
    nameWords.push(norm(p.name));
    var otherWords = words(p.full + " " + p.area + " " + p.level)
      .concat(p.scheme === "Autonomous" ? ["autonomous"] : ["non", "nonautonomous"]);
    return { n: nameWords, o: otherWords };
  }
  PAPERS.forEach(function (p) { p._ix = index(p); });

  function matches(p, query) {
    var tokens = query.toLowerCase().split(/\s+/).map(norm).filter(Boolean);
    return tokens.every(function (t) {
      return p._ix.n.some(function (w) { return w.indexOf(t) === 0; }) ||
        p._ix.o.some(function (w) { return t.length >= 3 ? w.indexOf(t) === 0 : w === t; }); /* "ug"/"pg" match the level exactly */
    });
  }

  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  var ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';

  /* ---------- menu, active nav ---------- */
  var menuBtn = $("#menuBtn"), nav = $("#nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  if ("IntersectionObserver" in window) {
    var links = {};
    $$(".nav a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          $$(".nav a").forEach(function (a) { a.classList.remove("active"); });
          links[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- counts + year ---------- */
  function countBy(fn) { return PAPERS.filter(fn).length; }
  $("#statTotal").textContent = PAPERS.length;
  $("#statAuto").textContent = countBy(function (p) { return p.scheme === "Autonomous"; });
  $("#statNon").textContent = countBy(function (p) { return p.scheme !== "Autonomous"; });
  $("#statAreas").textContent = PAPERS.map(function (p) { return p.area; }).filter(function (a, i, arr) { return arr.indexOf(a) === i; }).length;
  $("#year").textContent = new Date().getFullYear();

  /* ---------- pins ---------- */
  var pins = [];
  try { pins = JSON.parse(localStorage.getItem("msrcasc-pins") || "[]"); } catch (e) {}
  function savePins() { try { localStorage.setItem("msrcasc-pins", JSON.stringify(pins)); } catch (e) {} }

  /* ---------- finder ---------- */
  var state = { q: "", scheme: "Autonomous", level: "all", area: "all" };
  var DEFAULTS = { q: "", scheme: "Autonomous", level: "all", area: "all" };
  var grid = $("#paperGrid"), count = $("#resultCount"), empty = $("#emptyState"), resetBtn = $("#resetBtn");
  var finderInput = $("#finderInput");

  var areas = ["all"].concat(PAPERS.map(function (p) { return p.area; }).filter(function (a, i, arr) { return arr.indexOf(a) === i; }));
  var areaBox = $("#areaChips");
  areaBox.innerHTML = areas.map(function (a) {
    return '<button type="button" class="pill" data-v="' + esc(a) + '" aria-pressed="' + (a === "all") + '">' + (a === "all" ? "All areas" : esc(a)) + "</button>";
  }).join("");

  function setSeg(id, value) {
    $$("#" + id + " button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === value)); });
  }
  function syncControls() {
    finderInput.value = state.q;
    setSeg("segScheme", state.scheme);
    setSeg("segLevel", state.level);
    $$("#areaChips .pill").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === state.area)); });
  }
  function isDefault() {
    return Object.keys(DEFAULTS).every(function (k) { return state[k] === DEFAULTS[k]; });
  }
  function syncUrl() {
    var p = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) { if (state[k] !== DEFAULTS[k]) p.set(k, state[k]); });
    var qs = p.toString();
    try { history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {}
  }

  function render() {
    var list = PAPERS.filter(function (p) {
      return (state.scheme === "all" || p.scheme === state.scheme) &&
        (state.level === "all" || p.level === state.level) &&
        (state.area === "all" || p.area === state.area) &&
        (!state.q || matches(p, state.q));
    });
    list.sort(function (a, b) {
      var pa = pins.indexOf(a.id) > -1 ? 0 : 1, pb = pins.indexOf(b.id) > -1 ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if (a.level !== b.level) return a.level === "UG" ? -1 : 1;
      return PAPERS.indexOf(a) - PAPERS.indexOf(b);
    });

    grid.innerHTML = list.map(function (p) {
      var pinned = pins.indexOf(p.id) > -1;
      return '<li class="card paper' + (pinned ? " pinned" : "") + '">' +
        '<a class="paper-link" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.name + ", " + p.scheme + " " + p.level + " question papers. Opens Google Drive in a new tab") + '">' +
        '<span class="avatar" aria-hidden="true">' + p.level + "</span>" +
        '<span class="card-body"><span class="card-title">' + esc(p.name) + "</span>" +
        '<span class="card-sub">' + esc(p.full) + "</span>" +
        '<span class="card-tag' + (p.scheme === "Autonomous" ? " auto" : "") + '">' + esc(p.scheme) + "</span></span></a>" +
        '<span class="chev" aria-hidden="true">' + ARROW + "</span>" +
        '<button type="button" class="pin" data-id="' + p.id + '" aria-pressed="' + pinned + '" aria-label="Pin ' + esc(p.name + " " + p.scheme) + ' to the top">' + STAR + "</button></li>";
    }).join("");

    count.innerHTML = list.length
      ? "Showing <strong>" + list.length + "</strong> of " + PAPERS.length + " folders"
      : "No folders found";
    empty.hidden = list.length > 0;
    grid.hidden = list.length === 0;
    resetBtn.hidden = isDefault();
    syncUrl();
  }

  function reset() { state = Object.assign({}, DEFAULTS); syncControls(); render(); }

  finderInput.addEventListener("input", function () { state.q = finderInput.value.trim(); render(); });
  $("#segScheme").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; state.scheme = b.dataset.v; syncControls(); render();
  });
  $("#segLevel").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; state.level = b.dataset.v; syncControls(); render();
  });
  areaBox.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; state.area = b.dataset.v; syncControls(); render();
  });
  resetBtn.addEventListener("click", reset);
  $("#emptyReset").addEventListener("click", reset);
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".pin"); if (!b) return;
    var id = b.dataset.id, i = pins.indexOf(id);
    if (i > -1) { pins.splice(i, 1); toast("Unpinned"); } else { pins.push(id); toast("Pinned to the top"); }
    savePins(); render();
    var again = grid.querySelector('.pin[data-id="' + id + '"]'); if (again) again.focus();
  });

  /* ---------- papers added through the admin page ---------- */
  (function () {
    var section = $("#added"); if (!section || !window.fetch) return;
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var PAGE = 12, shown = PAGE, added = [];
    var byId = {}; PAPERS.forEach(function (p) { byId[p.id] = p; });
    var courseSel = $("#addedCourse"), search = $("#addedSearch"), list = $("#addedGrid"), more = $("#addedMore"), tally = $("#addedCount");

    function when(s) { var m = /^(\d{4})-(\d{2})$/.exec(s || ""); return m ? MONTHS[Number(m[2]) - 1] + " " + m[1] : ""; }
    function label(p) { var c = byId[p.course]; return c ? c.name + " (" + (c.scheme === "Autonomous" ? "Autonomous" : "Non-Autonomous") + ")" : p.course; }

    function draw() {
      var q = search.value.trim().toLowerCase(), c = courseSel.value;
      var rows = added.filter(function (p) { return (!c || p.course === c) && (!q || p.subject.toLowerCase().indexOf(q) > -1); });
      list.innerHTML = rows.slice(0, shown).map(function (p) {
        var sub = [label(p), p.semester ? "Semester\u00a0" + p.semester : "", when(p.session)].filter(Boolean).join(" \u00b7 ");
        return '<li class="card paper"><a class="paper-link" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.subject + ", " + p.exam + ". Opens in a new tab") + '">' +
          '<span class="avatar" aria-hidden="true">' + (p.source === "file" ? "PDF" : "Drive") + "</span>" +
          '<span class="card-body"><span class="card-title">' + esc(p.subject) + "</span>" +
          '<span class="card-sub">' + esc(sub) + "</span>" +
          '<span class="card-tag">' + esc(p.exam) + "</span></span></a>" +
          '<span class="chev" aria-hidden="true">' + ARROW + "</span></li>";
      }).join("");
      more.hidden = rows.length <= shown;
      tally.innerHTML = rows.length ? "Showing <strong>" + Math.min(shown, rows.length) + "</strong> of " + rows.length + " added paper" + (rows.length > 1 ? "s" : "") : "No added paper matches that search";
    }

    fetch("/api/papers", { headers: { Accept: "application/json" } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.papers || !j.papers.length) return;
      added = j.papers;
      var ids = added.map(function (p) { return p.course; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      courseSel.innerHTML = '<option value="">All courses</option>' + ids.map(function (id) { return '<option value="' + esc(id) + '">' + esc(label({ course: id })) + "</option>"; }).join("");
      section.hidden = false;
      var nav = $("#navAdded"); if (nav) nav.hidden = false;
      draw();
    }).catch(function () { /* no database yet: the page simply has no added papers section */ });

    courseSel.addEventListener("change", function () { shown = PAGE; draw(); });
    search.addEventListener("input", function () { shown = PAGE; draw(); });
    more.addEventListener("click", function () { shown += PAGE; draw(); });
  })();

  /* ---------- hero search with suggestions ---------- */
  var heroForm = $("#heroForm"), heroInput = $("#heroInput"), heroList = $("#heroList");
  var active = -1;

  function goToFinder(q) {
    state = Object.assign({}, DEFAULTS, { q: q, scheme: q ? "all" : DEFAULTS.scheme });
    syncControls(); render(); closeSuggest();
    document.getElementById("papers").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  function closeSuggest() {
    heroList.hidden = true; active = -1;
    heroInput.setAttribute("aria-expanded", "false"); heroInput.removeAttribute("aria-activedescendant");
  }
  function openSuggest() {
    var q = heroInput.value.trim();
    if (!q) return closeSuggest();
    var hits = PAPERS.filter(function (p) { return matches(p, q); });
    var html = hits.slice(0, 6).map(function (p, i) {
      return '<li role="presentation"><a id="sg' + i + '" role="option" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
        '<span class="s-name">' + esc(p.name) + '</span><span class="s-full">' + esc(p.full) + "</span>" +
        '<span class="s-tag">' + p.level + " &middot; " + (p.scheme === "Autonomous" ? "Autonomous" : "Non-Autonomous") + "</span></a></li>";
    }).join("");
    if (!hits.length) html = '<li class="s-none">No course matches &ldquo;' + esc(q) + "&rdquo;</li>";
    else html += '<li class="s-all" role="presentation"><a href="#papers" role="option" id="sgAll" data-all="1">See all ' + hits.length + " result" + (hits.length > 1 ? "s" : "") + " below &darr;</a></li>";
    heroList.innerHTML = html;
    heroList.hidden = false; active = -1;
    heroInput.setAttribute("aria-expanded", "true");
  }
  function options() { return $$('[role="option"]', heroList); }
  function setActive(i) {
    var o = options(); if (!o.length) return;
    active = (i + o.length) % o.length;
    o.forEach(function (el, n) { el.setAttribute("aria-selected", String(n === active)); });
    heroInput.setAttribute("aria-activedescendant", o[active].id);
    o[active].scrollIntoView({ block: "nearest" });
  }

  heroInput.addEventListener("input", openSuggest);
  heroInput.addEventListener("focus", openSuggest);
  heroInput.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (heroList.hidden) openSuggest(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Escape") { closeSuggest(); }
    else if (e.key === "Enter" && active > -1) {
      e.preventDefault();
      var el = options()[active];
      if (el.dataset.all) goToFinder(heroInput.value.trim()); else window.open(el.href, "_blank", "noopener");
    }
  });
  heroList.addEventListener("click", function (e) {
    var a = e.target.closest("a"); if (!a) return;
    if (a.dataset.all) { e.preventDefault(); goToFinder(heroInput.value.trim()); }
  });
  heroForm.addEventListener("submit", function (e) { e.preventDefault(); goToFinder(heroInput.value.trim()); });
  document.addEventListener("click", function (e) { if (!heroForm.contains(e.target)) closeSuggest(); });
  $$(".chips-row [data-q]").forEach(function (b) {
    b.addEventListener("click", function () { heroInput.value = b.dataset.q; goToFinder(b.dataset.q); });
  });

  /* "/" focuses the search, like most search-first sites */
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); heroInput.focus(); window.scrollTo({ top: 0 }); }
  });

  /* ---------- contact ---------- */
  $("#copyEmail").addEventListener("click", function () {
    var email = "librarian@msrcasc.edu.in";
    var done = function () { toast("Email address copied"); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(email).then(done, function () { toast(email); });
    else toast(email);
  });

  /* ---------- scroll reveal (progressive enhancement) ---------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var targets = $$(".section-head, .quick .card, .res, .col-card, .about-grid > *, .c-card, .map, .panel, .stats");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    targets.forEach(function (t) { t.classList.add("reveal"); io.observe(t); });
  }

  /* ---------- boot: read state from the URL ---------- */
  var params = new URLSearchParams(location.search);
  var fromUrl = false;
  Object.keys(DEFAULTS).forEach(function (k) { if (params.has(k)) { state[k] = params.get(k); fromUrl = true; } });
  syncControls();
  render();
  if (fromUrl && state.q) heroInput.value = state.q;
})();
