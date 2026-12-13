import { sound } from "./audio.js";
import { initSprites, sprites, TILE_SIZE } from "./sprites.js";
import { createWorldState, isCrateWalkable, isSolidTile, MAP_COLS, MAP_ROWS } from "./world.js";

const VIEW_W = 320;
const VIEW_H = 180;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

// Offscreen lighting layer for twilight atmosphere & warm lantern glow
const lightCanvas = document.createElement("canvas");
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;
const lightCtx = lightCanvas.getContext("2d");

const titleOverlay = document.getElementById("title-overlay");
const winOverlay = document.getElementById("win-overlay");
const startBtn = document.getElementById("start-btn");
const replayBtn = document.getElementById("replay-btn");
const muteBtn = document.getElementById("mute-btn");
const statTimeEl = document.getElementById("stat-time");
const statFirefliesEl = document.getElementById("stat-fireflies");

initSprites();

let world = createWorldState();
let mode = "title"; // "title" | "play" | "ending" | "win"
let elapsedSeconds = 0;
let globalTime = 0;
let endingTimer = 0;

const player = {
  tx: 18,
  ty: 13,
  px: 18 * TILE_SIZE,
  py: 13 * TILE_SIZE,
  dir: "up", // "up" | "down" | "left" | "right"
  moving: false,
  targetTx: 18,
  targetTy: 13,
  moveProgress: 0,
  walkFrame: 0,
  stepTimer: 0,
};

const crateAnim = {
  moving: false,
  startX: 0,
  startY: 0,
  endX: 0,
  endY: 0,
  px: 26 * TILE_SIZE,
  py: 10 * TILE_SIZE,
  progress: 0,
};

const dialogue = {
  active: false,
  speaker: "",
  lines: [],
  lineIndex: 0,
  charIndex: 0,
  timer: 0,
  pitch: 500,
};

const particles = [];
const keys = new Set();

function resetGame() {
  world = createWorldState();
  elapsedSeconds = 0;
  endingTimer = 0;
  particles.length = 0;

  player.tx = 18;
  player.ty = 13;
  player.targetTx = 18;
  player.targetTy = 13;
  player.px = 18 * TILE_SIZE;
  player.py = 13 * TILE_SIZE;
  player.dir = "up";
  player.moving = false;
  player.moveProgress = 0;

  crateAnim.moving = false;
  crateAnim.px = world.crate.tx * TILE_SIZE;
  crateAnim.py = world.crate.ty * TILE_SIZE;

  dialogue.active = false;
  mode = "play";

  titleOverlay.classList.add("hidden");
  winOverlay.classList.add("hidden");

  openDialogue("Elder Rowan", [
    "Pip! The Great Hearthstone has gone dark. Relight the 3 Ancient Lanterns across Duskhollow Valley so the village can find its way home!",
  ], 360);
}

function openDialogue(speaker, lines, pitch = 500) {
  dialogue.active = true;
  dialogue.speaker = speaker;
  dialogue.lines = lines;
  dialogue.lineIndex = 0;
  dialogue.charIndex = 0;
  dialogue.timer = 0;
  dialogue.pitch = pitch;
}

function advanceDialogue() {
  if (!dialogue.active) return;
  const currentLine = dialogue.lines[dialogue.lineIndex];
  if (dialogue.charIndex < currentLine.length) {
    dialogue.charIndex = currentLine.length;
    return;
  }
  if (dialogue.lineIndex + 1 < dialogue.lines.length) {
    dialogue.lineIndex++;
    dialogue.charIndex = 0;
    dialogue.timer = 0;
    sound.blip(dialogue.pitch);
  } else {
    dialogue.active = false;
  }
}

function spawnBurst(wx, wy, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 14 + Math.random() * 26;
    particles.push({
      x: wx,
      y: wy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 8,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2,
      color,
      size: Math.random() < 0.5 ? 2 : 1,
    });
  }
}

function getFacingTile() {
  const offsets = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  };
  const [dx, dy] = offsets[player.dir];
  return { tx: player.tx + dx, ty: player.ty + dy };
}

function getInteractable() {
  const { tx, ty } = getFacingTile();

  const npc = world.npcs.find((n) => n.tx === tx && n.ty === ty);
  if (npc) return { type: "npc", label: "Talk", target: npc };

  const lantern = world.lanterns.find((l) => l.tx === tx && l.ty === ty);
  if (lantern) {
    return {
      type: "lantern",
      label: lantern.lit ? "Inspect" : "Light",
      target: lantern,
    };
  }

  if (world.hearth.tx === tx && world.hearth.ty === ty) {
    return { type: "hearth", label: "Hearthstone", target: world.hearth };
  }

  const sign = world.signs.find((s) => s.tx === tx && s.ty === ty);
  if (sign) return { type: "sign", label: "Read", target: sign };

  return null;
}

