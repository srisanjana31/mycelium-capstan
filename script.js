const grid = document.getElementById("game-grid");
const moveCountText = document.getElementById("move-count");
const statusText = document.getElementById("status");
const restartButton = document.getElementById("restart");
const pauseButton = document.getElementById("pause-button");
const levelNumber = document.getElementById("level-number");
const levelName = document.getElementById("level-name");
const missionTitle = document.getElementById("mission-title");
const missionText = document.getElementById("mission-text");
const levelButtons = document.getElementById("level-buttons");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");

const WIDTH = 9;
const HEIGHT = 7;

const PHASES = [
    { name: "RED", symbol: "🔴", color: "#e34b4b" },
    { name: "AMBER", symbol: "🟡", color: "#e9ae42" },
    { name: "CYAN", symbol: "🔵", color: "#39c8d5" }
];

const outerWalls = [];

for (let x = 0; x < WIDTH; x++) {
    outerWalls.push([x, 0], [x, HEIGHT - 1]);
}

for (let y = 1; y < HEIGHT - 1; y++) {
    outerWalls.push([0, y], [WIDTH - 1, y]);
}

function point(x, y) {
    return { x, y };
}

const LEVELS = [
    {
        name: "THE FIRST ANCHOR",
        mission: "Find the first capstan and guide the stranded barge through the fungal grove to its dock.",
        player: point(1, 3),
        barges: [point(2, 3)],
        docks: [point(6, 3)],
        capstans: [point(2, 2)],
        spores: [[4, 2], [4, 4]],
        mushrooms: [[1, 1], [2, 5], [6, 1], [7, 5]],
        barriers: [],
        currents: [[4, 3], [5, 3]],
        steps: [
            {
                capstan: 0,
                moves: [
                    {
                        barge: 0,
                        path: [
                            point(3, 3),
                            point(4, 3),
                            point(5, 3),
                            point(6, 3)
                        ]
                    }
                ]
            }
        ]
    },

    {
        name: "SHIFTING CURRENTS",
        mission: "Activate both capstans in order. The first releases the barge into the current; the second guides it to the dock.",
        player: point(1, 5),
        barges: [point(2, 3)],
        docks: [point(7, 3)],
        capstans: [point(2, 4), point(5, 4)],
        spores: [[1, 2], [3, 1], [4, 5], [7, 1]],
        mushrooms: [[2, 1], [6, 1], [7, 5]],
        barriers: [],
        currents: [[4, 3], [5, 3], [6, 3]],
        steps: [
            {
                capstan: 0,
                moves: [
                    {
                        barge: 0,
                        path: [point(3, 3), point(4, 3)]
                    }
                ]
            },
            {
                capstan: 1,
                moves: [
                    {
                        barge: 0,
                        path: [
                            point(5, 3),
                            point(6, 3),
                            point(7, 3)
                        ]
                    }
                ]
            }
        ]
    },

    {
        name: "THE THREE PHASES",
        mission: "Use the same capstan three times. Match the red, amber and cyan barriers in the correct sequence.",
        player: point(2, 2),
        barges: [point(3, 3)],
        docks: [point(7, 3)],
        capstans: [point(3, 2)],
        spores: [[1, 4], [2, 5], [6, 1]],
        mushrooms: [[1, 1], [7, 1], [2, 4]],
        barriers: [
            { x: 4, y: 3, phase: 0 },
            { x: 5, y: 3, phase: 1 },
            { x: 6, y: 3, phase: 2 }
        ],
        currents: [],
        steps: [
            {
                capstan: 0,
                phase: 0,
                moves: [
                    { barge: 0, path: [point(4, 3)] }
                ]
            },
            {
                capstan: 0,
                phase: 1,
                moves: [
                    { barge: 0, path: [point(5, 3)] }
                ]
            },
            {
                capstan: 0,
                phase: 2,
                moves: [
                    {
                        barge: 0,
                        path: [point(6, 3), point(7, 3)]
                    }
                ]
            }
        ]
    },

    {
        name: "TANGLED HYPHAE",
        mission: "Connect the left and right barges to their tracks, then activate the central capstan to bring both home.",
        player: point(1, 3),
        barges: [point(2, 2), point(6, 4)],
        docks: [point(4, 2), point(4, 4)],
        capstans: [point(2, 3), point(6, 3), point(4, 3)],
        spores: [
            [1, 1], [1, 5], [7, 1],
            [7, 5], [3, 5], [5, 1]
        ],
        mushrooms: [[3, 1], [5, 5], [2, 5]],
        barriers: [],
        currents: [[3, 2], [5, 4]],
        steps: [
            {
                capstan: 0,
                moves: [
                    { barge: 0, path: [point(3, 2)] }
                ]
            },
            {
                capstan: 1,
                moves: [
                    { barge: 1, path: [point(5, 4)] }
                ]
            },
            {
                capstan: 2,
                moves: [
                    { barge: 0, path: [point(4, 2)] },
                    { barge: 1, path: [point(4, 4)] }
                ]
            }
        ]
    },

    {
        name: "THE MYCELIUM CORE",
        mission: "Connect all three capstans, cross the red, amber and cyan phase barriers, and guide the barge through the final current.",
        player: point(1, 2),
        barges: [point(2, 3)],
        docks: [point(7, 3)],
        capstans: [
            point(2, 2),
            point(4, 2),
            point(6, 2)
        ],
        spores: [
            [2, 1], [1, 3], [3, 5],
            [5, 5], [7, 1], [7, 4]
        ],
        mushrooms: [
            [1, 1], [6, 1], [1, 4],
            [2, 5], [6, 5]
        ],
        barriers: [
            { x: 3, y: 3, phase: 0 },
            { x: 4, y: 3, phase: 1 },
            { x: 5, y: 3, phase: 2 }
        ],
        currents: [[6, 3], [7, 3]],
        steps: [
            {
                capstan: 0,
                phase: 0,
                moves: [
                    { barge: 0, path: [point(3, 3)] }
                ]
            },
            {
                capstan: 1,
                phase: 1,
                moves: [
                    { barge: 0, path: [point(4, 3)] }
                ]
            },
            {
                capstan: 2,
                phase: 2,
                moves: [
                    {
                        barge: 0,
                        path: [
                            point(5, 3),
                            point(6, 3),
                            point(7, 3)
                        ]
                    }
                ]
            }
        ]
    }
];

