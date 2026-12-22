"use strict";
var http = require("../../lib/http");
var db = require("../../lib/db");
var auth = require("../../lib/auth");

module.exports = async function (req, res) {
  if (req.method !== "POST") return http.send(res, 405, { error: "Method not allowed" });
  if (!auth.sameOrigin(req)) return http.send(res, 403, { error: "Bad origin" });
  if (!auth.configured()) return http.send(res, 503, { error: "The admin code has not been set up yet. Ask the site owner to set ADMIN_CODE." });
  var ip = auth.clientIp(req);
  try {
    if ((await db.recentFailures(ip)) >= db.MAX_FAILS) return http.send(res, 429, { error: "Too many wrong codes. Try again in 15 minutes." });
    var body = await http.readJson(req);
    var code = typeof body.code === "string" ? body.code.slice(0, 64) : "";
    if (!auth.codeMatches(code)) {
      await db.recordFailure(ip);
      return http.send(res, 401, { error: "Wrong code." });
    }
    await db.clearFailures(ip);
    return http.send(res, 200, { ok: true }, { "Set-Cookie": auth.cookieHeader(auth.makeToken(), 8 * 60 * 60) });
  } catch (e) {
    console.error("login failed", e);
    return http.send(res, 503, { error: "Sign-in is unavailable right now." });
  }
};
