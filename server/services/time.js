// 一念成卦 — 真太阳时计算
const { BRANCHES, TIME_BRANCHES } = require("../data/constants");

/**
 * 计算真太阳时
 * 公式: 真太阳时 = 北京时间 + (经度 - 120°) × 4分钟 + 均时差
 * 北京时间基于东经 120° (UTC+8)
 *
 * @param {Date} date - 北京时间
 * @param {number} longitude - 经度
 * @returns {{ hour: number, minute: number, totalMinutes: number, branch: string, branchName: string }}
 */
function calculateTrueSolarTime(date, longitude) {
  const localMinutes = date.getHours() * 60 + date.getMinutes();

  // 经度修正: 每偏离基准经度 1 度修正 4 分钟
  const longitudeOffset = (longitude - 120) * 4;

  // 均时差 (Equation of Time) — Spencer (1971) 近似公式
  const dayOfYear = getDayOfYear(date);
  const B = (360 / 365) * (dayOfYear - 81);
  const B_rad = (B * Math.PI) / 180;
  const eot = 9.87 * Math.sin(2 * B_rad) - 7.53 * Math.cos(B_rad) - 1.5 * Math.sin(B_rad);

  let trueSolarMinutes = localMinutes + longitudeOffset + eot;

  // 归一化到 [0, 1440)
  while (trueSolarMinutes < 0) trueSolarMinutes += 1440;
  trueSolarMinutes = trueSolarMinutes % 1440;

  const hour = Math.floor(trueSolarMinutes / 60);
  const minute = Math.floor(trueSolarMinutes % 60);

  // 确定时辰
  const branch = getTimeBranch(hour);

  return {
    hour,
    minute,
    totalMinutes: Math.round(trueSolarMinutes),
    branch: branch.branch,
    branchName: branch.name,
    longitudeOffset: Math.round(longitudeOffset),
    eot: Math.round(eot * 10) / 10
  };
}

/**
 * 根据真太阳时的小时数确定时辰
 */
function getTimeBranch(trueSolarHour) {
  for (const tb of TIME_BRANCHES) {
    if (tb.start <= tb.end) {
      if (trueSolarHour >= tb.start && trueSolarHour < tb.end) return tb;
    } else {
      // 跨午夜: 子时 23-1
      if (trueSolarHour >= tb.start || trueSolarHour < tb.end) return tb;
    }
  }
  return TIME_BRANCHES[0]; // fallback: 子时
}

/**
 * 获取一年中的第几天
 */
function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

/**
 * 计算日干支
 * 基准: 1900-01-01 = 甲戌 (Sexagenary cycle index 10)
 */
function getDayGanZhi(date) {
  const { SEXAGENARY_CYCLE } = require("../data/constants");
  const ref = new Date(1900, 0, 1);
  const daysDiff = Math.floor((date - ref) / (1000 * 60 * 60 * 24));
  let idx = (10 + daysDiff) % 60;
  if (idx < 0) idx += 60;
  return SEXAGENARY_CYCLE[idx];
}

/**
 * 计算时干支
 * 五鼠遁: 根据日干确定子时天干，子时索引 0
 */
function getHourGanZhi(dayGanZhi, branchIndex) {
  const { STEMS, BRANCHES, HOUR_STEM_BASE } = require("../data/constants");
  const dayStem = dayGanZhi[0]; // 日干
  const stemBase = HOUR_STEM_BASE[dayStem] || 0;
  const stemIdx = (stemBase + branchIndex) % 10;
  return STEMS[stemIdx] + BRANCHES[branchIndex];
}

/**
 * 获取时辰地支的索引 (0-11)
 */
function getBranchIndex(branchName) {
  for (let i = 0; i < TIME_BRANCHES.length; i++) {
    if (TIME_BRANCHES[i].branch === branchName) return i;
  }
  return 0;
}

/**
 * 计算月干支 (简化: 寅月为正月)
 * 年上起月法: 甲己之年丙作首...
 */
function getMonthGanZhi(year, month) {
  const { STEMS, BRANCHES } = require("../data/constants");
  // 月地支: 正月寅(2), 二月卯(3), ...
  const monthBranchIdx = (month + 1) % 12; // 1月→寅(2), 2月→卯(3), ...
  const monthBranch = BRANCHES[monthBranchIdx];

  // 年干 → 正月天干
  const yearStemIdx = (year - 4) % 10; // 甲子年=4
  const yearStem = STEMS[yearStemIdx < 0 ? yearStemIdx + 10 : yearStemIdx];
  // 甲己→丙寅(2), 乙庚→戊寅(4), 丙辛→庚寅(6), 丁壬→壬寅(8), 戊癸→甲寅(0)
  const baseStemIdx = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8][yearStemIdx];
  const monthStemIdx = (baseStemIdx + month - 1) % 10;
  return STEMS[monthStemIdx] + monthBranch;
}

/**
 * 计算年干支
 */
function getYearGanZhi(year) {
  const { SEXAGENARY_CYCLE } = require("../data/constants");
  // 甲子年 = 1984, cycle index 0
  const idx = (year - 1984) % 60;
  return SEXAGENARY_CYCLE[idx < 0 ? idx + 60 : idx];
}

module.exports = {
  calculateTrueSolarTime,
  getDayGanZhi,
  getHourGanZhi,
  getMonthGanZhi,
  getYearGanZhi,
  getBranchIndex,
  getTimeBranch,
  getDayOfYear
};
