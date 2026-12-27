/**
 * 春日胶卷电脑横版：先在浅色纸面上把黑色胶卷摊开，
 * 再落到参考图那种倾斜双胶片的明亮构图。
 */

export const PHOTO_FILES = [
  "屋顶蓝天-抬手比耶.png",
  "花田雪山-张开双臂.png",
  "紫藤花下-闭眼闻花.png",
  "城市公园-橙红日落.png",
  "青山碧湖-湖岸码头.png",
  "湖面-荷叶与倒影.png",
  "苏州园林-池塘小船倒影.png",
  "苏州园林-秋日飞檐与灯笼.png",
  "古亭廊下-竹影宫灯.png",
  "河上乌篷船-红灯笼.png",
  "外滩夜景-江边背影.png",
  "车内自拍-金发南瓜贴纸.png",
  "万圣节-红发狐耳双人合影.png",
  "醒狮前-五人新春合影.png",
];

export const CAPTIONS = [
  "蓝天把勇气轻轻托起来",
  "走进风里，也走进花田",
  "闭上眼，闻到整个春天",
  "日落把公园染成橘子色",
  "湖岸还留着夏天的码头",
  "湖水把绿荫，轻轻收进怀里",
  "小船停在园林的水面上",
  "飞檐和灯笼记住了秋日",
  "廊下竹影，一盏宫灯",
  "小船悠悠，摇进红灯笼里",
  "江边背影望向夜色",
  "车窗里也有小小节日",
  "那一晚，我们都换了模样",
  "醒狮前面，新的一年到了",
];

const W = 1920;
const H = 1080;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function ease(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("无法读取 " + src));
    img.src = src;
  });
}

export async function loadDefaultPhotos() {
  const images = [];
  for (const name of PHOTO_FILES) {
    images.push(await loadImage("../年终照片集合/" + encodeURIComponent(name)));
  }
  return images;
}

export async function loadUploadedPhotos(files) {
  const images = [];
  for (const file of files) {
    images.push(await loadImage(URL.createObjectURL(file)));
  }
  return images;
}

function innerPhoto(img) {
  return {
    sx: img.width * 0.1,
    sy: img.height * 0.07,
    sw: img.width * 0.8,
    sh: img.height * 0.58,
  };
}

