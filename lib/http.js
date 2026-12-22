"use strict";
/* Small helpers so the handlers do not depend on Vercel's req/res extras (they run on plain Node req/res). */

function send(res, status, body, headers) {
  res.statusCode = status;
  res.setHeader("Cache-Control", "no-store");
  var h = headers || {};
  Object.keys(h).forEach(function (k) { res.setHeader(k, h[k]); });
  if (Buffer.isBuffer(body)) return res.end(body);
  if (typeof body === "string") return res.end(body);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function query(req) {
  var out = {};
  new URL(req.url, "http://x").searchParams.forEach(function (v, k) { out[k] = v; });
  return out;
}

function readBody(req, maxBytes) {
  return new Promise(function (resolve, reject) {
    var chunks = [], size = 0, done = false;
    req.on("data", function (c) {
      if (done) return;
      size += c.length;
      if (size > maxBytes) { done = true; var e = new Error("too large"); e.code = "TOO_LARGE"; reject(e); return; }
      chunks.push(c);
    });
    req.on("end", function () { if (!done) { done = true; resolve(Buffer.concat(chunks)); } });
    req.on("error", function (e) { if (!done) { done = true; reject(e); } });
  });
}

function readJson(req, maxBytes) {
  return readBody(req, maxBytes || 16 * 1024).then(function (b) {
    try { return JSON.parse(b.toString("utf8") || "{}"); } catch (e) { return {}; }
  });
}

function cookies(req) {
  var out = {};
  String(req.headers.cookie || "").split(";").forEach(function (p) {
    var i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

module.exports = { send: send, query: query, readBody: readBody, readJson: readJson, cookies: cookies };
