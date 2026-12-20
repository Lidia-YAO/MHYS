// 一念成卦 — 数据库种子脚本
// 从 ../js/data.js 提取卦象数据并写入 SQLite

const fs = require("fs");
const path = require("path");
const { getDb, closeDb } = require("./index");

const DATA_JS_PATH = path.join(__dirname, "..", "..", "js", "data.js");
const PROFILE_DATA_JS_PATH = path.join(__dirname, "..", "..", "js", "profile-data.js");

function loadDataJs() {
  let source = fs.readFileSync(DATA_JS_PATH, "utf-8");

  // v3.3 起 HEXAGRAM_PROFILES 已拆分到独立的 profile-data.js
  if (fs.existsSync(PROFILE_DATA_JS_PATH)) {
    source += "\n" + fs.readFileSync(PROFILE_DATA_JS_PATH, "utf-8");
  }

  // 替换 unicode 引号为转义引号，避免解析错误
  // data.js 中的中文引号 “ ” 在 eval 时可能出问题
  // 但它们在字符串值内部，不需处理

  // 将 const 替换为 var 使其在 Function 作用域内可访问
  // 去除单行注释 (保留字符串中的 // )
  source = source
    .replace(/\bconst\b/g, "var")
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  const exports = {};

  try {
    const fn = new Function("exports", `
      ${source}

      if (typeof HEXAGRAM_NAMES !== 'undefined') exports.HEXAGRAM_NAMES = HEXAGRAM_NAMES;
      if (typeof HEXAGRAM_PROFILES !== 'undefined') exports.HEXAGRAM_PROFILES = HEXAGRAM_PROFILES;
      if (typeof HEXAGRAM_TEXTS !== 'undefined') exports.HEXAGRAM_TEXTS = HEXAGRAM_TEXTS;
      if (typeof LINE_TEXTS !== 'undefined') exports.LINE_TEXTS = LINE_TEXTS;
      if (typeof TRIGRAMS !== 'undefined') exports.TRIGRAMS = TRIGRAMS;
    `);
    fn(exports);
  } catch (err) {
    console.error("Primary parse failed:", err.message);
    return null;
  }

  return exports;
}

function seed() {
  console.log("[Seed] Loading data from js/data.js...");

  const data = loadDataJs();
  if (!data || !data.HEXAGRAM_NAMES || !data.HEXAGRAM_PROFILES || !data.HEXAGRAM_TEXTS || !data.LINE_TEXTS) {
    console.error("[Seed] Failed to load required data.");
    if (data) {
      console.error("  HEXAGRAM_NAMES:", typeof data.HEXAGRAM_NAMES);
      console.error("  HEXAGRAM_PROFILES:", typeof data.HEXAGRAM_PROFILES);
      console.error("  HEXAGRAM_TEXTS:", typeof data.HEXAGRAM_TEXTS);
      console.error("  LINE_TEXTS:", typeof data.LINE_TEXTS);
    }
    process.exit(1);
  }

  console.log("[Seed] Data loaded. Populating database...");

  const db = getDb();

  // 清空已有数据
  db.exec("DELETE FROM lines");
  db.exec("DELETE FROM hexagrams");

  const insertHex = db.prepare(
    "INSERT INTO hexagrams (id, name, upper_id, lower_id, judgment, tuan, image, keywords, theme, advice) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertLine = db.prepare(
    "INSERT INTO lines (hexagram_id, position, line_text, xiaoxiang) VALUES (?, ?, ?, ?)"
  );

  let hexCount = 0;
  let lineCount = 0;

  // 按文王卦序遍历: upperId 1→8, lowerId 1→8
  for (let upperId = 1; upperId <= 8; upperId++) {
    const lowerMap = data.HEXAGRAM_NAMES[upperId];
    if (!lowerMap) { console.error(`[Seed] Missing upperId ${upperId}`); continue; }

    for (let lowerId = 1; lowerId <= 8; lowerId++) {
      const name = lowerMap[lowerId];
      if (!name) { console.error(`[Seed] Missing name for ${upperId}/${lowerId}`); continue; }

      hexCount++;
      const id = hexCount;

      const texts = data.HEXAGRAM_TEXTS[name] || {};
      const profile = data.HEXAGRAM_PROFILES[name] || {};

      insertHex.run(
        id, name, upperId, lowerId,
        texts.judgment || "",
        texts.tuan || "",
        texts.image || "",
        JSON.stringify(profile.keywords || []),
        profile.theme || "",
        profile.advice || ""
      );

      // 插入 6 条爻辞
      const lineTexts = data.LINE_TEXTS[name] || {};
      for (let pos = 1; pos <= 6; pos++) {
        const lt = lineTexts[pos] || {};
        insertLine.run(id, pos, lt.text || "", lt.xiaoxiang || "");
        lineCount++;
      }
    }
  }

  console.log(`[Seed] Inserted: ${hexCount} hexagrams, ${lineCount} lines`);

  // 验证
  const check = db.prepare("SELECT COUNT(*) as cnt FROM hexagrams").get();
  const lcheck = db.prepare("SELECT COUNT(*) as cnt FROM lines").get();
  console.log(`[Seed] DB contains: ${check.cnt} hexagrams, ${lcheck.cnt} lines`);

  if (check.cnt !== 64 || lcheck.cnt !== 384) {
    console.error("[Seed] ERROR: Expected 64 hexagrams and 384 lines!");
    process.exit(1);
  }

  // 打印前 8 卦以验证
  const sample = db.prepare("SELECT id, name FROM hexagrams ORDER BY id LIMIT 8").all();
  console.log("[Seed] Sample:", sample.map(r => `${r.id}.${r.name}`).join(", "));

  console.log("[Seed] Done - database populated successfully.");
  closeDb();
}

seed();
