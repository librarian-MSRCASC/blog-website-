(function () {
  "use strict";

  var COURSES = window.PAPERS || [];
  var EXAMS = ["Semester End", "Internal Assessment", "Supplementary", "Model / Mock", "Other"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MAX_FILE = 4 * 1024 * 1024;

  var $ = function (s) { return document.querySelector(s); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }
  function courseName(id) {
    for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === id) return COURSES[i].name + " (" + (COURSES[i].scheme === "Autonomous" ? "Autonomous" : "Non-Autonomous") + ")";
    return id;
  }
  function session(s) { var m = /^(\d{4})-(\d{2})$/.exec(s || ""); return m ? MONTHS[Number(m[2]) - 1] + " " + m[1] : s; }
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }

  /* Send a request. The API returns { error } with a readable message on failure. */
  function call(method, url, opts) {
    opts = opts || {};
    return fetch(url, { method: method, headers: opts.headers, body: opts.body, credentials: "same-origin" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || "Something went wrong (" + r.status + ")."); e.status = r.status; throw e; }
        return j;
      });
    });
  }

  /* ---------- form setup ---------- */
  function fillSelects() {
    var groups = [["Autonomous", "UG"], ["Autonomous", "PG"], ["Non-Autonomous", "UG"], ["Non-Autonomous", "PG"]];
    var html = '<option value="" disabled selected>Choose a course</option>';
    groups.forEach(function (g) {
      var list = COURSES.filter(function (c) { return c.scheme === g[0] && c.level === g[1]; });
      if (!list.length) return;
      html += '<optgroup label="' + g[0] + " &middot; " + g[1] + '">' + list.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.full && c.full !== c.name ? " - " + esc(c.full) : "") + "</option>";
      }).join("") + "</optgroup>";
    });
    $("#fCourse").innerHTML = html;
    $("#fExam").innerHTML = EXAMS.map(function (e) { return "<option>" + esc(e) + "</option>"; }).join("");
    var sem = '<option value="">Not specified</option>';
    for (var i = 1; i <= 8; i++) sem += '<option value="' + i + '">Semester ' + i + "</option>";
    $("#fSem").innerHTML = sem;
    var now = new Date();
    $("#fSession").max = now.getFullYear() + 1 + "-12";
  }

  function source() { return document.querySelector('input[name="source"]:checked').value; }
  function syncSource() {
    var file = source() === "file";
    $("#srcFile").hidden = !file; $("#srcLink").hidden = file;
    $("#fFile").required = file; $("#fUrl").required = !file;
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="source"]'), function (r) { r.addEventListener("change", syncSource); });

  function setMsg(el, text, ok) { el.textContent = text || ""; el.classList.toggle("ok", !!ok); }

  /* ---------- state: signed out / in ---------- */
  var papers = [];

  function showLogin(info) {
    $("#dash").hidden = true; $("#logoutBtn").hidden = true;
    var notice = $("#setupNotice");
    if (!info.codeSet) {
      notice.hidden = false;
      notice.textContent = "Admin sign-in is not switched on yet. The site owner needs to set the ADMIN_CODE setting (at least 8 characters) on the hosting project.";
      $("#loginBox").hidden = true;
    } else if (!info.dbSet) {
      notice.hidden = false;
      notice.textContent = "The paper database is not connected yet. The site owner needs to set DATABASE_URL on the hosting project.";
      $("#loginBox").hidden = false;
    } else { notice.hidden = true; $("#loginBox").hidden = false; }
    if (!$("#loginBox").hidden) $("#code").focus();
  }
  function showDash() {
    $("#setupNotice").hidden = true; $("#loginBox").hidden = true;
    $("#dash").hidden = false; $("#logoutBtn").hidden = false;
    loadList();
  }
  function boot() {
    call("GET", "/api/admin/session").then(function (info) { return info.signedIn ? showDash() : showLogin(info); }, function () {
      var n = $("#setupNotice"); n.hidden = false; n.textContent = "Cannot reach the server. Check your connection and reload.";
    });
  }

  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = $("#loginMsg"); setMsg(msg, "");
    call("POST", "/api/admin/login", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: $("#code").value }) })
      .then(function () { $("#code").value = ""; showDash(); }, function (err) { setMsg(msg, err.message); $("#code").select(); });
  });
  $("#logoutBtn").addEventListener("click", function () {
    call("POST", "/api/admin/logout").then(function () { boot(); });
  });

  /* ---------- list ---------- */
  function renderList() {
    var q = $("#listFilter").value.trim().toLowerCase();
    var rows = papers.filter(function (p) {
      return !q || (p.subject + " " + courseName(p.course) + " " + p.exam).toLowerCase().indexOf(q) > -1;
    });
    $("#listCount").textContent = papers.length ? "(" + (q ? rows.length + " of " : "") + papers.length + ")" : "";
    $("#listEmpty").hidden = papers.length > 0;
    $("#listTable").hidden = papers.length === 0;
    $("#listBody").innerHTML = rows.map(function (p) {
      var added = new Date(p.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      return "<tr><td><strong>" + esc(p.subject) + "</strong><small>" + (p.semester ? "Semester " + p.semester + " &middot; " : "") + esc(session(p.session)) + "</small></td>" +
        "<td>" + esc(courseName(p.course)) + "</td>" +
        "<td><span class=\"pill-tag\">" + esc(p.exam) + "</span><small>" + (p.source === "file" ? "PDF, " + size(p.size) : "Drive link") + "</small></td>" +
        "<td>" + added + "</td>" +
        '<td class="act"><a class="link-btn" href="' + esc(p.url) + '" target="_blank" rel="noopener">Open</a>' +
        '<button type="button" class="link-btn danger" data-del="' + esc(p.id) + '" data-name="' + esc(p.subject) + '">Remove</button></td></tr>';
    }).join("");
  }
  function loadList() {
    call("GET", "/api/admin/papers").then(function (j) { papers = j.papers || []; renderList(); }, function (err) {
      if (err.status === 401) return boot();
      toast(err.message);
    });
  }
  $("#listFilter").addEventListener("input", renderList);
  $("#listBody").addEventListener("click", function (e) {
    var b = e.target.closest("[data-del]"); if (!b) return;
    if (!window.confirm("Remove \"" + b.dataset.name + "\" from the site? This cannot be undone.")) return;
    b.disabled = true;
    call("DELETE", "/api/admin/papers?id=" + encodeURIComponent(b.dataset.del)).then(function () { toast("Removed"); loadList(); }, function (err) { b.disabled = false; toast(err.message); });
  });

  /* ---------- add ---------- */
  $("#addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = $("#addMsg"), btn = $("#addBtn");
    setMsg(msg, "");
    var meta = {
      course: $("#fCourse").value, subject: $("#fSubject").value.trim(), exam: $("#fExam").value,
      semester: $("#fSem").value, session: $("#fSession").value
    };
    var req;
    if (source() === "file") {
      var f = $("#fFile").files[0];
      if (!f) return setMsg(msg, "Choose a PDF file.");
      if (f.size > MAX_FILE) return setMsg(msg, "That file is " + size(f.size) + ". The limit is 4 MB. Compress it, or use a Google Drive link.");
      var qs = new URLSearchParams(Object.assign({ name: f.name }, meta)).toString();
      req = call("POST", "/api/admin/papers?" + qs, { headers: { "Content-Type": "application/octet-stream" }, body: f });
    } else {
      req = call("POST", "/api/admin/papers", { headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ url: $("#fUrl").value.trim() }, meta)) });
    }
    btn.disabled = true; btn.textContent = "Adding...";
    req.then(function () {
      setMsg(msg, "Added \"" + meta.subject + "\". It is now on the site.", true);
      /* keep course, exam type and month so a batch of papers is quick to enter */
      $("#fSubject").value = ""; $("#fFile").value = ""; $("#fUrl").value = "";
      $("#fSubject").focus();
      loadList();
    }, function (err) {
      if (err.status === 401) return boot();
      setMsg(msg, err.message);
    }).then(function () { btn.disabled = false; btn.textContent = "Add paper"; });
  });

  fillSelects();
  syncSource();
  boot();
})();
