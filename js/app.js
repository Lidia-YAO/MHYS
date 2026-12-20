// 一念成卦 — 应用逻辑
// ── 状态 ──
const STORAGE_KEY = "mhys_records_v3";
const DAILY_CACHE_PREFIX = "mhys_daily_";
const MAX_HISTORY = 30;
let currentRecord = null;
let currentRitualTimer = null;
let toastTimer = null;
let _historyFilter = "all";
let viewHistory = [];

const DAILY_MIND_PHRASES = [
  "卦象不是答案，而是一面镜子，照见你此刻的心。",
  "不用急着找到正确答案，先看清自己真正想问的是什么。",
  "静水深流，心宁则万象澄明。",
  "万物皆有裂痕，那是光照进来的地方。",
  "你不需要所有答案，只需要此刻的诚实。",
  "风起于青萍之末，变化始于觉察。",
  "放下对结果的执着，感受此刻的呼吸。",
  "心若不动，万事从容。",
  "时间不语，却回答了所有问题。",
  "向内看，那里有你要的答案。",
  "此刻的困惑，是未来的清明在发芽。",
  "让心沉下来，答案会自己浮出水面。",
  "一念静心，万缘俱息。",
  "不是所有的路都需要走完，有时停下来就是答案。",
  "山不转水转，水不转心转。",
  "每一次起卦，都是一次与自己的对话。",
  "世间万物，皆有其时。",
  "真正的方向，不在卦象里，在你心里。",
  "慢下来，听听自己。",
  "今天不需要完美，只需要真实。"
];

const $ = (id) => document.getElementById(id);

function haptic(style = "light") {
  try {
    if (navigator.vibrate) {
      if (style === "medium") navigator.vibrate(15);
      else if (style === "heavy") navigator.vibrate([10, 30, 10]);
      else navigator.vibrate(8);
    }
  } catch { /* not supported */ }
}

// ── 初始化 ──
function init() {
  setTopDate();
  refreshMindCard();
  bindEvents();
  bindShareSheetEvents();
}

function setTopDate() {
  const now = new Date();
  const weekNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const chineseNums = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十",
    "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
    "二十一", "二十二", "二十三", "二十四", "二十五", "二十六", "二十七", "二十八", "二十九", "三十", "三十一"];
  $("topDate").textContent = chineseNums[month] + "月" + chineseNums[day] + "日 · " + weekNames[now.getDay()];
}

function refreshMindCard() {
  const now = new Date();
  const dateNum = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const idx = dateNum % DAILY_MIND_PHRASES.length;
  const el = $("mindCardText");
  if (el) el.textContent = DAILY_MIND_PHRASES[idx];
}

// ── 事件绑定 ──
function bindEvents() {
  // 首页呼吸圆交互（单击今日一卦 / 长按选择方式）
  bindHeroCircleInteraction();
  bindMethodSheetEvents();

  // 顶栏"我的"按钮
  $("topbarProfileBtn").addEventListener("click", function() {
    haptic();
    showView("profile");
  });

  // 深度卦理折叠面板
  $("deepReadingToggle").addEventListener("click", function() {
    var toggle = $("deepReadingToggle");
    var panel = $("deepReadingPanel");
    var isOpen = toggle.classList.contains("open");
    if (isOpen) {
      toggle.classList.remove("open");
      toggle.querySelector("span:first-child").textContent = "展开深度卦理";
      panel.classList.add("collapsed");
    } else {
      toggle.classList.add("open");
      toggle.querySelector("span:first-child").textContent = "收起深度卦理";
      panel.classList.remove("collapsed");
    }
  });

  // 抛币交互
  $("coinFlipArea").addEventListener("click", () => { haptic("light"); doCoinFlip(); });
  $("coinViewBtn").addEventListener("click", () => { finishCoinDivination(); });
  $("coinBackBtn").addEventListener("click", () => { resetCoinState(); showView("home"); });

  // 摇骰交互
  $("diceRollBtn").addEventListener("click", () => { rollDice(); });
  $("diceViewBtn").addEventListener("click", () => { finishDiceDivination(); });
  $("diceBackBtn").addEventListener("click", () => { showView("home"); diceResult = null; diceRolling = false; });

  // 数字输入页
  $("backFromNumberBtn").addEventListener("click", () => showView("home"));
  $("confirmNumberBtn").addEventListener("click", () => { haptic("medium"); submitManualDivination(); });

  $("numberInput").addEventListener("input", (event) => {
    const cleaned = event.target.value.replace(/\D/g, "");
    if (event.target.value !== cleaned) {
      event.target.value = cleaned;
      setNumberMessage("请输入数字，系统已自动过滤非数字字符。");
    } else {
      setNumberMessage("");
    }
  });

  // 结果页
  $("againBtn").addEventListener("click", () => { haptic(); showView("home"); });
  $("saveRecordBtn").addEventListener("click", () => { haptic("heavy"); toggleStar(); });
  $("saveCardBtn").addEventListener("click", () => { haptic(); showShareSheet(); });
  $("shareBtn").addEventListener("click", () => { haptic(); showShareSheet(); });
  $("copyAIKeyBtn").addEventListener("click", () => { haptic("medium"); copyAIKey(); });

  // 卦象详情页返回
  $("backFromDetailBtn").addEventListener("click", () => showView("result"));

  // 爻辞详情页返回
  $("backFromLineBtn").addEventListener("click", () => showView("detail"));

  // 历史页
  $("clearHistoryBtn").addEventListener("click", clearHistory);

  // 历史页
  $("openHistoryBtn").addEventListener("click", () => { haptic(); showView("history"); });
  $("backFromHistoryBtn").addEventListener("click", () => showView("profile"));

  // 我的页面
  $("backFromProfileBtn").addEventListener("click", () => showView("home"));
  $("toggleHaptic").addEventListener("click", function() { this.classList.toggle("on"); this.textContent = this.classList.contains("on") ? "开" : "关"; });
  $("toggleAnimation").addEventListener("click", function() { this.classList.toggle("on"); this.textContent = this.classList.contains("on") ? "开" : "关"; });
  $("exportDataBtn").addEventListener("click", exportHistoryData);
  $("showGuideBtn").addEventListener("click", () => { haptic(); showGuideModal(); });

  // 左滑返回手势
  bindSwipeBack();
}

// ── 左滑返回 ──
let swipeState = null;

function bindSwipeBack() {
  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    const x = e.touches[0].clientX;
    if (x > 36) return;
    const activeView = document.querySelector(".view.active");
    if (!activeView) return;
    const viewName = activeView.id.replace("view-", "");
    if (viewName === "home") return;
    swipeState = {
      startX: x,
      startY: e.touches[0].clientY,
      viewName,
      viewEl: activeView,
      moved: false,
      tracked: false,
      lastDx: 0
    };
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!swipeState) return;
    const dx = e.touches[0].clientX - swipeState.startX;
    const dy = Math.abs(e.touches[0].clientY - swipeState.startY);
    if (dx > 8 && dx > dy) {
      swipeState.moved = true;
      if (!swipeState.tracked) {
        swipeState.tracked = true;
        swipeState.viewEl.style.transition = "none";
      }
      // 阻尼滑动：视图跟随手指，超过 120px 后阻力加大
      swipeState.lastDx = dx;
      const offset = dx > 120 ? 120 + (dx - 120) * 0.3 : dx;
      swipeState.viewEl.style.transform = `translateX(${offset}px)`;
      swipeState.viewEl.style.opacity = Math.max(0.4, 1 - dx / 300);
    }
  }, { passive: true });

  document.addEventListener("touchend", () => {
    if (!swipeState) return;
    const el = swipeState.viewEl;
    if (swipeState.moved) {
      // 滑动超过 80px 时触发返回
      if (swipeState.lastDx > 80) {
        el.style.transition = "transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.25s ease";
        el.style.transform = "translateX(100%)";
        el.style.opacity = "0.4";
        handleSwipeBack(swipeState.viewName);
      } else {
        // 弹回原位
        el.style.transition = "transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.2s ease";
        el.style.transform = "translateX(0)";
        el.style.opacity = "1";
      }
    }
    swipeState = null;
  });
}

function handleSwipeBack(viewName) {
  haptic("light");

  // 清理当前页状态
  if (viewName === "coin") resetCoinState();
  if (viewName === "dice") { diceResult = null; diceRolling = false; }

  const prevView = viewHistory.pop();
  if (prevView) {
    showView(prevView, { direction: "back" });
  } else {
    // 无历史时回退到合理父级
    const fallback = { coin: "home", dice: "home", number: "home", result: "home", detail: "result", "line-detail": "detail" };
    showView(fallback[viewName] || "home", { direction: "back" });
  }
}

// ── 视图切换 ──
function showView(name, opts = {}) {
  const { direction = "forward" } = opts;

  const currentActive = document.querySelector(".view.active");
  const currentName = currentActive ? currentActive.id.replace("view-", "") : null;

  // 前进导航时记录历史
  if (direction === "forward" && currentName && currentName !== name) {
    viewHistory.push(currentName);
  }

  document.querySelectorAll(".view").forEach((v) => {
    v.classList.remove("active", "slide-back");
    v.style.transform = "";
    v.style.opacity = "";
    v.style.transition = "";
  });
  const target = document.getElementById(`view-${name}`);
  if (target) {
    target.classList.add("active");
    if (direction === "back") target.classList.add("slide-back");
  }

  // 切换到历史页面时刷新
  if (name === "history") { renderHistory(); refreshProfileStats(); }
  // 切换到"我的"页面时刷新
  if (name === "profile") { refreshProfileDisplay(); }

  // 切换到首页时刷新
  if (name === "home") {
    refreshMindCard();
    resetHomeView();
  }
}

function setNumberMessage(msg) { $("numberMessage").textContent = msg; }

function getWeekKey() {
  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((now - yearStart) / 86400000 + yearStart.getDay() + 1) / 7);
  return `mhys_week_${now.getFullYear()}${String(weekNum).padStart(2, "0")}`;
}

// ── 起卦入口 ──
// ── 手动数字起卦入口 ──
function beginManualDivination() {
  $("numberQuestionText").textContent = pendingQuestion || "未填写问题";
  $("numberInput").value = "";
  setNumberMessage("");
  showView("number");
}

