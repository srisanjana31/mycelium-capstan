(() => {
  const canvas = document.getElementById("arenaCanvas");
  const ctx = canvas.getContext("2d");

  const levelBadge = document.getElementById("levelBadge");
  const movesCount = document.getElementById("movesCount");
  const hintText = document.getElementById("hintText");
  const btnPrev = document.getElementById("btnPrev");
  const btnReset = document.getElementById("btnReset");
  const btnNext = document.getElementById("btnNext");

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
      rows: 6,
      cols: 8,
      emitter: { r: 2, c: 0, dir: 1 },
      targets: [{ r: 4, c: 6 }],
      walls: [
        [1, 3], [2, 3], [3, 5], [4, 2],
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
      targets: [{ r: 1, c: 6 }, { r: 4, c: 6 }],
      walls: [
        [2, 2], [3, 2], [2, 4], [3, 4],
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
      targets: [{ r: 1, c: 7 }, { r: 5, c: 7 }],
      walls: [
        [2, 4], [3, 4], [4, 4], [1, 2], [5, 2],
      ],
      mirrors: [
        { r: 3, c: 3, rot: 0 },
        { r: 0, c: 3, rot: 0 },
        { r: 0, c: 7, rot: 0 },
        { r: 1, c: 5, rot: 1 },
        { r: 5, c: 5, rot: 0 },
      ],
    },
  ];

  let levelIdx = 0;
  let moves = 0;
  let won = false;
  let state = null;
  let layout = { cellSize: 60, offsetX: 0, offsetY: 0 };
  let pulse = 0;

  function loadLevel(idx) {
    levelIdx = (idx + LEVELS.length) % LEVELS.length;
    const src = LEVELS[levelIdx];
    state = {
      rows: src.rows,
      cols: src.cols,
      emitter: { ...src.emitter },
      targets: src.targets.map((t) => ({ ...t, lit: false })),
      walls: new Set(src.walls.map(([r, c]) => `${r},${c}`)),
      mirrors: src.mirrors.map((m) => ({ ...m })),
    };
    moves = 0;
    won = false;
    levelBadge.textContent = `Chamber ${levelIdx + 1} / ${LEVELS.length}`;
    movesCount.textContent = "0";
    hintText.textContent = "Click any deflector prism to rotate 90° and route the beam to all amber crystals.";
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
  }

  function traceBeam() {
    state.targets.forEach((t) => (t.lit = false));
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

      const target = state.targets.find((t) => t.r === nr && t.c === nc);
      if (target) {
        target.lit = true;
      }

      const mirror = state.mirrors.find((m) => m.r === nr && m.c === nc);
      if (mirror) {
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
    if (allLit && !won) {
      won = true;
      hintText.textContent = "Chamber Awakened! Click 'Next' to descend deeper.";
    }
    return segments;
  }

  function cellCenter(r, c) {
    return {
      x: layout.offsetX + (c + 0.5) * layout.cellSize,
      y: layout.offsetY + (r + 0.5) * layout.cellSize,
    };
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    const cs = layout.cellSize;
    const segments = traceBeam();

    // Draw grid cells
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const x = layout.offsetX + c * cs;
        const y = layout.offsetY + r * cs;
        const isWall = state.walls.has(`${r},${c}`);

        ctx.fillStyle = isWall ? "#0b1114" : "#0e171b";
        ctx.strokeStyle = "rgba(56, 242, 200, 0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, cs - 4, cs - 4, 8);
        ctx.fill();
        ctx.stroke();

        if (isWall) {
          ctx.fillStyle = "#182429";
          ctx.beginPath();
          ctx.roundRect(x + 10, y + 10, cs - 20, cs - 20, 4);
          ctx.fill();
        }
      }
    }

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

    // Draw mirrors
    state.mirrors.forEach((m) => {
      const p = cellCenter(m.r, m.c);
      const len = cs * 0.32;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(m.rot === 0 ? -Math.PI / 4 : Math.PI / 4);
      ctx.strokeStyle = "#a7f3d0";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.restore();
    });
  }

  canvas.addEventListener("click", (e) => {
    if (won) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const c = Math.floor((x - layout.offsetX) / layout.cellSize);
    const r = Math.floor((y - layout.offsetY) / layout.cellSize);

    const mirror = state.mirrors.find((m) => m.r === r && m.c === c);
    if (mirror) {
      mirror.rot = (mirror.rot + 1) % 2;
      moves++;
      movesCount.textContent = String(moves);
    }
  });

  btnPrev.addEventListener("click", () => loadLevel(levelIdx - 1));
  btnNext.addEventListener("click", () => loadLevel(levelIdx + 1));
  btnReset.addEventListener("click", () => loadLevel(levelIdx));
  window.addEventListener("resize", resizeCanvas);

  function loop() {
    pulse += 0.08;
    draw();
    requestAnimationFrame(loop);
  }

  loadLevel(0);
  requestAnimationFrame(loop);
})();
