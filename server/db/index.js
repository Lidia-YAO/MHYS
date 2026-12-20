// 一念成卦 — 数据库连接
const { DatabaseSync } = require("node:sqlite");
const path = require("path");
const fs = require("fs");
const config = require("../config");

let db = null;

function getDb() {
  if (db) return db;

  const dbPath = config.DB_PATH;
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

  db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode=WAL");
  db.exec("PRAGMA foreign_keys=ON");

  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  db.exec(schema);

  return db;
}

function getHexagramByName(name) {
  const database = getDb();
  return database.prepare("SELECT * FROM hexagrams WHERE name = ?").get(name);
}

function getHexagramById(id) {
  const database = getDb();
  return database.prepare("SELECT * FROM hexagrams WHERE id = ?").get(id);
}

function getHexagramTexts(name) {
  const database = getDb();
  const hex = database.prepare(
    "SELECT judgment, tuan, image FROM hexagrams WHERE name = ?"
  ).get(name);
  const lines = database.prepare(
    "SELECT position, line_text, xiaoxiang FROM lines WHERE hexagram_id = (SELECT id FROM hexagrams WHERE name = ?) ORDER BY position"
  ).all(name);
  return { hex, lines };
}

function getLineText(hexagramName, position) {
  const database = getDb();
  return database.prepare(`
    SELECT l.line_text, l.xiaoxiang
    FROM lines l
    JOIN hexagrams h ON l.hexagram_id = h.id
    WHERE h.name = ? AND l.position = ?
  `).get(hexagramName, position);
}

function closeDb() {
  if (db) { db.close(); db = null; }
}

module.exports = {
  getDb,
  getHexagramByName,
  getHexagramById,
  getHexagramTexts,
  getLineText,
  closeDb
};