function submitManualDivination() {
  let question = $("numberQuestionText").textContent;
  if (question === "未填写问题") question = "";
  let digits = $("numberInput").value.replace(/\D/g, "");
  let mode = "manual";
  if (!digits) {
    setNumberMessage("未填写数字，已为你转为抛币起卦。");
    // fallback: use random coin-like numbers
    digits = String(randomInt(1, 999));
    mode = "random";
  }
  const result = createDivination({ question, digits, mode });
  finalizeDivination(result);
}

// ── 首页呼吸圆交互 ──
var heroPressTimer = null;
var heroPressStarted = false;

function bindHeroCircleInteraction() {
  var circle = $("heroBreathingCircle");
  if (!circle) return;

  // 单击 → 今日一卦
  circle.addEventListener("click", function(e) {
    if (heroPressStarted) return; // 长按已触发，忽略 click
    haptic("medium");
    $("heroSub").textContent = "一念已起，正在成象";
    $("heroSub").style.color = "var(--color-primary)";
    setTimeout(function() {
      beginDailyFortune();
      $("heroSub").textContent = "轻触今日一卦，长按选择方式";
      $("heroSub").style.color = "";
    }, 600);
  });

  // 长按 → 选择起卦方式
  circle.addEventListener("touchstart", function(e) {
    heroPressStarted = false;
    circle.classList.add("pressing");
    heroPressTimer = setTimeout(function() {
      heroPressStarted = true;
      circle.classList.add("press-ready");
      haptic("heavy");
      setTimeout(function() {
        circle.classList.remove("pressing", "press-ready");
        showMethodSheet();
      }, 200);
    }, 800);
  });

  circle.addEventListener("touchmove", function(e) {
    if (!heroPressTimer) return;
    var touch = e.touches[0];
    var rect = circle.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dist = Math.sqrt(Math.pow(touch.clientX - cx, 2) + Math.pow(touch.clientY - cy, 2));
    if (dist > rect.width * 0.9) {
      clearTimeout(heroPressTimer);
      heroPressTimer = null;
      circle.classList.remove("pressing", "press-ready");
    }
  }, { passive: true });

  circle.addEventListener("touchend", function(e) {
    clearTimeout(heroPressTimer);
    heroPressTimer = null;
    circle.classList.remove("pressing", "press-ready");
  });

  // 阻止默认右键/长按菜单
  circle.addEventListener("contextmenu", function(e) {
    e.preventDefault();
  });

  // 桌面端长按降级
  circle.addEventListener("mousedown", function(e) {
    heroPressStarted = false;
    circle.classList.add("pressing");
    heroPressTimer = setTimeout(function() {
      heroPressStarted = true;
      circle.classList.add("press-ready");
      haptic("heavy");
      setTimeout(function() {
        circle.classList.remove("pressing", "press-ready");
        showMethodSheet();
      }, 200);
    }, 800);
  });
  circle.addEventListener("mouseup", function() {
    clearTimeout(heroPressTimer);
    heroPressTimer = null;
    circle.classList.remove("pressing", "press-ready");
  });
  circle.addEventListener("mouseleave", function() {
    clearTimeout(heroPressTimer);
    heroPressTimer = null;
    circle.classList.remove("pressing", "press-ready");
  });
}

// ── 当前待处理问题（从长按弹窗输入） ──
var pendingQuestion = "";

// ── 起卦方式 Modal ──
function showMethodSheet() {
  $("methodQuestionInput").value = "";
  $("methodSheetOverlay").classList.add("show");
}
function hideMethodSheet() {
  $("methodSheetOverlay").classList.remove("show");
}
function bindMethodSheetEvents() {
  $("methodSheetOverlay").addEventListener("click", function(e) {
    if (e.target === $("methodSheetOverlay")) hideMethodSheet();
  });
  $("methodSheetCancel").addEventListener("click", function() { hideMethodSheet(); });

  document.querySelectorAll(".method-card").forEach(function(card) {
    card.addEventListener("click", function() {
      var method = card.dataset.method;
      pendingQuestion = $("methodQuestionInput").value.trim().slice(0, 100);
      hideMethodSheet();
      haptic("medium");
      if (method === "coin") beginCoinDivination();
      else if (method === "dice") beginDiceDivination();
      else if (method === "manual") beginManualDivination();
    });
  });

  // 首页"更多起卦方式"文字链接
  var moreLink = $("moreMethodsLink");
  if (moreLink) {
    moreLink.addEventListener("click", function() {
      haptic("light");
      showMethodSheet();
    });
  }
}

// ── 今日大盘运势 (SHA-256 确定性取卦) ──
async function beginDailyFortune() {
  // 检查当日缓存
  const today = new Date();
  const dateKey = today.getFullYear() +
    String(today.getMonth() + 1).padStart(2, "0") +
    String(today.getDate()).padStart(2, "0");
  const cacheKey = DAILY_CACHE_PREFIX + dateKey;

  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    try {
      const record = JSON.parse(cached);
      // 旧格式兼容：如果缺少 hexagramReading 字段，重新生成 profile
      if (!record.profile || !record.profile.hexagramReading) {
        record.profile = buildProfile({
          question: record.question || "今日大盘运势",
          mainName: record.main.name,
          mutualName: record.mutual.name,
          changedName: record.changed.name,
          upperId: record.upperId,
          lowerId: record.lowerId,
          movingLine: record.movingLine
        });
        localStorage.setItem(cacheKey, JSON.stringify(record));
      }
      currentRecord = record;
      renderResult(record);
      showView("result");
      showToast("天地有常，今日时空大局已定。此卦为您今日之全局运势，今日无需重复占验。");
      return;
    } catch { localStorage.removeItem(cacheKey); }
  }

  // SHA-256 秒级时间戳取卦
  let total = parseInt(localStorage.getItem("mhys_total_count") || "0", 10);
  localStorage.setItem("mhys_total_count", String(total + 1));
  const weekKey2 = getWeekKey();
  const weekCount2 = parseInt(localStorage.getItem(weekKey2) || "0", 10);
  localStorage.setItem(weekKey2, String(weekCount2 + 1));

  runRitual(async () => {
    showView("result");
    $("resultTitle").textContent = "正在生成今日运势...";

    const sources = await dailyHashSourcesFromTimestamp();
    const result = createDivination({ question: "今日大盘运势", digits: "", mode: "daily" });
    // 用哈希生成的数字覆盖随机源
    result.sources = sources;
    result.upperId = getMod(sources.upper, 8);
    result.lowerId = getMod(sources.lower, 8);
    result.movingLine = getMod(sources.moving, 6);
    result.main = buildHexResult(result.upperId, result.lowerId, result.movingLine);
    result.main.name = getHexagramName(result.upperId, result.lowerId);
    result.mutual = buildMutual(result.main.lines);
    result.mutual.name = getHexagramName(result.mutual.upperId, result.mutual.lowerId);
    result.changed = buildChanged(result.main.lines, result.movingLine);
    result.changed.name = getHexagramName(result.changed.upperId, result.changed.lowerId);
    result.profile = buildProfile({
      question: "今日大盘运势",
      mainName: result.main.name,
      mutualName: result.mutual.name,
      changedName: result.changed.name,
      upperId: result.upperId,
      lowerId: result.lowerId,
      movingLine: result.movingLine
    });
    result.mode = "daily-hash";
    result.question = "今日大盘运势";

    // 缓存
    localStorage.setItem(cacheKey, JSON.stringify(result));

    currentRecord = result;
    renderResult(result);
    // Auto-save to history
    const records = readHistory();
    writeHistory([result, ...records]);
    result.saved = true;
    showView("result");
  });
}

async function dailyHashSourcesFromTimestamp() {
  const ts = String(Math.floor(Date.now() / 1000)); // Unix timestamp in seconds
  const encoder = new TextEncoder();
  const data = encoder.encode(ts);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(hash);
  return {
    upper: String((bytes[0] << 8 | bytes[1]) % 999 + 1),
    lower: String((bytes[2] << 8 | bytes[3]) % 999 + 1),
    moving: String((bytes[4] << 8 | bytes[5]) % 999 + 1),
    rule: "SHA-256 秒级时间戳取卦（今日大盘运势）"
  };
}

function getMod(value, modulo) {
  const remainder = Number(BigInt(String(value || "0").replace(/\D/g, "") || "0") % BigInt(modulo));
  return remainder === 0 ? modulo : remainder;
}

function buildHexResult(upperId, lowerId, movingLine) {
  const lines = [...TRIGRAMS[lowerId].lines, ...TRIGRAMS[upperId].lines];
  return { upperId, lowerId, lines };
}

function buildMutual(mainLines) {
  const lowerLines = mainLines.slice(1, 4);
  const upperLines = mainLines.slice(2, 5);
  const lowerId = trigramIdFromLines(lowerLines);
  const upperId = trigramIdFromLines(upperLines);
  return { upperId, lowerId, lines: [...lowerLines, ...upperLines] };
}

function buildChanged(mainLines, movingLine) {
  const changedLines = mainLines.map((l, i) => i === movingLine - 1 ? 1 - l : l);
  const lowerId = trigramIdFromLines(changedLines.slice(0, 3));
  const upperId = trigramIdFromLines(changedLines.slice(3, 6));
  return { upperId, lowerId, lines: changedLines };
}

// ── 仪式动画 ──
function runRitual(done) {
  if (currentRitualTimer) { clearInterval(currentRitualTimer); }

  const steps = Array.from($("ritualSteps").children);
  steps.forEach((s, i) => s.classList.toggle("active", i === 0));
  showView("loading");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    done(); return;
  }

  let index = 0;
  currentRitualTimer = setInterval(() => {
    index += 1;
    steps.forEach((s, i) => s.classList.toggle("active", i === Math.min(index, steps.length - 1)));
    if (index >= steps.length) {
      clearInterval(currentRitualTimer);
      currentRitualTimer = null;
      done();
    }
  }, 550);
}

