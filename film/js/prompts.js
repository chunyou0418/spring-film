/**
 * 四套风格定义与图生图提示词。
 * 提示词原文按产品要求固定，页面按图片逐条输出。
 */

export const STYLES = [
  {
    id: "postcard",
    name: "复古钢笔淡彩明信片",
    hint: "米黄纸张 · 撕边邮戳",
    prompt: [
      "将我上传的照片制作成一张竖版复古水彩明信片排版海报：",
      "1. 整体边框与背景：米黄色做旧纸张质感背景，四周带极细的双层棕色复古边框。",
      "2. 上半部分（原片）：保留上传照片的真实摄影原片，不要加滤镜或改变画风，底边做成自然的撕纸毛边效果，与下半部分衔接。",
      "3. 下半部分（水彩插画）：将同一张照片转化为轻盈通透的钢笔淡彩/水彩手绘插画，保留构图和色彩关系，边缘自然晕染留白。",
      "4. 文字与邮戳细节：中间撕纸线下方左侧，用英文手写体写一句简短的意境标题（如照片主题）；中间右侧盖一枚略带做旧感的圆形复古波浪线邮戳，自然压在撕纸边缘；最底部用打字机字体排布 地点名 · PLACE 和 季节 年份 · DATE。",
      "5. 画幅比例：竖版 3:4。",
    ].join("\n"),
  },
  {
    id: "film",
    name: "胶片拼贴风",
    hint: "齿孔颗粒 · 轻微倾斜",
    prompt:
      "复古胶片卡片，带胶片齿孔，轻微倾斜摆放，胶片颗粒质感，柔和复古色调，保留原图主体内容，胶片边缘轻微暗角，文艺松弛，质感细腻，干净背景，适合年度回忆。",
  },
  {
    id: "journal",
    name: "极简手账速写风",
    hint: "大留白 · 淡速写线",
    prompt:
      "手账卡片，大面积留白，淡淡的速写线条，低饱和柔和配色，保留原图主体，轻微水彩晕染，干净简约，治愈，适合年度复盘、日常记录。",
  },
  {
    id: "oil",
    name: "复古油画风",
    hint: "厚涂肌理 · 温润光影",
    prompt:
      "竖版3:4，油画质感回忆卡片，柔和厚涂油画笔触，低饱和复古色调，保留原图主体构图，画面温润有肌理，柔和光影，干净背景，文艺氛围感，适合年度回忆。",
  },
];

export function getStyle(styleId) {
  return STYLES.find((item) => item.id === styleId) || STYLES[0];
}

/**
 * 为单张图片拼出可直接复制的提示词。
 * 带上序号和文件名，方便用户对照原图去 AI 工具生成。
 */
export function buildPromptLine(styleId, index, fileName) {
  const style = getStyle(styleId);
  const label = fileName ? `图 ${index + 1}｜${fileName}` : `图 ${index + 1}`;
  return `${label}\n${style.prompt}`;
}

export function buildAllPrompts(styleId, files) {
  return files
    .map((file, index) => buildPromptLine(styleId, index, file.name))
    .join("\n\n");
}
