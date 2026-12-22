"use strict";
/* Local preview: serves the static site and runs the api/ handlers, with the same rewrites as vercel.json.
   With no DATABASE_URL it uses an embedded Postgres in .data/pglite.  Usage: npm run dev  (PORT=5173) */
var http = require("node:http");
var fs = require("node:fs");
var path = require("node:path");

var root = path.join(__dirname, "..");
var port = Number(process.env.PORT || 5173);
var TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png" };

http.createServer(async function (req, res) {
  var u = new URL(req.url, "http://x");
  var p = decodeURIComponent(u.pathname);
  try {
    var m = /^\/files\/([a-f0-9]{10})$/.exec(p);
    if (m) { req.url = "/api/file?id=" + m[1] + u.search.replace("?", "&"); return require("../api/file.js")(req, res); }
    if (p.indexOf("/api/") === 0) {
      var file = path.join(root, p.replace(/\/$/, "") + ".js");
      if (!file.startsWith(path.join(root, "api")) || !fs.existsSync(file)) { res.statusCode = 404; return res.end("Not found"); }
      return await require(file)(req, res);
    }
    if (p === "/") p = "/index.html";
    else if (!path.extname(p)) p += ".html";
    var f = path.join(root, p);
    if (!f.startsWith(root) || /[\\/](lib|api|scripts|tests|\.data|node_modules|\.git)[\\/]/.test(f.slice(root.length) + "/") || !fs.existsSync(f)) { res.statusCode = 404; return res.end("Not found"); }
    res.setHeader("Content-Type", TYPES[path.extname(f)] || "application/octet-stream");
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end("Server error");
  }
}).listen(port, function () { console.log("http://localhost:" + port); });
