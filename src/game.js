import { sound } from "./audio.js";
import { initSprites, sprites, TILE_SIZE } from "./sprites.js";
import {
  createWorldState,
  isCrateWalkable,
  isSolidTile,
  MAP_COLS,
  MAP_ROWS,
  MISSIONS,
} from "./world.js";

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
lightCtx.imageSmoothingEnabled = false;

const titleOverlay = document.getElementById("title-overlay");
const winOverlay = document.getElementById("win-overlay");
const hudOverlay = document.getElementById("hud-overlay");
const hudLanternsEl = document.getElementById("hud-lanterns");
const hudFirefliesEl = document.getElementById("hud-fireflies");
const hudMissionEl = document.getElementById("hud-mission");
const hudPromptEl = document.getElementById("hud-prompt");
const dialogueBoxEl = document.getElementById("dialogue-box");
const dialogueSpeakerEl = document.getElementById("dialogue-speaker");
const dialogueTextEl = document.getElementById("dialogue-text");
const dialogueNextEl = document.getElementById("dialogue-next");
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
  tx: 35,
  ty: 21,
  px: 35 * TILE_SIZE,
  py: 21 * TILE_SIZE,
  dir: "up", // "up" | "down" | "left" | "right"
  moving: false,
  targetTx: 35,
  targetTy: 21,
  moveProgress: 0,
  walkFrame: 0,
  stepTimer: 0,
};