// ── 核心取卦算法 ──
function createDivination({ question, digits, mode }) {
  const sources = mode === "daily"
    ? createDailySources()
    : (mode === "random" || !digits)
      ? createRandomSources()
      : splitManualNumber(digits);

  const upperId = getOneBasedModulo(sources.upper, 8);
  const lowerId = getOneBasedModulo(sources.lower, 8);
  const movingLine = getOneBasedModulo(sources.moving, 6);

  return createDivinationFromSources({
    question, upperId, lowerId, movingLine,
    sourceType: !digits && mode === "manual" ? "random" : mode,
    rawSources: sources
  });
}

// ── 从预计算 ID 构建完整卦象（coin / dice / manual 通用）──
function createDivinationFromSources({ question, upperId, lowerId, movingLine, sourceType, rawSources }) {
  const mainLines = [...TRIGRAMS[lowerId].lines, ...TRIGRAMS[upperId].lines];
  const changedLines = mainLines.map((line, i) => i === movingLine - 1 ? 1 - line : line);

  const changedLowerId = trigramIdFromLines(changedLines.slice(0, 3));
  const changedUpperId = trigramIdFromLines(changedLines.slice(3, 6));

  const mutualLowerLines = mainLines.slice(1, 4);
  const mutualUpperLines = mainLines.slice(2, 5);
  const mutualLowerId = trigramIdFromLines(mutualLowerLines);
  const mutualUpperId = trigramIdFromLines(mutualUpperLines);
  const mutualLines = [...mutualLowerLines, ...mutualUpperLines];

  const mainName = getHexagramName(upperId, lowerId);
  const mutualName = getHexagramName(mutualUpperId, mutualLowerId);
  const changedName = getHexagramName(changedUpperId, changedLowerId);
  const profile = buildProfile({ question, mainName, mutualName, changedName, upperId, lowerId, movingLine });

  return {
    id: `mhys-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    mode: sourceType,
    question, sources: rawSources || {}, upperId, lowerId, movingLine,
    main: { name: mainName, upperId, lowerId, lines: mainLines },
    mutual: { name: mutualName, upperId: mutualUpperId, lowerId: mutualLowerId, lines: mutualLines },
    changed: { name: changedName, upperId: changedUpperId, lowerId: changedLowerId, lines: changedLines },
    profile, saved: false
  };
}

function createRandomSources() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return {
    upper: String(((bytes[0] << 8 | bytes[1]) % 999) + 1),
    lower: String(((bytes[2] << 8 | bytes[3]) % 999) + 1),
    moving: String(((bytes[4] << 8 | bytes[5]) % 999) + 1),
    rule: "随机三数法（Crypto RNG）"
  };
}

function createDailySources() {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dateStr = y + m + d;
  const upper = dateStr.slice(0, 4);
  const lower = dateStr.slice(4, 8);
  const moving = dateStr;
  return { upper, lower, moving, rule: "今日一卦（每日更新）" };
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

// ── Web Crypto API 随机源（替代 Math.random()）──
// 一事一卦的抛币/骰子模式使用 crypto.getRandomValues + SHA-256 混合
// 用户问题文本绝不进入 seed/meta/hash 输入
async function getCryptoRandomSeed(meta = {}) {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);

  const metaString = JSON.stringify({
    sourceType: meta.sourceType || "",
    clickIndex: meta.clickIndex ?? null,
    timestamp: performance.now(),
    sessionSalt: meta.sessionSalt || ""
  });

  const metaBytes = new TextEncoder().encode(metaString);
  const seed = new Uint8Array(randomBytes.length + metaBytes.length);
  seed.set(randomBytes);
  seed.set(metaBytes, randomBytes.length);

  const digest = await crypto.subtle.digest("SHA-256", seed);
  return new Uint8Array(digest);
}

// 从 hash 字节生成三枚铜币结果（000-111 → 1-8）
function coinsFromHash(hash, offset = 0) {
  const bits = [hash[offset] % 2, hash[offset + 1] % 2, hash[offset + 2] % 2];
  const value = bits[0] * 4 + bits[1] * 2 + bits[2] + 1; // 000→1, …, 111→8
  return { bits, value };
}

// ── 抛币模式状态 ──
let coinState = null;
let coinAnimating = false;
let coinSessionSalt = "";

// ── 卦象图标渲染 ──
function renderTrigramIcon(svgEl, trigramId) {
  if (!svgEl || !trigramId) return;
  var trigram = TRIGRAMS[trigramId];
  if (!trigram) return;
  var lines = trigram.lines;
  var html = "";
  for (var i = 2; i >= 0; i--) {
    var y = 13 + (2 - i) * 18;
    if (lines[i] === 1) {
      html += "<line x1=\"8\" y1=\"" + y + "\" x2=\"48\" y2=\"" + y + "\"/>";
    } else {
      html += "<line x1=\"8\" y1=\"" + y + "\" x2=\"22\" y2=\"" + y + "\"/><line x1=\"34\" y1=\"" + y + "\" x2=\"48\" y2=\"" + y + "\"/>";
    }
  }
  svgEl.innerHTML = html;
}

function renderChangeIcon(svgEl, movingLine) {
  if (!svgEl || !movingLine) return;
  var html = "";
  for (var i = 5; i >= 0; i--) {
    var y = 6 + (5 - i) * 10;
    var cls = (i + 1) === movingLine ? " class=\"moving\"" : "";
    html += "<line" + cls + " x1=\"10\" y1=\"" + y + "\" x2=\"46\" y2=\"" + y + "\"/>";
  }
  svgEl.innerHTML = html;
}

// 原点闪烁 → 卦象揭示
function revealStepIcon(stepEl) {
  var dot = stepEl.querySelector(".coin-dot");
  var icon = stepEl.querySelector(".coin-step-icon");
  if (!dot || !icon) return;
  dot.classList.add("revealing");
  setTimeout(function() {
    dot.classList.remove("revealing");
    dot.style.display = "none";
    icon.classList.add("revealed");
  }, 550);
}

function resetCoinState() {
  var saltBytes = new Uint8Array(4);
  crypto.getRandomValues(saltBytes);
  coinSessionSalt = String(Date.now()) + "-" + Array.from(saltBytes).join("");
  coinState = {
    step: 0, isTossing: false, isComplete: false,
    upperId: null, lowerId: null, movingLine: null,
    upperCoins: null, lowerCoins: null
  };
  coinAnimating = false;
  document.querySelectorAll(".coin-step").forEach(function(s) {
    s.classList.remove("done", "active");
  });
  document.querySelectorAll(".coin-dot").forEach(function(d) {
    d.classList.remove("revealing");
    d.style.display = "";
  });
  document.querySelectorAll(".coin-step-icon").forEach(function(svg) {
    svg.innerHTML = "";
    svg.classList.remove("revealed");
  });
  document.querySelectorAll(".ritual-coin").forEach((c) => {
    c.className = "ritual-coin";
    c.textContent = "";
  });
  const stage = document.querySelector(".coin-ritual-stage");
  if (stage) stage.classList.remove("tossing");
  const ripple = $("coinRipple");
  if (ripple) ripple.classList.remove("active");
  $("coinRitualHint").textContent = "点击抛掷铜币";
  $("coinRitualHint").style.color = "";
  $("coinRitualSub").textContent = "专注当下，心念所问";
  $("coinRitualState").textContent = "";
  $("coinRitualState").classList.remove("visible");
  $("coinViewBtn").style.display = "none";
  document.querySelectorAll(".coin-particle").forEach((p) => p.remove());
}

function beginCoinDivination() {
  document.getElementById("coinQuestionText").textContent = pendingQuestion || "未填写问题";
  resetCoinState();
  showView("coin");
  document.querySelector(".coin-step[data-step=\"1\"]").classList.add("active");
}

// 金色光点（纯视觉，使用 Math.random 不参与卦象生成）
function spawnCoinParticles(stage) {
  const count = 12;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "coin-particle";
    const angle = Math.random() * Math.PI * 2;
    const dist = 44 + Math.random() * 56;
    p.style.setProperty("--px", Math.cos(angle) * dist + "px");
    p.style.setProperty("--py", Math.sin(angle) * dist - 24 + "px");
    p.style.left = "50%";
    p.style.top = "45%";
    p.style.animationDelay = Math.random() * 0.25 + "s";
    p.style.animationDuration = (1.1 + Math.random() * 0.7) + "s";
    frag.appendChild(p);
  }
  stage.appendChild(frag);
  setTimeout(() => {
    stage.querySelectorAll(".coin-particle").forEach((p) => p.remove());
  }, 2000);
}

async function doCoinFlip() {
  if (!coinState || coinAnimating || coinState.isTossing) return;
  const step = coinState.step + 1;
  if (step > 3) return;

  coinState.isTossing = true;
  coinAnimating = true;

  // 隐藏上一次状态文字
  $("coinRitualState").classList.remove("visible");

  // 触发波纹
  const ripple = $("coinRipple");
  if (ripple) { ripple.classList.remove("active"); void ripple.offsetWidth; ripple.classList.add("active"); }

  // 进入抛掷状态
  const stage = document.querySelector(".coin-ritual-stage");
  if (stage) { stage.classList.add("tossing"); spawnCoinParticles(stage); }

  const coins = document.querySelectorAll(".ritual-coin");
  coins.forEach((c) => { c.className = "ritual-coin"; c.textContent = ""; c.classList.add("tossing"); });

  // Web Crypto 生成随机哈希（用户问题不进入 seed）
  let hash;
  try {
    hash = await getCryptoRandomSeed({
      sourceType: "coin",
      clickIndex: step,
      sessionSalt: coinSessionSalt
    });
  } catch {
    // fallback: 直接使用 crypto.getRandomValues
    hash = new Uint8Array(32);
    crypto.getRandomValues(hash);
  }

  // 动画结束后揭示结果
  setTimeout(() => {
    coins.forEach((c) => c.classList.remove("tossing"));
    if (stage) stage.classList.remove("tossing");

    coinState.step = step;
    const stepEl = document.querySelector(`.coin-step[data-step="${step}"]`);

    if (step === 1) {
      const result = coinsFromHash(hash, 0);
      coinState.upperCoins = result.bits;
      coinState.upperId = result.value;
      coins.forEach((c, i) => {
        c.className = "ritual-coin " + (result.bits[i] ? "result-yang" : "result-yin");
        c.textContent = result.bits[i] ? "⚊" : "⚋";
      });
      renderTrigramIcon(stepEl.querySelector(".coin-step-icon"), result.value);
      revealStepIcon(stepEl);
      $("coinRitualState").textContent = "上象已定";
    } else if (step === 2) {
      const result = coinsFromHash(hash, 0);
      coinState.lowerCoins = result.bits;
      coinState.lowerId = result.value;
      coins.forEach((c, i) => {
        c.className = "ritual-coin " + (result.bits[i] ? "result-yang" : "result-yin");
        c.textContent = result.bits[i] ? "⚊" : "⚋";
      });
      renderTrigramIcon(stepEl.querySelector(".coin-step-icon"), result.value);
      revealStepIcon(stepEl);
      $("coinRitualState").textContent = "下象已定";
    } else {
      // 第三次：视觉仍是三枚铜币，算法生成 1-6 动爻
      const movingLine = (hash[3] % 6) + 1;
      coinState.movingLine = movingLine;
      // 前三枚币展示 movingLine 对应的形态
      coins.forEach((c, i) => {
        c.className = "ritual-coin " + (i < movingLine ? "result-moving" : "result-yin");
        c.textContent = i < movingLine ? "·" : "";
      });
      renderChangeIcon(stepEl.querySelector(".coin-step-icon"), movingLine);
      revealStepIcon(stepEl);
      $("coinRitualState").textContent = "变化之爻已现";
    }

    $("coinRitualState").classList.add("visible");

    if (step === 1) {
      $("coinRitualHint").textContent = "上象已定";
      $("coinRitualSub").textContent = "请再次抛币，定下象";
    } else if (step === 2) {
      $("coinRitualHint").textContent = "下象已定";
      $("coinRitualSub").textContent = "请再次抛币，定变化之爻";
    } else {
      coinState.isComplete = true;
      $("coinRitualHint").textContent = "三象既定";
      $("coinRitualHint").style.color = "var(--color-primary)";
      $("coinRitualSub").textContent = "卦象已成，可查看解读";
    }

    stepEl.classList.remove("active");
    stepEl.classList.add("done");

    if (step < 3) {
      const nextEl = document.querySelector(`.coin-step[data-step="${step + 1}"]`);
      if (nextEl) nextEl.classList.add("active");
    } else {
      $("coinViewBtn").style.display = "flex";
    }

    coinState.isTossing = false;
    coinAnimating = false;
  }, 1500);
}

function finishCoinDivination() {
  if (!coinState || coinState.step < 3) return;
  haptic("medium");
  let question = $("coinQuestionText").textContent;
  if (question === "未填写问题") question = "";
  const result = createDivinationFromSources({
    question,
    upperId: coinState.upperId,
    lowerId: coinState.lowerId,
    movingLine: coinState.movingLine,
    sourceType: "coin",
    rawSources: {
      rule: "抛币起卦（Crypto RNG）",
      upperCoins: coinState.upperCoins,
      lowerCoins: coinState.lowerCoins,
      sessionSalt: coinSessionSalt
    }
  });
  finalizeDivination(result, { transition: "quick" });
}

// ── 摇骰模式（Crypto RNG，一次点击生成三象）──
let diceResult = null;
let diceRolling = false;
let diceSessionSalt = "";

function beginDiceDivination() {
  const diceSalt = new Uint8Array(4);
  crypto.getRandomValues(diceSalt);
  diceSessionSalt = String(Date.now()) + "-" + Array.from(diceSalt).join("");
  document.getElementById("diceQuestionText").textContent = pendingQuestion || "未填写问题";
  diceResult = null;
  diceRolling = false;
  document.querySelectorAll(".dice-slot-value").forEach((el) => { el.textContent = "—"; el.classList.remove("rolling"); });
  document.querySelectorAll(".dice-slot").forEach((s) => s.classList.remove("revealed"));
  $("diceRollBtn").style.display = "flex";
  $("diceViewBtn").style.display = "none";
  showView("dice");
}

async function rollDice() {
  if (diceRolling) return;
  diceRolling = true;
  haptic("medium");

  // Web Crypto 生成随机哈希（用户问题不进入 seed）
  let hash;
  try {
    hash = await getCryptoRandomSeed({
      sourceType: "dice",
      clickIndex: 1,
      sessionSalt: diceSessionSalt
    });
  } catch {
    hash = new Uint8Array(32);
    crypto.getRandomValues(hash);
  }

  const upperId = (hash[0] % 8) + 1;
  const lowerId = (hash[1] % 8) + 1;
  const movingLine = (hash[2] % 6) + 1;

  diceResult = { upperId, lowerId, movingLine };

  // 动画阶段
  $("diceRollBtn").style.display = "none";
  const slots = document.querySelectorAll(".dice-slot-value");
  slots.forEach((el) => { el.classList.add("rolling"); });

  setTimeout(() => {
    slots.forEach((el) => { el.classList.remove("rolling"); });
    slots[0].textContent = TRIGRAMS[upperId] ? TRIGRAMS[upperId].name : upperId;
    slots[1].textContent = TRIGRAMS[lowerId] ? TRIGRAMS[lowerId].name : lowerId;
    const lineStage = LINE_STAGES[movingLine];
    slots[2].textContent = lineStage ? lineStage.name : String(movingLine);
    document.querySelectorAll(".dice-slot").forEach((s, i) => s.classList.add("revealed"));
    $("diceViewBtn").style.display = "flex";
    diceRolling = false;
  }, 1200);
}

function finishDiceDivination() {
  if (!diceResult) return;
  haptic("medium");
  let question = $("diceQuestionText").textContent;
  if (question === "未填写问题") question = "";
  const result = createDivinationFromSources({
    question,
    upperId: diceResult.upperId,
    lowerId: diceResult.lowerId,
    movingLine: diceResult.movingLine,
    sourceType: "dice",
    rawSources: {
      rule: "摇骰起卦（Crypto RNG）",
      upperDice: diceResult.upperId,
      lowerDice: diceResult.lowerId,
      movingDice: diceResult.movingLine,
      sessionSalt: diceSessionSalt
    }
  });
  finalizeDivination(result, { transition: "quick" });
}

// ── 快速过渡（抛币/摇骰，卦象已成无需再取数）──
function quickTransition(done) {
  $("loadingTitle").textContent = "象已成，意将明";
  $("loadingSub").classList.add("show");
  $("ritualSteps").style.display = "none";
  showView("loading");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    done(); return;
  }

  setTimeout(done, 900);
}

// ── 统一收尾：计数 → 仪式 → 结果 ──
function finalizeDivination(result, opts) {
  opts = opts || {};
  var transition = opts.transition || "ritual";
  var total = parseInt(localStorage.getItem("mhys_total_count") || "0", 10);
  localStorage.setItem("mhys_total_count", String(total + 1));
  var weekKey2 = getWeekKey();
  var weekCount2 = parseInt(localStorage.getItem(weekKey2) || "0", 10);
  localStorage.setItem(weekKey2, String(weekCount2 + 1));

  function showResult() {
    currentRecord = result;
    var records = readHistory();
    writeHistory([result].concat(records));
    result.saved = true;
    renderResult(result);
    showView("result");
  }

  if (transition === "quick") {
    quickTransition(showResult);
  } else {
    // 数字起卦等其他模式：恢复完整仪式
    $("loadingTitle").textContent = "正在取数成象";
    $("loadingSub").classList.remove("show");
    $("ritualSteps").style.display = "";
    runRitual(showResult);
  }
}

function trigramIdFromLines(lines) {
  const match = Object.values(TRIGRAMS).find((t) => t.lines.every((l, i) => l === lines[i]));
  return match ? match.id : 8;
}

function getHexagramName(upperId, lowerId) {
  return HEXAGRAM_NAMES[upperId][lowerId];
}

function buildProfile({ question, mainName, mutualName, changedName, upperId, lowerId, movingLine }) {
  const upper = TRIGRAMS[upperId];
  const lower = TRIGRAMS[lowerId];
  const line = LINE_STAGES[movingLine];
  const preset = HEXAGRAM_PROFILES[mainName];
  const keywords = preset
    ? preset.keywords
    : uniqueKeywords([mainName.slice(-1), ...upper.keywords.slice(0, 2), ...lower.keywords.slice(0, 2), line.name]);

  const theme = preset
    ? preset.theme
    : `${mainName}呈现的是"${upper.nature}"在上、"${lower.nature}"在下的结构。外部更像是${upper.tone}，内在基础则偏向${lower.tone}。`;

  // 纯卦象分析 — 不注入问题上下文
  const analysis = [
    `「${mainName}」呈现的是"${upper.nature}"在上、"${lower.nature}"在下的结构。外部更像是${upper.tone}，内在基础则偏向${lower.tone}。`,
    theme,
    `互卦为${mutualName}，用于观察事情内部的运行方式；变卦为${changedName}，提示局面经过调整后可能呈现的新方向。`,
    `动爻在${line.name}，${line.stage}。`
  ].filter(Boolean).join("");

  // 卦象解读 — 本卦结构 + 卦德核心（清醒、克制、接地气）
  let hexagramReading, changeHint;

  if (preset) {
    hexagramReading = preset.hexagramReading ||
      `「${mainName}」：${upper.nature}在上、${lower.nature}在下。${preset.revelation ? preset.revelation.virtue : theme}`;
    changeHint = preset.changeHint ||
      `动爻在${line.name}（${line.stage}）。${preset.revelation ? preset.revelation.bridge + " " + preset.revelation.manifest : line.stage}`;
  } else {
    hexagramReading = `「${mainName}」呈现"${upper.nature}"在上、"${lower.nature}"在下的结构。外部更像是${upper.tone}，内在基础则偏向${lower.tone}。${theme}`;
    changeHint = `动爻在${line.name}，${line.stage}。互卦${mutualName}用于观察事情内部的运行方式；变卦${changedName}提示局面经过调整后可能呈现的新方向。`;
  }

  // 今日微行动 — 保持不变
  let microAction, microActionText;

  if (preset && preset.microAction) {
    microAction = preset.microAction;
    microActionText = preset.microActionText || `"${preset.microAction.action}" — ${preset.microAction.reason}`;
  } else {
    const legacyAdvice = preset ? preset.advice : "把卦象当作一面镜子，先确认事实、资源和边界，再做一个足够小但可执行的动作。";
    microAction = {
      action: legacyAdvice,
      reason: "此行动呼应卦象的核心能量，是象征在现实中的显化。"
    };
    microActionText = `"${microAction.action}" — ${microAction.reason}`;
  }

  const lineNuance = getLineNuance(movingLine);

  // 兼容旧代码
  const advice = [
    "【卦象解读】",
    hexagramReading,
    "",
    "【变化提示】",
    changeHint,
    "",
    "【今日微行动】",
    microActionText
  ].join("\n");

  return { keywords, analysis, hexagramReading, changeHint, microAction, microActionText, advice, lineNuance };
}

function getLineNuance(movingLine) {
  const nuance = LINE_STAGES[movingLine] && LINE_STAGES[movingLine].nuance;
  return nuance || "";
}

function uniqueKeywords(words) {
  const cleaned = words.map((w) => String(w || "").replace(/[为天地泽火雷风水山]/g, "")).filter(Boolean);
  return Array.from(new Set([...cleaned, "观察", "节奏", "边界", "行动", "时机"])).slice(0, 5);
}

// ── 64 卦意短句 ──
var ORACLE_LINES = {
  "乾为天":"天行刚健，自强不息","坤为地":"地势宽厚，承载万物","水雷屯":"万物初生，艰难起步",
  "山水蒙":"蒙昧初开，待其自明","水天需":"云在天上，待时而动","天水讼":"天水相违，慎始慎终",
  "地水师":"地中有水，聚众而行","水地比":"地上有水，亲近和睦","风天小畜":"风行天上，小有所积",
  "天泽履":"如履薄冰，步步为界","地天泰":"天地交泰，万物亨通","天地否":"天地不交，俭德避难",
  "天火同人":"火光映天，同道相聚","火天大有":"火在天上，无所不照","地山谦":"地中有山，谦而受益",
  "雷地豫":"雷出地奋，悦而动之","泽雷随":"泽中有雷，随时而动","山风蛊":"山下有风，整治旧弊",
  "地泽临":"临近之时，慎观其势","风地观":"风行地上，观而后行","火雷噬嗑":"雷电交合，明断是非",
  "山火贲":"山下有火，饰而返朴","山地剥":"山附于地，剥尽复来","地雷复":"雷在地中，一阳来复",
  "天雷无妄":"天下雷行，真实不妄","山天大畜":"天在山中，厚积待发","山雷颐":"山下有雷，养正待时",
  "泽风大过":"泽灭其木，独立不惧","坎为水":"重重险中，静守其心","离为火":"明两作照，柔顺中正",
  "泽山咸":"山上有泽，感而遂通","雷风恒":"雷风相与，恒久不变","天山遁":"天下有山，退而守己",
  "雷天大壮":"雷在天上，强而戒之","火地晋":"明出地上，进而有光","地火明夷":"明入地中，晦而守正",
  "风火家人":"风自火出，言必有物","火泽睽":"上火下泽，异中求同","水山蹇":"山上有水，险中求进",
  "雷水解":"雷雨作解，赦过宥罪","山泽损":"山下有泽，损下益上","风雷益":"风雷相益，见善则迁",
  "泽天夬":"泽上于天，决而能和","天风姤":"天下有风，遇而不滥","泽地萃":"泽上于地，聚而有序",
  "地风升":"地中生木，渐进而上","泽水困":"水位暂低，先养其身","水风井":"木上有水，养而不穷",
  "泽火革":"泽中有火，革而顺时","火风鼎":"木上有火，鼎新立命","震为雷":"洊雷震叠，恐惧修省",
  "艮为山":"兼山静止，思不出位","风山渐":"山上有木，渐进而稳","雷泽归妹":"泽上有雷，归而有终",
  "雷火丰":"雷电皆至，丰而防溢","火山旅":"山上有火，旅而慎行","巽为风":"随风而行，柔顺以入",
  "兑为泽":"丽泽相附，悦而能守","风水涣":"风行水上，涣而能聚","水泽节":"泽上有水，节以制度",
  "风泽中孚":"泽上有风，信及万物","雷山小过":"山上有雷，小过宜下","水火既济":"水在火上，既济防乱",
  "火水未济":"事未成形，先理其序"
};

// ── 展示层转译：将原始 profile 转为白话阅读内容 ──
function buildReadableResult(profile, mainHexagram, changedHexagram) {
  var mainName = mainHexagram.name;
  var changedName = changedHexagram.name;
  var preset = HEXAGRAM_PROFILES[mainName];
  var rev = preset && preset.revelation ? preset.revelation : null;
  var ma = preset && preset.microAction ? preset.microAction : null;

  // 卦意短句
  var oracleLine = ORACLE_LINES[mainName] || (preset ? preset.keywords.slice(0, 2).join("，") : "");

  // 当前状态：以 revelation.virtue 为底，包装为共情白话
  var virtue = rev ? rev.virtue : (preset ? preset.theme : "");
  var currentState = buildCurrentState(virtue, mainName);

  // 变化提示：结合 revelation.bridge + 变卦
  var bridge = rev ? rev.bridge : "";
  var manifest = rev ? rev.manifest : "";
  var changeHint = buildChangeHint(bridge, manifest, mainName, changedName);

  // 一件小事：从 microAction 改写为温柔语气
  var smallAction = buildSmallAction(ma);

  // 深度卦理（折叠）
  var deepReading = {
    theme: preset ? preset.theme : "",
    advice: preset ? preset.advice : "",
    revelationText: preset ? preset.revelationText : "",
    microActionText: preset ? preset.microActionText : ""
  };

  return {
    oracleLine: oracleLine,
    currentState: currentState,
    changeHint: changeHint,
    smallAction: smallAction,
    deepReading: deepReading
  };
}

function buildCurrentState(virtue, hexName) {
  if (!virtue) return "这个卦更像是在提醒你：现在的你不必急着找答案。先让自己安稳下来，听听内心真正的声音，比向外追问更踏实。";
  // 清洗标记，取完整 virtue 内容
  var clean = virtue.replace(/【.*?】/g, "").replace(/卦德映照[：:]?\s*/g, "").trim();
  // 去掉开头的直接断言词
  var body = clean.replace(/^你/, "").replace(/映照到你身上[—\-—]?\s*/, "").trim();
  if (body.length > 120) body = body.slice(0, 117) + "…";
  return "这个卦更像是在提醒你：" + body;
}

function buildChangeHint(bridge, manifest, mainName, changedName) {
  var parts = [];
  if (bridge) {
    var cleanBridge = bridge.replace(/【.*?】/g, "").replace(/心法桥梁[：:]?\s*/g, "").trim();
    if (cleanBridge.length > 60) cleanBridge = cleanBridge.slice(0, 57) + "…";
    parts.push(cleanBridge);
  }
  if (mainName !== changedName) {
    parts.push("局面可能正在从「" + mainName + "」转向「" + changedName + "」，这并不代表好坏，只是提醒你先看清环境是否真的有承接。");
  }
  if (manifest) {
    var cleanManifest = manifest.replace(/【.*?】/g, "").replace(/借物显化[：:]?\s*/g, "").trim();
    if (cleanManifest.length > 50) cleanManifest = cleanManifest.slice(0, 47) + "…";
    if (!parts.length || parts[parts.length - 1].indexOf(cleanManifest) === -1) {
      parts.push("也许现在更适合" + cleanManifest + "。");
    }
  }
  if (!parts.length) parts.push("事情可能正在从一种状态缓慢过渡到另一种。你可以先等等，不急着推动。");
  return parts.join(" ");
}

function buildSmallAction(ma) {
  if (!ma || !ma.action) {
    return { action: "今天先对自己说一句：'我已经在尽力了。'然后把这句话写在备忘录置顶。", reason: "在不确定的时刻，先稳住自己比做任何决定都重要。" };
  }
  var action = ma.action;
  var reason = ma.reason || "";
  // 软化命令式语气
  action = action
    .replace(/^找出你/g, "你可以先看看")
    .replace(/^打开你/g, "不妨先打开")
    .replace(/^在/g, "可以试着在")
    .replace(/现在就发出去或删掉/g, "发出去或先放在草稿箱里")
    .replace(/不留草稿，不留/g, "不急着")
    .replace(/必须/g, "可以")
    .replace(/马上/g, "")
    .replace(/不解释，不等回复/g, "");
  reason = reason.replace(/最忌拖延/g, "不鼓励冲动").replace(/必须/g, "可以");
  // 截取合理长度
  if (action.length > 80) action = action.slice(0, 77) + "…";
  if (reason.length > 60) reason = reason.slice(0, 57) + "…";
  return { action: action, reason: reason };
}

// ── 结果渲染 ──
function renderResult(record) {
  $("resultTitle").textContent = record.main.name;
  $("resultTime").textContent = formatDateTime(record.createdAt);
  $("resultQuestion").textContent = record.question ? "问题：" + record.question : "未填写问题，系统生成通用解读。";

  renderHex("main", record.main, record.movingLine);
  renderHex("mutual", record.mutual, 0);
  renderHex("changed", record.changed, 0);

  // 旧记录迁移：缺少 hexagramReading 字段则重建 profile
  if (!record.profile.hexagramReading && record.main && record.movingLine) {
    record.profile = buildProfile({
      question: record.question || "",
      mainName: record.main.name,
      mutualName: record.mutual.name,
      changedName: record.changed.name,
      upperId: record.upperId,
      lowerId: record.lowerId,
      movingLine: record.movingLine
    });
  }

  renderKeywords(record.profile.keywords);

  // 构建展示层内容
  var readable = buildReadableResult(record.profile, record.main, record.changed);

  // 卦意短句 pill
  $("oraclePill").textContent = readable.oracleLine;

  // 当前状态
  $("currentStateText").textContent = readable.currentState;

  // 变化提示
  $("changeHintText").textContent = readable.changeHint;

  // 给你的建议
  $("adviceText").textContent = readable.deepReading.advice || "暂无";

  // 深度卦理
  $("deepThemeText").textContent = readable.deepReading.theme || "暂无";
  $("deepSmallActionText").textContent = readable.smallAction.action;
  $("deepSmallActionReason").textContent = readable.smallAction.reason;
  $("deepRevelationText").textContent = readable.deepReading.revelationText || "暂无";
  $("deepMicroActionText").textContent = readable.deepReading.microActionText || "暂无";

  // 重置折叠面板
  $("deepReadingToggle").classList.remove("open");
  $("deepReadingToggle").querySelector("span:first-child").textContent = "展开深度卦理";
  $("deepReadingPanel").classList.add("collapsed");

  $("saveState").textContent = record.starred ? "★ 星标" : "";
  $("saveRecordBtn").textContent = record.starred ? "★ 已收藏" : "☆ 收藏";
  $("cardPreview").classList.remove("show");
  $("cardPreview").removeAttribute("src");

  // 为三个卦卡绑定点击进入详情
  document.querySelectorAll("#view-result .hex-card").forEach(function(card, idx) {
    card.style.cursor = "pointer";
    card.onclick = function() {
      var hexData = idx === 0 ? record.main : idx === 1 ? record.mutual : record.changed;
      openDetailView(hexData);
    };
  });
}

function renderHex(prefix, hex, movingLine) {
  $(`${prefix}Name`).textContent = hex.name;
  renderLines($(`${prefix}Lines`), hex.lines, movingLine);

  const upper = TRIGRAMS[hex.upperId];
  const lower = TRIGRAMS[hex.lowerId];
  const target = $(`${prefix}Trigrams`);
  target.innerHTML = "";
  [
    `上卦 ${upper.symbol} ${upper.name}${upper.nature}`,
    `下卦 ${lower.symbol} ${lower.name}${lower.nature}`,
    `${upper.element}/${lower.element}`
  ].forEach((item) => {
    const chip = document.createElement("span");
    chip.textContent = item;
    target.appendChild(chip);
  });
}

function renderLines(target, lines, movingLine) {
  target.innerHTML = "";
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const el = document.createElement("span");
    el.className = `hex-line ${lines[i] ? "yang" : "yin"} ${i === movingLine - 1 ? "moving" : ""}`;
    target.appendChild(el);
  }
}

function renderKeywords(keywords) {
  renderKeywordsTo($("keywordList"), keywords);
}

function renderKeywordsTo(target, keywords) {
  target.innerHTML = "";
  if (!keywords) return;
  keywords.forEach((word) => {
    const chip = document.createElement("span");
    chip.textContent = word;
    target.appendChild(chip);
  });
}

// ── 历史记录 ──
function readHistory() {
  try { const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(p) ? p : []; }
  catch { return []; }
}

function writeHistory(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_HISTORY)));
}

function toggleStar() {
  if (!currentRecord) return;
  currentRecord.starred = !currentRecord.starred;
  // Update the record in history
  const records = readHistory();
  const idx = records.findIndex(r => r.id === currentRecord.id);
  if (idx >= 0) {
    records[idx].starred = currentRecord.starred;
    writeHistory(records);
  }
  renderResult(currentRecord); // re-render to update star button text
  haptic("medium");
  showToast(currentRecord.starred ? "已标为星标" : "已取消星标");
}

function renderHistory(filter) {
  if (filter !== undefined) _historyFilter = filter;
  const records = readHistory();
  const list = $("historyList");
  list.innerHTML = "";

  if (!records.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "还没有起卦记录。完成起卦后，记录会自动保存到这里。";
    list.appendChild(empty);
    return;
  }

  // Sort: starred first, then by date (newest first)
  const sorted = [...records].sort((a, b) => {
    if (a.starred && !b.starred) return -1;
    if (!a.starred && b.starred) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Star filter bar
  const filterBar = document.createElement("div");
  filterBar.style.cssText = "display:flex;gap:8px;margin-bottom:12px;";

  const allBtn = document.createElement("button");
  allBtn.className = "ghost-btn" + (_historyFilter === "all" ? " filter-active" : "");
  allBtn.textContent = "全部";
  allBtn.addEventListener("click", () => { renderHistory("all"); });

  const starBtn = document.createElement("button");
  starBtn.className = "ghost-btn" + (_historyFilter === "starred" ? " filter-active" : "");
  starBtn.textContent = "★ 星标";
  starBtn.addEventListener("click", () => { renderHistory("starred"); });

  filterBar.append(allBtn, starBtn);
  list.appendChild(filterBar);

  // Apply filter
  const filtered = _historyFilter === "starred" ? sorted.filter(r => r.starred) : sorted;

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = _historyFilter === "starred" ? "暂无星标记录。" : "";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((record) => {
    const item = document.createElement("article");
    item.className = "history-item";

    const body = document.createElement("div");
    const title = document.createElement("div");
    title.className = "history-title";
    title.style.cursor = "pointer";
    title.textContent = (record.starred ? "★ " : "") + record.main.name;
    title.addEventListener("click", () => {
      haptic();
      toggleHistoryStar(record.id);
    });

    const meta = document.createElement("p");
    meta.className = "history-meta";
    meta.textContent = `${formatDateTime(record.createdAt)}  |  ${record.question || "通用状态"}  |  ${record.profile.keywords.join("、")}`;
    body.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "history-actions";

    const open = document.createElement("button");
    open.className = "ghost-btn";
    open.type = "button";
    open.textContent = "查看";
    open.addEventListener("click", () => {
      haptic();
      currentRecord = { ...record };
      renderResult(currentRecord);
      showView("result");
    });

    const starToggle = document.createElement("button");
    starToggle.className = "ghost-btn";
    starToggle.type = "button";
    starToggle.textContent = record.starred ? "★" : "☆";
    starToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      haptic();
      toggleHistoryStar(record.id);
    });

    const remove = document.createElement("button");
    remove.className = "text-btn";
    remove.type = "button";
    remove.textContent = "删除";
    remove.addEventListener("click", () => { haptic(); deleteRecord(record.id); });

    actions.append(open, starToggle, remove);
    item.append(body, actions);
    list.appendChild(item);
  });
}

function toggleHistoryStar(id) {
  const records = readHistory();
  const idx = records.findIndex(r => r.id === id);
  if (idx < 0) return;
  records[idx].starred = !records[idx].starred;
  writeHistory(records);
  if (currentRecord && currentRecord.id === id) {
    currentRecord.starred = records[idx].starred;
  }
  haptic("medium");
  showToast(records[idx].starred ? "已标为星标" : "已取消星标");
  renderHistory();
}

function deleteRecord(id) {
  writeHistory(readHistory().filter((r) => r.id !== id));
  if (currentRecord && currentRecord.id === id) currentRecord.saved = false;
  renderHistory();
  showToast("记录已删除。");
}

function clearHistory() {
  const records = readHistory();
  if (!records.length) { showToast("当前没有可清空的历史记录。"); return; }
  if (!window.confirm("确定清空所有历史记录吗？此操作无法撤销。")) return;
  writeHistory([]);
  renderHistory();
  showToast("历史记录已清空。");
}

// ── 分享 & 卡片 ──
function formatDateTime(value) {
  return new Date(value).toLocaleString("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
  });
}

// ── Share Bottom Sheet ──
function showShareSheet() {
  if (!currentRecord) return;
  const overlay = $("shareOverlay");
  const preview = $("sharePreviewImg");
  if (!overlay) return;

  // 生成卡片预览图
  const cardCanvas = generateCardCanvas();
  if (preview && cardCanvas) preview.src = cardCanvas.toDataURL("image/png");

  overlay.classList.add("show");
  haptic("medium");
}

function hideShareSheet() {
  const overlay = $("shareOverlay");
  if (overlay) overlay.classList.remove("show");
}

// 生成卡片 Canvas（复用 saveCard 逻辑，不触发下载）
function generateCardCanvas() {
  if (!currentRecord) return null;
  const canvas = document.createElement("canvas");
  const width = 1080, height = 1650;
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");

  // 背景
  ctx.fillStyle = "#F4F1E8";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgba(111,127,110,0.06)";
  for (let x = 0; x < width; x += 60) ctx.fillRect(x, 0, 1, height);

  // 光晕
  const glow = ctx.createRadialGradient(width / 2, 180, 10, width / 2, 180, 340);
  glow.addColorStop(0, "rgba(111,127,110,0.08)");
  glow.addColorStop(1, "rgba(111,127,110,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(width / 2, 180, 340, 0, Math.PI * 2); ctx.fill();

  // Logo
  const sealImg = document.querySelector(".topbar .seal");
  if (sealImg && sealImg.complete && sealImg.naturalWidth > 0) {
    ctx.drawImage(sealImg, 72, 58, 88, 88);
  } else {
    ctx.fillStyle = "#3F5145"; roundRect(ctx, 72, 58, 88, 88, 10); ctx.fill();
    ctx.fillStyle = "#F4F1E8"; ctx.font = "700 34px 'Noto Serif SC', 'Songti SC', serif"; ctx.textAlign = "center";
    ctx.fillText("卦", 116, 114);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#26332D"; ctx.font = "700 52px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText("一念成卦", 184, 112);
  ctx.font = "24px 'Noto Sans SC', 'PingFang SC', sans-serif"; ctx.fillStyle = "#7A8278";
  ctx.fillText("以数观心，借象明事", 188, 150);

  ctx.strokeStyle = "rgba(111,127,110,0.12)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(72, 200); ctx.lineTo(width - 72, 200); ctx.stroke();

  let curY = 260;
  ctx.fillStyle = "#7A8278"; ctx.font = "26px 'Noto Sans SC', 'PingFang SC', sans-serif";
  curY = wrapText(ctx, currentRecord.question ? `问题：${currentRecord.question}` : "问题：通用状态", 72, curY, width - 144, 42, 3) + 20;

  ctx.fillStyle = "#3F5145"; ctx.font = "700 72px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText(currentRecord.main.name, 72, curY + 60);
  const hexTop = curY + 100;
  drawHexagram(ctx, currentRecord.main.lines, 76, hexTop, 200, currentRecord.movingLine);

  const infoX = 340, rightBase = hexTop + 10;
  ctx.font = "28px 'Noto Sans SC', 'PingFang SC', sans-serif"; ctx.fillStyle = "#7A8278";
  ctx.fillText(`互卦  ${currentRecord.mutual.name}`, infoX, rightBase + 40);
  ctx.fillText(`变卦  ${currentRecord.changed.name}`, infoX, rightBase + 90);
  ctx.fillText(`动爻  ${LINE_STAGES[currentRecord.movingLine].name}`, infoX, rightBase + 140);

  const kws = currentRecord.profile.keywords;
  let kx = infoX, ky = rightBase + 180;
  ctx.font = "24px 'Noto Sans SC', 'PingFang SC', sans-serif";
  kws.forEach((kw) => {
    const kwW = ctx.measureText(kw).width + 32;
    if (kx + kwW > width - 72) { kx = infoX; ky += 42; }
    ctx.fillStyle = "rgba(111,127,110,0.08)";
    roundRect(ctx, kx, ky - 24, kwW, 34, 17); ctx.fill();
    ctx.fillStyle = "#3F5145"; ctx.fillText(kw, kx + 16, ky);
    kx += kwW + 12;
  });

  const divY = Math.max(hexTop + 240, ky + 50);
  ctx.strokeStyle = "rgba(111,127,110,0.12)";
  ctx.beginPath(); ctx.moveTo(72, divY); ctx.lineTo(width - 72, divY); ctx.stroke();

  var readable = buildReadableResult(currentRecord.profile, currentRecord.main, currentRecord.changed);
  var secY = divY + 24;

  // 卦意短句 pill
  ctx.fillStyle = "rgba(197,160,89,0.08)";
  var pillW = ctx.measureText(readable.oracleLine).width + 36;
  roundRect(ctx, 72, secY, pillW, 40, 20); ctx.fill();
  ctx.fillStyle = "#ab843e"; ctx.font = "26px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText(readable.oracleLine, 90, secY + 27);
  secY += 64;

  // 当前状态
  ctx.fillStyle = "#3F5145"; ctx.font = "700 34px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText("当前状态", 72, secY + 36);
  ctx.fillStyle = "#7A8278"; ctx.font = "28px 'Noto Sans SC', 'PingFang SC', sans-serif";
  secY = wrapText(ctx, readable.currentState, 72, secY + 84, width - 144, 44, 6);

  // 变化提示
  ctx.fillStyle = "#3F5145"; ctx.font = "700 34px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText("变化提示", 72, secY + 40);
  ctx.fillStyle = "#7A8278"; ctx.font = "26px 'Noto Sans SC', 'PingFang SC', sans-serif";
  secY = wrapText(ctx, readable.changeHint, 72, secY + 80, width - 144, 38, 6);

  // 给你的建议 — 暖色高亮
  ctx.fillStyle = "#3F5145"; ctx.font = "700 34px 'Noto Serif SC', 'Songti SC', serif";
  ctx.fillText("给你的建议", 72, secY + 40);
  ctx.fillStyle = "#7A8278"; ctx.font = "28px 'Noto Sans SC', 'PingFang SC', sans-serif";
  secY = wrapText(ctx, readable.deepReading.advice || "", 72, secY + 80, width - 144, 40, 4);

  const boxTop = secY + 20;
  ctx.fillStyle = "rgba(111,127,110,0.06)";
  roundRect(ctx, 72, boxTop, width - 144, 100, 16); ctx.fill();
  ctx.fillStyle = "#A8AEA4"; ctx.font = "22px 'Noto Sans SC', 'PingFang SC', sans-serif";
  wrapText(ctx, "结果仅作为自我观察、情绪整理与决策参考，不构成现实预测或重大决策建议。", 96, boxTop + 36, width - 192, 34, 2);

  return canvas;
}

async function downloadShareCard() {
  const canvas = generateCardCanvas();
  if (!canvas) return;
  const url = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url; link.download = `一念成卦-${currentRecord.main.name}.png`;
  document.body.appendChild(link); link.click(); link.remove();
  showToast("卡片已下载。");
}

async function shareCardImage() {
  const canvas = generateCardCanvas();
  if (!canvas) return;
  canvas.toBlob(async (blob) => {
    if (!blob) { showToast("生成图片失败，请重试。"); return; }
    const file = new File([blob], `一念成卦-${currentRecord.main.name}.png`, { type: "image/png" });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: `一念成卦：${currentRecord.main.name}`, files: [file] });
        return;
      } catch {}
    }
    // 回退：复制文字
    var readable = buildReadableResult(currentRecord.profile, currentRecord.main, currentRecord.changed);
    var text = [
      "一念成卦", currentRecord.question ? "问题：" + currentRecord.question : "问题：通用状态",
      "本卦：" + currentRecord.main.name + "  " + readable.oracleLine,
      "互卦：" + currentRecord.mutual.name, "变卦：" + currentRecord.changed.name,
      "", readable.currentState, "", readable.changeHint,
      "", "【给你的建议】" + (readable.deepReading.advice || "")
    ].join("\n");
    try { await navigator.clipboard.writeText(text); showToast("分享文字已复制。"); }
    catch { showToast("无法分享，请使用下载功能。"); }
  }, "image/png");
}

function bindShareSheetEvents() {
  $("shareSheetClose").addEventListener("click", hideShareSheet);
  $("shareCancelBtn").addEventListener("click", hideShareSheet);
  $("shareOverlay").addEventListener("click", (e) => {
    if (e.target === $("shareOverlay")) hideShareSheet();
  });
  $("shareDownloadBtn").addEventListener("click", () => { haptic(); downloadShareCard(); });
  $("shareImageBtn").addEventListener("click", () => { haptic(); shareCardImage(); });
  $("shareSaveRecordBtn").addEventListener("click", () => { haptic(); toggleStar(); hideShareSheet(); });
}
function drawHexagram(ctx, lines, x, y, w, movingLine) {
  const lh = 14, lineGap = 24;
  // 阴爻比例与 CSS hex-line.yin 一致：两段各 41.25%，间距 17.5%
  const segW = w * 0.4125;
  const segGap = w * 0.175;
  for (let si = lines.length - 1, row = 0; si >= 0; si -= 1, row += 1) {
    const top = y + row * (lh + lineGap);
    const moving = si === movingLine - 1;
    ctx.fillStyle = moving ? "#B97868" : "#6F7F6E";
    if (lines[si] === 1) {
      roundRect(ctx, x, top, w, lh, 8); ctx.fill();
    } else {
      roundRect(ctx, x, top, segW, lh, 8); ctx.fill();
      roundRect(ctx, x + segW + segGap, top, segW, lh, 8); ctx.fill();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y); ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius); ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius); ctx.closePath();
}

function countTextLines(ctx, text, maxW) {
  let count = 1, line = "";
  for (const ch of String(text)) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line) { count++; line = ch; }
    else { line = test; }
  }
  return count;
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const chars = String(text).split("");
  let line = "", lc = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxW && line) {
      lc += 1;
      if (lc >= maxLines) { ctx.fillText(`${line.slice(0, Math.max(0, line.length - 1))}…`, x, y); return y + lh; }
      ctx.fillText(line, x, y); line = chars[i]; y += lh;
    } else { line = test; }
  }
  if (line) { ctx.fillText(line, x, y); y += lh; }
  return y;
}

// ── Toast ──
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

// ── AI 密钥复制 ──
function generateCopyTextForAI() {
  if (!currentRecord) return "";

  const r = currentRecord;
  const question = r.question || "未填写问题";

  const modeLabel = { coin: "抛币起卦", dice: "摇骰起卦", manual: "数字起卦", daily: "今日一卦", random: "随机起卦" };
  const modeText = modeLabel[r.mode] || r.mode || "未记录";

  const mainUpper = TRIGRAMS[r.main.upperId];
  const mainLower = TRIGRAMS[r.main.lowerId];
  const upperName = mainUpper ? `${mainUpper.name}（${mainUpper.nature}）` : "未记录";
  const lowerName = mainLower ? `${mainLower.name}（${mainLower.nature}）` : "未记录";

  const line = LINE_STAGES[r.movingLine];
  const lineName = line ? line.name : String(r.movingLine || "未记录");

  const rawSources = r.sources || {};

  return `【起卦说明】
这是一次基于梅花易数逻辑生成的卦象结果。用户问题仅作为解读背景，不参与卦象生成。

【用户问题】
${question}

【起卦方式】
${modeText}

【排盘结果】
本卦：${r.main.name || "未记录"}
互卦：${r.mutual.name || "未记录"}
变卦：${r.changed.name || "未记录"}
上卦：${upperName}
下卦：${lowerName}
动爻：${lineName}

【原始取数】
upperId：${r.upperId ?? "未记录"}
lowerId：${r.lowerId ?? "未记录"}
movingLine：${r.movingLine ?? "未记录"}
rawSources：${JSON.stringify(rawSources, null, 2)}

【解读要求】
请根据本卦、互卦、变卦与动爻，对这件事进行详细解读。
请注意：用户问题只能作为解读背景，不代表它参与了卦象生成。
请不要堆砌专业术语，不要恐吓，不要绝对化判断，也不要写成玄学鸡汤。
请使用清醒、温和、接地气的语言输出，像一个理性但懂易理的朋友在解释局势。

请按以下结构输出：
1. 卦象解读：解释本卦呈现的当前局势。
2. 变化提示：结合动爻和变卦，说明事情的关键变化点。
3. 行动建议：给出一个具体、现实、可执行的建议。

字数建议：600–1000 字。`;
}

function copyAIKey() {
  const prompt = generateCopyTextForAI();
  if (!prompt) return;

  // 优先 Clipboard API，Android 部分浏览器不支持则降级 execCommand
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(prompt).then(() => {
      showAIKeyModal();
    }).catch(() => {
      fallbackCopy(prompt);
    });
  } else {
    fallbackCopy(prompt);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  ta.style.top = "-9999px";
  ta.setAttribute("readonly", "");
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    var ok = document.execCommand("copy");
    if (ok) { showAIKeyModal(); }
    else { showToast("复制失败，请长按选中文字后手动复制。"); }
  } catch (e) {
    showToast("复制失败，请长按选中文字后手动复制。");
  }
  document.body.removeChild(ta);
}

function showAIKeyModal() {
  // Remove existing modal if any
  const existing = document.querySelector(".ai-key-overlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.className = "ai-key-overlay";

  overlay.innerHTML = `
    <div class="ai-key-dialog">
      <div class="ai-key-dialog-icon">✦</div>
      <h3 class="ai-key-dialog-title">卦象密钥已复制</h3>
      <p class="ai-key-dialog-desc">可发送给其他 AI 深解此卦。</p>
      <p class="ai-key-dialog-sub">包含本卦、互卦、变卦、动爻与起卦方式。</p>
      <div class="ai-key-dialog-actions">
        <button class="ai-key-dialog-btn primary" id="aiKeyDismissBtn">知道了</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Animate in
  requestAnimationFrame(() => {
    overlay.classList.add("show");
    overlay.querySelector(".ai-key-dialog").classList.add("show");
  });

  // Dismiss handlers
  const dismiss = () => {
    overlay.classList.remove("show");
    overlay.querySelector(".ai-key-dialog").classList.remove("show");
    setTimeout(() => overlay.remove(), 300);
  };

  overlay.querySelector("#aiKeyDismissBtn").addEventListener("click", dismiss);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) dismiss();
  });
}

