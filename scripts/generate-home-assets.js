// 一念成卦 — 首页视觉素材生成脚本
// 用法: OPENAI_API_KEY=sk-xxx node scripts/generate-home-assets.js
// 依赖: npm install openai (已在 server/node_modules 中)

const fs = require("fs");
const path = require("path");

const OUTPUT_DIR = path.resolve(__dirname, "../scr/visual");

// 确保目录存在
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const ASSETS = [
  {
    name: "home_bottom_landscape.png",
    prompt: "A horizontal decorative bottom-scene asset for a mobile app homepage (1200x600px), in a soft new-Chinese healing ink-wash style. Misty pale green mountains in the background, calm water surface in the middle, subtle ripples, lotus leaves and one or two delicate pale pink lotus flowers near the lower edge. Airy fog between layers, elegant negative space, rice-paper texture feeling, soft watercolor and ink wash, calm and minimal, no text, no people, muted sage green #6F7F6E and warm off-white #F4F1E8 tones, designed as a bottom atmosphere layer for a mobile UI.",
    size: "1792x1024",
  },
  {
    name: "card_lotus_corner.png",
    prompt: "A small decorative corner asset for the bottom-right corner of a UI card (600x400px), with one delicate pale pink lotus flower, one muted green lotus leaf, and very subtle water ripple details. Transparent background implied. Soft watercolor ink wash style, elegant and minimal, healing oriental aesthetic, muted sage green and pale cinnabar pink tones #E8C7BD, no text, no people, transparent-friendly composition suitable for PNG export.",
    size: "1024x1024",
  },
  {
    name: "home_bottom_ripples.png",
    prompt: "A transparent overlay asset of soft water ripples (1200x300px), minimal and elegant, pale gray-green and off-white, subtle oriental ink-wash aesthetic. Very light and airy, just delicate horizontal ripple lines and faint circular water rings, no mountains, no lotus, no objects, no text, transparent background, designed as a UI overlay to add water texture.",
    size: "1792x1024",
  },
  {
    name: "home_bottom_mist.png",
    prompt: "A transparent mist overlay asset for a mobile UI (1200x400px), airy and soft fog, subtle layered mist bands, light and scattered across the canvas, not dense or blocky, elegant oriental healing aesthetic. Very pale sage-green tinted fog, mostly transparent with gentle wisps near the bottom third, no objects, no text, no landscape, pure atmospheric mist overlay.",
    size: "1792x1024",
  },
];

async function generate() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("ERROR: OPENAI_API_KEY environment variable is required.");
    console.error("Usage: OPENAI_API_KEY=sk-xxx node scripts/generate-home-assets.js");
    process.exit(1);
  }

  // 动态 import OpenAI
  let OpenAI;
  try {
    const mod = await import("openai");
    OpenAI = mod.default;
  } catch {
    console.error("ERROR: 'openai' package not found. Run: npm install openai");
    process.exit(1);
  }

  const openai = new OpenAI({ apiKey });

  for (const asset of ASSETS) {
    const outPath = path.join(OUTPUT_DIR, asset.name);
    if (fs.existsSync(outPath)) {
      console.log(`SKIP (exists): ${outPath}`);
      continue;
    }

    console.log(`Generating: ${asset.name} ...`);
    try {
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: asset.prompt,
        n: 1,
        size: asset.size,
        quality: "hd",
        response_format: "url",
      });

      const imageUrl = response.data[0].url;
      if (!imageUrl) throw new Error("No image URL returned");

      // 下载图片
      const imageRes = await fetch(imageUrl);
      if (!imageRes.ok) throw new Error(`Download failed: ${imageRes.status}`);
      const buffer = Buffer.from(await imageRes.arrayBuffer());
      fs.writeFileSync(outPath, buffer);
      console.log(`DONE: ${outPath} (${(buffer.length / 1024).toFixed(1)} KB)`);
    } catch (err) {
      console.error(`FAILED: ${asset.name} — ${err.message}`);
    }
  }

  console.log("\nGenerated:");
  ASSETS.forEach((a) => {
    const p = path.join(OUTPUT_DIR, a.name);
    if (fs.existsSync(p)) console.log(`- ${p}`);
  });
}

generate();
