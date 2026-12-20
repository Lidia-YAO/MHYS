// 一念成卦 — POST /api/divination
const express = require("express");
const router = express.Router();

const { createDivination } = require("../services/divination");
const { calculateTrueSolarTime } = require("../services/time");
const { calculateWuxingInfluence } = require("../services/wuxing");
const { fetchWeather, mapWeatherToElement } = require("../services/weather");
const { getHexagramTexts, getLineText } = require("../db");

router.post("/divination", async (req, res) => {
  try {
    const { latitude, longitude, systemTime, question, method, digits } = req.body;

    // 参数校验 — GPS 可选
    const hasLocation = latitude != null && longitude != null;

    // 解析时间
    const date = systemTime ? new Date(systemTime) : new Date();

    // 1. 天气 (并行，不阻塞)
    let weather = null;
    let weatherElement = null;
    if (hasLocation) {
      weather = await fetchWeather(latitude, longitude);
      weatherElement = mapWeatherToElement(weather);
    }

    // 2. 真太阳时
    const lon = hasLocation ? longitude : 120;
    const trueSolar = calculateTrueSolarTime(date, lon);

    // 3. 取卦 (纯算法，与前端一致)
    const result = createDivination({
      question: (question || "").slice(0, 100),
      digits: digits || "",
      mode: method || "random"
    });

    // 4. 五行增强
    const wuxing = calculateWuxingInfluence({
      date,
      longitude: lon,
      trueSolar,
      weatherElement,
      hexagramResult: result
    });

    // 5. 从数据库提取经典文本
    const mainTexts = getHexagramTexts(result.main.name);
    const mutualTexts = getHexagramTexts(result.mutual.name);
    const changedTexts = getHexagramTexts(result.changed.name);
    const movingLineText = getLineText(result.main.name, result.movingLine);

    // 6. 组装响应
    res.json({
      ...result,
      hexagramTexts: {
        main: mainTexts.hex || {},
        mutual: mutualTexts.hex || {},
        changed: changedTexts.hex || {}
      },
      lineTexts: movingLineText ? {
        movingLine: {
          text: movingLineText.line_text,
          xiaoxiang: movingLineText.xiaoxiang
        }
      } : null,
      wuxing,
      weather: weather ? {
        description: weather.description,
        tempC: weather.tempC,
        humidity: weather.humidity
      } : null,
      location: hasLocation ? {
        latitude,
        longitude,
        trueSolarTime: { hour: trueSolar.hour, minute: trueSolar.minute }
      } : null,
      offlineGenerated: false
    });
  } catch (err) {
    console.error("[Divination] Error:", err.message);
    res.status(500).json({
      error: "起卦服务异常",
      detail: err.message
    });
  }
});

module.exports = router;
