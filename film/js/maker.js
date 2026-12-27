/**
 * 第一步：上传照片做成卡片。
 * 原图直接可用；想要更精美的卡片，可在「风格参考」里复制提示词，去 AI 工具生成后再上传。
 * 图片只在浏览器内存里，不上传。
 */

import { STYLES } from "./prompts.js?v=w41";

const DEMO_BASE = "../demo-photos/";
const SAMPLE_BASE = "../style-samples/";

const DEMO = [
  ["01-海棠夜色-粉发少女.jpg", "海棠开在夜里，也很温柔"],
  ["02-紫藤花下-闭眼闻花.jpg", "闭上眼，闻到整个春天"],
  ["03-花丛小径-长发背影.jpg", "走进春天，也走进花里"],
  ["04-绿荫花墙-粉色三角梅.jpg", "粉色在绿荫里慢慢开"],
  ["05-雨后公园-长椅绿荫.jpg", "雨后的长椅，在等一个晴天"],
  ["06-城市公园-橙红日落.jpg", "日落把公园染成橘子色"],
  ["07-庭院水缸-姐妹许愿.jpg", "小小的愿望，悄悄投进水里"],
  ["08-湖面-荷叶与倒影.jpg", "湖水把绿荫，轻轻收进怀里"],
  ["09-河上乌篷船-红灯笼.jpg", "小船悠悠，摇进红灯笼里"],
  ["10-湖畔草地-水上亭子.jpg", "湖边的风，吹走了烦恼"],
  ["11-荷塘-粉色荷花.jpg", "荷花开了，夏天就来了"],
  ["12-高原草坡-一朵小花.jpg", "让风把喜欢捎去远方"],
  ["13-城市留言墙-红色便签.jpg", "把小小心愿，贴在城市的墙上"],
  ["14-古寺老树-盘根古榕.jpg", "老树盘根，岁月安静"],
  ["15-手作工坊-亲手敲打.jpg", "一锤一锤，敲出喜欢的样子"],
  ["16-苏州园林-池塘小船倒影.jpg", "小船停在园林的水面上"],
  ["17-河畔黄昏-桥下剪影.jpg", "落日熔金，晚风刚好"],
  ["18-青山碧水-湖边村落.jpg", "青山碧水，日子慢下来"],
  ["19-江畔夜色-椰树灯光.jpg", "椰影摇着江边的灯火"],
  ["20-九寨山谷-蓝色海子.jpg", "山谷里，藏着一汪蓝色的梦"],
  ["21-熊猫午后-啃竹子.jpg", "看熊猫吃竹子的午后"],
  ["22-苏州园林-飞檐古亭.jpg", "飞檐一角，框住了好时光"],
  ["23-苏州水巷-金色小船.jpg", "小船摇过金色的水巷"],
  ["24-云端俯瞰-机翼与城市.jpg", "在云上，看见来时的路"],
];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片读取失败"));
    img.src = src;
  });
}

