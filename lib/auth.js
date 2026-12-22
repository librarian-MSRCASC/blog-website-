"use strict";
var crypto = require("node:crypto");
var http = require("./http");

var COOKIE = "msrcasc_admin";
var TTL_MS = 8 * 60 * 60 * 1000;
var MIN_CODE = 8;

function digest(s) { return crypto.createHash("sha256").update(s).digest(); }
function expectedCode() { return (process.env.ADMIN_CODE || "").trim().toUpperCase(); }
function configured() { return expectedCode().length >= MIN_CODE; }
function key() { return process.env.SESSION_SECRET || "msrcasc:" + expectedCode(); }
function sign(payload) { return crypto.createHmac("sha256", key()).update(payload).digest("base64url"); }

/* The shared admin code (env ADMIN_CODE), compared case-insensitively and in constant time. */
function codeMatches(input) {
  if (!configured()) return false;
  return crypto.timingSafeEqual(digest(String(input).trim().toUpperCase()), digest(expectedCode()));
}

function makeToken(now) {
  var exp = String((now || Date.now()) + TTL_MS);
  return exp + "." + sign(exp);
}

function verifyToken(token, now) {
  if (!token || !configured()) return false;
  var parts = String(token).split(".");
  var exp = parts[0], mac = parts[1];
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < (now || Date.now())) return false;
  var a = Buffer.from(mac), b = Buffer.from(sign(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isAdmin(req) { return verifyToken(http.cookies(req)[COOKIE]); }

/* State-changing requests must come from this site (the cookie is also SameSite=Strict). */
function sameOrigin(req) {
  var origin = req.headers.origin;
  var host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!origin || !host) return false;
  try { return new URL(origin).host === host; } catch (e) { return false; }
}

function clientIp(req) { return String(req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim().slice(0, 64); }

function cookieHeader(value, maxAgeSeconds) {
  var secure = process.env.NODE_ENV === "production" || process.env.VERCEL ? "; Secure" : "";
  return COOKIE + "=" + value + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + maxAgeSeconds + secure;
}

module.exports = {
  COOKIE: COOKIE, MIN_CODE: MIN_CODE, configured: configured, codeMatches: codeMatches, makeToken: makeToken,
  verifyToken: verifyToken, isAdmin: isAdmin, sameOrigin: sameOrigin, clientIp: clientIp, cookieHeader: cookieHeader
};