const crateAnim = {
  moving: false,
  crateRef: null,
  startX: 0,
  startY: 0,
  endX: 0,
  endY: 0,
  px: 0,
  py: 0,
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

  player.tx = 35;
  player.ty = 21;
  player.targetTx = 35;
  player.targetTy = 21;
  player.px = 35 * TILE_SIZE;
  player.py = 21 * TILE_SIZE;
  player.dir = "up";
  player.moving = false;
  player.moveProgress = 0;
  player.walkFrame = 0;

  crateAnim.moving = false;
  crateAnim.crateRef = null;

  dialogue.active = false;
  mode = "play";

  titleOverlay.classList.add("hidden");
  winOverlay.classList.add("hidden");
  hudOverlay.classList.remove("hidden");
  dialogueBoxEl.classList.add("hidden");

  openDialogue(
    "The Twilight Settling",
    [
      "The Great Hearthstone has gone cold! Speak with Elder Rowan beside the stone to begin your journey.",
    ],
    420
  );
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

  if (!world.shard.collected && world.shard.tx === tx && world.shard.ty === ty) {
    return { type: "shard", label: "Take Shard", target: world.shard };
  }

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

  if (
    ty >= 0 &&
    ty < MAP_ROWS &&
    tx >= 0 &&
    tx < MAP_COLS &&
    world.grid[ty][tx] === "2" &&
    !world.watchtowerSealOpen
  ) {
    return { type: "sealGate", label: "Unseal Gate", target: { tx, ty } };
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
    const npc = item.target;
    sound.blip(npc.pitch);
    openDialogue(npc.name, npc.getDialogue(world), npc.pitch);
    if (npc.id === "elder" && world.missionIndex === 0) {
      world.missionIndex = 1;
    }
  } else if (item.type === "sign") {
    sound.blip(460);
    openDialogue("Wooden Sign", [item.target.text], 460);
  } else if (item.type === "shard") {
    world.shard.collected = true;
    sound.lanternLight();
    spawnBurst(world.shard.tx * TILE_SIZE + 8, world.shard.ty * TILE_SIZE + 8, "#ffe07d", 20);
    if (world.missionIndex === 3) {
      world.missionIndex = 4;
    }
    openDialogue(
      "Ember Shard",
      [
        "You claimed the glowing Ember Shard!",
        "Head North-East to Watchtower Hill and use it to unseal the outer Watchtower Gate.",
      ],
      660
    );
  } else if (item.type === "sealGate") {
    if (world.shard.collected) {
      world.watchtowerSealOpen = true;
      sound.lanternLight();
      spawnBurst(item.target.tx * TILE_SIZE + 8, item.target.ty * TILE_SIZE + 8, "#82e8c0", 18);
      openDialogue("Watchtower Seal", ["The Ember Shard melts the frost seal—the Watchtower Gate swings open!"], 580);
    } else {
      sound.blip(320);
      openDialogue(
        "Watchtower Seal",
        ["An ancient frost seal blocks the Watchtower. Find the Ember Shard in Crystal Cavern (East) first."],
        320
      );
    }
  } else if (item.type === "lantern") {
    const l = item.target;
    if (l.lit) {
      sound.blip(620);
      openDialogue(l.name, ["The lantern burns steadily with a warm golden flame."], 620);
      return;
    }
    if (world.missionIndex < l.requiredMission) {
      sound.blip(320);
      openDialogue(
        l.name,
        ["A misty seal dims this lantern for now. Follow your current mission first!"],
        320
      );
      return;
    }
    l.lit = true;
    sound.lanternLight();
    spawnBurst(l.tx * TILE_SIZE + 8, l.ty * TILE_SIZE + 6, "#ffe07d", 18);

    if (l.id === "forest" && world.missionIndex === 1) {
      world.missionIndex = 2;
      openDialogue(l.name, [l.message, "Next Mission: Travel South to Sunken Pier and light the Harbor Lantern."], 620);
    } else if (l.id === "harbor" && world.missionIndex === 2) {
      world.missionIndex = 3;
      openDialogue(
        l.name,
        [l.message, "Next Mission: Explore Crystal Cavern to the East and claim the Ember Shard."],
        620
      );
    } else if (l.id === "summit" && world.missionIndex === 4) {
      world.missionIndex = 5;
      openDialogue(
        l.name,
        [l.message, "Final Mission: Return to Duskhollow Square and reignite the Great Hearthstone!"],
        620
      );
    } else {
      openDialogue(l.name, [l.message], 620);
    }
  } else if (item.type === "hearth") {
    const litCount = world.lanterns.filter((x) => x.lit).length;
    if (litCount < 3) {
      sound.blip(340);
      openDialogue(
        "Great Hearthstone",
        [`The stone is cold. Follow the Keeper's path and relight all 3 Ancient Lanterns first (${litCount}/3 lit).`],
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
  const crate = world.crates.find((c) => c.tx === nx && c.ty === ny);
  if (crate) {
    const cx = nx + dx;
    const cy = ny + dy;
    if (isCrateWalkable(world, cx, cy)) {
      crateAnim.moving = true;
      crateAnim.crateRef = crate;
      crateAnim.startX = crate.tx * TILE_SIZE;
      crateAnim.startY = crate.ty * TILE_SIZE;
      crateAnim.endX = cx * TILE_SIZE;
      crateAnim.endY = cy * TILE_SIZE;
      crateAnim.px = crateAnim.startX;
      crateAnim.py = crateAnim.startY;
      crateAnim.progress = 0;
      crate.tx = cx;
      crate.ty = cy;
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
  if (!world.bridgeOpen && player.tx === world.runes.bridge.tx && player.ty === world.runes.bridge.ty) {
    world.bridgeOpen = true;
    sound.switchClick();
    spawnBurst(38 * TILE_SIZE, 35 * TILE_SIZE + 8, "#82e8c0", 16);
    openDialogue("Bridge Rune", ["A soft chime echoes—the sunken pier bridge rises from the water!"], 560);
  }

  // Cavern vault rune pad
  const cavernCrate = world.crates.find((c) => c.id === "cavern");
  if (
    !world.cavernGateOpen &&
    cavernCrate &&
    cavernCrate.tx === world.runes.cavern.tx &&
    cavernCrate.ty === world.runes.cavern.ty
  ) {
    world.cavernGateOpen = true;
    sound.switchClick();
    spawnBurst(62 * TILE_SIZE + 8, 29 * TILE_SIZE + 8, "#82e8c0", 16);
    openDialogue("Cavern Vault", ["Click! The stone vault gate to the south slides open."], 560);
  }

  // Summit gate rune pad
  const summitCrate = world.crates.find((c) => c.id === "summit");
  if (
    !world.summitGateOpen &&
    summitCrate &&
    summitCrate.tx === world.runes.summit.tx &&
    summitCrate.ty === world.runes.summit.ty
  ) {
    world.summitGateOpen = true;
    sound.switchClick();
    spawnBurst(52 * TILE_SIZE + 8, 8 * TILE_SIZE + 8, "#82e8c0", 16);
    openDialogue("Summit Gate", ["Click! The upper Watchtower gate unlocks, clearing the path to the Summit Lantern."], 560);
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
      crateAnim.crateRef = null;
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
    player.moveProgress += dt * 5.4;
    player.stepTimer += dt;
    if (player.stepTimer >= 0.12) {
      player.stepTimer -= 0.12;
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
    if (keys.has("ArrowUp") || keys.has("KeyW")) tryMove(0, -1, "up");
    else if (keys.has("ArrowDown") || keys.has("KeyS")) tryMove(0, 1, "down");
    else if (keys.has("ArrowLeft") || keys.has("KeyA")) tryMove(-1, 0, "left");
    else if (keys.has("ArrowRight") || keys.has("KeyD")) tryMove(1, 0, "right");
  }
}

function drawTile(ch, tx, ty, waterFrame) {
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;

  const grassKey = (tx + ty) % 2 === 0 ? "grass1" : "grass2";
  if (ch === ",") ctx.drawImage(sprites.path, x, y);
  else if (ch === "c") ctx.drawImage(sprites.cobble, x, y);
  else if (ch === "w") ctx.drawImage(waterFrame === 0 ? sprites.water1 : sprites.water2, x, y);
  else if (ch === "=") ctx.drawImage(sprites.pier, x, y);
  else if (ch === "B") {
    ctx.drawImage(world.bridgeOpen ? sprites.pier : waterFrame === 0 ? sprites.water1 : sprites.water2, x, y);
  } else if (ch === "R") {
    const active =
      (tx === world.runes.bridge.tx && ty === world.runes.bridge.ty && world.bridgeOpen) ||
      (tx === world.runes.cavern.tx && ty === world.runes.cavern.ty && world.cavernGateOpen) ||
      (tx === world.runes.summit.tx && ty === world.runes.summit.ty && world.summitGateOpen);
    ctx.drawImage(active ? sprites.runeOn : sprites.runeOff, x, y);
  } else {
    ctx.drawImage(sprites[grassKey], x, y);
  }

  if (ch === "T") ctx.drawImage(sprites.tree, x, y);
  else if (ch === "#") ctx.drawImage(sprites.wall, x, y);
  else if (ch === "H") ctx.drawImage(sprites.house, x, y);
  else if (ch === "S") ctx.drawImage(sprites.sign, x, y);
  else if (ch === "1" && !world.cavernGateOpen) ctx.drawImage(sprites.gateClosed, x, y);
  else if (ch === "2" && !world.watchtowerSealOpen) ctx.drawImage(sprites.gateClosed, x, y);
  else if (ch === "3" && !world.summitGateOpen) ctx.drawImage(sprites.gateClosed, x, y);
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
  ctx.imageSmoothingEnabled = false;
  const playerDrawX = Math.round(player.px);
  const playerDrawY = Math.round(player.py);

  const camX = Math.max(0, Math.min(MAP_COLS * TILE_SIZE - VIEW_W, playerDrawX + 8 - VIEW_W / 2));
  const camY = Math.max(0, Math.min(MAP_ROWS * TILE_SIZE - VIEW_H, playerDrawY + 8 - VIEW_H / 2));

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-camX, -camY);

  const waterFrame = Math.floor(globalTime * 2) % 2;

  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
  const endCol = Math.min(MAP_COLS - 1, Math.ceil((camX + VIEW_W) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
  const endRow = Math.min(MAP_ROWS - 1, Math.ceil((camY + VIEW_H) / TILE_SIZE));

  for (let ty = startRow; ty <= endRow; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      drawTile(world.grid[ty][tx], tx, ty, waterFrame);
    }
  }

  // Draw crates
  for (const crate of world.crates) {
    if (crateAnim.moving && crateAnim.crateRef === crate) {
      ctx.drawImage(sprites.crate, Math.round(crateAnim.px), Math.round(crateAnim.py));
    } else {
      ctx.drawImage(sprites.crate, crate.tx * TILE_SIZE, crate.ty * TILE_SIZE);
    }
  }

  // Draw Ember Shard
  if (!world.shard.collected) {
    ctx.drawImage(sprites.shard, world.shard.tx * TILE_SIZE, world.shard.ty * TILE_SIZE);
  }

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

  // Draw Pip with crisp 1px walk bob
  const dirCap = player.dir.charAt(0).toUpperCase() + player.dir.slice(1);
  const pipKey = `pip${dirCap}${player.walkFrame}`;
  const bobY = player.moving && player.walkFrame === 1 ? -1 : 0;
  ctx.drawImage(sprites[pipKey], playerDrawX, playerDrawY + bobY);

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
  const flicker = Math.round(Math.sin(globalTime * 6) * 2);
  punchLight(playerDrawX + 8 - camX, playerDrawY + 8 - camY, 46 + flicker);

  for (const l of world.lanterns) {
    if (l.lit) {
      punchLight(l.tx * TILE_SIZE + 8 - camX, l.ty * TILE_SIZE + 8 - camY, 68 + flicker);
    }
  }

  if (!world.shard.collected) {
    punchLight(world.shard.tx * TILE_SIZE + 8 - camX, world.shard.ty * TILE_SIZE + 8 - camY, 30 + flicker);
  }

  if (world.hearth.lit) {
    punchLight(world.hearth.tx * TILE_SIZE + 8 - camX, world.hearth.ty * TILE_SIZE + 8 - camY, 125 + flicker);
  }

  for (const f of world.fireflies) {
    if (!f.collected) {
      punchLight(f.tx * TILE_SIZE + 8 - camX, f.ty * TILE_SIZE + 8 - camY, 16);
    }
  }

  ctx.drawImage(lightCanvas, 0, 0);

  syncUI(litCount);
}

function syncUI(litCount) {
  const showHud = mode === "play" || mode === "ending";
  hudOverlay.classList.toggle("hidden", !showHud);

  if (showHud) {
    const fireflyCount = world.fireflies.filter((f) => f.collected).length;
    hudLanternsEl.textContent = `Lanterns: ${litCount} / 3`;
    hudFirefliesEl.textContent = `Fireflies: ${fireflyCount} / ${world.fireflies.length}`;
    const mission = MISSIONS[Math.min(world.missionIndex, MISSIONS.length - 1)];
    hudMissionEl.textContent = world.hearth.lit ? "Solstice Restored!" : mission.title;

    if (!dialogue.active && mode === "play") {
      const item = getInteractable();
      if (item) {
        hudPromptEl.textContent = `[E] ${item.label}`;
        hudPromptEl.classList.remove("hidden");
      } else {
        hudPromptEl.classList.add("hidden");
      }
    } else {
      hudPromptEl.classList.add("hidden");
    }
  }

  if (dialogue.active) {
    const currentLine = dialogue.lines[dialogue.lineIndex];
    dialogueBoxEl.classList.remove("hidden");
    dialogueSpeakerEl.textContent = dialogue.speaker;
    dialogueTextEl.textContent = currentLine.slice(0, dialogue.charIndex);
    dialogueNextEl.classList.toggle("hidden", dialogue.charIndex < currentLine.length);
  } else {
    dialogueBoxEl.classList.add("hidden");
  }
}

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

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
