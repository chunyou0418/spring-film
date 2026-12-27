/**
 * 第二步：全屏放映厅。
 * 画布铺满屏幕播放，控制条与光标闲置后自动隐藏；支持鼠标、键盘、手势和导出视频。
 */

function pickMimeType() {
  const candidates = [
    "video/mp4;codecs=avc1.640032",
    "video/mp4;codecs=avc1.640028",
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm",
  ];
  return candidates.find((type) => window.MediaRecorder && MediaRecorder.isTypeSupported(type)) || "";
}

export function createTheater({
  show,
  score,
  createGestures,
  exportName,
  onToast,
  mouseLabel = "拖动翻片 · 双击展开",
}) {
  const MOUSE_HINT = { symbol: "🖱", label: mouseLabel };
  const $ = (id) => document.getElementById(id);
  const root = $("theater");
  const canvas = $("stage");
  const bar = $("theaterBar");
  const hint = $("theaterHint");
  const chip = $("gestureChip");
  const camSymbol = $("camSymbol");
  const camLabel = $("camLabel");
  const cam = $("cam");
  const camMask = $("camMask");
  const maskCtx = camMask ? camMask.getContext("2d") : null;
  const avatar = new Image();
  avatar.src = "../assets/face-avatar.png";
  // 头像图里脸的位置（像素），用来对准真人的脸
  const AVATAR_FACE = { x: 100, y: 95, w: 185, h: 145 };
  // 头像里眼睛、嘴巴的位置（像素），用来跟着真人眨眼、微笑
  const AVATAR_EYES = [
    { x: 151, y: 173, rx: 17.5, ry: 19.5, skin: [254, 247, 240] },
    { x: 232, y: 170, rx: 17.5, ry: 20.5, skin: [254, 247, 240] },
  ];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let avatarSrc = null;
  const AVATAR_MOUTH = { x: 194, y: 209, rx: 13, ry: 10 };
  const AVATAR_SKIN = "#fef7f0";
  const AVATAR_LINE = "#5b3b2d";
  const animAvatar = document.createElement("canvas");
  const expr = { blinkL: 0, blinkR: 0, jaw: 0, smile: 0 };
  let maskOn = true;
  let face = null;
  let faceSeen = 0;
  chip.title = "点一下：切换卡通遮脸";
  chip.addEventListener("click", (event) => {
    if (!gestureOn) return;
    event.stopPropagation();
    maskOn = !maskOn;
  });
  const rec = $("recBadge");
  const musicBtn = $("musicBtn");
  const gestureBtn = $("gestureBtn");
  const exportBtn = $("exportBtn");

  let open = false;
  let raf = 0;
  let last = 0;
  let idleTimer = 0;
  let hintTimer = 0;
  let endTimer = 0;
  let wasPlaying = false;
  let fsEntered = false;
  let exporting = false;
  let abortExport = false;
  let gestures = null;
  let gestureOn = false;

  function onFace(box, e) {
    if (!box) return;
    if (e) for (const k of Object.keys(expr)) expr[k] += (e[k] - expr[k]) * 0.6;
    faceSeen = performance.now();
    if (!face) face = { ...box };
    else for (const k of ["x", "y", "w", "h"]) face[k] += (box[k] - face[k]) * 0.5;
  }

  function buildEyeLayers(src, eye) {
    const { x, y, rx, ry } = eye;
    const bx = Math.max(0, Math.floor(x - rx * 1.35));
    const by = Math.max(0, Math.floor(y - ry * 1.4));
    const bw = Math.min(src.width - bx, Math.ceil(rx * 2.7));
    const bh = Math.min(src.height - by, Math.ceil(ry * 2.7));
    const W = Math.max(2, bw), H = Math.max(2, bh);
    const img = src.getContext('2d').getImageData(bx, by, W, H);
    const d = img.data;
    const skin = eye.skin;
    const skinLum = 0.3 * skin[0] + 0.59 * skin[1] + 0.11 * skin[2];
    const n = W * H;

    // Eye pixels: clearly darker than skin, or a strongly different colour, inside the eye ellipse.
    const mask = new Uint8Array(n);
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const ex = (bx + i - x) / (rx * 1.12), ey = (by + j - y) / (ry * 1.18);
        if (ex * ex + ey * ey > 1) continue;
        const o = (j * W + i) * 4;
        if (d[o + 3] < 120) continue;
        const l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
        const diff = Math.abs(d[o] - skin[0]) + Math.abs(d[o + 1] - skin[1]) + Math.abs(d[o + 2] - skin[2]);
        if (l < skinLum - 22 || diff > 70) mask[j * W + i] = 1;
      }
    }
    // Keep only blobs that sit around the eye centre; drop hair or face outline at the edges.
    {
      const lab = new Int32Array(n);
      const blobs = [];
      for (let k0 = 0; k0 < n; k0++) {
        if (!mask[k0] || lab[k0]) continue;
        const id = blobs.length + 1;
        const st = [k0];
        lab[k0] = id;
        let cnt = 0, sxs = 0, sys = 0, edgeHits = 0;
        while (st.length) {
          const k = st.pop();
          const i = k % W, j = (k / W) | 0;
          cnt++; sxs += i; sys += j;
          const ex = (bx + i - x) / (rx * 1.12), ey = (by + j - y) / (ry * 1.18);
          if (ex * ex + ey * ey > 0.8) edgeHits++;
          if (i > 0 && mask[k - 1] && !lab[k - 1]) { lab[k - 1] = id; st.push(k - 1); }
          if (i < W - 1 && mask[k + 1] && !lab[k + 1]) { lab[k + 1] = id; st.push(k + 1); }
          if (j > 0 && mask[k - W] && !lab[k - W]) { lab[k - W] = id; st.push(k - W); }
          if (j < H - 1 && mask[k + W] && !lab[k + W]) { lab[k + W] = id; st.push(k + W); }
        }
        const cx = (bx + sxs / cnt - x) / rx, cy = (by + sys / cnt - y) / ry;
        blobs.push({ cnt, d: Math.hypot(cx, cy), edge: edgeHits / cnt });
      }
      let main = 0;
      blobs.forEach((b0, i) => {
        if (b0.d < 0.7 && (!main || b0.cnt > blobs[main - 1].cnt)) main = i + 1;
      });
      const keep = blobs.map((b0, i) => i + 1 === main || (b0.d < 0.9 && b0.edge < 0.6));
      for (let k = 0; k < n; k++) if (mask[k] && !keep[lab[k] - 1]) mask[k] = 0;
    }
    // Close holes (eye whites, highlights) by filling rows between the leftmost and rightmost eye pixel.
    for (let j = 0; j < H; j++) {
      let l0 = -1, l1 = -1;
      for (let i = 0; i < W; i++) if (mask[j * W + i]) { if (l0 < 0) l0 = i; l1 = i; }
      if (l0 >= 0 && l1 - l0 < rx * 2.2) for (let i = l0; i <= l1; i++) mask[j * W + i] = 1;
    }
    // Dilate twice so the fill also covers anti-aliased outlines.
    let cur = mask;
    for (let pass = 0; pass < 2; pass++) {
      const nx = new Uint8Array(n);
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const k = j * W + i;
          nx[k] = cur[k] || (i > 0 && cur[k - 1]) || (i < W - 1 && cur[k + 1]) || (j > 0 && cur[k - W]) || (j < H - 1 && cur[k + W]) ? 1 : 0;
        }
      }
      cur = nx;
    }
    const cover = cur;

    // Diffuse surrounding skin into the masked area.
    const R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const o = k * 4;
      const l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
      const known = !cover[k] && d[o + 3] > 200 && l > skinLum - 40;
      R[k] = known ? d[o] : skin[0];
      G[k] = known ? d[o + 1] : skin[1];
      B[k] = known ? d[o + 2] : skin[2];
    }
    const iters = Math.ceil(Math.max(W, H) * 0.9);
    for (let it = 0; it < iters; it++) {
      for (let j = 1; j < H - 1; j++) {
        for (let i = 1; i < W - 1; i++) {
          const k = j * W + i;
          if (!cover[k]) continue;
          R[k] = (R[k - 1] + R[k + 1] + R[k - W] + R[k + W]) * 0.25;
          G[k] = (G[k - 1] + G[k + 1] + G[k - W] + G[k + W]) * 0.25;
          B[k] = (B[k - 1] + B[k + 1] + B[k - W] + B[k + W]) * 0.25;
        }
      }
    }
    const fill = document.createElement('canvas');
    fill.width = W; fill.height = H;
    const fg = fill.getContext('2d');
    const fd = fg.createImageData(W, H);
    for (let k = 0; k < n; k++) {
      const o = k * 4;
      fd.data[o] = R[k]; fd.data[o + 1] = G[k]; fd.data[o + 2] = B[k];
      fd.data[o + 3] = cover[k] ? 255 : 0;
    }
    fg.putImageData(fd, 0, 0);
    // Feather the mask edge slightly.
    const patch = document.createElement('canvas');
    patch.width = W; patch.height = H;
    const pg = patch.getContext('2d');
    pg.filter = 'blur(1px)';
    pg.drawImage(fill, 0, 0);
    pg.filter = 'none';
    pg.drawImage(fill, 0, 0);

    // Upper lash line: dark eye pixels in the top part of the eye.
    let top = H, bottom = -1, left = W, right = -1;
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        if (!mask[j * W + i]) continue;
        if (j < top) top = j;
        if (j > bottom) bottom = j;
        if (i < left) left = i;
        if (i > right) right = i;
      }
    }
    if (bottom < 0) { top = Math.round(ry * 0.4); bottom = H - Math.round(ry * 0.4); left = 0; right = W - 1; }
    const eyeH = bottom - top + 1;
    const stripH = Math.max(3, Math.round(eyeH * 0.36));
    const lash = document.createElement('canvas');
    lash.width = W; lash.height = stripH;
    const lg = lash.getContext('2d');
    const ld = lg.createImageData(W, stripH);
    const edge = new Float32Array(W).fill(-1);
    for (let j = 0; j < stripH; j++) {
      for (let i = 0; i < W; i++) {
        const k = (top + j) * W + i;
        if (!mask[k]) continue;
        const o = k * 4;
        const l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
        const a = clamp((skinLum - l - 35) / 60, 0, 1);
        if (a <= 0) continue;
        const q = (j * W + i) * 4;
        ld.data[q] = d[o]; ld.data[q + 1] = d[o + 1]; ld.data[q + 2] = d[o + 2];
        ld.data[q + 3] = Math.round(a * 255);
        if (a > 0.5) edge[i] = j + 1;
      }
    }
    lg.putImageData(ld, 0, 0);
    // Fill gaps in the lash edge and smooth it.
    let first = -1, last = -1;
    for (let i = 0; i < W; i++) if (edge[i] >= 0) { if (first < 0) first = i; last = i; }
    if (first < 0) { first = left; last = right; for (let i = 0; i < W; i++) edge[i] = stripH * 0.7; }
    for (let i = first; i <= last; i++) {
      if (edge[i] >= 0) continue;
      let b2 = i + 1;
      while (b2 <= last && edge[b2] < 0) b2++;
      edge[i] = edge[i - 1] + (edge[b2] - edge[i - 1]) / (b2 - i + 1);
    }
    for (let i = 0; i < first; i++) edge[i] = edge[first];
    for (let i = last + 1; i < W; i++) edge[i] = edge[last];
    const smooth = new Float32Array(W);
    const sr = Math.max(2, Math.round(W * 0.05));
    for (let i = 0; i < W; i++) {
      let s2 = 0, c2 = 0;
      for (let k = -sr; k <= sr; k++) {
        const t = i + k;
        if (t < 0 || t >= W) continue;
        s2 += edge[t]; c2++;
      }
      smooth[i] = s2 / c2;
    }

    return { bx, by, W, H, patch, lash, stripH, top, eyeH, edge: smooth };
  }

  function drawBlinkingEye(g, src, eye, blink) {
    const raw = clamp((blink - 0.18) / 0.5, 0, 1);
    const b = raw * raw * (3 - 2 * raw);
    if (b < 0.02) return;
    if (!eye.layers) eye.layers = buildEyeLayers(src, eye);
    const L = eye.layers;
    // The upper lid (lash line) slides down until it rests on the bottom of the eye.
    const lidH = L.stripH * (1 - 0.35 * b);
    const k = lidH / L.stripH;
    const bottom = L.by + L.top + L.eyeH;
    const ly = L.by + L.top + (L.eyeH - lidH) * b;
    const closeTail = clamp((b - 0.8) / 0.2, 0, 1);
    const cut = (i) => {
      const e = ly + L.edge[i] * k * 0.8;
      return e + (bottom + 2 - e) * closeTail;
    };

    g.save();
    g.beginPath();
    g.moveTo(L.bx, L.by);
    g.lineTo(L.bx + L.W, L.by);
    for (let i = L.W - 1; i >= 0; i -= 2) g.lineTo(L.bx + i, cut(i));
    g.lineTo(L.bx, cut(0));
    g.closePath();
    g.clip();
    g.drawImage(L.patch, L.bx, L.by);
    g.restore();

    g.drawImage(L.lash, L.bx, ly, L.W, lidH);
  }

  function renderAvatar() {
    if (animAvatar.width !== avatar.width) {
      animAvatar.width = avatar.width;
      animAvatar.height = avatar.height;
    }
    const g = animAvatar.getContext("2d");
    g.clearRect(0, 0, animAvatar.width, animAvatar.height);
    g.drawImage(avatar, 0, 0);
    // 小窗是镜像显示的：真人的左眼对应头像图里右边那只眼
    if (!avatarSrc) {
      avatarSrc = document.createElement("canvas");
      avatarSrc.width = avatar.width;
      avatarSrc.height = avatar.height;
      avatarSrc.getContext("2d").drawImage(avatar, 0, 0);
    }
    drawBlinkingEye(g, avatarSrc, AVATAR_EYES[0], expr.blinkR);
    drawBlinkingEye(g, avatarSrc, AVATAR_EYES[1], expr.blinkL);
    // 平时抿嘴微笑，真人笑或张嘴时露出原图的张嘴笑
    const v = Math.min(1, Math.max(0, Math.max((expr.jaw - 0.06) / 0.35, (expr.smile - 0.15) / 0.4)));
    const grin = v * v * (3 - 2 * v);
    const rest = 1 - grin;
    if (rest > 0.02) {
      const m = AVATAR_MOUTH;
      g.save();
      g.globalAlpha = rest;
      g.fillStyle = AVATAR_SKIN;
      g.beginPath();
      g.ellipse(m.x, m.y, m.rx * 1.35, m.ry * 1.45, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = AVATAR_LINE;
      g.lineWidth = 2.6;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(m.x - m.rx * 0.8, m.y - m.ry * 0.3);
      g.quadraticCurveTo(m.x, m.y + m.ry * 0.6, m.x + m.rx * 0.8, m.y - m.ry * 0.3);
      g.stroke();
      g.restore();
    }
    return animAvatar;
  }

  function drawFaceMask(now) {
    if (!maskCtx) return;
    const cw = camMask.width;
    const ch = camMask.height;
    maskCtx.clearRect(0, 0, cw, ch);
    // 脸短暂没检测到时停在原处 1.5 秒，避免一闪露脸
    if (!gestureOn || !maskOn || !face || now - faceSeen > 1500 || !avatar.complete) return;
    const vw = cam.videoWidth || 640;
    const vh = cam.videoHeight || 480;
    const s = Math.max(cw / vw, ch / vh);
    const ox = (cw - vw * s) / 2;
    const oy = (ch - vh * s) / 2;
    const fx = ox + face.x * vw * s;
    const fy = oy + face.y * vh * s;
    const fw = face.w * vw * s;
    const fh = face.h * vh * s;
    const k = Math.max((fw * 1.15) / AVATAR_FACE.w, (fh * 1.15) / AVATAR_FACE.h);
    const cx = fx + fw / 2;
    const cy = fy + fh / 2;
    maskCtx.drawImage(
      renderAvatar(),
      cx - (AVATAR_FACE.x + AVATAR_FACE.w / 2) * k,
      cy - (AVATAR_FACE.y + AVATAR_FACE.h / 2) * k,
      avatar.width * k,
      avatar.height * k
    );
  }

  function setChip(symbol, label) {
    camSymbol.textContent = symbol;
    camLabel.textContent = label;
  }

  function loop(now) {
    if (!open) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    show.tick(dt);
    drawFaceMask(now);
    const playing = show.state.playing;
    const finished = show.isFinished ? show.isFinished() : true;
    if (wasPlaying && !playing && !exporting && finished) {
      window.clearTimeout(endTimer);
      endTimer = window.setTimeout(() => score.stop(), 2500);
    }
    wasPlaying = playing;
    raf = requestAnimationFrame(loop);
  }

  function wake() {
    root.classList.remove("idle");
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => root.classList.add("idle"), 2600);
  }

  function showHint() {
    hint.classList.remove("fade");
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => hint.classList.add("fade"), 3800);
  }

  async function enterFullscreen() {
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request) return;
    try {
      await request.call(root);
    } catch (error) {
      // 浏览器拒绝全屏时仍以铺满窗口的方式播放
    }
  }

  function exitFullscreen() {
    const current = document.fullscreenElement || document.webkitFullscreenElement;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (current && exit) exit.call(document);
  }

  async function play() {
    if (exporting) return;
    window.clearTimeout(endTimer);
    await score.start();
    show.play();
  }

  async function playIntro() {
    window.clearTimeout(endTimer);
    show.play(true);
    await score.start();
    score.sfx("spark");
  }

  function backToStart() {
    window.clearTimeout(endTimer);
    score.stop();
    if (show.toStart) show.toStart();
    else show.overview();
  }

  function toggleFocus() {
    const focused = show.state.phase === "focus" || show.state.focusTarget > 0.5;
    if (focused) show.overview();
    else show.unfold();
  }

  function applyMuted(muted) {
    score.setMuted(muted);
    musicBtn.textContent = muted ? "🔇 音乐：关" : "🔊 音乐：开";
    localStorage.setItem("a-year-music-muted", muted ? "1" : "0");
  }

  async function setGesture(on) {
    if (on) {
      score.unlock();
      if (!gestures) {
        gestures = createGestures({
          video: cam,
          onStatus: (text) => setChip("✋", text),
          onSymbol: (symbol, label) => setChip(symbol || "✋", label),
          onFace,
          onGesture: (name, extra) => {
            if (exporting) return;
            if (name === "fireworks") {
              if (show.launchFireworks?.()) score.sfx("firework");
              return;
            }
            // 片头只认 3→2→1 倒数；摊开动画和片尾（含放完后）不响应
            if (name === "count" || name === "countdown") {
              if (!show.isAtStart?.()) return;
              if (name === "count") score.unlock().then(() => score.sfx("count", extra.n));
              else playIntro();
              return;
            }
            if (show.isLocked ? show.isLocked() : false) return;
            if (name === "fist") show.unfold();
            if (name === "open") show.overview();
            if (name === "swipe") show.next(extra.dir);
          },
        });
      }
      gestureBtn.textContent = "✋ 手势加载中…";
      try {
        await gestures.start();
        gestureOn = true;
        show.setManual?.(true);
        backToStart();
        cam.hidden = false;
        if (camMask) camMask.hidden = false;
        chip.classList.add("on");
        gestureBtn.textContent = "✋ 手势：开";
      } catch (error) {
        gestures.stop();
        gestureOn = false;
        gestureBtn.textContent = "✋ 开启手势";
        setChip("⚠️", "摄像头或模型未开启，可用鼠标操作");
      }
      return;
    }
    if (gestures) gestures.stop();
    gestureOn = false;
    show.setManual?.(false);
    cam.hidden = true;
    if (camMask) camMask.hidden = true;
    face = null;
    chip.classList.remove("on");
    gestureBtn.textContent = "✋ 开启手势";
    setChip(MOUSE_HINT.symbol, MOUSE_HINT.label);
  }

  async function exportVideo() {
    if (exporting) return;
    const mimeType = pickMimeType();
    if (!mimeType) {
      onToast("当前浏览器无法录制视频");
      return;
    }
    exporting = true;
    abortExport = false;
    window.clearTimeout(endTimer);
    exportBtn.textContent = "⏺ 录制中…";
    rec.hidden = false;
    try {
      await score.start();
      const canvasStream = canvas.captureStream(30);
      const mixed = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...score.stream().getAudioTracks(),
      ]);
      const recorder = new MediaRecorder(mixed, { mimeType, videoBitsPerSecond: 16_000_000 });
      const chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) chunks.push(event.data);
      };
      const stopped = new Promise((resolve) => {
        recorder.onstop = resolve;
      });
      show.play();
      recorder.start();
      const total = show.duration() + 0.4;
      const started = performance.now();
      while (!abortExport) {
        const elapsed = (performance.now() - started) / 1000;
        if (elapsed >= total) break;
        rec.textContent = `● 录制中 ${Math.floor(elapsed)} / ${Math.ceil(total)} 秒`;
        await new Promise((resolve) => window.setTimeout(resolve, 200));
      }
      recorder.stop();
      await stopped;
      if (!abortExport) {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = exportName + (mimeType.includes("mp4") ? ".mp4" : ".webm");
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        onToast("视频已保存到下载文件夹 · 想定制专属版本？退出放映后点右下角 ? 找我", 5000);
      }
    } catch (error) {
      onToast(error.message || "导出失败");
    } finally {
      exporting = false;
      rec.hidden = true;
      exportBtn.textContent = "⤓ 导出视频";
    }
  }

  function close() {
    if (!open) return;
    open = false;
    abortExport = true;
    cancelAnimationFrame(raf);
    window.clearTimeout(endTimer);
    root.hidden = true;
    root.classList.remove("open");
    document.body.classList.remove("theater-on");
    score.stop();
    if (gestureOn) setGesture(false);
    fsEntered = false;
    exitFullscreen();
  }

  async function openTheater({ record = false } = {}) {
    if (open) return;
    if (document.activeElement) document.activeElement.blur();
    root.hidden = false;
    root.classList.remove("open");
    void root.offsetWidth;
    root.classList.add("open");
    document.body.classList.add("theater-on");
    open = true;
    wasPlaying = false;
    last = performance.now();
    raf = requestAnimationFrame(loop);
    const fullscreen = enterFullscreen();
    wake();
    showHint();
    if (!gestureOn) setChip(MOUSE_HINT.symbol, MOUSE_HINT.label);
    await fullscreen;
    if (record) exportVideo();
    else if (gestureOn) backToStart();
    else play();
  }

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement === root) fsEntered = true;
    else if (open && fsEntered) close();
  });
  document.addEventListener("webkitfullscreenchange", () => {
    if (document.webkitFullscreenElement === root) fsEntered = true;
    else if (open && fsEntered) close();
  });

  root.addEventListener("mousemove", wake);

  let dragX = null;
  root.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".theater-bar")) return;
    dragX = event.clientX;
  });
  root.addEventListener("pointermove", (event) => {
    if (dragX == null || exporting) return;
    const dx = event.clientX - dragX;
    if (Math.abs(dx) > 40) {
      show.next(dx < 0 ? 1 : -1);
      dragX = event.clientX;
    }
  });
  window.addEventListener("pointerup", () => {
    dragX = null;
  });
  canvas.addEventListener("dblclick", () => {
    if (!exporting) toggleFocus();
  });

  window.addEventListener("keydown", (event) => {
    if (!open) return;
    wake();
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key === "m" || event.key === "M") applyMuted(!score.isMuted());
    if (exporting) return;
    if (event.code === "Space") {
      event.preventDefault();
      play();
    }
    if (event.code === "ArrowRight") show.next(1);
    if (event.code === "ArrowLeft") show.next(-1);
    if (event.code === "ArrowUp") show.overview();
    if (event.code === "Enter") toggleFocus();
  });

  bar.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === "replay") play();
    if (act === "music") applyMuted(!score.isMuted());
    if (act === "gesture") setGesture(!gestureOn);
    if (act === "export") exportVideo();
    if (act === "close") close();
    btn.blur();
  });

  applyMuted(localStorage.getItem("a-year-music-muted") === "1");

  return { open: openTheater, close };
}
