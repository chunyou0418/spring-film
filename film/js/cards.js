/**
 * 原图快速排版：只用 Canvas 加版式包装，不重绘图片内容。
 * 装饰包括边框、撕纸毛边、胶片齿孔、纸张底色、邮戳、颗粒质感。
 */

const CARD_W = 900;
const CARD_H = 1200;
/** 排版卡片按 2 倍像素输出，避免相册和导出时再被放大发糊 */
const CARD_SCALE = 2;

function createCanvas(width = CARD_W, height = CARD_H) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function prepareContext(ctx) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}

/** 可复现的伪随机，保证同一张图每次排出同样的毛边 */
function mulberry32(seed) {
  let t = seed >>> 0;
  return function rand() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawCover(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const r = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > r) {
    sw = img.height * r;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / r;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function fillPaper(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

/** 纸张颗粒：用稀疏噪点叠加，避免逐像素读写拖慢大批量排版 */
function overlayGrain(ctx, alpha = 0.08, seed = 1) {
  const rand = mulberry32(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 2200; i += 1) {
    const g = 90 + rand() * 120;
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(rand() * CARD_W, rand() * CARD_H, 1.3, 1.3);
  }
  ctx.restore();
}

function strokeDoubleBorder(ctx, inset, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(inset, inset, CARD_W - inset * 2, CARD_H - inset * 2);
  ctx.strokeRect(inset + 8, inset + 8, CARD_W - (inset + 8) * 2, CARD_H - (inset + 8) * 2);
  ctx.restore();
}

/** 圆形做旧邮戳 */
function drawStamp(ctx, x, y, radius, text) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.strokeStyle = "rgba(122, 78, 58, 0.55)";
  ctx.fillStyle = "rgba(122, 78, 58, 0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius - 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "20px 'Noto Serif SC', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, -6);
  ctx.font = "13px 'Noto Serif SC', serif";
  ctx.fillText("YEAR CARD", 0, 16);
  ctx.restore();
}

/** 撕纸毛边：用随机折线裁出下沿 */
function tornClipPath(ctx, x, y, w, h, rand) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - 10);
  let px = x + w;
  while (px > x) {
    px -= 10 + rand() * 16;
    const py = y + h - 8 - rand() * 18;
    ctx.lineTo(Math.max(x, px), py);
  }
  ctx.closePath();
}

function drawPostcard(ctx, img, seed) {
  const rand = mulberry32(seed);
  fillPaper(ctx, "#e9dcc6");
  overlayGrain(ctx, 0.05, seed);
  strokeDoubleBorder(ctx, 28, "rgba(112, 86, 60, 0.7)");

  const photoX = 78;
  const photoY = 86;
  const photoW = CARD_W - 156;
  const photoH = 700;

  ctx.save();
  tornClipPath(ctx, photoX, photoY, photoW, photoH, rand);
  ctx.clip();
  drawCover(ctx, img, photoX, photoY, photoW, photoH);
  ctx.restore();

  // 下半部分做淡彩留白，不重绘原图，只铺一层很淡的色彩晕染
  const wash = ctx.createLinearGradient(0, 820, 0, 1120);
  wash.addColorStop(0, "rgba(196, 168, 138, 0.16)");
  wash.addColorStop(1, "rgba(232, 220, 200, 0)");
  ctx.fillStyle = wash;
  ctx.fillRect(70, 820, CARD_W - 140, 280);

  ctx.strokeStyle = "rgba(120, 96, 72, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(110, 900);
  ctx.quadraticCurveTo(280, 860, 450, 910);
  ctx.quadraticCurveTo(640, 960, 790, 890);
  ctx.stroke();

  drawStamp(ctx, 700, 1000, 62, "回忆");
  ctx.fillStyle = "rgba(90, 74, 58, 0.7)";
  ctx.font = "28px 'ZCOOL XiaoWei', 'Noto Serif SC', serif";
  ctx.fillText("岁末明信片", 110, 980);
}