export function createMaker({ onChange }) {
  const $ = (id) => document.getElementById(id);
  const els = {
    helpBtn: $("styleHelpBtn"),
    help: $("styleHelp"),
    styleGrid: $("styleGrid"),
    promptFallback: $("promptFallback"),
    drop: $("dropOriginal"),
    file: $("fileOriginal"),
    cardGrid: $("cardGrid"),
    cardCount: $("cardCount"),
    cardEmpty: $("cardEmpty"),
    demoBtn: $("demoBtn"),
    clearBtn: $("clearBtn"),
    toast: $("toast"),
  };

  const items = [];
  let seq = 0;
  let toastTimer = 0;
  let dragId = null;

  function toast(message, ms = 2200) {
    els.toast.hidden = false;
    els.toast.textContent = message;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.hidden = true;
    }, ms);
  }

  function release(item) {
    if (!item.demo) URL.revokeObjectURL(item.url);
  }

  async function addFiles(fileList) {
    const files = [...fileList].filter((file) => file.type.startsWith("image/"));
    for (const file of files) {
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImage(url);
        seq += 1;
        items.push({ id: `p${seq}`, name: file.name, url, img, demo: false, caption: "", station: "" });
      } catch (error) {
        URL.revokeObjectURL(url);
        toast(`${file.name} 无法读取`);
      }
    }
    renderCards();
  }

  async function loadDemo() {
    els.demoBtn.disabled = true;
    try {
      const loaded = await Promise.all(
        DEMO.map(([file]) => loadImage(DEMO_BASE + encodeURIComponent(file)))
      );
      items.forEach(release);
      items.length = 0;
      loaded.forEach((img, i) => {
        const [file, caption] = DEMO[i];
        seq += 1;
        items.push({
          id: `d${seq}`,
          name: file,
          url: img.src,
          img,
          demo: true,
          caption,
          station: file.split("-")[1] || "",
        });
      });
      renderCards();
      toast(`已放入 ${DEMO.length} 张示例卡片`);
    } catch (error) {
      toast("示例照片读取失败，请用本地服务器打开");
    } finally {
      els.demoBtn.disabled = false;
    }
  }

  async function copyText(text, okMessage) {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMessage, 4200);
      return;
    } catch (error) {
      // 本地文件或部分浏览器会拦截 Clipboard API，退回选区复制
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (ok) {
      toast(okMessage, 4200);
      return;
    }
    els.promptFallback.hidden = false;
    els.promptFallback.value = text;
    els.promptFallback.select();
    toast("请在文本框里手动复制");
  }

  function renderStyles() {
    els.styleGrid.innerHTML = "";
    STYLES.forEach((style) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "style-sample";
      btn.innerHTML = `<img src="${SAMPLE_BASE}${style.id}.jpg?v=riverside" alt="${style.name}示意" loading="lazy" />
        <strong>${style.name}</strong><span>点击复制提示词</span>`;
      btn.addEventListener("click", () => {
        copyText(style.prompt, `已复制「${style.name}」提示词，去 AI 软件里粘贴，并附上你的照片`);
      });
      els.styleGrid.appendChild(btn);
    });
  }

  function clearDropMarks() {
    els.cardGrid.querySelectorAll(".drop-before, .drop-after").forEach((node) => {
      node.classList.remove("drop-before", "drop-after");
    });
  }

  function moveItem(fromId, toId, after) {
    const [moved] = items.splice(items.findIndex((item) => item.id === fromId), 1);
    const to = items.findIndex((item) => item.id === toId) + (after ? 1 : 0);
    items.splice(to, 0, moved);
    renderCards();
  }

  function bindReorder(fig, item) {
    fig.draggable = true;
    fig.addEventListener("dragstart", (event) => {
      if (event.target.tagName === "INPUT") {
        event.preventDefault();
        return;
      }
      dragId = item.id;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", item.id);
      fig.classList.add("is-dragging");
    });
    fig.addEventListener("dragend", () => {
      dragId = null;
      fig.classList.remove("is-dragging");
      clearDropMarks();
    });
    fig.addEventListener("dragover", (event) => {
      if (!dragId || dragId === item.id) return;
      event.preventDefault();
      const rect = fig.getBoundingClientRect();
      const after = event.clientX > rect.left + rect.width / 2;
      clearDropMarks();
      fig.classList.add(after ? "drop-after" : "drop-before");
    });
    fig.addEventListener("drop", (event) => {
      if (!dragId) return;
      event.preventDefault();
      const fromId = dragId;
      const after = fig.classList.contains("drop-after");
      dragId = null;
      if (fromId !== item.id) moveItem(fromId, item.id, after);
    });
  }

  function renderCards() {
    els.cardGrid.innerHTML = "";
    items.forEach((item, index) => {
      const fig = document.createElement("figure");
      fig.className = "card-item";
      bindReorder(fig, item);

      const thumb = document.createElement("img");
      thumb.className = "card-thumb";
      thumb.src = item.url;
      thumb.alt = item.name;
      thumb.draggable = false;
      fig.appendChild(thumb);

      const badge = document.createElement("span");
      badge.className = "card-no";
      badge.textContent = String(index + 1).padStart(2, "0");
      fig.appendChild(badge);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "card-del";
      del.setAttribute("aria-label", "删除");
      del.textContent = "×";
      del.addEventListener("click", () => {
        release(item);
        items.splice(items.indexOf(item), 1);
        renderCards();
      });
      fig.appendChild(del);

      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 18;
      input.className = "card-caption";
      input.value = item.caption;
      input.placeholder = "选填 · 不写就不显示";
      input.addEventListener("input", () => {
        item.caption = input.value.trim();
      });
      fig.appendChild(input);

      els.cardGrid.appendChild(fig);
    });
    els.cardCount.textContent = String(items.length);
    els.cardEmpty.hidden = items.length > 0;
    onChange(items.length);
  }

  els.drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.drop.classList.add("is-over");
  });
  els.drop.addEventListener("dragleave", () => els.drop.classList.remove("is-over"));
  els.drop.addEventListener("drop", (event) => {
    event.preventDefault();
    els.drop.classList.remove("is-over");
    addFiles(event.dataTransfer.files);
  });
  els.cardGrid.addEventListener("dragover", (event) => {
    if (!dragId && event.dataTransfer.types.includes("Files")) event.preventDefault();
  });
  els.cardGrid.addEventListener("drop", (event) => {
    if (dragId || !event.dataTransfer.files.length) return;
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  });
  els.file.addEventListener("change", async () => {
    await addFiles(els.file.files);
    els.file.value = "";
  });
  els.helpBtn.addEventListener("click", () => {
    const open = els.help.hidden;
    els.help.hidden = !open;
    els.helpBtn.classList.toggle("is-open", open);
  });
  els.demoBtn.addEventListener("click", loadDemo);
  els.clearBtn.addEventListener("click", () => {
    items.forEach(release);
    items.length = 0;
    renderCards();
  });

  renderStyles();
  renderCards();

  return {
    toast,
    count: () => items.length,
    getItems() {
      return items.map((item) => ({
        card: item.img,
        frame: item.img,
        inner: item.demo,
        caption: item.caption,
        station: item.station,
      }));
    },
  };
}
