"use strict";
var crypto = require("node:crypto");

var EXAMS = ["Semester End", "Internal Assessment", "Supplementary", "Model / Mock", "Other"];
var MAX_FILE = 4 * 1024 * 1024; /* Vercel functions accept request bodies up to 4.5 MB */

function clean(v, max) { return typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : ""; }

/* Returns { error } or { paper } (without file bytes). `meta` holds the text fields from the form. */
function parseMeta(meta) {
  var course = clean(meta.course, 40);
  if (!/^[a-z0-9-]{2,40}$/.test(course)) return { error: "Choose the course." };
  var subject = clean(meta.subject, 120);
  if (subject.length < 2) return { error: "Enter the subject name." };
  var exam = clean(meta.exam, 30);
  if (EXAMS.indexOf(exam) < 0) return { error: "Choose the exam type." };
  var semester = null;
  if (clean(meta.semester, 2)) {
    semester = Number(clean(meta.semester, 2));
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) return { error: "Semester must be 1 to 8." };
  }
  var session = clean(meta.session, 7);
  var m = /^(\d{4})-(\d{2})$/.exec(session);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[1]) < 2000 || Number(m[1]) > 2100) return { error: "Choose the exam month and year." };
  return { paper: { id: crypto.randomBytes(5).toString("hex"), course: course, subject: subject, exam: exam, semester: semester, session: session } };
}

function parseLink(raw) {
  var s = clean(raw, 500);
  var u;
  try { u = new URL(s); } catch (e) { return { error: "Paste the full link, starting with https://" }; }
  if (u.protocol !== "https:") return { error: "The link must start with https://" };
  return { url: u.toString() };
}

function isPdf(buf) { return buf.length > 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-"; }

function safeName(name) {
  return String(name || "paper.pdf").replace(/[^\w .()&-]+/g, "_").slice(0, 120).replace(/\.pdf$/i, "");
}

module.exports = { EXAMS: EXAMS, MAX_FILE: MAX_FILE, parseMeta: parseMeta, parseLink: parseLink, isPdf: isPdf, safeName: safeName };