let currentLevel = 0;
let unlockedLevel =
    Number(localStorage.getItem("myceliumUnlockedLevel")) || 1;

let player;
let barges;
let stepIndex = 0;
let moveCount = 0;
let phaseIndex = 0;
let completed = false;
let isMoving = false;
let gameVersion = 0;
let isPaused = false;

function samePosition(a, b) {
    return a && b && a.x === b.x && a.y === b.y;
}

function isInList(list, x, y) {
    return list.some(([lx, ly]) => lx === x && ly === y);
}

function getCurrentLevel() {
    return LEVELS[currentLevel];
}

function getBarrier(x, y) {
    return getCurrentLevel().barriers.find(
        barrier => barrier.x === x && barrier.y === y
    );
}

// PROGRESS INDICATOR
function updateProgress() {
    const totalSteps = getCurrentLevel().steps.length;
    const percentage = Math.round(
        (stepIndex / totalSteps) * 100
    );

    progressText.textContent = `PROGRESS: ${percentage}%`;
    progressFill.style.width = `${percentage}%`;
}

// LEVEL BUTTONS
function renderLevelButtons() {
    levelButtons.innerHTML = "";

    LEVELS.forEach((level, index) => {
        const button = document.createElement("button");

        button.className = "level-button";
        button.textContent = String(index + 1);
        button.title = level.name;

        button.setAttribute(
            "aria-label",
            `Level ${index + 1}: ${level.name}`
        );

        button.disabled = index + 1 > unlockedLevel;

        if (index === currentLevel) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {
            if (index + 1 <= unlockedLevel) {
                loadLevel(index);
            }
        });

        levelButtons.appendChild(button);
    });
}