function handleInteract() {
  if (mode !== "play") return;
  if (dialogue.active) {
    advanceDialogue();
    return;
  }

  const item = getInteractable();
  if (!item) return;

  if (item.type === "npc") {
    sound.blip(item.target.pitch);
    openDialogue(item.target.name, item.target.getDialogue(world), item.target.pitch);
  } else if (item.type === "sign") {
    sound.blip(460);
    openDialogue("Wooden Sign", [item.target.text], 460);
  } else if (item.type === "lantern") {
    const l = item.target;
    if (!l.lit) {
      l.lit = true;
      sound.lanternLight();
      spawnBurst(l.tx * TILE_SIZE + 8, l.ty * TILE_SIZE + 6, "#ffe07d", 18);
      const litCount = world.lanterns.filter((x) => x.lit).length;
      const extra =
        litCount === 3
          ? "All 3 Ancient Lanterns are now lit! Return to the Great Hearthstone in Duskhollow Square."
          : `${litCount} of 3 lanterns lit.`;
      openDialogue(l.name, [l.message, extra], 620);
    } else {
      sound.blip(620);
      openDialogue(l.name, ["The lantern burns steadily with a warm golden flame."], 620);
    }
  } else if (item.type === "hearth") {
    const litCount = world.lanterns.filter((x) => x.lit).length;
    if (litCount < 3) {
      sound.blip(340);
      openDialogue(
        "Great Hearthstone",
        [`The stone is cold. Relight all 3 Ancient Lanterns first (${litCount}/3 lit).`],
        340
      );
    } else if (!world.hearth.lit) {
      world.hearth.lit = true;
      mode = "ending";
      endingTimer = 0;
      sound.victory();
      spawnBurst(world.hearth.tx * TILE_SIZE + 8, world.hearth.ty * TILE_SIZE + 6, "#f5b942", 28);
    }
  }
}

function tryMove(dx, dy, dir) {
  player.dir = dir;
  if (player.moving || crateAnim.moving) return;

  const nx = player.tx + dx;
  const ny = player.ty + dy;

  // Check crate push
  if (world.crate.tx === nx && world.crate.ty === ny) {
    const cx = nx + dx;
    const cy = ny + dy;
    if (isCrateWalkable(world, cx, cy)) {
      crateAnim.moving = true;
      crateAnim.startX = world.crate.tx * TILE_SIZE;
      crateAnim.startY = world.crate.ty * TILE_SIZE;
      crateAnim.endX = cx * TILE_SIZE;
      crateAnim.endY = cy * TILE_SIZE;
      crateAnim.progress = 0;
      world.crate.tx = cx;
      world.crate.ty = cy;
      sound.switchClick();
    } else {
      return;
    }
  } else if (isSolidTile(world, nx, ny)) {
    return;
  }

  player.moving = true;
  player.targetTx = nx;
  player.targetTy = ny;
  player.moveProgress = 0;
  sound.step();
}

function checkTileTriggers() {
  // Bridge rune pad
  if (!world.bridgeOpen && player.tx === world.bridgeRune.tx && player.ty === world.bridgeRune.ty) {
    world.bridgeOpen = true;
    sound.switchClick();
    spawnBurst(21 * TILE_SIZE, 20 * TILE_SIZE + 8, "#82e8c0", 14);
    openDialogue("Rune Pad", ["A soft chime echoes—the sunken pier bridge rises from the water!"], 560);
  }

  // Gate rune pad (triggered by crate)
  if (!world.gateOpen && world.crate.tx === world.gateRune.tx && world.crate.ty === world.gateRune.ty) {
    world.gateOpen = true;
    sound.switchClick();
    spawnBurst(24 * TILE_SIZE + 8, 7 * TILE_SIZE + 8, "#82e8c0", 16);
    openDialogue("Watchtower Gate", ["Click! The heavy stone gate to Watchtower Hill unlocks."], 560);
  }

  // Collect fireflies
  for (const f of world.fireflies) {
    if (!f.collected && f.tx === player.tx && f.ty === player.ty) {
      f.collected = true;
      sound.firefly();
      spawnBurst(f.tx * TILE_SIZE + 8, f.ty * TILE_SIZE + 8, "#82e8c0", 12);
    }
  }
}

