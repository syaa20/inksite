
"use strict";

// ==============================
// 基本設定
// ==============================

const canvas = document.getElementById("inkCanvas");
const ctx = canvas.getContext("2d");

const statusText = document.getElementById("canvasStatus");
const hint = document.getElementById("canvasHint");

const particles = [];
const MAX_PARTICLES = 350;

let width = 0;
let height = 0;
let dpr = 1;

let drawing = false;
let paused = false;
let lastPoint = null;
let animationId = null;

let selectedColor = "#20c9ed";
let selectedMaterial = "watercolor";
let selectedMode = "free";

// ==============================
// 素材設定
// ==============================

const materials = {
  watercolor: {
    name: "WATERCOLOR",
    description: "透明感のある色が、水の中にふんわり広がります。",
    size: 1.8,
    spread: 1.2,
    speed: 0.7,
    alpha: 0.65
  },
  sumi: {
    name: "SUMI",
    description: "濃淡のある墨が、筆跡のように力強く流れます。",
    size: 1.4,
    spread: 0.6,
    speed: 0.8,
    alpha: 0.9
  },
  neon: {
    name: "NEON",
    description: "鮮やかな色が光をまとって浮かびます。",
    size: 1.2,
    spread: 0.8,
    speed: 1.1,
    alpha: 0.95
  },
  alcohol: {
    name: "ALCOHOL INK",
    description: "細い筋が枝分かれするような模様を作ります。",
    size: 0.8,
    spread: 1.0,
    speed: 1.3,
    alpha: 0.9
  },
  marble: {
    name: "MARBLE",
    description: "強い流れと渦でマーブル模様を作ります。",
    size: 1.2,
    spread: 1.1,
    speed: 1.2,
    alpha: 0.85
  },
  pastel: {
    name: "PASTEL",
    description: "淡い色が柔らかく広がります。",
    size: 2.2,
    spread: 1.5,
    speed: 0.5,
    alpha: 0.5
  },
  aurora: {
    name: "AURORA",
    description: "幻想的な色がゆらめきます。",
    size: 1.8,
    spread: 1.0,
    speed: 0.8,
    alpha: 0.85
  },
  metallic: {
    name: "METALLIC",
    description: "光沢のある粒子がきらめきます。",
    size: 1.0,
    spread: 0.7,
    speed: 0.9,
    alpha: 1
  },
  smoke: {
    name: "SMOKE",
    description: "煙のような雲がゆっくり漂います。",
    size: 2.5,
    spread: 1.6,
    speed: 0.5,
    alpha: 0.5
  },
  gradient: {
    name: "GRADIENT",
    description: "複数の色が混ざり合います。",
    size: 1.8,
    spread: 1.2,
    speed: 0.8,
    alpha: 0.8
  }
};

// ==============================
// モード設定
// ==============================

const modes = {
  free: "なぞった場所にインクが流れます。",
  blend: "色を重ねて混ぜることができます。",
  burst: "タップした場所からインクが弾けます。",
  vortex: "インクが渦を巻くように動きます。"
};

const palette = [
  "#20c9ed",
  "#e34b9b",
  "#9272ff",
  "#f4a84c",
  "#72dfad",
  "#f1e9dc"
];

// ==============================
// キャンバスの初期化
// ==============================

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();

  if (rect.width === 0 || rect.height === 0) return;

  width = rect.width;
  height = rect.height;

  dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#050914";
  ctx.fillRect(0, 0, width, height);

  particles.length = 0;
  stopAnimation();
}

resizeCanvas();

if ("ResizeObserver" in window) {
  const resizeObserver = new ResizeObserver(() => {
    resizeCanvas();
  });

  resizeObserver.observe(canvas);
} else {
  window.addEventListener("resize", resizeCanvas);
}

// ==============================
// 色の決定
// ==============================

function getParticleColor(material) {
  if (material === "sumi") {
    const value = Math.floor(30 + Math.random() * 70);
    return `rgb(${value},${value},${value})`;
  }

  if (material === "aurora") {
    const hue = 170 + Math.random() * 120;
    return `hsl(${hue},90%,65%)`;
  }

  if (material === "gradient") {
    const colors = [
      selectedColor,
      "#e34b9b",
      "#9272ff",
      "#20c9ed"
    ];

    return colors[Math.floor(Math.random() * colors.length)];
  }

  if (material === "metallic" && Math.random() > 0.7) {
    return "#fff1bd";
  }

  return selectedColor;
}