// LOAD LEVEL
function loadLevel(index) {
    if (
        index < 0 ||
        index >= LEVELS.length ||
        index + 1 > unlockedLevel
    ) {
        return;
    }

    const ending = document.getElementById("ending-screen");

    if (ending) {
        ending.remove();
    }

    currentLevel = index;
    resetLevel();
}

// RESET LEVEL
function resetLevel() {
    gameVersion++;

    const level = getCurrentLevel();

    player = { ...level.player };
    barges = level.barges.map(barge => ({ ...barge }));

    stepIndex = 0;
    moveCount = 0;
    phaseIndex = 0;

    completed = false;
    isMoving = false;
    isPaused = false;
if (pauseButton) {
    pauseButton.textContent = "PAUSE GAME";
    pauseButton.disabled = false;
}
    moveCountText.textContent = moveCount;

    updateProgress();

    levelNumber.textContent =
        `LEVEL ${String(currentLevel + 1).padStart(2, "0")}`;

    levelName.textContent = level.name;

    missionTitle.textContent =
        currentLevel === 4 ? "FINAL MISSION" : "MISSION";

    missionText.textContent = level.mission;

    statusText.textContent =
        currentLevel === 2 || currentLevel === 4
            ? "Find the first capstan. The phase sequence begins with RED."
            : "Explore the fungal grove and find the capstan!";

    renderLevelButtons();
    render();
}

// RENDER GRID
function render() {
    const level = getCurrentLevel();

    grid.innerHTML = "";

    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            const tile = document.createElement("div");

            tile.classList.add("tile");

            const position = point(x, y);

            const isWall = isInList(outerWalls, x, y);
            const spore = isInList(level.spores, x, y);
            const mushroom = isInList(level.mushrooms, x, y);

            const capstanIndex = level.capstans.findIndex(
                capstan => samePosition(capstan, position)
            );

            const barrier = getBarrier(x, y);

            const bargeIndex = barges.findIndex(
                barge => samePosition(barge, position)
            );

            const dockIndex = level.docks.findIndex(
                dock => samePosition(dock, position)
            );

            if (isWall) {
                tile.classList.add("wall");
                tile.textContent = "⬛";

            } else if (samePosition(player, position)) {
                tile.classList.add("player");
                tile.textContent = "🧑";

            } else if (bargeIndex !== -1) {
                tile.classList.add("barge");
                tile.textContent = "🛶";

            } else if (dockIndex !== -1) {
                tile.classList.add("dock");
                tile.textContent = "🍄";

            } else if (capstanIndex !== -1) {
                tile.classList.add("capstan");

                const used = level.steps
                    .slice(0, stepIndex)
                    .some(step => step.capstan === capstanIndex);

                tile.textContent = used ? "⚙️" : "🔩";

            } else if (barrier) {
                tile.style.background =
                    PHASES[barrier.phase].color;

                tile.style.border = "2px solid white";
                tile.textContent = PHASES[barrier.phase].symbol;

            } else if (
                level.currents.some(
                    ([cx, cy]) => cx === x && cy === y
                )
            ) {
                tile.style.background = "#245b78";
                tile.textContent = "🌊";

            } else if (spore) {
                tile.style.background = "#49334e";
                tile.textContent = "🟣";

            } else if (mushroom) {
                tile.classList.add("mushroom");
                tile.textContent = "🍄";

            } else {
                tile.textContent = "·";
            }

            grid.appendChild(tile);
        }
    }
}