function update(dt) {
  globalTime += dt;

  // Ambient particles for lit lanterns & hearth
  for (const l of world.lanterns) {
    if (l.lit && Math.random() < dt * 3.5) {
      particles.push({
        x: l.tx * TILE_SIZE + 6 + Math.random() * 4,
        y: l.ty * TILE_SIZE + 5,
        vx: (Math.random() - 0.5) * 6,
        vy: -10 - Math.random() * 8,
        life: 0.7,
        maxLife: 0.7,
        color: Math.random() < 0.5 ? "#ffe07d" : "#f5b942",
        size: 1,
      });
    }
  }

  if (world.hearth.lit && Math.random() < dt * 7) {
    particles.push({
      x: world.hearth.tx * TILE_SIZE + 5 + Math.random() * 6,
      y: world.hearth.ty * TILE_SIZE + 6,
      vx: (Math.random() - 0.5) * 12,
      vy: -14 - Math.random() * 12,
      life: 0.9,
      maxLife: 0.9,
      color: Math.random() < 0.5 ? "#ffe07d" : "#e86a2c",
      size: Math.random() < 0.4 ? 2 : 1,
    });
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  if (mode === "ending") {
    endingTimer += dt;
    if (endingTimer > 2.4) {
      mode = "win";
      const mins = Math.floor(elapsedSeconds / 60);
      const secs = Math.floor(elapsedSeconds % 60)
        .toString()
        .padStart(2, "0");
      const fireflyCount = world.fireflies.filter((f) => f.collected).length;
      statTimeEl.textContent = `${mins}:${secs}`;
      statFirefliesEl.textContent = `${fireflyCount} / ${world.fireflies.length}`;
      winOverlay.classList.remove("hidden");
    }
    return;
  }

  if (mode !== "play") return;

  elapsedSeconds += dt;

  // Typewriter dialogue update
  if (dialogue.active) {
    const line = dialogue.lines[dialogue.lineIndex];
    if (dialogue.charIndex < line.length) {
      dialogue.timer += dt;
      while (dialogue.timer >= 0.024 && dialogue.charIndex < line.length) {
        dialogue.timer -= 0.024;
        dialogue.charIndex++;
        if (dialogue.charIndex % 3 === 0) {
          sound.blip(dialogue.pitch);
        }
      }
    }
    return;
  }

  // Crate slide interpolation
  if (crateAnim.moving) {
    crateAnim.progress += dt * 5.5;
    if (crateAnim.progress >= 1) {
      crateAnim.moving = false;
      crateAnim.px = crateAnim.endX;
      crateAnim.py = crateAnim.endY;
      checkTileTriggers();
    } else {
      crateAnim.px = crateAnim.startX + (crateAnim.endX - crateAnim.startX) * crateAnim.progress;
      crateAnim.py = crateAnim.startY + (crateAnim.endY - crateAnim.startY) * crateAnim.progress;
    }
  }

  // Player tile movement
  if (player.moving) {
    player.moveProgress += dt * 5.2;
    player.stepTimer += dt;
    if (player.stepTimer > 0.14) {
      player.stepTimer = 0;
      player.walkFrame = 1 - player.walkFrame;
    }
    if (player.moveProgress >= 1) {
      player.moving = false;
      player.tx = player.targetTx;
      player.ty = player.targetTy;
      player.px = player.tx * TILE_SIZE;
      player.py = player.ty * TILE_SIZE;
      player.walkFrame = 0;
      checkTileTriggers();
    } else {
      const sx = player.tx * TILE_SIZE;
      const sy = player.ty * TILE_SIZE;
      const ex = player.targetTx * TILE_SIZE;
      const ey = player.targetTy * TILE_SIZE;
      player.px = sx + (ex - sx) * player.moveProgress;
      player.py = sy + (ey - sy) * player.moveProgress;
    }
  } else {
    // Poll movement keys
    if (keys.has("ArrowUp") || keys.has("KeyW")) tryMove(0, -1, "up");
    else if (keys.has("ArrowDown") || keys.has("KeyS")) tryMove(0, 1, "down");
    else if (keys.has("ArrowLeft") || keys.has("KeyA")) tryMove(-1, 0, "left");
    else if (keys.has("ArrowRight") || keys.has("KeyD")) tryMove(1, 0, "right");
  }
}

function drawTile(ch, tx, ty, waterFrame) {
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;

  // Base ground
  const grassKey = (tx + ty) % 2 === 0 ? "grass1" : "grass2";
  if (ch === ",") ctx.drawImage(sprites.path, x, y);
  else if (ch === "c") ctx.drawImage(sprites.cobble, x, y);
  else if (ch === "w") ctx.drawImage(waterFrame === 0 ? sprites.water1 : sprites.water2, x, y);
  else if (ch === "=") ctx.drawImage(sprites.pier, x, y);
  else if (ch === "B") {
    ctx.drawImage(world.bridgeOpen ? sprites.pier : waterFrame === 0 ? sprites.water1 : sprites.water2, x, y);
  } else if (ch === "R") {
    const active =
      (tx === world.bridgeRune.tx && ty === world.bridgeRune.ty && world.bridgeOpen) ||
      (tx === world.gateRune.tx && ty === world.gateRune.ty && world.gateOpen);
    ctx.drawImage(active ? sprites.runeOn : sprites.runeOff, x, y);
  } else {
    ctx.drawImage(sprites[grassKey], x, y);
  }

  // Foreground tile objects
  if (ch === "T") ctx.drawImage(sprites.tree, x, y);
  else if (ch === "#") ctx.drawImage(sprites.wall, x, y);
  else if (ch === "H") ctx.drawImage(sprites.house, x, y);
  else if (ch === "S") ctx.drawImage(sprites.sign, x, y);
  else if (ch === "G" && !world.gateOpen) ctx.drawImage(sprites.gateClosed, x, y);
}

function punchLight(x, y, radius) {
  const grad = lightCtx.createRadialGradient(x, y, 2, x, y, radius);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.55, "rgba(255, 255, 255, 0.55)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  lightCtx.fillStyle = grad;
  lightCtx.beginPath();
  lightCtx.arc(x, y, radius, 0, Math.PI * 2);
  lightCtx.fill();
}

function render() {
  const camX = Math.max(0, Math.min(MAP_COLS * TILE_SIZE - VIEW_W, Math.round(player.px + 8 - VIEW_W / 2)));
  const camY = Math.max(0, Math.min(MAP_ROWS * TILE_SIZE - VIEW_H, Math.round(player.py + 8 - VIEW_H / 2)));

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-camX, -camY);

  const waterFrame = Math.floor(globalTime * 2) % 2;

  // Draw visible tiles
  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
  const endCol = Math.min(MAP_COLS - 1, Math.ceil((camX + VIEW_W) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
  const endRow = Math.min(MAP_ROWS - 1, Math.ceil((camY + VIEW_H) / TILE_SIZE));

  for (let ty = startRow; ty <= endRow; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      drawTile(world.grid[ty][tx], tx, ty, waterFrame);
    }
  }

  // Draw crate
  ctx.drawImage(sprites.crate, Math.round(crateAnim.px), Math.round(crateAnim.py));

  // Draw hearthstone
  ctx.drawImage(
    world.hearth.lit ? sprites.hearthOn : sprites.hearthOff,
    world.hearth.tx * TILE_SIZE,
    world.hearth.ty * TILE_SIZE
  );

  // Draw lanterns
  for (const l of world.lanterns) {
    ctx.drawImage(l.lit ? sprites.lanternOn : sprites.lanternOff, l.tx * TILE_SIZE, l.ty * TILE_SIZE);
  }

  // Draw fireflies
  for (const f of world.fireflies) {
    if (f.collected) continue;
    const fx = f.tx * TILE_SIZE + 8 + Math.sin(globalTime * 3 + f.id) * 2;
    const fy = f.ty * TILE_SIZE + 8 + Math.cos(globalTime * 2.5 + f.id) * 2;
    ctx.fillStyle = "#82e8c0";
    ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
  }

  // Draw NPCs
  for (const npc of world.npcs) {
    ctx.drawImage(sprites[npc.sprite], npc.tx * TILE_SIZE, npc.ty * TILE_SIZE);
  }

  // Draw Pip
  const dirCap = player.dir.charAt(0).toUpperCase() + player.dir.slice(1);
  const pipKey = `pip${dirCap}${player.walkFrame}`;
  ctx.drawImage(sprites[pipKey], Math.round(player.px), Math.round(player.py));

  // Draw particles
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }

  ctx.restore();

  // Twilight lighting overlay
  const litCount = world.lanterns.filter((l) => l.lit).length;
  const darkness = world.hearth.lit ? 0.12 : Math.max(0.28, 0.58 - litCount * 0.09);

  lightCtx.globalCompositeOperation = "source-over";
  lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.fillStyle = `rgba(8, 12, 26, ${darkness})`;
  lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);

  lightCtx.globalCompositeOperation = "destination-out";
  // Pip's Spark Rod glow
  const flicker = Math.sin(globalTime * 6) * 2;
  punchLight(player.px + 8 - camX, player.py + 8 - camY, 44 + flicker);

  // Lit lanterns glow
  for (const l of world.lanterns) {
    if (l.lit) {
      punchLight(l.tx * TILE_SIZE + 8 - camX, l.ty * TILE_SIZE + 8 - camY, 64 + flicker);
    }
  }

  // Hearthstone glow
  if (world.hearth.lit) {
    punchLight(world.hearth.tx * TILE_SIZE + 8 - camX, world.hearth.ty * TILE_SIZE + 8 - camY, 120 + flicker);
  }

  // Fireflies soft glow
  for (const f of world.fireflies) {
    if (!f.collected) {
      punchLight(f.tx * TILE_SIZE + 8 - camX, f.ty * TILE_SIZE + 8 - camY, 16);
    }
  }

  ctx.drawImage(lightCanvas, 0, 0);

  // HUD
  if (mode === "play" || mode === "ending") {
    drawHUD(litCount);
  }

  // Dialogue Box
  if (dialogue.active) {
    drawDialogue();
  }
}

