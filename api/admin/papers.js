"use strict";
var http = require("../../lib/http");
var db = require("../../lib/db");
var auth = require("../../lib/auth");
var v = require("../../lib/validate");

module.exports = async function (req, res) {
  if (!auth.isAdmin(req)) return http.send(res, 401, { error: "Not signed in" });
  try {
    if (req.method === "GET") return http.send(res, 200, { papers: await db.listPapers() });

    if (!auth.sameOrigin(req)) return http.send(res, 403, { error: "Bad origin" });
    var q = http.query(req);

    if (req.method === "DELETE") {
      if (!/^[a-f0-9]{10}$/.test(q.id || "")) return http.send(res, 400, { error: "Bad id" });
      return (await db.deletePaper(q.id)) ? http.send(res, 200, { ok: true }) : http.send(res, 404, { error: "Already removed" });
    }

    if (req.method !== "POST") return http.send(res, 405, { error: "Method not allowed" });

    /* Adding: a link is sent as JSON, a PDF is sent as the raw request body with the details in the query string. */
    var type = String(req.headers["content-type"] || "");
    var meta, parsed, row;
    if (type.indexOf("application/json") === 0) {
      meta = await http.readJson(req);
      parsed = v.parseMeta(meta);
      if (parsed.error) return http.send(res, 400, { error: parsed.error });
      var link = v.parseLink(meta.url);
      if (link.error) return http.send(res, 400, { error: link.error });
      row = Object.assign(parsed.paper, { source: "link", url: link.url, file: null, size: null, data: null });
    } else {
      parsed = v.parseMeta(q);
      if (parsed.error) return http.send(res, 400, { error: parsed.error });
      var buf;
      try { buf = await http.readBody(req, v.MAX_FILE); } catch (e) {
        if (e.code === "TOO_LARGE") return http.send(res, 413, { error: "File is over 4 MB. Compress it, or add it as a Google Drive link instead." });
        throw e;
      }
      if (!buf.length) return http.send(res, 400, { error: "Choose a PDF file." });
      if (!v.isPdf(buf)) return http.send(res, 400, { error: "That file is not a PDF." });
      row = Object.assign(parsed.paper, { source: "file", url: null, file: v.safeName(q.name), size: buf.length, data: buf.toString("base64") });
    }
    await db.insertPaper(row);
    return http.send(res, 200, { ok: true, id: row.id });
  } catch (e) {
    console.error("admin papers failed", e);
    return http.send(res, 500, { error: "Something went wrong. Try again." });
  }
};
