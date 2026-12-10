const gameId = sessionStorage.getItem("game_id");

const indicatorNames = {
    ECO: "Economy",
    HAP: "Happiness",
    ENV: "Environment",
    SEC: "Security"
};

const difficultyRules = {
    easy: { limit: 10, secLimit: 20 },
    medium: { limit: 20, secLimit: 40 },
    hard: { limit: 30, secLimit: 50 }
};

// The chosen country is stored in the game data returned by the backend.
// This also prevents Singapore/NZ games from displaying "Finland".
const countryDetails = {
    finland: { title: "Finland — The Welfare State" },
    newzealand: { title: "New Zealand — The Nature Nation" },
    singapore: { title: "Singapore — Economic Powerhouse" }
};

function countryKey(value) {
    const raw = typeof value === "string"
        ? value
        : (value && (value.code || value.id || value.name)) || "";
    const key = String(raw).toLowerCase().replace(/[^a-z]/g, "");

    if (key === "fi" || key === "finland") return "finland";
    if (key === "nz" || key === "newzealand") return "newzealand";
    if (key === "sg" || key === "singapore") return "singapore";
    return "";
}

function updateCountry(game, result) {
    const value = game.country ?? game.country_name ?? game.country_code
        ?? game.selected_country ?? result.country
        ?? sessionStorage.getItem("selected_country");
    const key = countryKey(value);
    const known = countryDetails[key];

    document.getElementById("country-display").textContent = known
        ? known.title
        : (typeof value === "string" && value.trim()
            ? value
            : "Your Country");

    if (key) {
        document.body.dataset.country = key;
    } else {
        delete document.body.dataset.country;
    }

    return key;
}

// Read targets if the backend exposes them; otherwise use the current game rules.
function findGoal(source, code) {
    if (!source || typeof source !== "object") return null;
    const aliases = { ECO: ["ECO", "eco", "economy"],
                      HAP: ["HAP", "hap", "happiness"],
                      ENV: ["ENV", "env", "environment"] };
    for (const key of aliases[code]) {
        const item = source[key];
        const raw = item && typeof item === "object"
            ? (item.min ?? item.minimum ?? item.threshold)
            : item;
        if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    }
    return null;
}

function getGoals(game, result, country) {
    const possible = [
        game.goals, game.win_conditions, game.victory_conditions,
        game.target_indicators, result.goals,
    ];
    const fromApi = {};
    for (const code of ["ECO", "HAP", "ENV"]) {
        for (const source of possible) {
            const value = findGoal(source, code);
            if (value !== null) {
                fromApi[code] = value;
                break;
            }
        }
    }

    // Display-only fallback, synchronized with COUNTRY_CONFIGS in game_engine.py.
    const goalsByCountry = {
        finland: { ECO: 70, HAP: 80, ENV: 75 },
        newzealand: { ECO: 68, HAP: 75, ENV: 72 },
        singapore: { ECO: 85, HAP: 70, ENV: 65 }
    };
    const fallback = goalsByCountry[country] || {};
    return { ...fallback, ...fromApi };
}

function updateGoals(stats, goals) {
    const entries = [
        ["ECO", "Economy", "eco"],
        ["HAP", "Happiness", "hap"],
        ["ENV", "Environment", "env"],
    ];
    for (const [code, label, prefix] of entries) {
        const threshold = goals[code];
        const available = typeof threshold === "number";
        document.getElementById(`${prefix}-goal-label`).textContent = available
            ? `${label} ≥ ${threshold}`
            : `${label} goal: see country rules`;
        document.getElementById(`${prefix}-goal`).textContent = available
            ? `${stats[code]} / ${threshold}`
            : `${stats[code]} / —`;
    }
}


function getPhase(round) {
    if (round <= 3) {
        return "Phase 1: Establish Your Government";
    }

    if (round <= 7) {
        return "Phase 2: Manage National Challenges";
    }

    return "Phase 3: Secure Your Legacy";
}

function renderIndicators(indicators, difficulty) {
    const container = document.getElementById(
        "indicators-container"
    );

    container.replaceChildren();

    const rules = difficultyRules[difficulty];

    for (const [code, label] of Object.entries(indicatorNames)) {
        const value = indicators[code];
        const limit = code === "SEC"
            ? rules.secLimit
            : rules.limit;

        const item = document.createElement("div");
        item.className = "indicator";

        const header = document.createElement("div");
        header.className = "indicator-header";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = `${label} (${code})`;

        const valueStrong = document.createElement("strong");
        valueStrong.textContent = value;

        header.append(nameSpan, valueStrong);

        const track = document.createElement("div");
        track.className = "indicator-track";
        track.setAttribute("role", "progressbar");
        track.setAttribute("aria-label", label);
        track.setAttribute("aria-valuemin", "0");
        track.setAttribute("aria-valuemax", "100");
        track.setAttribute("aria-valuenow", value);

        const fill = document.createElement("div");
        fill.className = "indicator-fill";
        fill.style.width = `${value}%`;

        const marker = document.createElement("div");
        marker.className = "indicator-limit";
        marker.style.left = `${limit}%`;

        track.append(fill, marker);
        item.append(header, track);
        container.appendChild(item);
    }
}

async function loadDashboard() {
    if (!gameId) {
        window.location.replace("/setup");
        return;
    }

    const message = document.getElementById(
        "dashboard-message"
    );

    try {
        const response = await fetch(
            `/api/game/${encodeURIComponent(gameId)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Failed to load game"
            );
        }

        const game = result.game;
        if (game.status !== "playing") {
            window.location.replace("/results");
            return;
        }
        const stats = game.indicators;
        const rules = difficultyRules[game.difficulty];
        const country = updateCountry(game, result);
        updateGoals(stats, getGoals(game, result, country));

        document.getElementById("round-display").textContent =
            `Round ${game.round} / 10`;

        document.getElementById("phase-display").textContent =
            getPhase(game.round);

        document.getElementById("difficulty-display").textContent =
            game.difficulty.toUpperCase();

        document.getElementById("player-display").textContent =
            game.player_name;

        document.getElementById("limits-note").textContent =
            `Game Over if ECO/HAP/ENV ≤ ${rules.limit}, ` +
            `or Security ≤ ${rules.secLimit}.`;

        renderIndicators(stats, game.difficulty);

        document.getElementById("begin-button").textContent =
            `Begin Round ${game.round}`;
        
        document.getElementById("begin-button").disabled =
            game.status !== "playing";

        if (game.status === "playing") {
            message.textContent =
                "Your government is ready. Review the indicators " +
                "and begin your next round.";
        } else {
            message.textContent =
                `Game status: ${game.status}`;
        }

        console.log("Dashboard loaded:", result);

    } catch (error) {
        message.textContent = error.message;
    }
}

document.getElementById("menu-button")
    .addEventListener("click", () => {
        const confirmed = window.confirm(
            "Leave this game and return to Main Menu?"
        );

        if (confirmed) {
            sessionStorage.removeItem("game_id");
            window.navigateTo("/");
        }
    });

document.getElementById("begin-button")
    .addEventListener("click", () => {
        window.navigateTo("/decision");
    });

loadDashboard();