function drawHUD(litCount) {
  const fireflyCount = world.fireflies.filter((f) => f.collected).length;
  ctx.fillStyle = "rgba(13, 17, 28, 0.82)";
  ctx.fillRect(6, 6, 124, 16);
  ctx.strokeStyle = "#3b476b";
  ctx.lineWidth = 1;
  ctx.strokeRect(6.5, 6.5, 123, 15);

  ctx.font = "8px 'Courier New', monospace";
  ctx.fillStyle = "#f5b942";
  ctx.fillText(`Lanterns ${litCount}/3`, 11, 17);

  ctx.fillStyle = "#82e8c0";
  ctx.fillText(`Bugs ${fireflyCount}/5`, 80, 17);

  // Context prompt
  if (!dialogue.active && mode === "play") {
    const item = getInteractable();
    if (item) {
      const label = `[E] ${item.label}`;
      const w = label.length * 5 + 10;
      const px = VIEW_W - w - 6;
      ctx.fillStyle = "rgba(13, 17, 28, 0.85)";
      ctx.fillRect(px, 6, w, 15);
      ctx.strokeStyle = "#f5b942";
      ctx.strokeRect(px + 0.5, 6.5, w - 1, 14);
      ctx.fillStyle = "#fff6df";
      ctx.fillText(label, px + 5, 16);
    }
  }
}

