"use strict";
/* Public: papers added through the admin page (no file bytes). The site works without this endpoint. */
var http = require("../lib/http");
var db = require("../lib/db");

module.exports = async function (req, res) {
  if (req.method !== "GET") return http.send(res, 405, { error: "Method not allowed" });
  if (!db.dbConfigured()) return http.send(res, 200, { papers: [], configured: false });
  try {
    var papers = await db.listPapers();
    return http.send(res, 200, { papers: papers, configured: true }, { "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=30" });
  } catch (e) {
    console.error("list papers failed", e);
    return http.send(res, 200, { papers: [], configured: false });
  }
};