function openDetailView(hex) {
  const upper = TRIGRAMS[hex.upperId];
  const lower = TRIGRAMS[hex.lowerId];
  const texts = HEXAGRAM_TEXTS[hex.name];
  const profile = HEXAGRAM_PROFILES[hex.name];

  $("detailTitle").textContent = hex.name;
  $("detailHexName").textContent = hex.name;
  renderLines($("detailLines"), hex.lines, 0);
  $("detailLines").classList.add("clickable");

  // 上下卦信息
  const triTarget = $("detailTrigrams");
  triTarget.innerHTML = "";
  [
    `上卦 ${upper.symbol} ${upper.name}${upper.nature}`,
    `下卦 ${lower.symbol} ${lower.name}${lower.nature}`,
    `${upper.element}/${lower.element}`
  ].forEach((item) => {
    const chip = document.createElement("span");
    chip.textContent = item;
    triTarget.appendChild(chip);
  });

  // 卦辞/彖辞/大象
  if (texts) {
    $("detailJudgment").textContent = texts.judgment || "（无）";
    $("detailTuan").textContent = texts.tuan || "（无）";
    $("detailImage").textContent = texts.image || "（无）";
  } else {
    $("detailJudgment").textContent = "（暂无卦辞数据）";
    $("detailTuan").textContent = "（暂无彖辞数据）";
    $("detailImage").textContent = "（暂无大象数据）";
  }

  // 关键词 + 卦象解读 + 变化提示
  if (profile) {
    renderKeywordsTo($("detailKeywords"), profile.keywords);
    $("detailAnalysis").textContent = profile.hexagramReading || profile.analysis || profile.theme || "";
    $("detailAdvice").textContent = profile.changeHint
      ? `${profile.changeHint}\n\n【今日微行动】"${profile.microAction ? profile.microAction.action : ""}" — ${profile.microAction ? profile.microAction.reason : ""}`
      : (profile.advice || "");
  } else {
    $("detailKeywords").innerHTML = "";
    $("detailAnalysis").textContent = "暂无解读数据。";
    $("detailAdvice").textContent = "请参考卦辞和爻辞进行理解。";
  }

  // 爻线点击事件（跳转爻辞详情）
  const linesContainer = $("detailLines");
  linesContainer.querySelectorAll(".hex-line").forEach((lineEl, visualIdx) => {
    const linePos = 6 - visualIdx; // 从初爻(1)到上爻(6)
    lineEl.addEventListener("click", (e) => {
      e.stopPropagation();
      openLineDetailView(hex, linePos);
    });
  });

  showView("detail");
}