function wrapText(text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawDialogue() {
  const bx = 10;
  const by = VIEW_H - 54;
  const bw = VIEW_W - 20;
  const bh = 46;

  ctx.fillStyle = "rgba(13, 17, 28, 0.94)";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#f5b942";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

  ctx.font = "bold 8px 'Courier New', monospace";
  ctx.fillStyle = "#f5b942";
  ctx.fillText(dialogue.speaker, bx + 7, by + 11);

  ctx.font = "8px 'Courier New', monospace";
  ctx.fillStyle = "#eef1f8";
  const visible = dialogue.lines[dialogue.lineIndex].slice(0, dialogue.charIndex);
  const wrapped = wrapText(visible, bw - 16);
  wrapped.slice(0, 3).forEach((ln, i) => {
    ctx.fillText(ln, bx + 7, by + 22 + i * 10);
  });

  if (dialogue.charIndex >= dialogue.lines[dialogue.lineIndex].length) {
    if (Math.floor(globalTime * 3) % 2 === 0) {
      ctx.fillStyle = "#ffe07d";
      ctx.fillText("▼", bx + bw - 13, by + bh - 6);
    }
  }
}

// Input listeners
window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (e.code === "Space" || e.code === "KeyE" || e.code === "Enter") {
    if (mode === "title") {
      sound.init();
      resetGame();
    } else if (mode === "play") {
      handleInteract();
    }
  } else if (e.code === "KeyM") {
    const muted = sound.toggleMute();
    muteBtn.textContent = muted ? "Sound: OFF" : "Sound: ON";
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

startBtn.addEventListener("click", () => {
  sound.init();
  resetGame();
});

replayBtn.addEventListener("click", () => {
  sound.init();
  resetGame();
});

muteBtn.addEventListener("click", () => {
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? "Sound: OFF" : "Sound: ON";
});

// Main loop
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