// PLAYER MOVEMENT
function movePlayer(dx, dy) {
    if (isPaused || completed || isMoving) return;

    const next = point(
        player.x + dx,
        player.y + dy
    );

    const blocked = isInList(
        outerWalls,
        next.x,
        next.y
    );

    const blockedBySpore = isInList(
        getCurrentLevel().spores,
        next.x,
        next.y
    );

    const blockedByBarge = barges.some(
        barge => samePosition(barge, next)
    );

    if (blocked || blockedBySpore || blockedByBarge) {
        return;
    }

    player = next;

    moveCount++;
    moveCountText.textContent = moveCount;

    render();

    const nearby = getCurrentLevel().capstans.some(
        capstan =>
            Math.abs(player.x - capstan.x) +
            Math.abs(player.y - capstan.y) === 1
    );

    statusText.textContent = nearby
        ? "Press E to activate the nearby capstan!"
        : "Explore the fungal grove!";
}

// BARRIER CHECK
function isBarrierPassable(position, expectedPhase) {
    const barrier = getBarrier(
        position.x,
        position.y
    );

    if (!barrier) return true;

    return expectedPhase === barrier.phase;
}

// MOVE BARGES
async function runStep(step, version) {
    for (const move of step.moves) {
        for (const destination of move.path) {
            await new Promise(resolve =>
                setTimeout(resolve, 420)
            );

            if (version !== gameVersion) {
                return false;
            }

            if (!isBarrierPassable(destination, step.phase)) {
                const barrier = getBarrier(
                    destination.x,
                    destination.y
                );

                statusText.textContent =
                    `The ${PHASES[barrier.phase].name} barrier is blocking the barge!`;

                return false;
            }

            barges[move.barge] = { ...destination };

            render();
        }
    }

    return version === gameVersion;
}

// ACTIVATE CAPSTAN
async function activateCapstan() {
    if (isPaused || completed || isMoving) return;

    const level = getCurrentLevel();

    const capstanIndex = level.capstans.findIndex(
        capstan =>
            Math.abs(player.x - capstan.x) +
            Math.abs(player.y - capstan.y) === 1
    );

    if (capstanIndex === -1) {
        statusText.textContent =
            "Move next to a capstan first!";

        return;
    }

    const step = level.steps[stepIndex];

    if (!step) return;

    if (capstanIndex !== step.capstan) {
        statusText.textContent =
            "That capstan is not next. Follow the puzzle sequence!";

        return;
    }

    if (
        step.phase !== undefined &&
        step.phase !== phaseIndex
    ) {
        statusText.textContent =
            `Wrong phase! The required phase is ${PHASES[step.phase].name}.`;

        return;
    }

    isMoving = true;

    statusText.textContent =
        "Capstan engaged! The anchor chain is moving...";

    const version = gameVersion;

    const success = await runStep(step, version);

    if (!success || version !== gameVersion) {
        isMoving = false;
        return;
    }

    if (step.phase !== undefined) {
        phaseIndex = (phaseIndex + 1) % PHASES.length;
    }

    stepIndex++;

    updateProgress();

    isMoving = false;

    if (stepIndex >= level.steps.length) {
        completeLevel();
    } else {
        statusText.textContent =
            `Capstan connected! ${level.steps.length - stepIndex} step(s) remaining.`;

        render();
    }
}

// COMPLETE LEVEL
function completeLevel() {
    completed = true;
    isMoving = false;

    statusText.textContent =
        `LEVEL ${currentLevel + 1} COMPLETE! Total moves: ${moveCount}`;

    render();

    if (currentLevel + 1 < LEVELS.length) {
        unlockedLevel = Math.max(
            unlockedLevel,
            currentLevel + 2
        );

        localStorage.setItem(
            "myceliumUnlockedLevel",
            String(unlockedLevel)
        );
    }

    renderLevelButtons();
    showLevelEnding();
}