function openLineDetailView(hex, linePos) {
  const lineData = LINE_TEXTS[hex.name] ? LINE_TEXTS[hex.name][linePos] : null;
  const stageInfo = LINE_STAGES[linePos];
  const lineValue = hex.lines[linePos - 1]; // 0=阴, 1=阳

  $("lineDetailTitle").textContent = `${hex.name} · ${stageInfo.name}`;
  $("lineDetailMeta").textContent = `第${linePos}爻 · ${lineValue ? "阳爻 (—)" : "阴爻 (- -)"}`;

  // 显示单条爻线
  const lineTarget = $("lineDetailSingleLine");
  lineTarget.innerHTML = "";
  const el = document.createElement("span");
  el.className = `hex-line ${lineValue ? "yang" : "yin"}`;
  lineTarget.appendChild(el);

  // 爻辞和小象
  if (lineData) {
    $("lineDetailText").textContent = lineData.text || "（无）";
    $("lineDetailXiaoxiang").textContent = lineData.xiaoxiang || "（无）";
  } else {
    $("lineDetailText").textContent = "（暂无爻辞数据）";
    $("lineDetailXiaoxiang").textContent = "（暂无小象数据）";
  }

  // 爻位解读
  $("lineDetailStage").textContent = stageInfo ? stageInfo.stage : "";
  $("lineDetailAdvice").textContent = stageInfo ? (stageInfo.nuance || "") : "";

  showView("line-detail");
}

