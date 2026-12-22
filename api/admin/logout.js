"use strict";
var http = require("../../lib/http");
var auth = require("../../lib/auth");

module.exports = function (req, res) {
  if (req.method !== "POST") return http.send(res, 405, { error: "Method not allowed" });
  if (!auth.sameOrigin(req)) return http.send(res, 403, { error: "Bad origin" });
  return http.send(res, 200, { ok: true }, { "Set-Cookie": auth.cookieHeader("", 0) });
};
