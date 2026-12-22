"use strict";
var http = require("../../lib/http");
var db = require("../../lib/db");
var auth = require("../../lib/auth");

module.exports = function (req, res) {
  if (req.method !== "GET") return http.send(res, 405, { error: "Method not allowed" });
  return http.send(res, 200, { signedIn: auth.isAdmin(req), codeSet: auth.configured(), dbSet: db.dbConfigured() });
};
