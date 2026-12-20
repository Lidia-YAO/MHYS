// 一念成卦 — 服务端配置
const path = require("path");

module.exports = {
  PORT: process.env.PORT || 3001,
  DB_PATH: process.env.DB_PATH || path.join(__dirname, "db", "mhys.db"),
  STATIC_ROOT: path.resolve(__dirname, ".."),
  CORS_ORIGIN: process.env.CORS_ORIGIN || "*",
  WTTR_BASE: "https://wttr.in",
  WEATHER_TIMEOUT_MS: 3000,
  CHINA_TIMEZONE_OFFSET: 8, // UTC+8
  BEIJING_MERIDIAN: 120    // 北京时间基准经度 (东经120°)
};
