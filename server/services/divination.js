// 一念成卦 — 核心取卦算法 (从 app.js 移植)
// 保持与前端的 createDivination() 逻辑完全一致

// 八卦数据 (本地副本, 避免依赖前端 data.js 格式)
const TRIGRAMS = {
  1: { id: 1, name: "乾", symbol: "☰", nature: "天", element: "金", lines: [1, 1, 1], keywords: ["主动", "创造", "力量", "开端"], tone: "外放、坚定、需要承担" },
  2: { id: 2, name: "兑", symbol: "☱", nature: "泽", element: "金", lines: [1, 1, 0], keywords: ["交流", "愉悦", "回应", "边界"], tone: "重视表达、关系与反馈" },
  3: { id: 3, name: "离", symbol: "☲", nature: "火", element: "火", lines: [1, 0, 1], keywords: ["清晰", "附着", "看见", "判断"], tone: "需要照亮事实，也要避免执着" },
  4: { id: 4, name: "震", symbol: "☳", nature: "雷", element: "木", lines: [1, 0, 0], keywords: ["启动", "震动", "提醒", "行动"], tone: "变化已被触发，先动起来再校准" },
  5: { id: 5, name: "巽", symbol: "☴", nature: "风", element: "木", lines: [0, 1, 1], keywords: ["渗透", "顺势", "沟通", "调整"], tone: "适合柔性推进，用细节改变局面" },
  6: { id: 6, name: "坎", symbol: "☵", nature: "水", element: "水", lines: [0, 1, 0], keywords: ["风险", "深处", "试炼", "谨慎"], tone: "有不确定性，宜稳住节奏和底线" },
  7: { id: 7, name: "艮", symbol: "☶", nature: "山", element: "土", lines: [0, 0, 1], keywords: ["停止", "边界", "沉稳", "取舍"], tone: "适合停下来辨认界限" },
  8: { id: 8, name: "坤", symbol: "☷", nature: "地", element: "土", lines: [0, 0, 0], keywords: ["承载", "接纳", "顺应", "积累"], tone: "需要耐心承接，不急于争先" }
};

const HEXAGRAM_NAMES = {
  1: { 1: "乾为天", 2: "天泽履", 3: "天火同人", 4: "天雷无妄", 5: "天风姤", 6: "天水讼", 7: "天山遁", 8: "天地否" },
  2: { 1: "泽天夬", 2: "兑为泽", 3: "泽火革", 4: "泽雷随", 5: "泽风大过", 6: "泽水困", 7: "泽山咸", 8: "泽地萃" },
  3: { 1: "火天大有", 2: "火泽睽", 3: "离为火", 4: "火雷噬嗑", 5: "火风鼎", 6: "火水未济", 7: "火山旅", 8: "火地晋" },
  4: { 1: "雷天大壮", 2: "雷泽归妹", 3: "雷火丰", 4: "震为雷", 5: "雷风恒", 6: "雷水解", 7: "雷山小过", 8: "雷地豫" },
  5: { 1: "风天小畜", 2: "风泽中孚", 3: "风火家人", 4: "风雷益", 5: "巽为风", 6: "风水涣", 7: "风山渐", 8: "风地观" },
  6: { 1: "水天需", 2: "水泽节", 3: "水火既济", 4: "水雷屯", 5: "水风井", 6: "坎为水", 7: "水山蹇", 8: "水地比" },
  7: { 1: "山天大畜", 2: "山泽损", 3: "山火贲", 4: "山雷颐", 5: "山风蛊", 6: "山水蒙", 7: "艮为山", 8: "山地剥" },
  8: { 1: "地天泰", 2: "地泽临", 3: "地火明夷", 4: "地雷复", 5: "地风升", 6: "地水师", 7: "地山谦", 8: "坤为地" }
};

const LINE_STAGES = {
  1: { name: "初爻", stage: "变化刚露出端倪，更多像一个起点", advice: "适合小步试探，不宜把话说满或一次性投入过多。" },
  2: { name: "二爻", stage: "内在位置开始稳定，适合观察真实回应", advice: "把注意力放在可验证的反馈上，少一点猜测，多一点确认。" },
  3: { name: "三爻", stage: "处在上下交界，容易出现急躁、误判或越界", advice: "先停一下，辨清自己的位置和对方的边界。" },
  4: { name: "四爻", stage: "外部条件开始影响局面，事情进入可调整阶段", advice: "适合改策略、换路径，也适合主动寻求更清晰的信息。" },
  5: { name: "五爻", stage: "关键位置浮现，核心选择会影响整体方向", advice: "抓主线，不被枝节牵走。重要决定要留出复核时间。" },
  6: { name: "上爻", stage: "一轮变化接近收束，继续加码的收益会下降", advice: "适合复盘、止损、收束，给下一轮变化留空间。" }
};