// ENDING SCREEN
function showLevelEnding() {
    const ending = document.createElement("div");

    ending.id = "ending-screen";
    ending.className = "ending-screen";

    const isFinal =
        currentLevel === LEVELS.length - 1;

    const nextButton = isFinal
        ? '<button id="play-again">PLAY AGAIN</button>'
        : '<button id="next-level">NEXT LEVEL</button>';

    ending.innerHTML = `
        <div class="ending-card">
            <div class="ending-icon">🍄</div>

            <h1>
                ${isFinal
                    ? "THE MYCELIUM CORE"
                    : `LEVEL ${currentLevel + 1} COMPLETE`}
            </h1>

            <h2>
                ${isFinal
                    ? "GAME COMPLETED!"
                    : "PUZZLE RESTORED!"}
            </h2>

            <p>
                ${isFinal
                    ? "You restored the underground fungal network and completed all five levels!"
                    : "The fungal network is stable. A new path has opened deeper underground."}
            </p>

            <p class="completion-moves">
                TOTAL MOVES: ${moveCount}
            </p>

            ${nextButton}

            <button id="level-menu" class="secondary-button">
                LEVEL SELECT
            </button>
        </div>
    `;

    document.body.appendChild(ending);

    const next = document.getElementById("next-level");

    if (next) {
        next.addEventListener("click", () =>
            loadLevel(currentLevel + 1)
        );
    }

    const again = document.getElementById("play-again");

    if (again) {
        again.addEventListener("click", () => {
            ending.remove();

            unlockedLevel = 1;

            localStorage.setItem(
                "myceliumUnlockedLevel",
                "1"
            );

            loadLevel(0);
        });
    }

    document.getElementById("level-menu")
        .addEventListener("click", () => {
            ending.remove();

            statusText.textContent =
                "Choose an unlocked level to continue.";
        });
}

// RESTART
function restartCurrentLevel() {
    const shouldRestart = confirm(
        "Are you sure you want to restart this level? Your current progress will be reset."
    );

    if (!shouldRestart) {
        return;
    }

    const ending =
        document.getElementById("ending-screen");

    if (ending) {
        ending.remove();
    }

    resetLevel();
}

// PAUSE / RESUME
if (pauseButton) {
    pauseButton.addEventListener("click", () => {
        if (completed || isMoving) {
            return;
        }

        isPaused = !isPaused;

        pauseButton.textContent = isPaused
            ? "RESUME GAME"
            : "PAUSE GAME";

        statusText.textContent = isPaused
            ? "Game paused. Resume when ready!"
            : "Game resumed. Continue exploring!";
    });
}
// KEYBOARD CONTROLS
document.addEventListener("keydown", event => {
    if (
        event.target.matches(
            "input, textarea, select"
        )
    ) {
        return;
    }

    const key = event.key.toLowerCase();

    if (key === "r") {
        restartCurrentLevel();
        return;
    }

    if (key === "p") {
        pauseButton.click();
        return;
    }

    if (isPaused) return;

    const controls = {
        arrowup: [0, -1],
        w: [0, -1],

        arrowdown: [0, 1],
        s: [0, 1],

        arrowleft: [-1, 0],
        a: [-1, 0],

        arrowright: [1, 0],
        d: [1, 0]
    };

    if (controls[key]) {
        event.preventDefault();
        movePlayer(...controls[key]);

    } else if (key === "e") {
        activateCapstan();
    }
});
// MOBILE TOUCH CONTROLS

const touchDirections = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0]
};

document.querySelectorAll(".touch-button").forEach(button => {
    button.addEventListener("click", () => {
        if (isPaused || completed || isMoving) return;

        const direction = button.dataset.direction;
        const movement = touchDirections[direction];

        if (movement) {
            movePlayer(...movement);
        }
    });
});

const touchCapstan = document.getElementById("touch-capstan");

touchCapstan.addEventListener("click", () => {
    if (isPaused || completed || isMoving) return;

    activateCapstan();
});

// RESTART BUTTON
restartButton.addEventListener(
    "click",
    restartCurrentLevel
);

// START GAME
unlockedLevel = Math.max(
    1,
    Math.min(LEVELS.length, unlockedLevel)
);

loadLevel(0);