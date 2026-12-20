<div align="center">
  <img src="scr/logo-compressed.png" width="88" alt="一念成卦">
  <h1>一念成卦 · MHYS</h1>
  <p><strong>以数观心，借象明事</strong></p>
  <p>梅花易数起卦 · 六十四卦 · PWA</p>
  <img src="scr/2.png" width="300" alt="一念成卦首页预览">
</div>

## 项目简介

**一念成卦（MHYS）** 是一个以梅花易数为核心的移动端 Web App / PWA。用户可以围绕一个问题，通过抛币、摇骰、输入数字或“今日一卦”起卦，查看**本卦、互卦、变卦**及动爻，并结合六十四卦的卦辞、彖辞、大象、爻辞、小象和卦象解读进行自我反思。

项目前端使用原生 HTML / CSS / JavaScript，无框架、无构建步骤；`server/` 目录另附一个 Express + SQLite 后端，提供真太阳时、天气、五行增强等扩展能力。

> 本项目内容基于传统易学文本，仅用于文化学习与自我反思，不构成医疗、法律、投资等专业建议。

## 功能一览

- **多种起卦方式**：抛币起卦、摇骰起卦、数字起卦，以及首页“今日一卦”
- **完整的卦象结构**：本卦 / 互卦 / 变卦、动爻、六爻阴阳展示
- **六十四卦数据**：卦名、卦辞、彖辞、大象，以及关键词、主题、行动建议
- **三百八十四爻**：爻辞、小象、爻位阶段解读
- **每日一卦**：按日期生成确定性卦象并缓存当日结果
- **历史与星标**：本地保存历史记录，支持星标、筛选、删除与清空
- **农历与干支**：记录页展示农历月令与干支信息
- **分享卡片**：Canvas 生成卦象结果卡片，支持下载图片与系统分享
- **PWA 支持**：`manifest.json` + Service Worker，可添加到主屏幕并离线打开
- **可选后端**：真太阳时计算、`wttr.in` 天气、五行时空分析、SQLite 经典文本数据
- **隐私优先**：历史记录与结果缓存只保存在浏览器 `localStorage`；不设账号系统

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 前端 | HTML5、CSS3、原生 JavaScript、Canvas、Web Share API |
| PWA | Web App Manifest、Service Worker、Cache Storage |
| 后端 | Node.js、Express、`node:sqlite` |
| 外部数据 | [wttr.in](https://wttr.in)（免费天气接口，无需 API Key） |
| 素材脚本 | Node.js、[sharp](https://sharp.pixelplumbing.com) |

## 快速开始

### 环境要求

- **Node.js 22.5 及以上**（推荐 Node.js 24；后端使用内置的 `node:sqlite`）

### 方式一：启动完整前后端（推荐）

```bash
cd server
npm install
npm run seed     # 首次运行：从 js/data.js + js/profile-data.js 生成 SQLite 数据
npm start
```

启动后打开 <http://localhost:3001>。Express 会同时托管前端静态文件，并提供 `/api/divination` 接口。

> 数据库文件 `server/db/mhys.db` 不纳入版本控制，执行 `npm run seed` 即可重新生成。

### 方式二：只运行前端静态站点

前端没有构建步骤，将仓库根目录交给任意静态文件服务器即可，例如：

```bash
npx http-server . -p 8080
```

打开 <http://localhost:8080>。Service Worker 需要 `localhost` 或 HTTPS 环境才能启用。

### 可选：素材与数据生成脚本

```bash
npm install
node scripts/build-profile-data.js   # 重新生成 js/profile-data.js
node scripts/generate-home-assets.js # 生成首页视觉素材（需要 OPENAI_API_KEY）
```

## API

### `POST /api/divination`

请求示例：

```json
{
  "question": "这件事要如何推进？",
  "method": "manual",
  "digits": "827",
  "systemTime": "2026-05-19T14:00:00+08:00",
  "latitude": 39.9042,
  "longitude": 116.4074
}
```

- `method`：`random`（随机）、`manual`（数字起卦）或 `daily`（今日一卦）
- `digits`：数字起卦时使用
- `systemTime`：可选，不传则使用服务器当前时间
- `latitude` / `longitude`：可选；传入后会查询天气并计算当地真太阳时

响应包含本卦 / 互卦 / 变卦、动爻、卦象解读、经典文本、五行分析和天气信息。

## 项目结构

```text
MHYS/
├── index.html               # 单页应用入口
├── manifest.json            # PWA 清单
├── sw.js                    # Service Worker（网络优先 + 离线回退）
├── css/
│   └── app.css
├── js/
│   ├── app.js               # 视图、起卦、历史、分享等主逻辑
│   ├── data.js              # 八卦、卦名、经典文本
│   ├── profile-data.js      # 六十四卦结构化解读
│   └── countdown.js         # 静心倒计时模块
├── icons/                   # PWA 图标
├── scr/                     # 视觉素材与截图
├── scripts/                 # 数据/素材生成脚本
├── server/
│   ├── index.js             # Express 入口
│   ├── routes/              # API 路由
│   ├── services/            # 真太阳时、天气、五行、取卦
│   └── db/                  # SQLite 连接、表结构、种子脚本
├── 计划书.md
└── 工作日志.md
```

## 说明

- `node_modules/`、`server/node_modules/`、`server/db/*.db*`、`output/`、`scr/visual/`、`cloudflared.exe` 等依赖、运行期数据与本地工具不纳入版本控制。
- 完整的开发计划与迭代过程见 [计划书.md](计划书.md) 和 [工作日志.md](工作日志.md)。
