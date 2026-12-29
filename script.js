(() => {
  const canvas = document.getElementById("simCanvas");
  const ctx = canvas.getContext("2d");

  const DRUM_RADIUS_PX = 88;
  const DRUM_RADIUS_M = 0.25;
  const CENTER_X = 430;
  const CENTER_Y = 250;

  const state = {
    wraps: 2.0,
    friction: 0.32,
    holdTension: 60,
    targetLoad: 1200,
    rpm: 12,
    running: true,
    drumAngle: 0,
    loadOffset: 0, // -90 (high) to +110 (low)
    pulsePhase: 0,
  };

  // Ambient mycelium background nodes
  const bgNodes = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 137.5) % 860) + 20,
    y: ((i * 93.7) % 520) + 20,
    r: 1.5 + (i % 3),
    phase: i * 0.6,
  }));

  // DOM elements
  const el = {
    statusPill: document.getElementById("statusPill"),
    statusText: document.getElementById("statusText"),
    valMaxHold: document.getElementById("valMaxHold"),
    valAdvantage: document.getElementById("valAdvantage"),
    valAngle: document.getElementById("valAngle"),
    valTorque: document.getElementById("valTorque"),
    valLoadRatio: document.getElementById("valLoadRatio"),
    loadMeterFill: document.getElementById("loadMeterFill"),
    sliderWraps: document.getElementById("sliderWraps"),
    sliderFriction: document.getElementById("sliderFriction"),
    sliderHold: document.getElementById("sliderHold"),
    sliderLoad: document.getElementById("sliderLoad"),
    sliderRpm: document.getElementById("sliderRpm"),
    outWraps: document.getElementById("outWraps"),
    outFriction: document.getElementById("outFriction"),
    outHold: document.getElementById("outHold"),
    outLoad: document.getElementById("outLoad"),
    outRpm: document.getElementById("outRpm"),
    btnPlayPause: document.getElementById("btnPlayPause"),
    btnReset: document.getElementById("btnReset"),
  };

  const PRESETS = {
    haul: { wraps: 2.5, friction: 0.35, holdTension: 80, targetLoad: 1400, rpm: 14 },
    slip: { wraps: 1.0, friction: 0.2, holdTension: 40, targetLoad: 1800, rpm: 10 },
    chitin: { wraps: 3.5, friction: 0.48, holdTension: 90, targetLoad: 3200, rpm: 16 },
    freefall: { wraps: 0.5, friction: 0.15, holdTension: 30, targetLoad: 600, rpm: 0 },
  };

  function computePhysics() {
    const theta = 2 * Math.PI * state.wraps;
    const advantage = Math.exp(state.friction * theta);
    const maxHold = state.holdTension * advantage;
    const isSlipping = state.targetLoad > maxHold;
    const torque = Math.max(0, state.targetLoad - state.holdTension) * DRUM_RADIUS_M;
    const loadRatio = Math.min(1.5, state.targetLoad / Math.max(1, maxHold));
    return { theta, advantage, maxHold, isSlipping, torque, loadRatio };
  }

  function syncUI(physics) {
    el.outWraps.textContent = `${state.wraps.toFixed(2)} turns`;
    el.outFriction.textContent = state.friction.toFixed(2);
    el.outHold.textContent = `${state.holdTension} N`;
    el.outLoad.textContent = `${state.targetLoad} N`;
    el.outRpm.textContent = `${state.rpm} RPM`;

    el.valMaxHold.textContent = `${Math.round(physics.maxHold).toLocaleString()} N`;
    el.valAdvantage.textContent = `${physics.advantage.toFixed(1)}×`;
    el.valAngle.textContent = `${physics.theta.toFixed(2)} rad`;
    el.valTorque.textContent = `${Math.round(physics.torque).toLocaleString()} N·m`;

    const pct = Math.round((state.targetLoad / Math.max(1, physics.maxHold)) * 100);
    el.valLoadRatio.textContent = `${pct}%`;
    el.loadMeterFill.style.width = `${Math.min(100, pct)}%`;
    el.loadMeterFill.classList.remove("warn", "danger");
    if (physics.isSlipping) {
      el.loadMeterFill.classList.add("danger");
    } else if (pct >= 75) {
      el.loadMeterFill.classList.add("warn");
    }

    el.statusPill.classList.toggle("slipping", physics.isSlipping);
    if (physics.isSlipping) {
      el.statusText.textContent = "SLIPPING — OVERLOAD";
    } else if (!state.running || state.rpm === 0) {
      el.statusText.textContent = "HOLDING";
    } else {
      el.statusText.textContent = state.rpm > 0 ? "HAULING" : "LOWERING";
    }
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    state.wraps = p.wraps;
    state.friction = p.friction;
    state.holdTension = p.holdTension;
    state.targetLoad = p.targetLoad;
    state.rpm = p.rpm;

    el.sliderWraps.value = p.wraps;
    el.sliderFriction.value = p.friction;
    el.sliderHold.value = p.holdTension;
    el.sliderLoad.value = p.targetLoad;
    el.sliderRpm.value = p.rpm;
  }

  function bindEvents() {
    el.sliderWraps.addEventListener("input", (e) => (state.wraps = parseFloat(e.target.value)));
    el.sliderFriction.addEventListener("input", (e) => (state.friction = parseFloat(e.target.value)));
    el.sliderHold.addEventListener("input", (e) => (state.holdTension = parseFloat(e.target.value)));
    el.sliderLoad.addEventListener("input", (e) => (state.targetLoad = parseFloat(e.target.value)));
    el.sliderRpm.addEventListener("input", (e) => (state.rpm = parseFloat(e.target.value)));

    el.btnPlayPause.addEventListener("click", () => {
      state.running = !state.running;
      el.btnPlayPause.textContent = state.running ? "Pause" : "Resume";
    });

    el.btnReset.addEventListener("click", () => {
      state.drumAngle = 0;
      state.loadOffset = 0;
      applyPreset("haul");
    });

    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
    });
  }

  function drawBackgroundMycelium() {
    ctx.save();
    ctx.strokeStyle = "rgba(52, 232, 181, 0.08)";
    ctx.lineWidth = 1;
    for (let i = 0; i < bgNodes.length; i++) {
      const a = bgNodes[i];
      const b = bgNodes[(i + 5) % bgNodes.length];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + b.x) / 2 + 18, (a.y + b.y) / 2 - 14, b.x, b.y);
      ctx.stroke();

      const glow = 0.25 + 0.2 * Math.sin(state.pulsePhase + a.phase);
      ctx.fillStyle = `rgba(52, 232, 181, ${glow})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCapstanDrum(physics) {
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);

    // Outer bioluminescent halo
    const haloColor = physics.isSlipping ? "rgba(239, 68, 68, 0.22)" : "rgba(52, 232, 181, 0.18)";
    const halo = ctx.createRadialGradient(0, 0, DRUM_RADIUS_PX * 0.6, 0, 0, DRUM_RADIUS_PX * 1.6);
    halo.addColorStop(0, haloColor);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, DRUM_RADIUS_PX * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Drum body
    ctx.rotate(state.drumAngle);
    const bodyGrad = ctx.createRadialGradient(-18, -18, 12, 0, 0, DRUM_RADIUS_PX);
    bodyGrad.addColorStop(0, "#1c3538");
    bodyGrad.addColorStop(0.7, "#0e1d20");
    bodyGrad.addColorStop(1, "#071012");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, DRUM_RADIUS_PX, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = physics.isSlipping ? "#ef4444" : "#34e8b5";
    ctx.stroke();

    // Mycelial veins & mechanical ribs
    const ribCount = 8;
    for (let i = 0; i < ribCount; i++) {
      const ang = (i * Math.PI * 2) / ribCount;
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = "rgba(52, 232, 181, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.quadraticCurveTo(50, 14, DRUM_RADIUS_PX - 8, 0);
      ctx.stroke();
      ctx.restore();
    }

    // Center hub
    ctx.fillStyle = "#091214";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  function drawHyphalRopeAndLoad(physics) {
    const holdAnchorX = 110;
    const holdAnchorY = CENTER_Y + 40;
    const loadX = CENTER_X + DRUM_RADIUS_PX + 12;
    const loadY = CENTER_Y + 135 + state.loadOffset;

    const ropeColor = physics.isSlipping ? "#f87171" : "#34e8b5";

    ctx.save();
    // Hold-side rope (left)
    ctx.strokeStyle = ropeColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(holdAnchorX, holdAnchorY);
    ctx.lineTo(CENTER_X - DRUM_RADIUS_PX + 4, CENTER_Y + 10);
    ctx.stroke();

    // Hold anchor node
    ctx.fillStyle = "#13262b";
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(holdAnchorX, holdAnchorY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#84a59e";
    ctx.font = "12px Inter, sans-serif";
    ctx.fillText(`HOLD: ${state.holdTension} N`, holdAnchorX - 30, holdAnchorY + 32);

    // Visual wraps around drum
    const fullWraps = Math.max(1, Math.round(state.wraps * 2) / 2);
    const coilCount = Math.ceil(fullWraps);
    for (let i = 0; i < coilCount; i++) {
      ctx.strokeStyle = physics.isSlipping
        ? `rgba(248, 113, 113, ${0.45 + i * 0.1})`
        : `rgba(52, 232, 181, ${0.4 + i * 0.12})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, DRUM_RADIUS_PX + 3 + i * 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Load-side rope (right)
    ctx.strokeStyle = ropeColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(loadX, CENTER_Y);
    ctx.lineTo(loadX, loadY - 26);
    ctx.stroke();

    // Spore-Crate Load
    ctx.fillStyle = physics.isSlipping ? "#2b1215" : "#112428";
    ctx.strokeStyle = physics.isSlipping ? "#ef4444" : "#22d3ee";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(loadX - 36, loadY - 26, 72, 52, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e6f4f1";
    ctx.font = "bold 12px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${state.targetLoad} N`, loadX, loadY + 4);
    ctx.fillStyle = "#84a59e";
    ctx.font = "11px Inter, sans-serif";
    ctx.fillText("SPORE LOAD", loadX, loadY + 42);

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const physics = computePhysics();
    syncUI(physics);

    if (state.running) {
      state.pulsePhase += dt * 3;
      const radPerSec = (state.rpm * Math.PI * 2) / 60;
      state.drumAngle += radPerSec * dt;

      if (physics.isSlipping) {
        state.loadOffset = Math.min(100, state.loadOffset + 55 * dt);
      } else {
        state.loadOffset = Math.max(-85, Math.min(100, state.loadOffset - state.rpm * 1.4 * dt));
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackgroundMycelium();
    drawCapstanDrum(physics);
    drawHyphalRopeAndLoad(physics);

    requestAnimationFrame(loop);
  }

  bindEvents();
  requestAnimationFrame(loop);
})();