function refreshProfileStats() {
  const records = readHistory();
  $("statSaved").textContent = records.length;

  // 累计起卦用 localStorage 计数
  let total = parseInt(localStorage.getItem("mhys_total_count") || "0", 10);
  $("statTotal").textContent = Math.min(total, 999);

  // 本周起卦用独立周计数器
  const weekKey = getWeekKey();
  const weekCount = parseInt(localStorage.getItem(weekKey) || "0", 10);
  $("statWeek").textContent = Math.min(weekCount, 999);
}

function exportHistoryData() {
  const records = readHistory();
  if (!records.length) { showToast("暂无记录可导出。"); return; }
  const json = JSON.stringify(records, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "一念成卦_记录备份.json";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast("记录已导出。");
}

function showGuideModal() {
  var overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.45);display:grid;place-items:center;";
  var card = document.createElement("div");
  card.style.cssText = "background:#F4F1E8;border-radius:20px;padding:24px;max-width:320px;width:calc(100% - 40px);max-height:70vh;overflow-y:auto;box-shadow:0 16px 40px rgba(0,0,0,0.2);";
  card.innerHTML = '<h3 style="margin:0 0 12px;font-family:\'Noto Serif SC\',\'Songti SC\',serif;color:#8B4A38;font-size:18px;">使用说明</h3>' +
    '<div style="font-size:14px;line-height:2;color:#7A8278;">' +
      '<p><b style="color:#26332D;">什么是数字起卦</b><br>把数字转译为八卦与动爻。卦数取八，爻数取六。</p>' +
      '<p><b style="color:#26332D;">本卦·互卦·变卦</b><br>本卦看当下状态，互卦看内部结构，变卦看调整方向。</p>' +
      '<p><b style="color:#26332D;">动爻位置</b><br>初爻：事情端倪，小步试探。<br>二爻三爻：关系磨合，辨清位置。<br>四爻五爻：外部条件，校准策略。<br>上爻：变化收束，复盘止损。</p>' +
    '</div>' +
    '<button id="guideCloseBtn" style="margin-top:16px;width:100%;min-height:44px;border-radius:12px;border:1px solid rgba(90,110,95,0.2);background:rgba(111,127,110,0.06);font-size:15px;color:#3F5145;cursor:pointer;">关闭</button>';
  overlay.appendChild(card);
  overlay.addEventListener("click", function(e) { if (e.target === overlay) overlay.remove(); });
  card.querySelector("button").addEventListener("click", function() { overlay.remove(); });
  document.body.appendChild(overlay);
}