// ==============================
// 粒子を追加
// ==============================

function addParticle(x, y, vx, vy) {
  if (particles.length >= MAX_PARTICLES) {
    particles.splice(0, 5);
  }

  const material = materials[selectedMaterial];

  const spread =
    Number(document.getElementById("spread").value) / 5;

  const brushSize =
    Number(document.getElementById("brushSize").value) / 5;

  const angle = Math.random() * Math.PI * 2;
  const color = getParticleColor(selectedMaterial);

  const life = 45 + Math.random() * 45;

  particles.push({
    x,
    y,

    vx:
      vx * material.speed +
      Math.cos(angle) * Math.random() * material.spread * spread,

    vy:
      vy * material.speed +
      Math.sin(angle) * Math.random() * material.spread * spread,

    size:
      (2 + Math.random() * 3) *
      material.size *
      brushSize,

    color,
    alpha: material.alpha,

    life,
    maxLife: life,

    phase: Math.random() * Math.PI * 2,
    material: selectedMaterial
  });
}

// ==============================
// インクを発生
// ==============================

function emitInk(x, y, dx, dy) {
  const count = Math.min(
    8,
    Math.max(
      3,
      Number(document.getElementById("spread").value)
    )
  );

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * 6;

    addParticle(
      x + Math.cos(angle) * distance,
      y + Math.sin(angle) * distance,
      dx * 0.3,
      dy * 0.3
    );
  }

  startAnimation();
}

// ==============================
// インクを弾けさせる
// ==============================

function burstInk(x, y) {
  for (let i = 0; i < 55; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 5;

    addParticle(
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed
    );
  }

  statusText.textContent = "INK BURST";

  startAnimation();
}

// ==============================
// 粒子の描画
// ==============================

function drawParticle(p) {
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.strokeStyle = p.color;

  if (p.material === "alcohol") {
    ctx.lineWidth = Math.max(1, p.size * 0.5);

    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(
      p.x - p.vx * 3,
      p.y - p.vy * 3
    );
    ctx.stroke();

    return;
  }

  const radius =
    p.material === "smoke"
      ? p.size * 1.6
      : p.size;

  ctx.beginPath();
  ctx.arc(
    p.x,
    p.y,
    radius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  if (p.material === "neon") {
    ctx.globalAlpha = p.alpha * 0.2;

    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y,
      radius * 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

// ==============================
// アニメーション
// ==============================

function updateAndDraw() {
  // 背景色を少しずつ重ねて跡を消す
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(5, 9, 20, 0.08)";
  ctx.fillRect(0, 0, width, height);

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.x += p.vx;
    p.y += p.vy;

    p.vx *= 0.98;
    p.vy *= 0.98;

    p.life--;

    const fade = Math.max(0, p.life / p.maxLife);

    p.alpha = materials[p.material].alpha * fade;
    p.size = Math.max(0.1, p.size);

    drawParticle(p);

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  ctx.globalAlpha = 1;
}

// ==============================
// アニメーション開始
// ==============================

function startAnimation() {
  if (paused || animationId !== null) return;

  function animate() {
    if (paused) {
      animationId = null;
      return;
    }

    updateAndDraw();

    if (particles.length > 0) {
      animationId = requestAnimationFrame(animate);
    } else {
      animationId = null;
    }
  }

  animationId = requestAnimationFrame(animate);
}

// ==============================
// アニメーション停止
// ==============================

function stopAnimation() {
  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
}

// ==============================
// タブを離れたときの軽量化
// ==============================

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopAnimation();
  } else if (!paused && particles.length > 0) {
    startAnimation();
  }
});

// ==============================
// マウス・タッチ位置
// ==============================

function getPointerPosition(event) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

// ==============================
// 描き始め
// ==============================

