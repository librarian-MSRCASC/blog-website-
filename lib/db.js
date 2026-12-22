"use strict";
/* Postgres through Neon's HTTP driver (DATABASE_URL). For local development with no DATABASE_URL an embedded
   Postgres (PGlite) is kept in .data/pglite. Production without DATABASE_URL reports "not configured". */

var SCHEMA = [
  "create table if not exists qp_papers (" +
    "id text primary key, course text not null, subject text not null, exam text not null, semester integer," +
    "session text not null, source text not null, url text, file text, size integer, data text," +
    "created_at timestamptz not null default now())",
  "create index if not exists qp_papers_created on qp_papers (created_at desc)",
  "create table if not exists qp_admin_attempts (id serial primary key, ip text not null, at timestamptz not null default now())"
];

var runner;

function dbConfigured() {
  return Boolean(process.env.DATABASE_URL) || (process.env.NODE_ENV !== "production" && !process.env.VERCEL);
}

async function connect() {
  var run;
  if (process.env.DATABASE_URL) {
    var neon = require("@neondatabase/serverless").neon;
    var sql = neon(process.env.DATABASE_URL);
    run = function (text, params) { return sql.query(text, params || []); };
  } else if (dbConfigured()) {
    require("node:fs").mkdirSync(".data", { recursive: true });
    var PGlite = require("@electric-sql/pglite").PGlite;
    var pg = new PGlite(process.env.PGLITE_DIR || ".data/pglite");
    run = async function (text, params) { return (await pg.query(text, params || [])).rows; };
  } else {
    throw new Error("DATABASE_URL is not set");
  }
  for (var i = 0; i < SCHEMA.length; i++) await run(SCHEMA[i]);
  return run;
}

function db() {
  if (!runner) runner = connect().catch(function (e) { runner = undefined; throw e; });
  return runner;
}

async function q(text, params) { return (await db())(text, params); }

var META = "id, course, subject, exam, semester, session, source, url, file, size, created_at";

function rowToPaper(r) {
  return {
    id: r.id, course: r.course, subject: r.subject, exam: r.exam, semester: r.semester, session: r.session,
    source: r.source, url: r.source === "link" ? r.url : "/files/" + r.id, file: r.file, size: r.size,
    createdAt: new Date(r.created_at).toISOString()
  };
}

async function listPapers() {
  var rows = await q("select " + META + " from qp_papers order by created_at desc limit 2000");
  return rows.map(rowToPaper);
}

async function insertPaper(p) {
  await q(
    "insert into qp_papers (id, course, subject, exam, semester, session, source, url, file, size, data) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
    [p.id, p.course, p.subject, p.exam, p.semester, p.session, p.source, p.url, p.file, p.size, p.data]
  );
}

async function deletePaper(id) {
  var rows = await q("delete from qp_papers where id = $1 returning id", [id]);
  return rows.length > 0;
}

async function getFile(id) {
  var rows = await q("select data, file, subject from qp_papers where id = $1 and source = 'file'", [id]);
  return rows[0];
}

/* ---- brute-force throttle for the admin code */
var WINDOW_MIN = 15, MAX_FAILS = 5;
async function recentFailures(ip) {
  var rows = await q("select count(*)::int as n from qp_admin_attempts where ip = $1 and at > now() - ($2 || ' minutes')::interval", [ip, String(WINDOW_MIN)]);
  return rows[0] ? Number(rows[0].n) : 0;
}
async function recordFailure(ip) { await q("insert into qp_admin_attempts (ip) values ($1)", [ip]); }
async function clearFailures(ip) { await q("delete from qp_admin_attempts where ip = $1", [ip]); }

module.exports = {
  dbConfigured: dbConfigured, listPapers: listPapers, insertPaper: insertPaper, deletePaper: deletePaper, getFile: getFile,
  recentFailures: recentFailures, recordFailure: recordFailure, clearFailures: clearFailures, MAX_FAILS: MAX_FAILS
};
