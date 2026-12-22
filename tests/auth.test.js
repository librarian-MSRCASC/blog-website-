"use strict";
var test = require("node:test");
var assert = require("node:assert/strict");
var auth = require("../lib/auth");
var v = require("../lib/validate");

test("admin code must be set and at least 8 characters", function () {
  delete process.env.ADMIN_CODE;
  assert.equal(auth.configured(), false);
  assert.equal(auth.codeMatches("anything"), false);
  process.env.ADMIN_CODE = "short";
  assert.equal(auth.configured(), false);
  process.env.ADMIN_CODE = "Library2026";
  assert.equal(auth.configured(), true);
  assert.equal(auth.codeMatches(" library2026 "), true);
  assert.equal(auth.codeMatches("library2027"), false);
});

test("session tokens verify, expire and cannot be forged", function () {
  process.env.ADMIN_CODE = "Library2026";
  var now = Date.now();
  var t = auth.makeToken(now);
  assert.equal(auth.verifyToken(t, now), true);
  assert.equal(auth.verifyToken(t, now + 9 * 3600 * 1000), false);
  var parts = t.split(".");
  assert.equal(auth.verifyToken((Number(parts[0]) + 1000) + "." + parts[1], now), false);
  assert.equal(auth.verifyToken("", now), false);
  assert.equal(auth.verifyToken("1.2.3", now), false);
  process.env.ADMIN_CODE = "AnotherCode99";
  assert.equal(auth.verifyToken(t, now), false);
});

test("metadata validation", function () {
  var ok = { course: "ug-bca-a", subject: "  Data   Structures ", exam: "Internal Assessment", semester: "", session: "2026-03" };
  var r = v.parseMeta(ok);
  assert.equal(r.paper.subject, "Data Structures");
  assert.equal(r.paper.semester, null);
  assert.ok(v.parseMeta(Object.assign({}, ok, { session: "2026-00" })).error);
  assert.ok(v.parseMeta(Object.assign({}, ok, { semester: "0" })).error);
  assert.ok(v.parseLink("ftp://x.y/z").error);
  assert.ok(v.parseLink("not a url").error);
  assert.equal(v.parseLink("https://drive.google.com/x").url, "https://drive.google.com/x");
});