function drawFilm(ctx, img, seed) {
  const rand = mulberry32(seed + 9);
  fillPaper(ctx, "#d9d0c3");
  overlayGrain(ctx, 0.06, seed + 3);

  // 轻微倾斜的胶片卡片
  ctx.save();
  ctx.translate(CARD_W / 2, CARD_H / 2);
  ctx.rotate((rand() - 0.5) * 0.06);
  ctx.translate(-CARD_W / 2, -CARD_H / 2);

  ctx.fillStyle = "#2b2723";
  ctx.fillRect(150, 70, 600, 1060);

  // 左右齿孔
  ctx.fillStyle = "#d9d0c3";
  for (let y = 96; y < 1100; y += 46) {
    roundRect(ctx, 168, y, 28, 22, 4);
    ctx.fill();
    roundRect(ctx, 704, y, 28, 22, 4);
    ctx.fill();
  }

  const photoX = 214;
  const photoY = 150;
  const photoW = 472;
  const photoH = 860;
  drawCover(ctx, img, photoX, photoY, photoW, photoH);

  // 胶片暗角与颗粒，叠在画面上，不重绘主体
  const vignette = ctx.createRadialGradient(
    CARD_W / 2,
    CARD_H / 2,
    180,
    CARD_W / 2,
    CARD_H / 2,
    520
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(20,16,12,0.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(photoX, photoY, photoW, photoH);

  ctx.fillStyle = "rgba(232, 220, 196, 0.78)";
  ctx.font = "18px 'Noto Serif SC', serif";
  ctx.fillText("KODAK  ·  MEMORY", 230, 128);
  ctx.restore();

  overlayFilmGrain(ctx, seed);
}

function overlayFilmGrain(ctx, seed) {
  const rand = mulberry32(seed + 21);
  ctx.save();
  ctx.globalAlpha = 0.08;
  for (let i = 0; i < 1800; i += 1) {
    const x = rand() * CARD_W;
    const y = rand() * CARD_H;
    const g = 80 + rand() * 140;
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.restore();
}

function drawJournal(ctx, img, seed) {
  fillPaper(ctx, "#f6f2ea");
  overlayGrain(ctx, 0.04, seed + 5);

  // 淡淡水彩晕染，当作手账底色
  blob(ctx, 160, 180, 120, "rgba(186, 168, 150, 0.16)");
  blob(ctx, 740, 980, 150, "rgba(154, 166, 148, 0.14)");
  blob(ctx, 200, 1040, 90, "rgba(196, 176, 150, 0.12)");

  const photoX = 150;
  const photoY = 210;
  const photoW = 600;
  const photoH = 720;
  drawCover(ctx, img, photoX, photoY, photoW, photoH);

  // 速写线框
  ctx.save();
  ctx.strokeStyle = "rgba(110, 98, 86, 0.38)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(photoX - 10, photoY - 10, photoW + 20, photoH + 20);
  ctx.beginPath();
  ctx.moveTo(120, 160);
  ctx.lineTo(250, 160);
  ctx.moveTo(650, 980);
  ctx.lineTo(790, 980);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "rgba(90, 80, 70, 0.62)";
  ctx.font = "26px 'ZCOOL XiaoWei', 'Noto Serif SC', serif";
  ctx.fillText("日常手记", 150, 150);
  ctx.font = "16px 'Noto Serif SC', serif";
  ctx.fillText("把普通的一天，轻轻夹进这一年。", 150, 990);
}

function drawOil(ctx, img, seed) {
  fillPaper(ctx, "#e4d5be");
  overlayGrain(ctx, 0.05, seed + 7);

  // 画框
  ctx.fillStyle = "#b08968";
  ctx.fillRect(48, 48, CARD_W - 96, CARD_H - 96);
  ctx.fillStyle = "#d8c3a4";
  ctx.fillRect(68, 68, CARD_W - 136, CARD_H - 136);
  ctx.fillStyle = "#cbb08c";
  ctx.fillRect(84, 84, CARD_W - 168, CARD_H - 168);

  const photoX = 108;
  const photoY = 108;
  const photoW = CARD_W - 216;
  const photoH = CARD_H - 216;
  drawCover(ctx, img, photoX, photoY, photoW, photoH);

  // 画布肌理与柔和光影，叠在原图上
  drawCanvasWeave(ctx, photoX, photoY, photoW, photoH, seed);
  const light = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
  light.addColorStop(0, "rgba(255, 244, 220, 0.16)");
  light.addColorStop(0.5, "rgba(255,255,255,0)");
  light.addColorStop(1, "rgba(80, 56, 36, 0.18)");
  ctx.fillStyle = light;
  ctx.fillRect(photoX, photoY, photoW, photoH);
}

function drawCanvasWeave(ctx, x, y, w, h, seed) {
  const rand = mulberry32(seed + 33);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = "#6b5340";
  for (let i = x; i < x + w; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, y);
    ctx.lineTo(i + rand() * 1.5, y + h);
    ctx.stroke();
  }
  for (let j = y; j < y + h; j += 4) {
    ctx.beginPath();
    ctx.moveTo(x, j);
    ctx.lineTo(x + w, j + rand());
    ctx.stroke();
  }
  ctx.restore();
}

function blob(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0.4, 0, Math.PI * 2);
  ctx.fill();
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

/**
 * 把一张原图排成指定风格卡片。
 * 返回 canvas，供相册展示和视频导出共用。
 */
export function renderLayoutCard(img, styleId, index, fileName = "", scale = CARD_SCALE) {
  const canvas = createCanvas(Math.round(CARD_W * scale), Math.round(CARD_H * scale));
  const ctx = canvas.getContext("2d");
  prepareContext(ctx);
  ctx.scale(scale, scale);
  const seed = hashSeed(`${styleId}-${index}-${fileName}-${img.width}x${img.height}`);

  if (styleId === "film") drawFilm(ctx, img, seed);
  else if (styleId === "journal") drawJournal(ctx, img, seed);
  else if (styleId === "oil") drawOil(ctx, img, seed);
  else drawPostcard(ctx, img, seed);

  return canvas;
}

/**
 * AI 风格卡片已经成图。
 * 按原图像素 1:1 放入相册，避免先缩到 900×1200 再被视频放大。
 */
export function renderPlainCard(img) {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  prepareContext(ctx);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

export const CARD_SIZE = { width: CARD_W * CARD_SCALE, height: CARD_H * CARD_SCALE };
