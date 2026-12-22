"use strict";
/* Public: serves an uploaded PDF. /files/<id> is rewritten here (see vercel.json). */
var http = require("../lib/http");
var db = require("../lib/db");

module.exports = async function (req, res) {
  var id = http.query(req).id || "";
  if (!/^[a-f0-9]{10}$/.test(id)) return http.send(res, 404, "Not found");
  var row;
  try { row = await db.getFile(id); } catch (e) { console.error("file read failed", e); return http.send(res, 503, "Unavailable"); }
  if (!row) return http.send(res, 404, "Not found");
  var name = ("MSRCASC " + row.subject + ".pdf").replace(/[^\w .()&-]+/g, " ").replace(/\s+/g, " ");
  var disposition = "download" in http.query(req) ? "attachment" : "inline";
  return http.send(res, 200, Buffer.from(row.data, "base64"), {
    "Content-Type": "application/pdf",
    "Content-Disposition": disposition + '; filename="' + name + '"',
    "Cache-Control": "public, max-age=60, s-maxage=60",
    "X-Content-Type-Options": "nosniff"
  });
};
