/**
 * 本地 MediaPipe Hands：片头比 3→2→1 开始，握拳放大、张开放回、食指挥动翻页。
 * 都要连续稳定几帧才触发，避免误触。
 */

import { FaceLandmarker, FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";

const WASM_ROOT = "../vendor/mediapipe/wasm";
const MODEL_URL = "../vendor/mediapipe/models/hand_landmarker.task";
const FACE_MODEL_URL = "../vendor/mediapipe/models/face_landmarker.task";

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function angleAt(a, b, c) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const abz = (a.z || 0) - (b.z || 0);
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const cbz = (c.z || 0) - (b.z || 0);
  const dot = abx * cbx + aby * cby + abz * cbz;
  const mag = Math.hypot(abx, aby, abz) * Math.hypot(cbx, cby, cbz) || 1;
  return Math.acos(clamp(dot / mag, -1, 1));
}

function fingerExtended(lm, mcp, pip, tip) {
  const angle = angleAt(lm[mcp], lm[pip], lm[tip]);
  const reach = dist(lm[tip], lm[0]) / Math.max(dist(lm[pip], lm[0]), 1e-4);
  const away = dist(lm[tip], lm[mcp]) / Math.max(dist(lm[pip], lm[mcp]), 1e-4);
  return (angle > 2.28 && reach > 1.02 && away > 1.18) || (angle > 2.55 && away > 1.1);
}

function fingerCurled(lm, mcp, pip, tip) {
  const angle = angleAt(lm[mcp], lm[pip], lm[tip]);
  const reach = dist(lm[tip], lm[0]) / Math.max(dist(lm[pip], lm[0]), 1e-4);
  const away = dist(lm[tip], lm[mcp]) / Math.max(dist(lm[pip], lm[mcp]), 1e-4);
  if (fingerExtended(lm, mcp, pip, tip)) return false;
  return angle < 2.2 || reach < 1.1 || away < 1.25;
}

function thumbExtended(lm) {
  const straight = angleAt(lm[2], lm[3], lm[4]) > 2.15;
  const away = dist(lm[4], lm[5]) > dist(lm[3], lm[5]) * 1.05;
  const reach = dist(lm[4], lm[17]) > dist(lm[2], lm[17]) * 0.98;
  return (straight && away) || (away && reach);
}

function analyzeHand(lm) {
  const size = Math.max(dist(lm[0], lm[9]), 1e-4);
  const indexExt = fingerExtended(lm, 5, 6, 8);
  const middleExt = fingerExtended(lm, 9, 10, 12);
  const ringExt = fingerExtended(lm, 13, 14, 16);
  const pinkyExt = fingerExtended(lm, 17, 18, 20);
  const thumbExt = thumbExtended(lm);
  const middleCurl = fingerCurled(lm, 9, 10, 12);
  const ringCurl = fingerCurled(lm, 13, 14, 16);
  const pinkyCurl = fingerCurled(lm, 17, 18, 20);
  const pinchDist = dist(lm[4], lm[8]) / size;
  const curledOthers = [middleCurl, ringCurl, pinkyCurl].filter(Boolean).length;
  const extendedCount = [indexExt, middleExt, ringExt, pinkyExt].filter(Boolean).length;
  const pointing = indexExt && curledOthers >= 1 && !(middleExt && ringExt);
  const thumbSpread = dist(lm[4], lm[9]) / size > 0.62;
  const open =
    extendedCount >= 3 &&
    indexExt &&
    middleExt &&
    (thumbExt || thumbSpread) &&
    pinchDist > 0.48 &&
    curledOthers <= 1;
  // 握拳：食指、中指没伸直，且至少三根手指的指尖收回掌心；大拇指放哪都行
  const palm = [0, 5, 9, 13, 17].reduce(
    (p, i) => ({ x: p.x + lm[i].x / 5, y: p.y + lm[i].y / 5, z: p.z + (lm[i].z || 0) / 5 }),
    { x: 0, y: 0, z: 0 }
  );
  const folded = [[6, 8], [10, 12], [14, 16], [18, 20]].filter(
    ([pip, tip]) => dist(lm[tip], palm) < dist(lm[pip], palm) * 1.1 || dist(lm[tip], palm) / size < 0.75
  ).length;
  const tipsNear = [8, 12, 16, 20].reduce((sum, i) => sum + dist(lm[i], lm[0]), 0) / 4 / size;
  const fist =
    !open &&
    !indexExt &&
    !middleExt &&
    (folded >= 3 || (extendedCount === 0 && curledOthers >= 2 && tipsNear < 1.25));
  return { pointing, open, fist, extendedCount };
}

