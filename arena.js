(() => {
  const canvas = document.getElementById("arenaCanvas");
  const ctx = canvas.getContext("2d");

  // Procedural Web Audio API sound effects
  let audioCtx = null;
  function playSound(type) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "ratchet") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.06);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === "win") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.1);
        osc.frequency.setValueAtTime(660, now + 0.2);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (type === "fail") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.25);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.26);
      }
    } catch (_) {}
  }

  const levelBadge = document.getElementById("levelBadge");
  const objectivesStat = document.getElementById("objectivesStat");
  const progressStat = document.getElementById("progressStat");
  const movesCount = document.getElementById("movesCount");
  const hintText = document.getElementById("hintText");
  const btnPrev = document.getElementById("btnPrev");
  const btnPause = document.getElementById("btnPause");
  const btnReset = document.getElementById("btnReset");
  const btnNext = document.getElementById("btnNext");
  const stateOverlay = document.getElementById("stateOverlay");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const btnOverlayPrimary = document.getElementById("btnOverlayPrimary");
  const btnOverlaySecondary = document.getElementById("btnOverlaySecondary");

  // Directions: 0=Up, 1=Right, 2=Down, 3=Left
  const DIRS = [
    { dr: -1, dc: 0 },
    { dr: 0, dc: 1 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
  ];

  // Cell types:
  // '.' empty, '#' wall, 'E' emitter (dir), 'T' target, 'M' mirror (rot 0: '/', rot 1: '\')
  const LEVELS = [
    {
      name: "Tutorial: Capstan & Chain",
      rows: 5,
      cols: 7,
      phaseDuration: 4.5,
      emitter: { r: 2, c: 0, dir: 1 },
      barge: { startR: 4, startC: 1, endR: 4, endC: 5 },
      currentStrength: 0,
      targets: [{ r: 0, c: 3 }],
      walls: [
        [1, 1], [3, 1],
      ],
      barriers: [],
      deadEnds: [],
      mirrors: [
        { r: 2, c: 3, rot: 1 },
      ],
    },
    {
      name: "Chamber 2: Currents & Timed Gates",
      rows: 6,
      cols: 8,
      phaseDuration: 3.8,
      emitter: { r: 2, c: 0, dir: 1 },
      barge: { startR: 5, startC: 1, endR: 5, endC: 6 },
      currentStrength: 0.0006,
      targets: [{ r: 4, c: 6 }],
      walls: [
        [1, 3], [2, 3], [3, 5],
      ],
      barriers: [
        { r: 1, c: 4, color: "cyan" },
        { r: 3, c: 6, color: "red" },
      ],
      deadEnds: [],
      mirrors: [
        { r: 2, c: 2, rot: 0 },
        { r: 0, c: 2, rot: 0 },
        { r: 0, c: 6, rot: 0 },
      ],
    },
    {
      rows: 6,
      cols: 8,
      emitter: { r: 2, c: 0, dir: 1 },
      barge: { startR: 5, startC: 1, endR: 5, endC: 6 },
      currentStrength: 0.0004,
      targets: [{ r: 4, c: 6 }],
      walls: [
        [1, 3], [2, 3], [3, 5], [4, 2],
      ],
      barriers: [
        { r: 1, c: 6, color: "cyan" },
      ],
      deadEnds: [
        { r: 5, c: 7 },
      ],
      mirrors: [
        { r: 2, c: 2, rot: 0 },
        { r: 0, c: 2, rot: 0 },
        { r: 0, c: 6, rot: 0 },
      ],
    },
    {
      rows: 6,
      cols: 8,
      emitter: { r: 5, c: 1, dir: 0 },
      barge: { startR: 0, startC: 0, endR: 0, endC: 6 },
      currentStrength: 0.0008,
      targets: [{ r: 1, c: 6 }, { r: 4, c: 6 }],
      walls: [
        [2, 2], [3, 2], [2, 4], [3, 4],
      ],
      barriers: [
        { r: 1, c: 5, color: "amber" },
        { r: 4, c: 4, color: "red" },
      ],
      deadEnds: [
        { r: 0, c: 7 },
      ],
      mirrors: [
        { r: 1, c: 1, rot: 1 },
        { r: 1, c: 3, rot: 0 },
        { r: 4, c: 3, rot: 0 },
        { r: 4, c: 5, rot: 1 },
      ],
    },
    {
      rows: 7,
      cols: 9,
      emitter: { r: 3, c: 0, dir: 1 },
      barge: { startR: 6, startC: 1, endR: 6, endC: 7 },
      currentStrength: 0.0012,
      targets: [{ r: 1, c: 7 }, { r: 5, c: 7 }],
      walls: [
        [2, 4], [3, 4], [4, 4], [1, 2], [5, 2],
      ],
      barriers: [
        { r: 1, c: 6, color: "red" },
        { r: 3, c: 6, color: "amber" },
        { r: 5, c: 6, color: "cyan" },
      ],
      deadEnds: [
        { r: 6, c: 8 },
      ],
      mirrors: [
        { r: 3, c: 3, rot: 0 },
        { r: 0, c: 3, rot: 0 },
        { r: 0, c: 7, rot: 0 },
        { r: 1, c: 5, rot: 1 },
        { r: 5, c: 5, rot: 0 },
      ],
    },
    {
      name: "Chamber 5: Tri-Phase Crucible",
      rows: 7,
      cols: 9,
      phaseDuration: 2.6,
      emitter: { r: 3, c: 0, dir: 1 },
      barge: { startR: 6, startC: 1, endR: 6, endC: 7 },
      currentStrength: 0.0013,
      targets: [{ r: 0, c: 8 }, { r: 4, c: 8 }],
      walls: [
        [2, 3], [4, 3], [3, 5],
      ],
      barriers: [
        { r: 3, c: 2, color: "red" },
        { r: 0, c: 6, color: "amber" },
        { r: 4, c: 6, color: "cyan" },
      ],
      deadEnds: [
        { r: 6, c: 8 },
        { r: 2, c: 7 },
      ],
      mirrors: [
        { r: 3, c: 4, rot: 0 },
        { r: 0, c: 4, rot: 0 },
        { r: 4, c: 4, rot: 1 },
        { r: 4, c: 7, rot: 0 },
      ],
    },
    {
      name: "Chamber 6: Tangled Nexus",
      rows: 8,
      cols: 10,
      phaseDuration: 2.4,
      emitter: { r: 4, c: 0, dir: 1 },
      barge: { startR: 7, startC: 1, endR: 7, endC: 8 },
      currentStrength: 0.0015,
      targets: [{ r: 1, c: 9 }, { r: 4, c: 9 }, { r: 6, c: 9 }],
      walls: [
        [2, 2], [3, 2], [5, 2], [2, 6], [5, 6], [3, 8],
      ],
      barriers: [
        { r: 4, c: 3, color: "red" },
        { r: 1, c: 7, color: "amber" },
        { r: 6, c: 7, color: "cyan" },
      ],
      deadEnds: [
        { r: 7, c: 9 },
        { r: 0, c: 5 },
      ],
      mirrors: [
        { r: 4, c: 4, rot: 0 },
        { r: 1, c: 4, rot: 1 },
        { r: 1, c: 8, rot: 0 },
        { r: 6, c: 4, rot: 0 },
        { r: 6, c: 8, rot: 1 },
        { r: 4, c: 7, rot: 0 },
      ],
    },
    {
      name: "Final Chamber: The Abyssal Dock",
      rows: 8,
      cols: 10,
      phaseDuration: 2.0,
      emitter: { r: 3, c: 0, dir: 1 },
      barge: { startR: 7, startC: 1, endR: 7, endC: 8 },
      currentStrength: 0.0019,
      targets: [{ r: 1, c: 9 }, { r: 6, c: 9 }],
      walls: [
        [2, 3], [4, 3], [2, 6], [5, 6], [3, 8],
      ],
      barriers: [
        { r: 3, c: 2, color: "red" },
        { r: 1, c: 7, color: "amber" },
        { r: 6, c: 7, color: "cyan" },
      ],
      deadEnds: [
        { r: 7, c: 9 },
        { r: 3, c: 9 },
      ],
      mirrors: [
        { r: 3, c: 4, rot: 0 },
        { r: 1, c: 4, rot: 0 },
        { r: 1, c: 8, rot: 1 },
        { r: 6, c: 4, rot: 1 },
        { r: 6, c: 8, rot: 0 },
      ],
    },
  ];

  let levelIdx = 0;
  let highestUnlockedIdx = 0;
  let moves = 0;
  let totalMoves = 0;
  let gameState = "start"; // "start" | "playing" | "paused" | "level_complete" | "victory" | "failed"
  let won = false;
  let state = null;
  let layout = { cellSize: 60, offsetX: 0, offsetY: 0 };
  let pulse = 0;
  let phaseTime = 0;
  const PHASE_DURATION = 3.5; // seconds per barrier phase
  const PHASE_ORDER = ["red", "amber", "cyan"];
  let hoverCell = { r: -1, c: -1 };
  let selectedMirrorIdx = 0;
  let groves = [];
  let spores = [];
  let stalactites = [];

  function initDecorations(width, height) {
    groves = Array.from({ length: 14 }, (_, i) => {
      const onLeft = i % 2 === 0;
      const x = onLeft
        ? 18 + ((i * 37) % Math.max(40, layout.offsetX - 24))
        : layout.offsetX + layout.cellSize * state.cols + 18 + ((i * 41) % Math.max(40, width - (layout.offsetX + layout.cellSize * state.cols) - 30));
      const y = 40 + ((i * 89) % Math.max(80, height - 70));
      return {
        x,
        y,
        scale: 0.7 + (i % 4) * 0.22,
        hue: i % 3 === 0 ? "#38f2c8" : i % 3 === 1 ? "#22d3ee" : "#a78bfa",
        phase: i * 0.9,
      };
    });

    spores = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % Math.max(100, width),
      y: (i * 61) % Math.max(100, height),
      r: 1.2 + (i % 3) * 0.7,
      speed: 0.25 + (i % 4) * 0.12,
      phase: i * 0.7,
    }));

    stalactites = Array.from({ length: 16 }, (_, i) => ({
      x: ((i + 0.5) * width) / 16,
      len: 14 + (i % 4) * 10,
      w: 10 + (i % 3) * 5,
    }));
  }

  function setGameState(nextState) {
    gameState = nextState;
    btnPause.textContent = gameState === "paused" ? "Resume" : "Pause";
    btnOverlaySecondary.classList.add("hidden");

    if (gameState === "playing") {
      stateOverlay.classList.add("hidden");
      return;
    }

    stateOverlay.classList.remove("hidden");
    if (gameState === "start") {
      overlayTitle.textContent = "SPORE-BEAM ARENA";
      overlayDesc.textContent = "Align hyphae-network capstans, time the cycling barriers, and haul the heavy barge to the dock.";
      btnOverlayPrimary.textContent = "Start Expedition";
    } else if (gameState === "paused") {
      overlayTitle.textContent = "CHAMBER PAUSED";
      overlayDesc.textContent = "The subterranean currents are held in stasis.";
      btnOverlayPrimary.textContent = "Resume";
      btnOverlaySecondary.textContent = "Retry Chamber";
      btnOverlaySecondary.classList.remove("hidden");
    } else if (gameState === "level_complete") {
      overlayTitle.textContent = "CHAMBER AWAKENED";
      overlayDesc.textContent = `Crystals lit and barge docked in ${moves} moves!`;
      btnOverlayPrimary.textContent = "Next Chamber";
    } else if (gameState === "victory") {
      overlayTitle.textContent = "ABYSSAL DOCK MASTERED";
      overlayDesc.textContent = `All chambers awakened in ${totalMoves} total moves!`;
      btnOverlayPrimary.textContent = "Play Again";
    } else if (gameState === "failed") {
      overlayTitle.textContent = "BARGE LOST";
      overlayDesc.textContent = "The heavy barge collided with a dormant spore dead-end.";
      btnOverlayPrimary.textContent = "Retry Chamber";
    }
  }

  function updateNavButtons() {
    btnPrev.disabled = levelIdx <= 0;
    btnNext.disabled = levelIdx >= highestUnlockedIdx || levelIdx >= LEVELS.length - 1;
    btnPrev.style.opacity = btnPrev.disabled ? "0.4" : "1";
    btnNext.style.opacity = btnNext.disabled ? "0.4" : "1";
  }

  function loadLevel(idx) {
    if (idx < 0 || idx > highestUnlockedIdx || idx >= LEVELS.length) return;
    levelIdx = idx;
    const src = LEVELS[levelIdx];
    state = {
      rows: src.rows,
      cols: src.cols,
      emitter: { ...src.emitter },
      targets: src.targets.map((t) => ({ ...t, lit: false })),
      walls: new Set(src.walls.map(([r, c]) => `${r},${c}`)),
      barriers: (src.barriers || []).map((b) => ({ ...b, open: false })),
      deadEnds: (src.deadEnds || []).map((d) => ({ ...d })),
      barge: { ...src.barge, progress: 0, targetProgress: 0 },
      currentStrength: src.currentStrength || 0.0005,
      phaseDuration: src.phaseDuration || PHASE_DURATION,
      mirrors: src.mirrors.map((m) => ({
        ...m,
        visualAngle: m.rot === 0 ? -Math.PI / 4 : Math.PI / 4,
        hit: false,
        pawlKick: 0,
        chainPull: 0,
      })),
    };
    moves = 0;
    won = false;
    selectedMirrorIdx = 0;
    const badgeLabel = src.name ? src.name : `Chamber ${levelIdx + 1} / ${LEVELS.length}`;
    levelBadge.textContent = badgeLabel;
    movesCount.textContent = `${moves} (Total: ${totalMoves})`;
    hintText.textContent =
      levelIdx === 0
        ? "Tutorial: Click the capstan (or press Space) to align the beam with the amber crystal and haul the barge."
        : "Click or use Arrows/WASD + Space to ratchet capstans (R: Reset, N/P: Chamber).";
    updateNavButtons();
    resizeCanvas();
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

    const pad = 28;
    const availW = rect.width - pad * 2;
    const availH = rect.height - pad * 2;
    const cellSize = Math.floor(Math.min(availW / state.cols, availH / state.rows));
    layout.cellSize = cellSize;
    layout.offsetX = Math.floor((rect.width - cellSize * state.cols) / 2);
    layout.offsetY = Math.floor((rect.height - cellSize * state.rows) / 2);
    initDecorations(rect.width, rect.height);
  }

  function traceBeam() {
    state.targets.forEach((t) => (t.lit = false));
    state.mirrors.forEach((m) => (m.hit = false));
    const segments = [];
    const visited = new Set();

    let r = state.emitter.r;
    let c = state.emitter.c;
    let dir = state.emitter.dir;

    for (let step = 0; step < 100; step++) {
      const key = `${r},${c},${dir}`;
      if (visited.has(key)) break;
      visited.add(key);

      const nr = r + DIRS[dir].dr;
      const nc = c + DIRS[dir].dc;

      if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols) {
        segments.push({ r1: r, c1: c, r2: r + DIRS[dir].dr * 0.5, c2: c + DIRS[dir].dc * 0.5 });
        break;
      }

      segments.push({ r1: r, c1: c, r2: nr, c2: nc });

      if (state.walls.has(`${nr},${nc}`)) {
        break;
      }

      if (state.deadEnds.some((d) => d.r === nr && d.c === nc)) {
        break;
      }

      const barrier = state.barriers.find((b) => b.r === nr && b.c === nc);
      if (barrier && !barrier.open) {
        break;
      }

      const target = state.targets.find((t) => t.r === nr && t.c === nc);
      if (target) {
        target.lit = true;
      }

      const mirror = state.mirrors.find((m) => m.r === nr && m.c === nc);
      if (mirror) {
        mirror.hit = true;
        // rot 0: '/' (0<->1, 2<->3), rot 1: '\' (0<->3, 1<->2)
        if (mirror.rot === 0) {
          dir = [1, 0, 3, 2][dir];
        } else {
          dir = [3, 2, 1, 0][dir];
        }
      }

      r = nr;
      c = nc;
    }

    const allLit = state.targets.every((t) => t.lit);
    const bargeDocked = state.barge.progress >= 0.95 && !state.barge.blocked;
    if (allLit && bargeDocked && !won) {
      won = true;
      if (levelIdx + 1 > highestUnlockedIdx && levelIdx + 1 < LEVELS.length) {
        highestUnlockedIdx = levelIdx + 1;
      }
      updateNavButtons();
      playSound("win");
      setGameState(levelIdx === LEVELS.length - 1 ? "victory" : "level_complete");
    } else if (allLit && !bargeDocked && !won) {
      hintText.textContent = "Crystals lit! Ratchet beam-engaged capstans to haul the barge to the dock.";
    }
    return segments;
  }

  function cellCenter(r, c) {
    return {
      x: layout.offsetX + (c + 0.5) * layout.cellSize,
      y: layout.offsetY + (r + 0.5) * layout.cellSize,
    };
  }

  function drawMushroom(x, y, scale, hue, glowAlpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Bioluminescent halo
    const halo = ctx.createRadialGradient(0, -14, 2, 0, -14, 28);
    halo.addColorStop(0, hue + "44");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -14, 28, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-4, -4, 0, -14);
    ctx.stroke();

    // Cap
    ctx.fillStyle = hue;
    ctx.globalAlpha = 0.75 + glowAlpha * 0.25;
    ctx.beginPath();
    ctx.ellipse(0, -15, 13, 8, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();

    // Cap spots
    ctx.fillStyle = "#ecfeff";
    ctx.beginPath();
    ctx.arc(-5, -18, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -19, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSubterraneanDecorations(width, height) {
    // Hanging stalactites
    ctx.fillStyle = "#0b1216";
    stalactites.forEach((s) => {
      ctx.beginPath();
      ctx.moveTo(s.x - s.w / 2, 0);
      ctx.lineTo(s.x + s.w / 2, 0);
      ctx.lineTo(s.x, s.len);
      ctx.closePath();
      ctx.fill();
    });

    // Fungal groves
    groves.forEach((g) => {
      const glow = 0.5 + 0.5 * Math.sin(pulse * 0.7 + g.phase);
      drawMushroom(g.x, g.y, g.scale, g.hue, glow);
      drawMushroom(g.x + 12 * g.scale, g.y + 4, g.scale * 0.65, g.hue, glow);
    });

    // Drifting bioluminescent spores
    spores.forEach((sp) => {
      sp.y -= sp.speed;
      if (sp.y < -5) sp.y = height + 5;
      const alpha = 0.25 + 0.35 * Math.sin(pulse + sp.phase);
      ctx.fillStyle = `rgba(56, 242, 200, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sp.x + Math.sin(pulse * 0.5 + sp.phase) * 4, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawAnchorChain(x1, y1, x2, y2, isLit) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const linkStep = 9;
    const count = Math.max(2, Math.floor(dist / linkStep));

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    for (let i = 0; i <= count; i++) {
      const lx = (i / count) * dist;
      ctx.strokeStyle = isLit ? "#5eead4" : "#3a4f54";
      ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.ellipse(lx, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anchor ring at the wall/border end
    ctx.fillStyle = "#0e171b";
    ctx.strokeStyle = isLit ? "#38f2c8" : "#4b6369";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dist, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    drawSubterraneanDecorations(rect.width, rect.height);

    // Update cycling barrier phases (Red -> Amber -> Cyan)
    const dur = state.phaseDuration || PHASE_DURATION;
    const activePhaseIdx = Math.floor(phaseTime / dur) % PHASE_ORDER.length;
    const activePhaseColor = PHASE_ORDER[activePhaseIdx];
    const phaseProgress = (phaseTime % dur) / dur;
    const currentWave = Math.sin(pulse * 0.25);

    state.barriers.forEach((b) => {
      const isPhaseOpen = b.color === activePhaseColor;
      const isBargeOverride =
        (b.color === "red" && state.barge.progress >= 0.25) ||
        (b.color === "amber" && state.barge.progress >= 0.6) ||
        (b.color === "cyan" && currentWave >= 0.5);
      b.open = isPhaseOpen || isBargeOverride;
      b.phaseProgress = isPhaseOpen ? phaseProgress : 0;
    });

    const cs = layout.cellSize;
    const segments = traceBeam();

    // Draw structured outer board frame
    const boardW = state.cols * cs;
    const boardH = state.rows * cs;
    ctx.save();
    ctx.fillStyle = "rgba(6, 11, 14, 0.85)";
    ctx.strokeStyle = "rgba(56, 242, 200, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(layout.offsetX - 8, layout.offsetY - 8, boardW + 16, boardH + 16, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Draw structured grid cells with clearly defined playable tiles
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const x = layout.offsetX + c * cs;
        const y = layout.offsetY + r * cs;
        const isWall = state.walls.has(`${r},${c}`);
        const isMirror = state.mirrors.some((m) => m.r === r && m.c === c);
        const isHovered = hoverCell.r === r && hoverCell.c === c && isMirror && !won;

        // Base tile
        ctx.fillStyle = isWall ? "#090e11" : isMirror ? "#132227" : "#0c1418";
        ctx.strokeStyle = isHovered
          ? "#38f2c8"
          : isMirror
            ? "rgba(56, 242, 200, 0.45)"
            : "rgba(56, 242, 200, 0.12)";
        ctx.lineWidth = isHovered ? 2 : isMirror ? 1.5 : 1;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, cs - 6, cs - 6, 8);
        ctx.fill();
        ctx.stroke();

        if (isWall) {
          ctx.fillStyle = "#182429";
          ctx.beginPath();
          ctx.roundRect(x + 10, y + 10, cs - 20, cs - 20, 4);
          ctx.fill();
        } else if (isMirror) {
          // Corner brackets to clearly mark playable/rotatable tiles
          const b = 7;
          const pad = 7;
          ctx.strokeStyle = isHovered ? "#a7f3d0" : "rgba(56, 242, 200, 0.55)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + pad, y + pad + b);
          ctx.lineTo(x + pad, y + pad);
          ctx.lineTo(x + pad + b, y + pad);
          ctx.moveTo(x + cs - pad - b, y + cs - pad);
          ctx.lineTo(x + cs - pad, y + cs - pad);
          ctx.lineTo(x + cs - pad, y + cs - pad - b);
          ctx.stroke();
        }
      }
    }

    // Update and draw heavy barge haulage controlled by anchor chain interactions & shifting currents
    if (!won) {
      state.barge.targetProgress = Math.max(
        0,
        Math.min(1, state.barge.targetProgress + currentWave * state.currentStrength)
      );
    }

    const litCount = state.targets.filter((t) => t.lit).length;
    const totalTargets = state.targets.length;
    const pct = Math.round(state.barge.progress * 100);
    const objText = `${litCount}/${totalTargets}`;
    const progText = `${pct}%`;
    if (objectivesStat.dataset.val !== objText) {
      objectivesStat.dataset.val = objText;
      objectivesStat.innerHTML = `Crystals: <strong>${objText}</strong>`;
    }
    if (progressStat.dataset.val !== progText) {
      progressStat.dataset.val = progText;
      progressStat.innerHTML = `Barge: <strong>${progText}</strong>`;
    }
    const beamProgress = litCount / Math.max(1, totalTargets);
    const effectiveTarget = Math.max(state.barge.targetProgress, beamProgress);

    const bStart = cellCenter(state.barge.startR, state.barge.startC);
    const bEnd = cellCenter(state.barge.endR, state.barge.endC);

    // Proposed next barge position for collision detection
    const nextProgress = state.barge.progress + (effectiveTarget - state.barge.progress) * 0.08;
    const nextBx = bStart.x + (bEnd.x - bStart.x) * nextProgress;
    const nextBy = bStart.y + (bEnd.y - bStart.y) * nextProgress;
    const nextBr = Math.floor((nextBy - layout.offsetY) / cs);
    const nextBc = Math.floor((nextBx - layout.offsetX) / cs);

    // Collision detection: Barge vs. Walls, Dead-Ends, and Closed Barriers
    const hitWall = state.walls.has(`${nextBr},${nextBc}`);
    const hitDeadEnd = state.deadEnds.some((d) => d.r === nextBr && d.c === nextBc);
    const hitClosedBarrier = state.barriers.some((b) => !b.open && b.r === nextBr && b.c === nextBc);

    state.barge.blocked = hitWall || hitDeadEnd || hitClosedBarrier;
    if (hitDeadEnd && gameState === "playing") {
      playSound("fail");
      setGameState("failed");
    }
    if (!state.barge.blocked) {
      state.barge.progress = nextProgress;
    }

    const bx = bStart.x + (bEnd.x - bStart.x) * state.barge.progress;
    const by = bStart.y + (bEnd.y - bStart.y) * state.barge.progress;

    // Collision detection: Barge vs. Anchor Chains
    state.barge.chainContact = state.mirrors.some((m) => {
      const mp = cellCenter(m.r, m.c);
      return Math.hypot(bx - mp.x, by - mp.y) < cs * 0.75;
    });

    // Animated shifting current flow along the canal
    ctx.save();
    ctx.strokeStyle = currentWave >= 0 ? "rgba(56, 242, 200, 0.28)" : "rgba(245, 158, 11, 0.28)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.lineDashOffset = -pulse * (currentWave >= 0 ? 12 : -12);
    ctx.beginPath();
    ctx.moveTo(bStart.x, bStart.y - 6);
    ctx.lineTo(bEnd.x, bEnd.y - 6);
    ctx.moveTo(bStart.x, bStart.y + 6);
    ctx.lineTo(bEnd.x, bEnd.y + 6);
    ctx.stroke();
    ctx.restore();

    // Haulage track & cable
    ctx.save();
    ctx.strokeStyle = "rgba(56, 242, 200, 0.16)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bStart.x, bStart.y);
    ctx.lineTo(bEnd.x, bEnd.y);
    ctx.stroke();

    ctx.strokeStyle = won ? "#fde047" : "#5eead4";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bEnd.x, bEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Barge wake ripples when moving
    if (Math.abs(effectiveTarget - state.barge.progress) > 0.01 && !state.barge.blocked) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 242, 200, 0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 1; i <= 2; i++) {
        const rOff = ((pulse * 8 + i * 10) % 22);
        ctx.globalAlpha = Math.max(0, 1 - rOff / 22) * 0.5;
        ctx.beginPath();
        ctx.arc(bx - 12, by, 8 + rOff, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Heavy Spore-Barge hull (flashes red on collision)
    const bw = cs * 0.72;
    const bh = cs * 0.46;
    ctx.fillStyle = state.barge.blocked ? "#2c1215" : won ? "#1f2e16" : "#152228";
    ctx.strokeStyle = state.barge.blocked ? "#ef4444" : won ? "#fde047" : "#38f2c8";
    ctx.lineWidth = state.barge.blocked ? 2.8 : 2;
    ctx.beginPath();
    ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 7);
    ctx.fill();
    ctx.stroke();

    // Barge cargo glow
    ctx.fillStyle = won ? "#fde047" : "#22d3ee";
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw dormant spore dead-ends blocking incorrect barge paths
    state.deadEnds.forEach((d) => {
      const p = cellCenter(d.r, d.c);
      ctx.save();
      ctx.fillStyle = "#1f1629";
      ctx.strokeStyle = "#6b4c8c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, cs * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Dormant spore cluster dots
      ctx.fillStyle = "#9370b8";
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * cs * 0.14, p.y + Math.sin(a) * cs * 0.14, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Draw color-coded barriers (red, amber, cyan)
    const BARRIER_COLORS = {
      red: "#ef4444",
      amber: "#f59e0b",
      cyan: "#22d3ee",
    };
    state.barriers.forEach((b) => {
      const x = layout.offsetX + b.c * cs;
      const y = layout.offsetY + b.r * cs;
      const col = BARRIER_COLORS[b.color] || "#ef4444";

      ctx.save();
      ctx.globalAlpha = b.open ? 0.22 : 0.9;
      ctx.strokeStyle = col;
      ctx.fillStyle = col + "22";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, cs - 16, cs - 16, 6);
      ctx.fill();
      ctx.stroke();

      if (!b.open) {
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 14);
        ctx.lineTo(x + cs - 14, y + cs - 14);
        ctx.moveTo(x + cs - 14, y + 14);
        ctx.lineTo(x + 14, y + cs - 14);
        ctx.stroke();
      } else if (b.phaseProgress > 0) {
        // Phase countdown arc
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(x + cs / 2, y + cs / 2, cs * 0.22, -Math.PI / 2, -Math.PI / 2 + (1 - b.phaseProgress) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Draw beam
    ctx.save();
    ctx.strokeStyle = won ? "#fde047" : "#38f2c8";
    ctx.lineWidth = 4;
    ctx.shadowColor = won ? "#fde047" : "#38f2c8";
    ctx.shadowBlur = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    segments.forEach((seg) => {
      const p1 = cellCenter(seg.r1, seg.c1);
      const p2 = cellCenter(seg.r2, seg.c2);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    });
    ctx.stroke();
    ctx.restore();

    // Draw emitter
    const em = cellCenter(state.emitter.r, state.emitter.c);
    ctx.fillStyle = "#0b3b36";
    ctx.strokeStyle = "#38f2c8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(em.x, em.y, cs * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw targets
    state.targets.forEach((t) => {
      const p = cellCenter(t.r, t.c);
      ctx.fillStyle = t.lit ? "#fde047" : "#3b2c0a";
      ctx.strokeStyle = t.lit ? "#fef08a" : "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, cs * 0.24 + (t.lit ? Math.sin(pulse) * 2 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Draw anchor chains connecting each capstan to the nearest board edge
    state.mirrors.forEach((m) => {
      const p = cellCenter(m.r, m.c);
      const boardLeft = layout.offsetX;
      const boardRight = layout.offsetX + state.cols * cs;
      const boardTop = layout.offsetY;
      const boardBottom = layout.offsetY + state.rows * cs;

      const dists = [
        { x: p.x, y: boardTop, d: p.y - boardTop },
        { x: boardRight, y: p.y, d: boardRight - p.x },
        { x: p.x, y: boardBottom, d: boardBottom - p.y },
        { x: boardLeft, y: p.y, d: p.x - boardLeft },
      ];
      dists.sort((a, b) => a.d - b.d);
      const anchor = dists[0];
      drawAnchorChain(p.x, p.y, anchor.x, anchor.y, m.hit);
    });

    // Draw interactive hyphae-network capstans
    state.mirrors.forEach((m, idx) => {
      const p = cellCenter(m.r, m.c);
      const targetAngle = m.rot === 0 ? -Math.PI / 4 : Math.PI / 4;
      m.visualAngle += (targetAngle - m.visualAngle) * 0.25;

      // Decay ratchet kick & chain pull
      m.pawlKick *= 0.86;
      m.chainPull *= 0.88;

      const drumR = cs * 0.34;
      const len = cs * 0.28;

      // Keyboard focus ring
      if (idx === selectedMirrorIdx && !won) {
        ctx.save();
        ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, drumR + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y);

      // Ratchet pawl (fixed to tile frame, kicks out as teeth pass)
      ctx.save();
      ctx.translate(0, -drumR - 4);
      ctx.rotate(-m.pawlKick * 0.45);
      ctx.fillStyle = m.pawlKick > 0.1 ? "#fde047" : "#5eead4";
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(5, 2);
      ctx.lineTo(-2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.rotate(m.visualAngle);

      // Ratchet gear teeth around drum
      ctx.fillStyle = m.hit ? "#38f2c8" : "#2b454b";
      const teeth = 8;
      for (let i = 0; i < teeth; i++) {
        const a = (i * Math.PI * 2) / teeth;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(drumR - 1, -3);
        ctx.lineTo(drumR + 4, 0);
        ctx.lineTo(drumR - 1, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Capstan drum body
      ctx.fillStyle = m.hit ? "#0e2f2b" : "#101e22";
      ctx.strokeStyle = m.hit ? "#38f2c8" : "rgba(56, 242, 200, 0.45)";
      ctx.lineWidth = m.hit ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, drumR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hyphal spokes on the capstan
      ctx.strokeStyle = m.hit ? "rgba(56, 242, 200, 0.45)" : "rgba(126, 150, 143, 0.25)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a) * (drumR - 3), Math.sin(a) * (drumR - 3));
        ctx.stroke();
      }

      // Deflector bar
      ctx.strokeStyle = m.hit ? "#a7f3d0" : "#5eead4";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();

      // Center capstan hub
      ctx.fillStyle = m.hit ? "#38f2c8" : "#1b3438";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    hoverCell.c = Math.floor((x - layout.offsetX) / layout.cellSize);
    hoverCell.r = Math.floor((y - layout.offsetY) / layout.cellSize);
  });

  canvas.addEventListener("mouseleave", () => {
    hoverCell = { r: -1, c: -1 };
  });

  function ratchetMirror(mirror) {
    if (!mirror || won) return;
    playSound("ratchet");
    mirror.rot = (mirror.rot + 1) % 2;
    mirror.pawlKick = 1.0;
    mirror.chainPull = 1.0;
    // Chain connection rule: only beam-engaged capstans transmit haulage tension to the barge
    if (mirror.hit) {
      state.barge.targetProgress = Math.min(1, state.barge.targetProgress + 0.25);
    }
    moves++;
    totalMoves++;
    movesCount.textContent = `${moves} (Total: ${totalMoves})`;
  }

  canvas.addEventListener("click", (e) => {
    if (won) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x - layout.offsetX) / layout.cellSize);
    const r = Math.floor((y - layout.offsetY) / layout.cellSize);

    const idx = state.mirrors.findIndex((m) => m.r === r && m.c === c);
    if (idx !== -1) {
      selectedMirrorIdx = idx;
      ratchetMirror(state.mirrors[idx]);
    }
  });

  function instantRestart() {
    phaseTime = 0;
    loadLevel(levelIdx);
    setGameState("playing");
  }

  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (key === "arrowright" || key === "arrowdown" || key === "d" || key === "s" || key === "tab") {
      e.preventDefault();
      selectedMirrorIdx = (selectedMirrorIdx + 1) % state.mirrors.length;
    } else if (key === "arrowleft" || key === "arrowup" || key === "a" || key === "w") {
      e.preventDefault();
      selectedMirrorIdx = (selectedMirrorIdx - 1 + state.mirrors.length) % state.mirrors.length;
    } else if (key === " " || key === "enter" || key === "e") {
      e.preventDefault();
      ratchetMirror(state.mirrors[selectedMirrorIdx]);
    } else if (key === "r") {
      instantRestart();
    } else if (key === "n") {
      loadLevel(levelIdx + 1);
    } else if (key === "p") {
      loadLevel(levelIdx - 1);
    } else if (key === "escape") {
      if (gameState === "playing") setGameState("paused");
      else if (gameState === "paused") setGameState("playing");
    }
  });

  btnPause.addEventListener("click", () => {
    if (gameState === "playing") setGameState("paused");
    else if (gameState === "paused") setGameState("playing");
  });

  btnOverlayPrimary.addEventListener("click", () => {
    if (gameState === "start" || gameState === "paused") {
      setGameState("playing");
    } else if (gameState === "level_complete") {
      loadLevel(levelIdx + 1);
      setGameState("playing");
    } else if (gameState === "victory") {
      totalMoves = 0;
      loadLevel(0);
      setGameState("playing");
    } else if (gameState === "failed") {
      loadLevel(levelIdx);
      setGameState("playing");
    }
  });

  btnOverlaySecondary.addEventListener("click", () => {
    loadLevel(levelIdx);
    setGameState("playing");
  });

  btnPrev.addEventListener("click", () => loadLevel(levelIdx - 1));
  btnNext.addEventListener("click", () => loadLevel(levelIdx + 1));
  btnReset.addEventListener("click", instantRestart);
  window.addEventListener("resize", resizeCanvas);

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (gameState === "playing") {
      pulse += 0.08;
      phaseTime += dt;
    }
    draw();
    requestAnimationFrame(loop);
  }

  loadLevel(0);
  setGameState("start");
  requestAnimationFrame(loop);
})();