function resetHomeView() {
  // 首页重置（如有需要在此补充）
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// ── Profile: 农历月令 + 干支 + 六爻卦象 ──
const GAN = ["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
const ZHI = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];

function getYearGanZhi(year) {
  const offset = (year - 4) % 60;
  return GAN[offset % 10] + ZHI[offset % 12];
}

function getMonthGanZhi(year, month) {
  const yearGanIdx = (year - 4) % 10;
  // Month branch (approximate solar terms): Jan->丑, Feb->寅, Mar->卯, Apr->辰, May->巳, Jun->午, Jul->未, Aug->申, Sep->酉, Oct->戌, Nov->亥, Dec->子
  const monthZhiIdx = [1,2,3,4,5,6,7,8,9,10,11,0][month - 1];
  // Year-stem to first-month-stem mapping: 甲己年寅月丙(2), 乙庚年寅月戊(4), 丙辛年寅月庚(6), 丁壬年寅月壬(8), 戊癸年寅月甲(0)
  const monthStemBase = [2,4,6,8,0][Math.floor(yearGanIdx / 2)];
  // The offset from 寅月(zhiIdx=2) to current month
  const offset = (monthZhiIdx - 2 + 12) % 12;
  const monthGanIdx = (monthStemBase + offset) % 10;
  return `建${ZHI[monthZhiIdx]}月 ${GAN[monthGanIdx]}${ZHI[monthZhiIdx]}`;
}

function refreshProfileDisplay() {
  const now = new Date();
  const yearGZ = getYearGanZhi(now.getFullYear());
  const monthGZ = getMonthGanZhi(now.getFullYear(), now.getMonth() + 1);

  // Update lunar info display
  const lunarEl = document.getElementById("profileLunarInfo");
  if (lunarEl) {
    lunarEl.innerHTML = `<span class="ganzhi-chip">${yearGZ}年</span><span class="ganzhi-chip">${monthGZ}</span>`;
  }

  // Render last hexagram icon
  const hexIconEl = document.getElementById("profileHexIcon");
  if (hexIconEl) {
    const records = readHistory();
    if (records.length > 0) {
      const lastRecord = records[0];
      const lines = lastRecord.main.lines;
      hexIconEl.innerHTML = "";
      for (let i = lines.length - 1; i >= 0; i--) {
        const line = document.createElement("span");
        line.className = `mini-hex-line ${lines[i] ? "yang" : "yin"}`;
        hexIconEl.appendChild(line);
      }
      hexIconEl.style.display = "";
    } else {
      hexIconEl.style.display = "none";
    }
  }
}

document.addEventListener("DOMContentLoaded", init);