export function createGestureController({ video, onGesture, onStatus, onSymbol, onFace }) {
  let landmarker = null;
  let faceLandmarker = null;
  let faceTick = 0;
  let stream = null;
  let running = false;
  let raf = 0;
  let lastVideoTime = -1;
  let stable = { name: "", count: 0 };
  let lastFire = 0;
  let lastFireName = "";
  // 挥动时画面会糊，允许短暂丢帧，不立刻清空轨迹
  let swipeTrack = [];
  let swipeMiss = 0;
  let lastSwipe = 0;
  // 倒数：依次比出 3、2、1 根手指（不算大拇指），每个数字稳定几帧才算
  const countdown = { step: 0, at: 0, n: -1, frames: 0 };
  let bothOpenFrames = 0;
  let lastBothOpen = 0;
  // 握拳单独计数：偶尔一两帧没认出或跟丢不清零，松开后才能再触发
  const fistState = { hits: 0, miss: 0, armed: true };

  async function ensureModel() {
    if (landmarker) return;
    onStatus("正在本地加载手势模型…");
    const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);
    const options = {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
      runningMode: "VIDEO",
      numHands: 2,
      // 拳头轮廓不像手掌，门槛放低一点才不容易跟丢
      minHandDetectionConfidence: 0.35,
      minHandPresenceConfidence: 0.35,
      minTrackingConfidence: 0.35,
    };
    try {
      landmarker = await HandLandmarker.createFromOptions(vision, options);
    } catch (error) {
      options.baseOptions.delegate = "CPU";
      landmarker = await HandLandmarker.createFromOptions(vision, options);
    }
    if (onFace) {
      // 人脸只用来在小窗里盖上卡通头像；加载失败不影响手势
      try {
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
      } catch (error) {
        faceLandmarker = null;
      }
    }
  }

  function trackFace() {
    if (!faceLandmarker || faceTick++ % 3 !== 0) return;
    const res = faceLandmarker.detectForVideo(video, performance.now());
    const faces = res.faceLandmarks || [];
    if (!faces.length) {
      onFace(null);
      return;
    }
    let x0 = 1;
    let y0 = 1;
    let x1 = 0;
    let y1 = 0;
    for (const p of faces[0]) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    }
    const cats = (res.faceBlendshapes && res.faceBlendshapes[0] && res.faceBlendshapes[0].categories) || [];
    const score = (name) => (cats.find((c) => c.categoryName === name) || { score: 0 }).score;
    onFace(
      { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
      {
        blinkL: score("eyeBlinkLeft"),
        blinkR: score("eyeBlinkRight"),
        jaw: score("jawOpen"),
        smile: (score("mouthSmileLeft") + score("mouthSmileRight")) / 2,
      }
    );
  }

  function trackCountdown(n, now) {
    if (countdown.step && now - countdown.at > 5000) countdown.step = 0;
    if (n === countdown.n) countdown.frames += 1;
    else {
      countdown.n = n;
      countdown.frames = 1;
    }
    if (countdown.frames !== 4 || n !== 3 - countdown.step) return;
    countdown.step += 1;
    countdown.at = now;
    onGesture("count", { n });
    if (countdown.step === 3) {
      countdown.step = 0;
      onGesture("countdown");
    }
  }

  function fire(name, extra) {
    const now = performance.now();
    if (now - lastFire < 420 && name === lastFireName && name !== "swipe") return;
    lastFire = now;
    lastFireName = name;
    onGesture(name, extra);
  }

  function trackFist(isFist) {
    if (isFist) {
      fistState.hits += 1;
      fistState.miss = 0;
      if (fistState.hits === 4 && fistState.armed) {
        fistState.armed = false;
        fire("fist");
      }
    } else if (++fistState.miss > 4) {
      fistState.hits = 0;
      fistState.armed = true;
    }
  }

  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    if (video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastVideoTime = video.currentTime;
    trackFace();
    const result = landmarker.detectForVideo(video, performance.now());
    const hands = result.landmarks || [];
    if (!hands.length) {
      stable = { name: "", count: 0 };
      trackFist(false);
      if (++swipeMiss > 6) swipeTrack = [];
      onSymbol("", "请把手放进画面");
      return;
    }
    const now = performance.now();
    // 双手同时张开 = 放烟花；两只手都在画面里时不再判断单手手势，免得误触
    if (hands.length >= 2) {
      if (analyzeHand(hands[0]).open && analyzeHand(hands[1]).open) {
        bothOpenFrames += 1;
        if (bothOpenFrames === 5 && now - lastBothOpen > 2500) {
          lastBothOpen = now;
          onGesture("fireworks");
        }
      } else {
        bothOpenFrames = 0;
      }
      stable = { name: "", count: 0 };
      swipeTrack = [];
      onSymbol("🙌", "双手张开 · 放烟花");
      return;
    }
    bothOpenFrames = 0;
    const lm = hands[0];
    const info = analyzeHand(lm);
    trackCountdown(info.extendedCount, now);
    trackFist(info.fist);

    let name = "";
    let symbol = "✋";
    let label = "看到手了";
    if (info.open) {
      name = "open";
      symbol = "🖐️";
      label = "张开手掌 · 放回照片";
    } else if (info.fist) {
      name = "fist";
      symbol = "✊";
      label = "握拳 · 放大这张";
    } else if (info.pointing) {
      name = "point";
      symbol = "☝️";
      label = "食指挥一下 · 下一张";
    }

    if (info.pointing && !info.open) {
      swipeMiss = 0;
      const x = 1 - (lm[8].x + lm[5].x) / 2;
      swipeTrack.push({ t: now, x });
      while (swipeTrack.length > 1 && now - swipeTrack[0].t > 180) swipeTrack.shift();
      const dx = x - swipeTrack[0].x;
      if (Math.abs(dx) > 0.06 && now - lastSwipe > 650) {
        lastSwipe = now;
        swipeTrack = [];
        fire("swipe", { dir: 1 });
      }
    } else if (++swipeMiss > 6) {
      swipeTrack = [];
    }

    if (name && name === stable.name) stable.count += 1;
    else stable = { name, count: name ? 1 : 0 };

    onSymbol(symbol, label);
    if (name && name !== "point" && name !== "fist" && stable.count === 5) fire(name);
  }

  return {
    async start() {
      await ensureModel();
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      running = true;
      onStatus("手势已开启");
      loop();
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach((track) => track.stop());
    },
  };
}