function createDivination({ question, digits, mode }) {
  const sources = mode === "daily"
    ? createDailySources()
    : (mode === "random" || !digits)
      ? createRandomSources()
      : splitManualNumber(digits);

  const upperId = getOneBasedModulo(sources.upper, 8);
  const lowerId = getOneBasedModulo(sources.lower, 8);
  const movingLine = getOneBasedModulo(sources.moving, 6);

  const mainLines = [...TRIGRAMS[lowerId].lines, ...TRIGRAMS[upperId].lines];
  const changedLines = mainLines.map((line, i) => i === movingLine - 1 ? 1 - line : line);

  const changedLowerId = trigramIdFromLines(changedLines.slice(0, 3));
  const changedUpperId = trigramIdFromLines(changedLines.slice(3, 6));

  const mutualLowerLines = mainLines.slice(1, 4);
  const mutualUpperLines = mainLines.slice(2, 5);
  const mutualLowerId = trigramIdFromLines(mutualLowerLines);
  const mutualUpperId = trigramIdFromLines(mutualUpperLines);
  const mutualLines = [...mutualLowerLines, ...mutualUpperLines];

  const mainName = HEXAGRAM_NAMES[upperId] ? HEXAGRAM_NAMES[upperId][lowerId] : "未知";
  const mutualName = HEXAGRAM_NAMES[mutualUpperId] ? HEXAGRAM_NAMES[mutualUpperId][mutualLowerId] : "未知";
  const changedName = HEXAGRAM_NAMES[changedUpperId] ? HEXAGRAM_NAMES[changedUpperId][changedLowerId] : "未知";

  const profile = buildProfile({ question, mainName, mutualName, changedName, upperId, lowerId, movingLine });

  return {
    id: `mhys-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    mode: (!digits && mode === "manual") ? "random" : mode,
    question, sources, upperId, lowerId, movingLine,
    main: { name: mainName, upperId, lowerId, lines: mainLines },
    mutual: { name: mutualName, upperId: mutualUpperId, lowerId: mutualLowerId, lines: mutualLines },
    changed: { name: changedName, upperId: changedUpperId, lowerId: changedLowerId, lines: changedLines },
    profile
  };
}

function createRandomSources() {
  return {
    upper: String(Math.floor(Math.random() * 999) + 1),
    lower: String(Math.floor(Math.random() * 999) + 1),
    moving: String(Math.floor(Math.random() * 999) + 1),
    rule: "随机三数法"
  };
}

function createDailySources() {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dateStr = y + m + d;
  return {
    upper: dateStr.slice(0, 4),
    lower: dateStr.slice(4, 8),
    moving: dateStr,
    rule: "今日一卦（每日更新）"
  };
}

function splitManualNumber(digits) {
  if (digits.length === 1) return { upper: digits, lower: digits, moving: digits, rule: "单数字同源法" };
  if (digits.length === 2) return { upper: digits[0], lower: digits[1], moving: digits, rule: "双数字补动爻法" };
  if (digits.length === 3) return { upper: digits[0], lower: digits[1], moving: digits[2], rule: "三位数拆分法" };
  const mid = Math.floor(digits.length / 2);
  return { upper: digits.slice(0, mid), lower: digits.slice(mid), moving: digits, rule: "总数分割法" };
}

function getOneBasedModulo(value, modulo) {
  const safe = String(value || "0").replace(/\D/g, "") || "0";
  const remainder = Number(BigInt(safe) % BigInt(modulo));
  return remainder === 0 ? modulo : remainder;
}

function trigramIdFromLines(lines) {
  const match = Object.values(TRIGRAMS).find((t) => t.lines.every((l, i) => l === lines[i]));
  return match ? match.id : 8;
}

function buildProfile({ question, mainName, mutualName, changedName, upperId, lowerId, movingLine }) {
  const upper = TRIGRAMS[upperId];
  const lower = TRIGRAMS[lowerId];
  const line = LINE_STAGES[movingLine];
  const category = detectCategory(question);

  const theme = `${mainName}呈现的是"${upper.nature}"在上、"${lower.nature}"在下的结构。外部更像是${upper.tone}，内在基础则偏向${lower.tone}。`;

  const analysis = [
    question ? `围绕"${question}"，此卦更像是在提示你先观察当前状态，而不是急着替未来下结论。` : "未填写具体问题时，可把此卦理解为对当下整体状态的一次观察。",
    theme,
    `互卦为${mutualName}，用于观察事情内部的运行方式；变卦为${changedName}，提示局面经过调整后可能呈现的新方向。`,
    `动爻在${line.name}，${line.stage}。`
  ].join("");

  const advice = [
    category !== "general" ? getCategoryAdvice(category) : "请把建议落到一个今天就能完成的小动作上，让象征回到现实。",
    line.advice
  ].join("");

  const keywords = [
    mainName.slice(-1),
    ...upper.keywords.slice(0, 2),
    ...lower.keywords.slice(0, 2),
    line.name
  ].slice(0, 5);

  return { keywords, analysis, advice, category };
}

function detectCategory(question) {
  if (!question) return "general";
  if (/关系|喜欢|联系|他|她|复合|分手|伴侣|爱情|暧昧|朋友/.test(question)) return "relationship";
  if (/工作|职业|岗位|实习|项目|面试|创业|公司|offer|升职|转行/.test(question)) return "career";
  if (/焦虑|情绪|难过|压力|失眠|害怕|内耗|低落/.test(question)) return "emotion";
  if (/是否|要不要|应该|选择|决定|留下|离开|继续|放弃/.test(question)) return "decision";
  return "general";
}

function getCategoryAdvice(category) {
  const adviceMap = {
    relationship: "若问题与关系有关，重点不是更用力地靠近，而是观察回应是否稳定、边界是否被尊重。",
    career: "若问题与职业或项目有关，先把行动拆成可验证的小步骤，用反馈决定是否继续加码。",
    emotion: "若问题与情绪有关，请先让身体和节奏安定下来，再处理判断。情绪是真实信号，但不一定是完整事实。",
    decision: "若问题与选择有关，先写下你真正能控制的三件事，再判断哪个选项能减少长期消耗。",
    general: "把卦象当作一面镜子，先确认事实、资源和边界，再做一个足够小但可执行的动作。"
  };
  return adviceMap[category] || adviceMap.general;
}

module.exports = { createDivination };