function drawCover(ctx, img, x, y, w, h, useInner) {
  const src = useInner
    ? innerPhoto(img)
    : { sx: 0, sy: 0, sw: img.width, sh: img.height };
  const scale = Math.max(w / src.sw, h / src.sh);
  const dw = src.sw * scale;
  const dh = src.sh * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, src.sx, src.sy, src.sw, src.sh, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSpringPaper(ctx, time, spring) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#e6eef6");
  g.addColorStop(0.5, "#d5e2ef");
  g.addColorStop(1, "#e2eaf4");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.22 * spring;
  for (let i = 0; i < 22; i += 1) {
    const x = ((i * 173 + time * 16) % (W + 80)) - 40;
    const y = 70 + ((i * 97 + time * 9) % (H - 120));
    ctx.fillStyle = i % 2 ? "#efb39d" : "#c5d7a4";
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 7, i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = "rgba(90, 78, 52, 0.04)";
  for (let i = 0; i < 240; i += 1) {
    ctx.fillRect((i * 83) % W, (i * 47) % H, 1.4, 1.4);
  }
}

function drawSprockets(ctx, x, y, w, h) {
  ctx.fillStyle = "#e6eef6";
  const holeW = 13;
  const holeH = 16;
  for (let hx = x + 16; hx < x + w - 16; hx += 26) {
    roundRect(ctx, hx, y + 9, holeW, holeH, 3);
    ctx.fill();
    roundRect(ctx, hx, y + h - 25, holeW, holeH, 3);
    ctx.fill();
  }
}

const CAN = { x: 132, top: 404, w: 236, h: 430 };

function drawCanister(ctx, spin) {
  const { x, top, w, h } = CAN;
  const cx = x + w / 2;
  const bodyY = top + 34;
  const bodyH = h - 64;
  const ink = "#1c1a17";

  ctx.save();
  ctx.fillStyle = "rgba(60, 48, 30, 0.16)";
  ctx.beginPath();
  ctx.ellipse(cx + 18, top + h + 14, w * 0.62, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 顶部卷轴旋钮，随胶卷拉出而转动
  ctx.fillStyle = "#121212";
  roundRect(ctx, cx - 34, top - 40, 68, 44, 6);
  ctx.fill();
  ctx.save();
  roundRect(ctx, cx - 34, top - 40, 68, 44, 6);
  ctx.clip();
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  for (let i = -1; i < 9; i += 1) {
    const rx = cx - 34 + ((i * 9 + spin * 60) % 72 + 72) % 72;
    ctx.fillRect(rx, top - 40, 3, 44);
  }
  ctx.restore();
  ctx.fillStyle = "#2a2a2a";
  ctx.beginPath();
  ctx.ellipse(cx, top - 40, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 胶卷出片口
  ctx.fillStyle = "#151515";
  roundRect(ctx, x + w - 14, bodyY + 22, 34, bodyH - 44, 8);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fillRect(x + w + 8, bodyY + 34, 4, bodyH - 68);

  // 罐身标签
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, bodyY, w, bodyH);
  ctx.clip();
  ctx.fillStyle = "#f1e8d0";
  ctx.fillRect(x, bodyY, w, bodyH);
  ctx.fillStyle = "#86a874";
  ctx.fillRect(x, bodyY, w, 88);
  ctx.fillRect(x, bodyY + bodyH - 70, w, 70);
  ctx.fillStyle = "#e58f74";
  ctx.fillRect(x, bodyY + 88, w, 6);
  ctx.fillRect(x, bodyY + bodyH - 76, w, 6);

  ctx.textAlign = "center";
  ctx.fillStyle = "#fbf6e8";
  ctx.font = "46px 'Snell Roundhand', 'Brush Script MT', cursive";
  ctx.fillText("Spring", cx, bodyY + 60);

  ctx.fillStyle = "#9c7f33";
  ctx.font = "bold 74px Didot, Georgia, serif";
  ctx.fillText("2026", cx, bodyY + 186);
  ctx.fillStyle = "#4b5a44";
  ctx.font = "600 15px Georgia, serif";
  ctx.fillText("COLOR  FILM  ·  ISO 200", cx, bodyY + 222);
  ctx.strokeStyle = "rgba(75, 90, 68, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 34, bodyY + 240);
  ctx.lineTo(x + w - 34, bodyY + 240);
  ctx.stroke();
  ctx.fillStyle = "#7b8474";
  ctx.font = "italic 15px Georgia, serif";
  ctx.fillText("a year of little moments", cx, bodyY + 266);

  ctx.fillStyle = "#fbf6e8";
  ctx.font = "600 16px Georgia, serif";
  ctx.fillText("DAILY SHARE  ·  135-24", cx, bodyY + bodyH - 28);

  // 圆柱高光与暗部
  const shade = ctx.createLinearGradient(x, 0, x + w, 0);
  shade.addColorStop(0, "rgba(30, 22, 10, 0.34)");
  shade.addColorStop(0.16, "rgba(30, 22, 10, 0.04)");
  shade.addColorStop(0.3, "rgba(255, 255, 255, 0.34)");
  shade.addColorStop(0.42, "rgba(255, 255, 255, 0)");
  shade.addColorStop(0.82, "rgba(30, 22, 10, 0.08)");
  shade.addColorStop(1, "rgba(30, 22, 10, 0.4)");
  ctx.fillStyle = shade;
  ctx.fillRect(x, bodyY, w, bodyH);
  ctx.restore();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, bodyY, w, bodyH);

  // 上下金属盖
  for (const [cy, ch] of [[top, 38], [top + h - 34, 38]]) {
    const cap = ctx.createLinearGradient(x - 10, 0, x + w + 10, 0);
    cap.addColorStop(0, "#0e0e0e");
    cap.addColorStop(0.3, "#4a4a4a");
    cap.addColorStop(0.45, "#1c1c1c");
    cap.addColorStop(1, "#0b0b0b");
    ctx.fillStyle = cap;
    roundRect(ctx, x - 10, cy, w + 20, ch, 10);
    ctx.fill();
  }
  ctx.restore();
}

function drawUnroll(ctx, images, progress) {
  const p = clamp(progress, 0, 1);
  const stripH = 292;
  const stripY = 474;
  const startX = CAN.x + CAN.w + 6;
  const laid = lerp(220, 1640, ease(p));

  ctx.save();
  ctx.shadowColor = "rgba(40, 32, 22, 0.22)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#151515";
  ctx.fillRect(startX, stripY, laid, stripH);
  ctx.restore();
  drawSprockets(ctx, startX, stripY, laid, stripH);

  const frameW = 250;
  const frameH = 188;
  const gap = 18;
  images.forEach((frame, index) => {
    const x = startX + 36 + index * (frameW + gap);
    if (x + frameW > startX + laid - 20) return;
    ctx.fillStyle = "#0d0d0d";
    ctx.fillRect(x, stripY + 52, frameW, frameH);
    drawCover(ctx, frame.img, x + 4, stripY + 56, frameW - 8, frameH - 8, frame.inner);
  });

  drawCanister(ctx, ease(p) * 6);
}

function drawFilmRow(ctx, images, y, tilt, scroll, rowOffset, mark = -1, time = 0) {
  ctx.save();
  ctx.translate(W / 2, y);
  ctx.rotate(tilt);
  const frameW = 392;
  const frameH = 248;
  const stripH = 328;
  const pitch = frameW + 16;
  const span = 2800;
  ctx.fillStyle = "#141414";
  ctx.fillRect(-span, -stripH / 2, span * 2, stripH);
  drawSprockets(ctx, -span, -stripH / 2, span * 2, stripH);

  ctx.fillStyle = "rgba(244, 239, 230, 0.78)";
  ctx.font = "16px sans-serif";
  ctx.fillText("PFRM     C-400     16     SPRING", -860, -stripH / 2 + 26);

  const loop = images.length * pitch;
  if (!loop) {
    ctx.restore();
    return;
  }
  images.forEach((frame, index) => {
    let x = index * pitch - (scroll % loop) + rowOffset;
    while (x < -span) x += loop;
    while (x > span) x -= loop;
    for (let copy = -1; copy <= 1; copy += 1) {
      const fx = x + copy * loop;
      ctx.fillStyle = "#0f0f0f";
      ctx.fillRect(fx, -frameH / 2, frameW, frameH);
      drawCover(ctx, frame.img, fx + 6, -frameH / 2 + 6, frameW - 12, frameH - 12, frame.inner);
      if (index === mark && fx > -frameW && fx < frameW) {
        // 正对中间的这一格：暖金描边 + 柔光，握拳放大的就是它
        ctx.save();
        ctx.shadowColor = "rgba(255, 200, 90, 0.9)";
        ctx.shadowBlur = 26 + Math.sin(time * 4) * 8;
        ctx.strokeStyle = "#f6c95c";
        ctx.lineWidth = 7;
        ctx.strokeRect(fx - 4, -frameH / 2 - 4, frameW + 8, frameH + 8);
        ctx.restore();
      }
    }
  });
  ctx.restore();
}

function drawFocusCard(ctx, img, caption, amount, index) {
  if (amount <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = amount;
  ctx.fillStyle = "rgba(58, 50, 38, 0.26)";
  ctx.fillRect(0, 0, W, H);

  const cardW = 560;
  const cardH = 860;
  const x = (W - cardW) / 2;
  const y = 96;
  ctx.shadowColor = "rgba(50, 40, 24, 0.28)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#f7f1e4";
  roundRect(ctx, x, y, cardW, cardH, 20);
  ctx.fill();
  ctx.shadowBlur = 0;
  drawCover(ctx, img, x + 28, y + 28, cardW - 56, 640, false);
  ctx.fillStyle = "#3d4a3a";
  if (caption) {
    ctx.font = `34px ${WARM}`;
    ctx.fillText(caption, x + 36, y + 726);
  }
  ctx.fillStyle = "#a3a796";
  ctx.font = "18px 'Songti SC', serif";
  ctx.fillText(`No.${String(index + 1).padStart(2, "0")}  ·  2026`, x + 36, caption ? y + 770 : y + 730);
  ctx.restore();
}

function drawTitles(ctx, slogan, phase) {
  ctx.save();
  ctx.fillStyle = "rgba(61, 74, 58, 0.92)";
  ctx.font = "30px 'Snell Roundhand', 'Songti SC', serif";
  ctx.fillText("Daily Share.", 78, 86);
  ctx.font = "18px 'Songti SC', serif";
  ctx.fillStyle = "#7b8474";
  ctx.fillText("2026  SPRING FILM", 82, 116);

  if (phase === "reel") {
    ctx.font = `54px ${WARM}`;
    ctx.fillStyle = "#3f4d3c";
    ctx.fillText(slogan, 610, 548);
    ctx.font = "22px 'Songti SC', serif";
    ctx.fillStyle = "#7d8674";
    ctx.fillText("Record life fragments", 820, 586);
  }
  ctx.restore();
}

const END_LEN = 11.4;

function easeOutBack(t) {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

function rand(i) {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
}

function drawStamp(ctx, x, y, k, fade) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  const press = lerp(1.25, 1, 1 - Math.pow(1 - k, 3));
  ctx.scale(press, press);
  ctx.globalAlpha = 0.82 * Math.min(1, k * 1.6) * fade;
  ctx.strokeStyle = "#b8473a";
  ctx.fillStyle = "#b8473a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 67, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "600 14px Georgia, serif";
  ctx.fillText("SPRING  FILM", 0, -32);
  ctx.font = "bold 42px Didot, Georgia, serif";
  ctx.fillText("2026", 0, 14);
  ctx.font = "600 14px Georgia, serif";
  ctx.fillText("—  FIN  —", 0, 42);
  ctx.restore();
}

// 结尾：照片墙回顾 → 标语逐字浮现 → 盖章 → 漏光转场 → 2026 翻到 2027 的新年祝福
function drawEnding(ctx, frames, slogan, closing, t, time, fwTriggers) {
  const out = ease(clamp((t - 5.4) / 1.0, 0, 1));
  if (out < 1) {
    ctx.save();
    ctx.translate(0, -140 * out);
    drawRecap(ctx, frames, slogan, t, 1 - out);
    ctx.restore();
  }
  if (t > 6.0) drawNextYear(ctx, t - 6.0, time, frames, closing, fwTriggers);

  const leak = clamp((t - 5.0) / 1.6, 0, 1);
  if (leak > 0 && leak < 1) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lx = lerp(-400, W + 400, leak);
    const g = ctx.createRadialGradient(lx, H * 0.4, 0, lx, H * 0.4, 760);
    const a = Math.sin(leak * Math.PI) * 0.6;
    g.addColorStop(0, `rgba(255, 176, 120, ${a})`);
    g.addColorStop(0.5, `rgba(255, 130, 100, ${a * 0.4})`);
    g.addColorStop(1, "rgba(255, 130, 100, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function drawSparkle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

const STAMP_AT = 4.3;
const INTRO_END = 2.8 + 1.4 + 2.2;
const warmFont = new FontFace("KuaiLeWarm", `url(${new URL("../fonts/kuaile-warm.woff2", import.meta.url)})`);
warmFont.load().then((font) => document.fonts.add(font)).catch(() => {});
const WARM = "'KuaiLeWarm', 'Yuanti SC', 'PingFang SC', sans-serif";
const PITCH = 408;
const CLOSING_DEFAULT = "新岁启封，前路自有光芒✨";
const FLIP_AT = 1.6;
const FLIP_LEN = 0.7;
function drawNextYear(ctx, u, time, frames, closing, fwTriggers) {
  const glow = clamp(u / 1.5, 0, 1);
  ctx.save();
  const sun = ctx.createRadialGradient(W / 2, H + 160, 0, W / 2, H + 160, 1000);
  sun.addColorStop(0, `rgba(255, 214, 168, ${0.75 * glow})`);
  sun.addColorStop(0.45, `rgba(255, 228, 200, ${0.35 * glow})`);
  sun.addColorStop(1, "rgba(255, 240, 225, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2, H + 160);
  ctx.rotate(time * 0.03);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.16 * glow})`;
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1500, a, a + 0.09);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const life = (time * 0.12 + rand(i)) % 1;
    const px = 140 + rand(i + 3) * (W - 280) + Math.sin(time + i) * 14;
    const py = H - life * (H + 80);
    ctx.globalAlpha = glow * Math.sin(life * Math.PI) * 0.8;
    ctx.fillStyle = i % 3 ? "#f2c27a" : "#ffffff";
    drawSparkle(ctx, px, py, 4 + rand(i + 9) * 6);
  }
  ctx.restore();

  // 手势模式不自动放，只放双手张开时点燃的那几轮
  if (fwTriggers) fwTriggers.forEach((at) => drawFireworks(ctx, time - at, true));
  else drawFireworks(ctx, u - FLIP_AT - FLIP_LEN + 0.15);
  const art = bigYearArt(frames);
  const appear = ease(clamp((u - 0.3) / 0.8, 0, 1));
  const flip = clamp((u - FLIP_AT) / FLIP_LEN, 0, 1);
  ctx.save();
  ctx.globalAlpha = appear;
  const bs = lerp(0.84, 1, appear);
  ctx.translate(W / 2, art.base);
  ctx.scale(bs, bs);
  ctx.translate(-W / 2, -art.base);
  ctx.globalAlpha = appear * (1 - flip);
  ctx.drawImage(art.refl26, 0, 0);
  ctx.globalAlpha = appear * flip;
  ctx.drawImage(art.refl27, 0, 0);
  ctx.globalAlpha = appear;
  ctx.shadowColor = "rgba(40, 56, 76, 0.28)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  ctx.drawImage(art.head, 0, 0);
  if (flip > 0) ctx.drawImage(art.seven, 0, 0);
  if (flip < 1) {
    // 最后一位像日历一样沿顶边向上翻过去，露出下面的 7
    const c = Math.cos(ease(flip) * Math.PI);
    ctx.save();
    ctx.translate(0, art.top);
    ctx.scale(1, Math.abs(c) < 0.002 ? 0.002 : c);
    ctx.translate(0, -art.top);
    if (c < 0) ctx.globalAlpha *= clamp(1 + c * 1.2, 0, 1) * 0.6;
    ctx.drawImage(art.six, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const burst = clamp((u - FLIP_AT - FLIP_LEN + 0.1) / 1.0, 0, 1);
  if (burst > 0 && burst < 1) {
    ctx.save();
    ctx.fillStyle = "#e8b75c";
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + rand(i) * 0.3;
      const d = ease(burst) * (200 + rand(i + 5) * 100);
      ctx.globalAlpha = 1 - burst;
      drawSparkle(ctx, art.lastX + Math.cos(a) * d, art.top + art.fs * 0.36 + Math.sin(a) * d, 7 + rand(i + 2) * 7);
    }
    ctx.restore();
  }

  const line = closing;
  const chars = Array.from(line);
  const shown = Math.floor(chars.length * clamp((u - 2.9) / 1.2, 0, 1));
  ctx.save();
  ctx.textAlign = "left";
  ctx.font = `52px ${WARM}`;
  const lineW = ctx.measureText(line).width;
  ctx.fillStyle = "#34465a";
  ctx.fillText(chars.slice(0, shown).join(""), W / 2 - lineW / 2, 950);
  ctx.restore();
}

let bigCache = { frames: null, art: null };

// 参考「照片嵌字」：每个数字里填一张这一年的照片，下方带渐隐倒影
function bigYearArt(frames) {
  if (bigCache.frames === frames && bigCache.art) return bigCache.art;
  const fs = 440;
  const base = 690;
  const font = `900 ${fs}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`;
  const n = frames.length;
  const pick = (k) => frames[Math.min(n - 1, Math.floor(((k + 0.5) * n) / 5))];
  const layer = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const measure = layer().getContext("2d");
  measure.font = font;
  const gap = 26;
  const widths = ["2", "0", "2", "6"].map((d) => measure.measureText(d).width);
  const xs = [];
  let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + gap * 3) / 2;
  widths.forEach((w) => {
    xs.push(x);
    x += w + gap;
  });

  function paintDigit(target, d, dx, fr) {
    const tmp = layer();
    const t = tmp.getContext("2d");
    t.font = font;
    const w = t.measureText(d).width;
    t.fillStyle = "#000";
    t.fillText(d, dx, base);
    t.globalCompositeOperation = "source-in";
    const im = fr.img;
    const src = fr.inner
      ? { sx: im.width * 0.12, sy: im.height * 0.08, sw: im.width * 0.76, sh: im.height * 0.4 }
      : { sx: 0, sy: 0, sw: im.width, sh: im.height };
    const bw = w + 16;
    const bh = fs * 0.8;
    const sc = Math.max(bw / src.sw, bh / src.sh);
    t.drawImage(im, src.sx, src.sy, src.sw, src.sh, dx - 8 + (bw - src.sw * sc) / 2, base - fs * 0.76 + (bh - src.sh * sc) / 2, src.sw * sc, src.sh * sc);
    t.globalCompositeOperation = "source-atop";
    const sh = t.createLinearGradient(0, base - fs * 0.74, 0, base);
    sh.addColorStop(0, "rgba(255, 255, 255, 0.06)");
    sh.addColorStop(1, "rgba(20, 30, 45, 0.22)");
    t.fillStyle = sh;
    t.fillRect(dx - 8, base - fs, w + 16, fs * 1.1);
    target.getContext("2d").drawImage(tmp, 0, 0);
  }

  const head = layer();
  ["2", "0", "2"].forEach((d, i) => paintDigit(head, d, xs[i], pick(i)));
  const six = layer();
  paintDigit(six, "6", xs[3], pick(3));
  const seven = layer();
  paintDigit(seven, "7", xs[3], pick(4));

  function reflect(last) {
    const refl = layer();
    const r = refl.getContext("2d");
    r.translate(0, base * 2 + 10);
    r.scale(1, -1);
    r.drawImage(head, 0, 0);
    r.drawImage(last, 0, 0);
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.globalCompositeOperation = "destination-in";
    const mask = r.createLinearGradient(0, base + 10, 0, base + fs * 0.5);
    mask.addColorStop(0, "rgba(0, 0, 0, 0.34)");
    mask.addColorStop(1, "rgba(0, 0, 0, 0)");
    r.fillStyle = mask;
    r.fillRect(0, 0, W, H);
    return refl;
  }

  bigCache = {
    frames,
    art: {
      head,
      six,
      seven,
      refl26: reflect(six),
      refl27: reflect(seven),
      base,
      fs,
      top: base - fs * 0.73,
      lastX: xs[3] + widths[3] / 2,
    },
  };
  return bigCache.art;
}

// 参考圣诞树：先有一道升空的光，再炸开成会下垂的金色柳枝烟花，带闪烁的碎金
const FW_PALETTE = ["#f7c45a", "#e9a12c", "#e46f26", "#e5527f"];
const FW_BURSTS = [
  { x: 560, y: 200, d: 0, s: 1 },
  { x: 1360, y: 190, d: 0.12, s: 1 },
  { x: 230, y: 380, d: 0.45, s: 0.8 },
  { x: 1690, y: 390, d: 0.55, s: 0.8 },
  { x: 960, y: 160, d: 0.85, s: 0.95 },
  { x: 760, y: 230, d: 1.7, s: 0.72 },
  { x: 1170, y: 220, d: 1.85, s: 0.72 },
  { x: 380, y: 170, d: 2.4, s: 0.85 },
  { x: 1550, y: 165, d: 2.55, s: 0.85 },
];
const FW_LAUNCH = 0.42;
const FW_LIFE = 2.6;
const FW_PERIOD = 3.4;

function fwPos(b, v, ang, k, t) {
  const g = 45;
  const e = (1 - Math.exp(-k * t)) / k;
  return [b.x + Math.cos(ang) * v * e, b.y + (Math.sin(ang) * v + g / k) * e - (g * t) / k];
}

function drawFireworks(ctx, ft, once = false) {
  if (ft <= 0) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  FW_BURSTS.forEach((b, bi) => {
    if (ft < b.d) return;
    if (once && ft - b.d >= FW_PERIOD) return;
    const age = (ft - b.d) % FW_PERIOD;
    const wave = Math.floor((ft - b.d) / FW_PERIOD);
    const seed = bi * 97 + wave * 13;
    if (age < FW_LAUNCH) {
      const k = ease(age / FW_LAUNCH);
      const sx = b.x + (rand(seed) - 0.5) * 120;
      const hx = lerp(sx, b.x, k);
      const hy = lerp(420, b.y, k);
      const grad = ctx.createLinearGradient(hx, hy, lerp(sx, b.x, k * 0.6), lerp(420, b.y, k * 0.6));
      grad.addColorStop(0, "rgba(236, 160, 50, 1)");
      grad.addColorStop(1, "rgba(236, 160, 50, 0)");
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lerp(sx, b.x, k * 0.6), lerp(420, b.y, k * 0.6));
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = "#ffe2a0";
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const e = age - FW_LAUNCH;
    if (e > FW_LIFE) return;
    const life = 1 - clamp((e / FW_LIFE - 0.5) / 0.5, 0, 1);

    if (e < 0.22) {
      const r = 90 + 160 * b.s * e;
      ctx.globalAlpha = (1 - e / 0.22) * 0.75;
      const flash = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      flash.addColorStop(0, "rgba(255, 250, 230, 1)");
      flash.addColorStop(0.35, "rgba(255, 214, 140, 0.55)");
      flash.addColorStop(1, "rgba(255, 214, 140, 0)");
      ctx.fillStyle = flash;
      ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
    }

    const n = Math.round(78 * b.s);
    const tails = FW_PALETTE.map(() => [new Path2D(), new Path2D(), new Path2D()]);
    const heads = FW_PALETTE.map(() => new Path2D());
    for (let i = 0; i < n; i += 1) {
      const ps = seed * 31 + i * 7;
      const ang = (i / n) * Math.PI * 2 + (rand(ps) - 0.5) * 0.35;
      const v = (290 + rand(ps + 1) * 70) * b.s;
      const k = 1.8 + rand(ps + 2) * 0.3;
      const r = rand(ps + 3);
      const ci = r < 0.3 ? 0 : r < 0.65 ? 1 : r < 0.85 ? 2 : 3;
      const pts = [];
      for (let j = 6; j >= 0; j -= 1) pts.push(fwPos(b, v, ang, k, Math.max(0, e - j * 0.075)));
      for (let j = 1; j < pts.length; j += 1) {
        const bucket = j < 3 ? 0 : j < 5 ? 1 : 2;
        tails[ci][bucket].moveTo(pts[j - 1][0], pts[j - 1][1]);
        tails[ci][bucket].lineTo(pts[j][0], pts[j][1]);
      }
      const [hx, hy] = pts[pts.length - 1];
      if (0.55 + 0.45 * Math.sin(ft * 22 + i * 1.7) > 0.35) {
        heads[ci].moveTo(hx + 3, hy);
        heads[ci].arc(hx, hy, 3, 0, Math.PI * 2);
      }
    }
    const bucketAlpha = [0.18, 0.45, 0.95];
    FW_PALETTE.forEach((col, ci) => {
      ctx.strokeStyle = col;
      for (let bk = 0; bk < 3; bk += 1) {
        ctx.globalAlpha = life * bucketAlpha[bk] * 0.22;
        ctx.lineWidth = 9;
        ctx.stroke(tails[ci][bk]);
        ctx.globalAlpha = life * bucketAlpha[bk];
        ctx.lineWidth = 3;
        ctx.stroke(tails[ci][bk]);
      }
      ctx.globalAlpha = life;
      ctx.fillStyle = ci === 0 ? "#ffe9b0" : col;
      ctx.fill(heads[ci]);
    });

    ctx.fillStyle = "#f2b84b";
    const dust = Math.round(26 * b.s);
    for (let i = 0; i < dust; i += 1) {
      const ds = seed * 17 + i * 5;
      const ang = rand(ds) * Math.PI * 2;
      const dist = ease(clamp(e / 1.2, 0, 1)) * (30 + rand(ds + 1) * 150) * b.s;
      const tw = 0.5 + 0.5 * Math.sin(ft * 14 + rand(ds + 2) * 20);
      ctx.globalAlpha = life * tw * 0.9;
      drawSparkle(ctx, b.x + Math.cos(ang) * dist, b.y + Math.sin(ang) * dist + e * e * 8, 3 + rand(ds + 3) * 5);
    }
  });
  ctx.restore();
}

function drawRecap(ctx, frames, slogan, t, fade) {
  const n = frames.length;
  const ideal = Math.sqrt(n * 1.8);
  let cols = Math.ceil(ideal);
  for (let c = Math.max(1, Math.floor(ideal) - 1); c <= Math.ceil(ideal) + 1; c += 1) {
    const waste = (k) => Math.ceil(n / k) * k - n;
    if (waste(c) < waste(cols) || (waste(c) === waste(cols) && Math.abs(c - ideal) < Math.abs(cols - ideal))) cols = c;
  }
  const rows = Math.ceil(n / cols);
  const cellW = (W - 100) / cols;
  const cellH = (H - 80) / rows;
  const tileW = Math.min(cellW * 0.84, cellH * 0.84 * 1.34);
  const tileH = tileW * 0.75;

  frames.forEach((frame, i) => {
    const k = clamp((t - 0.15 - i * (1.3 / n)) / 0.75, 0, 1);
    if (k <= 0) return;
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
    const c = i - r * cols;
    const tx = W / 2 + (c - (inRow - 1) / 2) * cellW;
    const ty = 40 + cellH * (r + 0.5);
    const e = easeOutBack(k);
    const px = lerp(W / 2, tx, e);
    const py = lerp(H / 2 + 60, ty, e);
    const s = lerp(0.3, 1, Math.min(1, e));
    const rot = lerp((rand(i) - 0.5) * 1.4, (rand(i + 7) - 0.5) * 0.12, Math.min(1, e));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, k * 2.5) * fade;
    ctx.shadowColor = "rgba(40, 56, 76, 0.22)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#fbf8f1";
    ctx.fillRect(-tileW / 2 - 8, -tileH / 2 - 8, tileW + 16, tileH + 26);
    ctx.shadowColor = "transparent";
    drawCover(ctx, frame.img, -tileW / 2, -tileH / 2, tileW, tileH, frame.inner);
    ctx.restore();
  });

  const band = clamp((t - 2.0) / 0.6, 0, 1);
  if (band > 0) {
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = `rgba(226, 234, 244, ${0.5 * band})`;
    ctx.fillRect(0, -200, W, H + 400);
    const hit = clamp((t - STAMP_AT) / 0.45, 0, 1);
    ctx.globalAlpha = band * fade;
    ctx.fillStyle = "rgba(246, 249, 252, 0.96)";
    ctx.fillRect(0, H / 2 - 120, W, 240);
    ctx.strokeStyle = "rgba(106, 134, 163, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, H / 2 - 108);
    ctx.lineTo(W, H / 2 - 108);
    ctx.moveTo(0, H / 2 + 108);
    ctx.lineTo(W, H / 2 + 108);
    ctx.stroke();

    const chars = Array.from(slogan);
    const shown = Math.floor(chars.length * clamp((t - 2.4) / 1.5, 0, 1));
    ctx.textAlign = "center";
    ctx.font = `68px ${WARM}`;
    const fullW = ctx.measureText(slogan).width;
    ctx.textAlign = "left";
    ctx.fillStyle = "#34465a";
    ctx.fillText(chars.slice(0, shown).join(""), W / 2 - fullW / 2, H / 2 + 10);

    const sub = clamp((t - 3.9) / 0.6, 0, 1);
    ctx.globalAlpha = band * sub * fade;
    ctx.textAlign = "center";
    ctx.font = `28px ${WARM}`;
    ctx.fillStyle = "#6a86a3";
    ctx.fillText("这一年没有白走，春天会再来。", W / 2, H / 2 + 66);
    ctx.restore();

    drawStamp(ctx, Math.min(W - 150, W / 2 + fullW / 2 + 130), H / 2 - 4, hit, fade);
  }
}

export function createFilmShow(canvas) {
  const ctx = canvas.getContext("2d");
  const state = {
    images: [],
    frames: [],
    captions: CAPTIONS.slice(),
    slogan: "岁岁显影，自有回甘",
    closing: CLOSING_DEFAULT,
    phase: "idle",
    time: 0,
    movieT: 0,
    scroll: 0,
    focusIndex: 0,
    playing: false,
    endT: END_LEN,
    manual: false,
    scrollTarget: null,
    introOnly: false,
    bottomLag: null,
    seen: 0,
    fwTriggers: [],
  };

  function bottomScroll() {
    return state.bottomLag == null ? state.scroll * 0.88 : state.scroll - state.bottomLag;
  }

  // 让第 i 张正对画面中间时的 scroll 值（取不小于 from 的那一个）
  function scrollFor(i, from, nearest = false) {
    const n = state.images.length;
    const row = i % 2;
    const k = Math.floor(i / 2);
    const count = row === 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
    const loop = count * PITCH;
    const base = row === 0 ? k * PITCH - 40 + 196 : k * PITCH + 80 + 196 + state.bottomLag;
    if (nearest) return base + Math.round((from - base) / loop) * loop;
    let t = base + Math.ceil((from - base) / loop) * loop;
    if (t < from) t += loop;
    return t;
  }

  function duration() {
    return 2.8 + 1.4 + 2.2 + state.images.length * 1.65 + END_LEN;
  }

  function syncPhaseFromMovie() {
    const t = state.movieT;
    const n = state.images.length;
    if (t < 2.8) state.phase = "unroll";
    else if (t < 4.2) state.phase = "settle";
    else if (t < 6.4) state.phase = "reel";
    else if (t < 6.4 + n * 1.65) {
      state.phase = "focus";
      state.focusIndex = Math.min(n - 1, Math.floor((t - 6.4) / 1.65));
    } else {
      state.phase = "ending";
      state.endT = t - (6.4 + n * 1.65);
    }
  }

  function draw() {
    const images = state.frames;
    if (!images.length) return;
    const spring =
      state.phase === "idle"
        ? 0.35
        : state.phase === "unroll"
          ? 0.2 + clamp(state.movieT / 2.8, 0, 1) * 0.25
          : state.phase === "settle"
            ? 0.45 + ease((state.movieT - 2.8) / 1.4) * 0.55
            : 1;
    drawSpringPaper(ctx, state.time, spring);

    if (state.phase === "idle") {
      drawUnroll(ctx, images, 0);
      drawTitles(ctx, state.slogan, "idle");
      return;
    }

    if (state.phase === "unroll") {
      drawUnroll(ctx, images, state.movieT / 2.8);
      drawTitles(ctx, state.slogan, "unroll");
      return;
    }

    const settle = state.phase === "settle" ? ease(clamp((state.movieT - 2.8) / 1.4, 0, 1)) : 1;
    if (settle < 0.98) {
      ctx.save();
      ctx.globalAlpha = 1 - settle;
      drawUnroll(ctx, images, 1);
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = state.phase === "ending" ? 1 - clamp(state.endT / 0.9, 0, 1) : settle;
    const topImages = images.filter((_, i) => i % 2 === 0);
    const bottomImages = images.filter((_, i) => i % 2 === 1);
    const marking = state.manual && !state.playing && state.phase === "reel" && state.focusIndex >= 0;
    const mark = marking ? state.focusIndex : -1;
    drawFilmRow(ctx, topImages, 292, -0.11, state.scroll, -40, mark >= 0 && mark % 2 === 0 ? mark / 2 : -1, state.time);
    drawFilmRow(ctx, bottomImages, 800, 0.09, bottomScroll(), 80, mark % 2 === 1 ? (mark - 1) / 2 : -1, state.time);
    if (state.phase !== "focus" && state.phase !== "ending") {
      drawTitles(ctx, state.slogan, state.phase === "settle" ? "reel" : state.phase);
    }
    ctx.restore();

    if (state.phase === "focus") {
      const local = state.playing ? ((state.movieT - 6.4) % 1.65) / 1.65 : 1;
      const amount = state.playing ? Math.min(1, local / 0.18, (1 - local) / 0.16) : 1;
      drawFocusCard(
        ctx,
        state.images[state.focusIndex],
        state.captions[state.focusIndex] || "",
        amount,
        state.focusIndex
      );
    }
    if (state.phase === "ending") drawEnding(ctx, images, state.slogan, state.closing, state.endT, state.time, state.manual ? state.fwTriggers : null);
  }

  let onCue = null;

  function tick(dt) {
    state.time += dt;
    if (state.playing) {
      const prevEnd = state.phase === "ending" ? state.endT : -1;
      state.movieT += dt;
      state.scroll += dt * 52;
      if (state.introOnly && state.movieT >= INTRO_END) {
        // 手势模式：胶卷完全摊开、停在分叉的照片墙，之后只听手势一张张翻
        state.movieT = INTRO_END;
        state.playing = false;
        state.introOnly = false;
        state.phase = "reel";
        state.bottomLag = state.scroll * 0.12;
        let best = 0;
        for (let i = 1; i < state.images.length; i += 1) {
          if (Math.abs(scrollFor(i, state.scroll, true) - state.scroll) < Math.abs(scrollFor(best, state.scroll, true) - state.scroll)) best = i;
        }
        state.focusIndex = best;
        state.seen = 1;
        state.scrollTarget = scrollFor(best, state.scroll, true);
        draw();
        return;
      }
      syncPhaseFromMovie();
      if (state.phase === "ending" && onCue) {
        for (const [at, name] of [[STAMP_AT, "stamp"], [6.0 + FLIP_AT, "flip"], [6.0 + FLIP_AT + FLIP_LEN - 0.15, state.manual ? "" : "firework"]]) {
          if (name && prevEnd < at && state.endT >= at) onCue(name);
        }
      }
      if (state.movieT >= duration()) {
        state.playing = false;
        state.phase = "ending";
        state.endT = END_LEN;
      }
    } else if (state.phase === "reel" || state.phase === "focus") {
      if (!state.manual) state.scroll += dt * 16;
      else if (state.scrollTarget != null) state.scroll += (state.scrollTarget - state.scroll) * Math.min(1, dt * 7);
    }
    draw();
  }

  return {
    state,
    setImages(images, captions, frames) {
      state.images = images;
      state.frames = frames || images.map((img) => ({ img, inner: true }));
      state.captions = captions || images.map((_, i) => CAPTIONS[i] || "这一年的一格");
      state.phase = "idle";
      state.playing = false;
      state.focusIndex = 0;
    },
    setSlogan(text) {
      state.slogan = text || "岁岁显影，自有回甘";
    },
    setClosing(text) {
      state.closing = text || CLOSING_DEFAULT;
    },
    setCueHandler(fn) {
      onCue = fn;
    },
    play(introOnly = false) {
      state.introOnly = introOnly;
      state.bottomLag = null;
      state.playing = true;
      state.movieT = 0;
      state.scroll = 0;
      state.phase = "unroll";
      state.focusIndex = 0;
    },
    overview() {
      state.playing = false;
      state.phase = "reel";
    },
    toStart() {
      state.fwTriggers = [];
      state.introOnly = false;
      state.bottomLag = null;
      state.playing = false;
      state.phase = "idle";
      state.movieT = 0;
      state.scroll = 0;
      state.scrollTarget = null;
      state.focusIndex = 0;
    },
    unfold(index) {
      state.playing = false;
      state.phase = "focus";
      if (typeof index === "number") state.focusIndex = index;
      state.focusIndex = clamp(state.focusIndex, 0, state.images.length - 1);
    },
    isLocked() {
      return state.phase === "idle" || state.phase === "ending" || state.playing;
    },
    launchFireworks() {
      // 只在 2027 画面出来之后才能点燃
      if (state.phase !== "ending" || state.endT < 6.0 + FLIP_AT + FLIP_LEN) return false;
      state.fwTriggers = state.fwTriggers.filter((at) => state.time - at < 6).concat(state.time);
      return true;
    },
    isAtStart() {
      return state.phase === "idle" && !state.playing;
    },
    isFinished() {
      return state.phase === "ending" && !state.playing;
    },
    setManual(on) {
      state.manual = on;
      if (!on) state.bottomLag = null;
      state.scrollTarget = null;
    },
    next(dir) {
      if (!state.images.length) return;
      if (state.manual) {
        if (state.phase === "idle" || state.phase === "ending" || state.playing) return;
        const n = state.images.length;
        const idx = (state.focusIndex + 1) % n;
        if (state.seen >= n) {
          state.playing = true;
          state.movieT = INTRO_END + n * 1.65;
          syncPhaseFromMovie();
          return;
        }
        // 只让胶片条往前滑一格（上下两排交替，半个片距 = 一张），握拳才放大当前这张
        state.focusIndex = idx;
        state.seen += 1;
        state.phase = "reel";
        state.scrollTarget = scrollFor(idx, state.scrollTarget ?? state.scroll);
        return;
      }
      state.focusIndex = (state.focusIndex + dir + state.images.length) % state.images.length;
      if (state.manual) state.scrollTarget = (state.scrollTarget ?? state.scroll) + dir * 408;
      else state.scroll += dir * 160;
      if (state.phase === "idle" || state.phase === "unroll" || state.phase === "settle" || state.phase === "ending") {
        state.phase = "reel";
        state.playing = false;
      }
    },
    tick,
    draw,
    duration,
  };
}
