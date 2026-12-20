// 一念成卦 — 静心倒计时模块
const Countdown = (() => {
  const DURATION = 3; // 倒计时秒数
  const PROMPTS = [
    "深呼吸，放松身心",
    "让思绪慢慢沉淀",
    "心静则象明",
    "不必急于求成",
    "感受此刻的平静",
    "放下对结果的期待",
    "以数观心，借象明事",
    "万物皆有其时"
  ];

  let timer = null;
  let remaining = DURATION;
  let currentPromptIdx = 0;
  let container = null;
  let onComplete = null;
  let onSkip = null;

  function init({ containerId, onComplete: done, onSkip: skip }) {
    container = document.getElementById(containerId);
    onComplete = done;
    onSkip = skip;
    buildUI();
  }

  function buildUI() {
    if (!container) return;
    container.innerHTML = `
      <div class="countdown-wrap">
        <div class="ink-wash-circle" id="countdownCircle">
          <div class="ink-wash-aura"></div>
          <div class="ink-wash-aura secondary"></div>
          <div class="countdown-number" id="countdownNumber">${DURATION}</div>
        </div>
        <p class="countdown-prompt" id="countdownPrompt">${PROMPTS[0]}</p>
        <button class="countdown-skip" id="countdownSkip" type="button">跳过 ›</button>
      </div>
    `;

    document.getElementById("countdownSkip").addEventListener("click", () => {
      stop();
      if (onSkip) onSkip();
    });
  }

  function start() {
    if (!container) return;
    remaining = DURATION;
    currentPromptIdx = 0;

    const numberEl = document.getElementById("countdownNumber");
    const promptEl = document.getElementById("countdownPrompt");
    const circleEl = document.getElementById("countdownCircle");

    if (numberEl) numberEl.textContent = remaining;
    if (circleEl) circleEl.style.setProperty("--ink-progress", "0");

    timer = setInterval(() => {
      remaining--;
      if (numberEl) numberEl.textContent = remaining;

      // 更新水墨扩散进度 (CSS 变量驱动)
      if (circleEl) {
        const progress = (DURATION - remaining) / DURATION;
        circleEl.style.setProperty("--ink-progress", String(progress));
      }

      // 每 2 秒切换提示语
      if ((DURATION - remaining) % 2 === 0 && remaining > 0) {
        currentPromptIdx = (currentPromptIdx + 1) % PROMPTS.length;
        if (promptEl) {
          promptEl.style.opacity = "0";
          setTimeout(() => {
            promptEl.textContent = PROMPTS[currentPromptIdx];
            promptEl.style.opacity = "1";
          }, 300);
        }
      }

      if (remaining <= 0) {
        stop();
        if (onComplete) onComplete();
      }
    }, 1000);
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function destroy() {
    stop();
    if (container) container.innerHTML = "";
    container = null;
  }

  return { init, start, stop, destroy };
})();
