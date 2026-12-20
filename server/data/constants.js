// 一念成卦 — 五行/天干地支/八卦五行 常量表

// 十天干
const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];

// 十二地支
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

// 六十甲子 (天干地支组合)
const SEXAGENARY_CYCLE = [];
for (let i = 0; i < 60; i++) {
  SEXAGENARY_CYCLE.push(STEMS[i % 10] + BRANCHES[i % 12]);
}

// 天干 → 五行
const STEM_WUXING = {
  "甲": "木", "乙": "木",
  "丙": "火", "丁": "火",
  "戊": "土", "己": "土",
  "庚": "金", "辛": "金",
  "壬": "水", "癸": "水"
};

// 地支 → 五行 (本气)
const BRANCH_WUXING = {
  "子": "水", "丑": "土",
  "寅": "木", "卯": "木",
  "辰": "土", "巳": "火",
  "午": "火", "未": "土",
  "申": "金", "酉": "金",
  "戌": "土", "亥": "水"
};

// 八卦 → 五行
const TRIGRAM_WUXING = {
  "乾": "金", "兑": "金",
  "离": "火",
  "震": "木", "巽": "木",
  "坎": "水",
  "艮": "土", "坤": "土"
};

// 五行相生: 木→火→土→金→水→木
const WUXING_GENERATES = {
  "木": "火", "火": "土", "土": "金", "金": "水", "水": "木"
};

// 五行相克: 木→土→水→火→金→木
const WUXING_CONTROLS = {
  "木": "土", "土": "水", "水": "火", "火": "金", "金": "木"
};

// 五行对应的八卦
const WUXING_TRIGRAMS = {
  "金": ["乾", "兑"],
  "木": ["震", "巽"],
  "水": ["坎"],
  "火": ["离"],
  "土": ["坤", "艮"]
};

// 12 时辰 (以真太阳时为准)
const TIME_BRANCHES = [
  { name: "子", branch: "子", start: 23, end: 1, label: "子时 23:00-01:00" },
  { name: "丑", branch: "丑", start: 1,  end: 3, label: "丑时 01:00-03:00" },
  { name: "寅", branch: "寅", start: 3,  end: 5, label: "寅时 03:00-05:00" },
  { name: "卯", branch: "卯", start: 5,  end: 7, label: "卯时 05:00-07:00" },
  { name: "辰", branch: "辰", start: 7,  end: 9, label: "辰时 07:00-09:00" },
  { name: "巳", branch: "巳", start: 9,  end: 11, label: "巳时 09:00-11:00" },
  { name: "午", branch: "午", start: 11, end: 13, label: "午时 11:00-13:00" },
  { name: "未", branch: "未", start: 13, end: 15, label: "未时 13:00-15:00" },
  { name: "申", branch: "申", start: 15, end: 17, label: "申时 15:00-17:00" },
  { name: "酉", branch: "酉", start: 17, end: 19, label: "酉时 17:00-19:00" },
  { name: "戌", branch: "戌", start: 19, end: 21, label: "戌时 19:00-21:00" },
  { name: "亥", branch: "亥", start: 21, end: 23, label: "亥时 21:00-23:00" }
];

// 日干支计算基准: 1900-01-01 = 甲戌日 (60花甲第11位, 0-indexed = 10)
const GANZHI_REFERENCE = {
  year: 1900,
  month: 1,
  day: 1,
  dayCycleIndex: 10
};

// 五鼠遁: 日干 → 子时时干
// 甲己日 → 甲子起, 乙庚日 → 丙子起, 丙辛日 → 戊子起, 丁壬日 → 庚子起, 戊癸日 → 壬子起
const HOUR_STEM_BASE = {
  "甲": 0, "乙": 2, "丙": 4, "丁": 6, "戊": 8,
  "己": 0, "庚": 2, "辛": 4, "壬": 6, "癸": 8
};

// 五行力量权重
const ELEMENT_WEIGHTS = {
  hour: 3,
  day: 2,
  month: 1,
  weather: 1
};

// 五行生克关系描述模板
const WUXING_INFLUENCE_TEMPLATES = {
  sheng: {
    effect: "timely",
    label: "相生",
    template: "当前{dominant}生卦象{element}，时机有利，外部能量在滋养你所处的局面。"
  },
  ke: {
    effect: "challenging",
    label: "相克",
    template: "当前{dominant}克卦象{element}，需谨慎行事，外部环境对你所在的局面有所制约。"
  },
  xie: {
    effect: "draining",
    label: "泄气",
    template: "卦象{element}生当前{dominant}，你可能需要付出较多才能推动事情，注意保存精力。"
  },
  hao: {
    effect: "resistant",
    label: "耗力",
    template: "卦象{element}克当前{dominant}，你有克服困难的力量，但过程会比较消耗心神。"
  },
  bihe: {
    effect: "harmonious",
    label: "比和",
    template: "卦象{element}与当前{dominant}同气相应，内外和谐，事情推进会比较顺畅。"
  }
};

// 天气描述 → 五行映射关键词
const WEATHER_WUXING_KEYWORDS = {
  "火": ["晴", "sunny", "clear", "热", "hot", "干燥", "dry"],
  "水": ["雨", "rain", "drizzle", "shower", "雪", "snow", "湿", "wet"],
  "金": ["云", "cloudy", "overcast", "阴", "凉", "cool"],
  "木": ["风", "windy", "雷", "thunder", "storm"],
  "土": ["雾", "mist", "fog", "霾", "haze", "沉闷", "闷"]
};

module.exports = {
  STEMS,
  BRANCHES,
  SEXAGENARY_CYCLE,
  STEM_WUXING,
  BRANCH_WUXING,
  TRIGRAM_WUXING,
  WUXING_GENERATES,
  WUXING_CONTROLS,
  WUXING_TRIGRAMS,
  TIME_BRANCHES,
  GANZHI_REFERENCE,
  HOUR_STEM_BASE,
  ELEMENT_WEIGHTS,
  WUXING_INFLUENCE_TEMPLATES,
  WEATHER_WUXING_KEYWORDS
};
