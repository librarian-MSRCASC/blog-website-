"use strict";
/* End to end: starts the local server (embedded Postgres) and drives the admin API the way the browser does. */
var test = require("node:test");
var assert = require("node:assert/strict");
var cp = require("node:child_process");
var os = require("node:os");
var path = require("node:path");
var fs = require("node:fs");

var PORT = 5400 + Math.floor(Math.random() * 400);
var BASE = "http://localhost:" + PORT;
var dir = fs.mkdtempSync(path.join(os.tmpdir(), "msrcasc-"));
var server;
var cookie = "";

var PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
var META = { course: "ug-bcom-a", subject: "Financial Accounting", exam: "Semester End", semester: "3", session: "2025-11" };

function req(method, url, opts) {
  opts = opts || {};
  var headers = Object.assign({ Origin: BASE }, opts.headers || {});
  if (cookie) headers.Cookie = cookie;
  return fetch(BASE + url, { method: method, headers: headers, body: opts.body });
}
function json(method, url, body) {
  return req(method, url, { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}
function addFile(meta, buf) {
  return req("POST", "/api/admin/papers?" + new URLSearchParams(Object.assign({ name: "bcom-fa.pdf" }, meta)), { headers: { "Content-Type": "application/octet-stream" }, body: buf });
}

test.before(async function () {
  server = cp.spawn(process.execPath, ["scripts/dev-server.js"], {
    cwd: path.join(__dirname, ".."),
    env: Object.assign({}, process.env, { PORT: String(PORT), ADMIN_CODE: "Library2026", PGLITE_DIR: path.join(dir, "pg"), DATABASE_URL: "" }),
    stdio: ["ignore", "pipe", "inherit"]
  });
  await new Promise(function (resolve, reject) {
    server.stdout.on("data", function (d) { if (String(d).indexOf("http://") > -1) resolve(); });
    server.on("exit", function (c) { reject(new Error("server exited " + c)); });
    setTimeout(function () { reject(new Error("server did not start")); }, 15000);
  });
});
test.after(function () { if (server) server.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} });

test("public list is empty at first", async function () {
  var j = await (await req("GET", "/api/papers")).json();
  assert.deepEqual(j.papers, []);
});

test("admin routes need a session", async function () {
  assert.equal((await req("GET", "/api/admin/papers")).status, 401);
  assert.equal((await addFile(META, PDF)).status, 401);
  assert.equal((await req("GET", "/api/admin/session").then(function (r) { return r.json(); })).signedIn, false);
});

test("wrong code is refused, cross-site login is refused", async function () {
  var r = await json("POST", "/api/admin/login", { code: "nope-nope" });
  assert.equal(r.status, 401);
  var bad = await fetch(BASE + "/api/admin/login", { method: "POST", headers: { Origin: "https://evil.example", "Content-Type": "application/json" }, body: JSON.stringify({ code: "Library2026" }) });
  assert.equal(bad.status, 403);
});

test("right code signs in (case-insensitive) and sets a hardened cookie", async function () {
  var r = await json("POST", "/api/admin/login", { code: "library2026" });
  assert.equal(r.status, 200);
  var set = r.headers.get("set-cookie");
  assert.match(set, /HttpOnly/);
  assert.match(set, /SameSite=Strict/);
  cookie = set.split(";")[0];
  assert.equal((await (await req("GET", "/api/admin/session")).json()).signedIn, true);
});

test("adds a PDF, serves it back, lists it publicly", async function () {
  var r = await addFile(META, PDF);
  assert.equal(r.status, 200);
  var id = (await r.json()).id;
  assert.match(id, /^[a-f0-9]{10}$/);

  var f = await fetch(BASE + "/files/" + id);
  assert.equal(f.status, 200);
  assert.equal(f.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await f.arrayBuffer()), PDF);

  var pub = await (await fetch(BASE + "/api/papers")).json();
  assert.equal(pub.papers.length, 1);
  assert.equal(pub.papers[0].subject, "Financial Accounting");
  assert.equal(pub.papers[0].url, "/files/" + id);
  assert.equal(pub.papers[0].data, undefined);
});

test("adds a Drive link, rejects non-https links", async function () {
  var ok = await json("POST", "/api/admin/papers", Object.assign({ url: "https://drive.google.com/file/d/abc/view" }, META, { subject: "Cost Accounting" }));
  assert.equal(ok.status, 200);
  var js = await json("POST", "/api/admin/papers", Object.assign({ url: "javascript:alert(1)" }, META));
  assert.equal(js.status, 400);
  var http = await json("POST", "/api/admin/papers", Object.assign({ url: "http://example.com/a.pdf" }, META));
  assert.equal(http.status, 400);
  var pub = await (await fetch(BASE + "/api/papers")).json();
  assert.equal(pub.papers.length, 2);
  assert.equal(pub.papers[0].url, "https://drive.google.com/file/d/abc/view");
});

test("rejects non-PDF, empty, oversized and badly described uploads", async function () {
  assert.equal((await addFile(META, Buffer.from("MZ not a pdf"))).status, 400);
  assert.equal((await addFile(META, Buffer.alloc(0))).status, 400);
  var big = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(4 * 1024 * 1024 + 10)]);
  assert.equal((await addFile(META, big)).status, 413);
  assert.equal((await addFile(Object.assign({}, META, { subject: "x" }), PDF)).status, 400);
  assert.equal((await addFile(Object.assign({}, META, { exam: "Bogus" }), PDF)).status, 400);
  assert.equal((await addFile(Object.assign({}, META, { semester: "12" }), PDF)).status, 400);
  assert.equal((await addFile(Object.assign({}, META, { session: "2025-13" }), PDF)).status, 400);
  assert.equal((await addFile(Object.assign({}, META, { course: "Bad Course!" }), PDF)).status, 400);
});

test("a cross-site delete is refused; a real delete removes the paper and its file", async function () {
  var pub = await (await fetch(BASE + "/api/papers")).json();
  var file = pub.papers.find(function (p) { return p.source === "file"; });
  var cross = await fetch(BASE + "/api/admin/papers?id=" + file.id, { method: "DELETE", headers: { Origin: "https://evil.example", Cookie: cookie } });
  assert.equal(cross.status, 403);
  assert.equal((await req("DELETE", "/api/admin/papers?id=" + file.id)).status, 200);
  assert.equal((await fetch(BASE + "/files/" + file.id)).status, 404);
  assert.equal((await req("DELETE", "/api/admin/papers?id=" + file.id)).status, 404);
});

test("sign out clears the session", async function () {
  var r = await req("POST", "/api/admin/logout");
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});

test("five wrong codes lock the address out", async function () {
  cookie = "";
  var last;
  for (var i = 0; i < 6; i++) last = await json("POST", "/api/admin/login", { code: "wrong-" + i });
  assert.equal(last.status, 429);
  var right = await json("POST", "/api/admin/login", { code: "Library2026" });
  assert.equal(right.status, 429);
});
