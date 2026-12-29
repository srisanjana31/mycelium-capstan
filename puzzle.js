(() => {
  // Directions: 0 = Top, 1 = Right, 2 = Bottom, 3 = Left
  const BASE_PIPES = {
    straight: [0, 2],
    elbow: [0, 1],
    tee: [0, 1, 2],
    cross: [0, 1, 2, 3],
    source: [0, 1, 2, 3],
    bloom: [0, 1, 2, 3],
    stone: [],
  };

  const LEVELS = [
    {
      num: "I",
      name: "The Dormant Root",
      depth: "-140 m",
      lore: '"Beneath the limestone crust, the ancient mycelium remembers the path of water. Rotate the severed hyphae to awaken the twin blooms."',
      victoryLore: "Bioluminescence surges through the limestone fissures. The upper root awakens.",
      size: 4,
      grid: [
        { type: "source", rot: 0, locked: true }, { type: "straight", rot: 0 }, { type: "elbow", rot: 0 }, { type: "stone", rot: 0, locked: true },
        { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "straight", rot: 1 }, { type: "stone", rot: 0, locked: true },
        { type: "bloom", rot: 0, locked: true }, { type: "straight", rot: 0 }, { type: "tee", rot: 1 }, { type: "bloom", rot: 0, locked: true },
        { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true },
      ],
    },
    {
      num: "II",
      name: "Whispering Spores",
      depth: "-320 m",
      lore: '"Deeper still, the basalt walls fracture. Three spore-lanterns sleep in the dark, waiting for a single unbroken thread."',
      victoryLore: "Three amber lanterns ignite in unison, revealing carvings older than the cavern itself.",
      size: 4,
      grid: [
        { type: "bloom", rot: 0, locked: true }, { type: "elbow", rot: 0 }, { type: "straight", rot: 0 }, { type: "bloom", rot: 0, locked: true },
        { type: "stone", rot: 0, locked: true }, { type: "tee", rot: 0 }, { type: "stone", rot: 0, locked: true }, { type: "straight", rot: 1 },
        { type: "source", rot: 0, locked: true }, { type: "elbow", rot: 2 }, { type: "elbow", rot: 1 }, { type: "tee", rot: 3 },
        { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "bloom", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true },
      ],
    },
    {
      num: "III",
      name: "The Mycelial Nexus",
      depth: "-580 m",
      lore: '"At the heart of the sinkhole, four chambers converge. Route the living current around the dead stone."',
      victoryLore: "The nexus hums. Distant spores drift upward like slow-moving stars.",
      size: 5,
      grid: [
        { type: "bloom", rot: 0, locked: true }, { type: "straight", rot: 0 }, { type: "tee", rot: 2 }, { type: "straight", rot: 0 }, { type: "bloom", rot: 0, locked: true },
        { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "straight", rot: 1 }, { type: "stone", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true },
        { type: "elbow", rot: 0 }, { type: "straight", rot: 0 }, { type: "source", rot: 0, locked: true }, { type: "straight", rot: 0 }, { type: "elbow", rot: 1 },
        { type: "straight", rot: 1 }, { type: "stone", rot: 0, locked: true }, { type: "straight", rot: 1 }, { type: "stone", rot: 0, locked: true }, { type: "straight", rot: 1 },
        { type: "bloom", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "bloom", rot: 0, locked: true }, { type: "stone", rot: 0, locked: true }, { type: "bloom", rot: 0, locked: true },
      ],
    },
  ];

  let currentLevelIdx = 0;
  let tiles = [];
  let moves = 0;
  let solved = false;

  const el = {
    grid: document.getElementById("puzzleGrid"),
    levelNum: document.getElementById("levelNum"),
    levelName: document.getElementById("levelName"),
    depthVal: document.getElementById("depthVal"),
    bloomsVal: document.getElementById("bloomsVal"),
    movesVal: document.getElementById("movesVal"),
    loreText: document.getElementById("loreText"),
    resonanceBar: document.getElementById("resonanceBar"),
    statusMessage: document.getElementById("statusMessage"),
    victoryModal: document.getElementById("victoryModal"),
    victoryLore: document.getElementById("victoryLore"),
    btnPrevLevel: document.getElementById("btnPrevLevel"),
    btnResetLevel: document.getElementById("btnResetLevel"),
    btnNextLevel: document.getElementById("btnNextLevel"),
    btnModalNext: document.getElementById("btnModalNext"),
  };

  function getConnections(tile) {
    const base = BASE_PIPES[tile.type] || [];
    return base.map((d) => (d + tile.rot) % 4);
  }

  function loadLevel(idx) {
    currentLevelIdx = (idx + LEVELS.length) % LEVELS.length;
    const lvl = LEVELS[currentLevelIdx];
    tiles = lvl.grid.map((t) => ({ ...t }));
    moves = 0;
    solved = false;

    el.levelNum.textContent = lvl.num;
    el.levelName.textContent = lvl.name;
    el.depthVal.textContent = lvl.depth;
    el.loreText.textContent = lvl.lore;
    el.movesVal.textContent = "0";
    el.victoryModal.classList.add("hidden");

    el.grid.style.gridTemplateColumns = `repeat(${lvl.size}, auto)`;
    renderBoard();
  }

  function computeLitTiles() {
    const size = LEVELS[currentLevelIdx].size;
    const lit = new Set();
    const queue = [];

    tiles.forEach((t, idx) => {
      if (t.type === "source") {
        lit.add(idx);
        queue.push(idx);
      }
    });

    const deltas = [
      { dr: -1, dc: 0, opp: 2 },
      { dr: 0, dc: 1, opp: 3 },
      { dr: 1, dc: 0, opp: 0 },
      { dr: 0, dc: -1, opp: 1 },
    ];

    while (queue.length > 0) {
      const curr = queue.shift();
      const r = Math.floor(curr / size);
      const c = curr % size;
      const conns = getConnections(tiles[curr]);

      for (const dir of conns) {
        const { dr, dc, opp } = deltas[dir];
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const nIdx = nr * size + nc;
        if (lit.has(nIdx)) continue;

        const nConns = getConnections(tiles[nIdx]);
        if (nConns.includes(opp)) {
          lit.add(nIdx);
          if (tiles[nIdx].type !== "bloom") {
            queue.push(nIdx);
          }
        }
      }
    }
    return lit;
  }

  function buildTileSVG(tile, isLit) {
    const stroke = isLit ? "#38f2c8" : "#3a5250";
    const glow = isLit ? 'filter="drop-shadow(0 0 4px #38f2c8)"' : "";
    let paths = "";

    if (tile.type === "stone") {
      return `<svg viewBox="0 0 64 64"><polygon points="16,14 48,12 54,36 42,52 14,48 10,28" fill="#161f22" stroke="#243236" stroke-width="2"/></svg>`;
    }

    const conns = BASE_PIPES[tile.type];
    const center = "32,32";
    const pts = { 0: "32,0", 1: "64,32", 2: "32,64", 3: "0,32" };

    conns.forEach((d) => {
      paths += `<line x1="32" y1="32" x2="${pts[d].split(",")[0]}" y2="${pts[d].split(",")[1]}" stroke="${stroke}" stroke-width="7" stroke-linecap="round" ${glow}/>`;
    });

    if (tile.type === "source") {
      paths += `<circle cx="32" cy="32" r="14" fill="#0d3d38" stroke="#38f2c8" stroke-width="3"/>
                <circle cx="32" cy="32" r="6" fill="#38f2c8"/>`;
    } else if (tile.type === "bloom") {
      const fill = isLit ? "#fde047" : "#4b3810";
      const ring = isLit ? "#fde047" : "#f59e0b";
      paths += `<circle cx="32" cy="32" r="13" fill="#1a1608" stroke="${ring}" stroke-width="3"/>
                <circle cx="32" cy="32" r="6" fill="${fill}"/>`;
    } else {
      paths += `<circle cx="32" cy="32" r="4.5" fill="${stroke}"/>`;
    }

    return `<svg viewBox="0 0 64 64" style="transform: rotate(${tile.rot * 90}deg); transition: transform 0.2s ease;">${paths}</svg>`;
  }

  function renderBoard() {
    const lit = computeLitTiles();
    el.grid.innerHTML = "";

    let totalBlooms = 0;
    let litBlooms = 0;

    tiles.forEach((tile, idx) => {
      const isLit = lit.has(idx);
      if (tile.type === "bloom") {
        totalBlooms++;
        if (isLit) litBlooms++;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile";
      if (tile.locked) btn.classList.add("locked");
      if (isLit) btn.classList.add("lit");
      if (tile.type === "bloom" && isLit) btn.classList.add("bloom-lit");

      btn.innerHTML = buildTileSVG(tile, isLit);
      btn.addEventListener("click", () => {
        if (tile.locked || solved) return;
        tile.rot = (tile.rot + 1) % 4;
        moves++;
        el.movesVal.textContent = String(moves);
        renderBoard();
      });

      el.grid.appendChild(btn);
    });

    el.bloomsVal.textContent = `${litBlooms} / ${totalBlooms}`;
    const pct = totalBlooms > 0 ? Math.round((litBlooms / totalBlooms) * 100) : 0;
    el.resonanceBar.style.width = `${pct}%`;

    if (litBlooms === totalBlooms && totalBlooms > 0 && !solved) {
      solved = true;
      el.statusMessage.textContent = "Resonance complete! Chamber awakened.";
      el.victoryLore.textContent = LEVELS[currentLevelIdx].victoryLore;
      setTimeout(() => el.victoryModal.classList.remove("hidden"), 350);
    } else {
      el.statusMessage.textContent =
        litBlooms > 0
          ? `${litBlooms} of ${totalBlooms} blooms receiving bioluminescence.`
          : "Awaiting hyphal connection...";
    }
  }

  el.btnPrevLevel.addEventListener("click", () => loadLevel(currentLevelIdx - 1));
  el.btnNextLevel.addEventListener("click", () => loadLevel(currentLevelIdx + 1));
  el.btnResetLevel.addEventListener("click", () => loadLevel(currentLevelIdx));
  el.btnModalNext.addEventListener("click", () => loadLevel(currentLevelIdx + 1));

  loadLevel(0);
})();
