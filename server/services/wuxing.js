// 一念成卦 — 五行增强引擎
const {
  STEMS, BRANCHES, STEM_WUXING, BRANCH_WUXING,
  WUXING_GENERATES, WUXING_CONTROLS, TRIGRAM_WUXING,
  ELEMENT_WEIGHTS, WUXING_INFLUENCE_TEMPLATES
} = require("../data/constants");
const { getDayGanZhi, getHourGanZhi, getMonthGanZhi, getYearGanZhi, getBranchIndex } = require("./time");

/**
 * 计算五行增强分析
 * @param {object} params
 * @param {Date} params.date - 北京时间
 * @param {number} params.longitude - 经度
 * @param {object} params.trueSolar - 真太阳时结果
 * @param {string|null} params.weatherElement - 天气五行元素
 * @param {object} params.hexagramResult - 取卦结果 (含 main/mutual/changed)
 * @returns {object} wuxing 分析
 */
function calculateWuxingInfluence({ date, longitude, trueSolar, weatherElement, hexagramResult }) {
  // 1. 计算四柱干支
  const yearGZ = getYearGanZhi(date.getFullYear());
  const monthGZ = getMonthGanZhi(date.getFullYear(), date.getMonth() + 1);
  const dayGZ = getDayGanZhi(date);
  const branchIdx = getBranchIndex(trueSolar.branch);
  const hourGZ = getHourGanZhi(dayGZ, branchIdx);

  // 2. 各柱五行
  const yearElement = STEM_WUXING[yearGZ[0]];
  const monthElement = BRANCH_WUXING[monthGZ[1]];
  const dayElement = STEM_WUXING[dayGZ[0]];
  const hourElement = BRANCH_WUXING[hourGZ[1]];

  // 3. 五行力量评分
  const scores = { "金": 0, "木": 0, "水": 0, "火": 0, "土": 0 };
  scores[hourElement] += ELEMENT_WEIGHTS.hour;
  scores[dayElement] += ELEMENT_WEIGHTS.day;
  scores[monthElement] += ELEMENT_WEIGHTS.month;
  if (weatherElement) scores[weatherElement] += ELEMENT_WEIGHTS.weather;

  // 找出主导元素
  let dominant = "火";
  let maxScore = 0;
  for (const [el, sc] of Object.entries(scores)) {
    if (sc > maxScore) { maxScore = sc; dominant = el; }
  }

  // 4. 分析主导元素与卦象元素的生克关系
  const mainHex = hexagramResult.main;
  const upperTrigramName = require("../data/constants").WUXING_TRIGRAMS;
  // 从 hexagram name 中解析上下卦名
  const trigramNames = getTrigramPair(mainHex.name);

  const influences = [];

  for (const trigramName of trigramNames) {
    const triElement = TRIGRAM_WUXING[trigramName];
    if (!triElement) continue;

    const relation = getElementRelation(dominant, triElement);
    influences.push({
      trigram: trigramName,
      trigramElement: triElement,
      dominantElement: dominant,
      relation: relation.label,
      effect: relation.effect,
      description: relation.template
        .replace(/\{dominant\}/g, dominant)
        .replace(/\{element\}/g, triElement)
    });
  }

  // 5. 生成五行总结文本
  const summary = generateWuxingSummary(hourGZ, dominant, influences, weatherElement);

  return {
    timeGanZhi: {
      year: yearGZ,
      month: monthGZ,
      day: dayGZ,
      hour: hourGZ
    },
    elements: {
      year: yearElement,
      month: monthElement,
      day: dayElement,
      hour: hourElement,
      weather: weatherElement || "无"
    },
    elementScores: scores,
    dominantElement: dominant,
    influences,
    summary
  };
}

/**
 * 从卦名获取上下卦名称
 * 卦名如 "天泽履" → ["乾", "兑"]
 */
function getTrigramPair(hexName) {
  // 八卦名称映射表
  const nameMap = {
    "天": "乾", "泽": "兑", "火": "离", "雷": "震",
    "风": "巽", "水": "坎", "山": "艮", "地": "坤"
  };

  const chars = [...hexName];
  const result = [];
  for (const ch of chars) {
    if (nameMap[ch]) result.push(nameMap[ch]);
    if (result.length === 2) break;
  }
  return result.length === 2 ? result : ["乾", "坤"];
}

/**
 * 判断两个五行元素的关系
 */
function getElementRelation(dominant, target) {
  if (dominant === target) return WUXING_INFLUENCE_TEMPLATES.bihe;
  if (WUXING_GENERATES[dominant] === target) return WUXING_INFLUENCE_TEMPLATES.sheng;
  if (WUXING_CONTROLS[dominant] === target) return WUXING_INFLUENCE_TEMPLATES.ke;
  if (WUXING_GENERATES[target] === dominant) return WUXING_INFLUENCE_TEMPLATES.xie;
  if (WUXING_CONTROLS[target] === dominant) return WUXING_INFLUENCE_TEMPLATES.hao;
  return WUXING_INFLUENCE_TEMPLATES.bihe;
}

/**
 * 生成五行总结文本
 */
function generateWuxingSummary(hourGZ, dominant, influences, weatherElement) {
  const parts = [];

  parts.push(`此刻时辰为${hourGZ[1]}时属${BRANCH_WUXING[hourGZ[1]]}`);

  if (weatherElement) {
    parts.push(`天气亦属${weatherElement}，两相叠加使${dominant}元素能量增强`);
  }

  const bihe = influences.filter(i => i.effect === "harmonious");
  const sheng = influences.filter(i => i.effect === "timely");
  const ke = influences.filter(i => i.effect === "challenging");

  if (bihe.length > 0) {
    parts.push(`卦象与时辰同气相应，内外能量协调`);
  }
  if (sheng.length > 0) {
    parts.push(`外部时辰之气在滋养卦象，这是一个借力使力的好时机`);
  }
  if (ke.length > 0) {
    parts.push(`时辰之气对卦象有所制约，提示你需要在行动中多一分谨慎`);
  }
  if (bihe.length === 0 && sheng.length === 0 && ke.length === 0) {
    parts.push(`整体五行气机平稳，可按卦象本意行事`);
  }

  return parts.join("。") + "。";
}

module.exports = { calculateWuxingInfluence };
