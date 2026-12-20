// 一念成卦 — 天气服务 (wttr.in)
const config = require("../config");
const { WEATHER_WUXING_KEYWORDS } = require("../data/constants");

/**
 * 从 wttr.in 获取天气信息
 * wttr.in 完全免费，无需 API Key
 */
async function fetchWeather(latitude, longitude) {
  try {
    const url = `${config.WTTR_BASE}/${latitude},${longitude}?format=j1&lang=zh`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.WEATHER_TIMEOUT_MS);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) return null;

    const data = await response.json();
    const current = data.current_condition[0];

    return {
      description: current.weatherDesc[0].value,
      tempC: parseInt(current.temp_C, 10),
      humidity: parseInt(current.humidity, 10),
      cloudCover: parseInt(current.cloudcover, 10),
      windSpeed: parseInt(current.windspeedKmph, 10),
      isDay: current.weatherCode < 113
    };
  } catch {
    return null;
  }
}

/**
 * 将天气描述映射到五行元素
 */
function mapWeatherToElement(weather) {
  if (!weather) return null;

  const desc = weather.description.toLowerCase();

  // 主映射: 按天气关键词
  for (const [element, keywords] of Object.entries(WEATHER_WUXING_KEYWORDS)) {
    for (const kw of keywords) {
      if (desc.includes(kw)) return element;
    }
  }

  // 辅助映射: 湿度
  if (weather.humidity > 80) return "水";
  if (weather.humidity < 30) return "火";

  // 辅助映射: 温度
  if (weather.tempC > 30) return "火";
  if (weather.tempC < 5) return "水";

  return null; // 中性
}

module.exports = { fetchWeather, mapWeatherToElement };
