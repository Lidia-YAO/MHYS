// 一念成卦 — Express 服务端入口
const express = require("express");
const cors = require("cors");
const path = require("path");
const config = require("./config");
const divinationRoute = require("./routes/divination");

const app = express();

app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json());

// API 路由
app.use("/api", divinationRoute);

// 静态文件服务 (前端)
app.use(express.static(config.STATIC_ROOT, {
  index: "index.html",
  setHeaders: (res, filePath) => {
    if (filePath.endsWith(".js")) res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    if (filePath.endsWith(".css")) res.setHeader("Content-Type", "text/css; charset=utf-8");
  }
}));

// SPA fallback: 所有非 API 请求返回 index.html
app.get("*", (req, res) => {
  if (req.path.startsWith("/api")) return res.status(404).json({ error: "Not found" });
  res.sendFile(path.join(config.STATIC_ROOT, "index.html"));
});

// 全局错误处理
app.use((err, _req, res, _next) => {
  console.error("[Error]", err.message);
  res.status(500).json({ error: "服务器内部错误", detail: err.message });
});

app.listen(config.PORT, () => {
  console.log(`[MHYS] 服务已启动: http://localhost:${config.PORT}`);
  console.log(`[MHYS] 静态文件: ${config.STATIC_ROOT}`);
});