canvas.addEventListener("pointerdown", event => {
  event.preventDefault();

  paused = false;

  document.getElementById("pauseButton").textContent =
    "一時停止";

  if (canvas.setPointerCapture) {
    canvas.setPointerCapture(event.pointerId);
  }

  const point = getPointerPosition(event);

  if (hint) {
    hint.classList.add("hidden");
  }

  if (selectedMode === "burst") {
    burstInk(point.x, point.y);
    return;
  }

  drawing = true;
  lastPoint = point;

  emitInk(point.x, point.y, 0, 0);

  statusText.textContent = "INK IS FLOWING";
});

// ==============================
// 描いている間
// ==============================

canvas.addEventListener("pointermove", event => {
  if (!drawing || !lastPoint) return;

  const point = getPointerPosition(event);

  const dx = point.x - lastPoint.x;
  const dy = point.y - lastPoint.y;

  const distance = Math.hypot(dx, dy);

  const steps = Math.min(
    6,
    Math.max(1, Math.ceil(distance / 8))
  );

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;

    const x = lastPoint.x + dx * t;
    const y = lastPoint.y + dy * t;

    if (selectedMode === "vortex") {
      emitInk(x, y, -dy * 0.3, dx * 0.3);
    } else {
      emitInk(x, y, dx * 0.3, dy * 0.3);
    }
  }

  lastPoint = point;
});

// ==============================
// 描画終了
// ==============================

function stopDrawing() {
  drawing = false;
  lastPoint = null;
}

canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);
canvas.addEventListener("lostpointercapture", stopDrawing);

// ==============================
// 素材の切り替え
// ==============================

document.querySelectorAll(".material-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".material-button").forEach(item => {
      item.classList.toggle("selected", item === button);
    });

    selectedMaterial = button.dataset.material;

    document.getElementById("materialName").textContent =
      materials[selectedMaterial].name;

    document.getElementById("materialDescription").textContent =
      materials[selectedMaterial].description;
  });
});

// ==============================
// モードの切り替え
// ==============================

document.querySelectorAll(".mode-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode-button").forEach(item => {
      item.classList.toggle("selected", item === button);
    });

    selectedMode = button.dataset.mode;

    document.getElementById("modeDescription").textContent =
      modes[selectedMode];

    statusText.textContent =
      selectedMode.toUpperCase() + " MODE";
  });
});

// ==============================
// 色の切り替え
// ==============================

document.querySelectorAll(".color-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".color-button").forEach(item => {
      item.classList.toggle("selected", item === button);
    });

    selectedColor = button.dataset.color;
  });
});

// ==============================
// スライダー
// ==============================

const sliderSettings = [
  ["spread", "spreadValue"],
  ["swirl", "swirlValue"],
  ["brushSize", "sizeValue"]
];

sliderSettings.forEach(([sliderId, outputId]) => {
  const slider = document.getElementById(sliderId);
  const output = document.getElementById(outputId);

  slider.addEventListener("input", () => {
    output.textContent = slider.value;
  });
});

// ==============================
// 一時停止ボタン
// ==============================

document.getElementById("pauseButton").addEventListener("click", event => {
  paused = !paused;

  if (paused) {
    stopAnimation();
    event.currentTarget.textContent = "再生する";
  } else {
    event.currentTarget.textContent = "一時停止";
    startAnimation();
  }
});

// ==============================
// ランダムな色
// ==============================

document.getElementById("randomButton").addEventListener("click", () => {
  selectedColor =
    palette[Math.floor(Math.random() * palette.length)];

  document.querySelectorAll(".color-button").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.color === selectedColor
    );
  });
});

// ==============================
// クリアボタン
// ==============================

document.getElementById("clearButton").addEventListener("click", () => {
  particles.length = 0;

  stopAnimation();

  ctx.globalAlpha = 1;
  ctx.fillStyle = "#050914";
  ctx.fillRect(0, 0, width, height);

  if (hint) {
    hint.classList.remove("hidden");
  }

  statusText.textContent = "CANVAS CLEARED";
});

// ==============================
// 保存ボタン
// ==============================

document.getElementById("saveButton").addEventListener("click", () => {
  const link = document.createElement("a");

  link.download = "ink-flow-art.png";
  link.href = canvas.toDataURL("image/png");

  link.click();
});

// ==============================
// 起動完了
// ==============================

statusText.textContent = "READY TO CREATE";