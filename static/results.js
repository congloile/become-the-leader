const gameId = sessionStorage.getItem("game_id");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const indicatorNames = {
    ECO: "Economy",
    HAP: "Happiness",
    ENV: "Environment",
    SEC: "Security"
};

// Keep the existing game engine requirements unchanged.
const goalsByCountry = {
    finland: { ECO: 70, HAP: 80, ENV: 75 },
    newzealand: { ECO: 68, HAP: 75, ENV: 72 },
    singapore: { ECO: 85, HAP: 70, ENV: 65 }
};

const limits = {
    easy: { normal: 10, security: 20 },
    medium: { normal: 20, security: 40 },
    hard: { normal: 30, security: 50 }
};

const countries = {
    finland: { name: "Finland", flag: "🇫🇮", image: "finland-bg.jpg" },
    newzealand: { name: "New Zealand", flag: "🇳🇿", image: "newzealand-bg.jpg" },
    singapore: { name: "Singapore", flag: "🇸🇬", image: "singapore-bg.jpg" }
};

function renderCountry(country, difficulty) {
    const info = countries[country];
    document.getElementById("country-flag").textContent = info.flag;
    document.getElementById("country-name").textContent = info.name;
    const label = document.getElementById("difficulty-display");
    label.textContent = difficulty.toUpperCase();
    label.className = `difficulty-${difficulty}`;
    document.getElementById("results-hud").hidden = false;

    // Reuse existing country artwork; the shared navy background is the fallback.
    document.body.style.setProperty("--results-background", `url("/static/images/${info.image}")`);
    document.body.classList.add("has-country-background");
}

function createIcon(code) {
    const icon = document.createElement("img");
    const path = `/static/images/icons/ico_${code.toLowerCase()}`;
    icon.className = "result-indicator-icon";
    icon.alt = "";
    icon.width = 32;
    icon.height = 32;
    icon.addEventListener("error", () => {
        if (icon.getAttribute("src") === `${path}.webp`) {
            icon.src = `${path}.png`;
        } else {
            icon.hidden = true;
        }
    });
    icon.src = `${path}.webp`;
    return icon;
}

function renderIndicator(container, code, value, goals, rule, index) {
    const isSecurity = code === "SEC";
    const survivalLimit = isSecurity ? rule.security : rule.normal;
    const limitReached = value <= survivalLimit;
    const met = isSecurity ? !limitReached : value >= goals[code];
    const row = document.createElement("div");
    row.className = `result-indicator indicator-${code.toLowerCase()}`;
    if (limitReached) row.classList.add("limit-reached");
    row.style.setProperty("--indicator-delay", `${index * 100}ms`);

    const heading = document.createElement("div");
    heading.className = "indicator-heading";
    const label = document.createElement("div");
    label.className = "indicator-label";
    const name = document.createElement("span");
    name.textContent = indicatorNames[code];
    label.append(createIcon(code), name);
    const number = document.createElement("strong");
    number.className = "indicator-value";
    number.textContent = String(value);
    const maximum = document.createElement("span");
    maximum.textContent = " / 100";
    number.appendChild(maximum);
    heading.append(label, number);

    const track = document.createElement("div");
    track.className = "result-track";
    // The adjacent text contains the exact value, so the visual bar is decorative.
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "result-fill";
    fill.style.setProperty("--final-width", `${Math.max(0, Math.min(100, value))}%`);
    track.appendChild(fill);

    const details = document.createElement("div");
    details.className = "indicator-details";
    const target = document.createElement("span");
    target.textContent = isSecurity
        ? `Minimum: > ${survivalLimit}`
        : `Victory target: ≥ ${goals[code]}`;
    const status = document.createElement("strong");
    status.className = `goal-status ${met && !limitReached ? "goal-met" : "goal-missed"}`;
    status.textContent = limitReached ? "LIMIT REACHED" : isSecurity ? "SAFE" : met ? "MET" : "MISSED";
    details.append(target, status);
    row.append(heading, track, details);
    container.appendChild(row);
}

function animateScore(score) {
    const panel = document.getElementById("score-panel");
    const display = document.getElementById("final-score");
    panel.hidden = false;
    // Announce the final value rather than intermediate animation frames.
    const accessibleValue = document.createElement("span");
    accessibleValue.className = "results-visually-hidden";
    accessibleValue.textContent = String(score);
    const count = document.createElement("span");
    count.setAttribute("aria-hidden", "true");
    display.replaceChildren(accessibleValue, count);
    if (reducedMotion.matches || score === 0) {
        count.textContent = String(score);
        return;
    }
    count.textContent = "0";
    const start = performance.now();
    function frame(now) {
        const progress = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 1200);
        const eased = 1 - Math.pow(1 - progress, 3);
        count.textContent = String(Math.round(score * eased));
        if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

async function loadResults() {
    if (!gameId) {
        window.location.replace("/setup");
        return;
    }
    try {
        const response = await fetch(`/api/game/${encodeURIComponent(gameId)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Cannot load results");

        const game = data.game;
        if (game.status === "playing") {
            window.location.replace("/dashboard");
            return;
        }
        const stats = game.indicators;
        const country = game.country || "finland";
        const goals = goalsByCountry[country];
        const rule = limits[game.difficulty];
        if (!Object.hasOwn(countries, country)) throw new Error(`Unknown country: ${country}`);
        if (!Object.hasOwn(limits, game.difficulty)) throw new Error("Unknown difficulty");
        if (!["victory", "defeat", "game_over"].includes(game.status)) throw new Error("Unknown game status");
        if (!stats || !Object.keys(indicatorNames).every(code => Number.isFinite(stats[code]))) {
            throw new Error("Invalid national indicators");
        }

        renderCountry(country, game.difficulty);
        const title = document.getElementById("result-title");
        const description = document.getElementById("result-description");
        const reason = document.getElementById("result-reason");
        title.classList.add(`result-${game.status.replaceAll("_", "-")}`, "result-reveal");
        if (game.status === "victory") {
            title.textContent = "VICTORY!";
            // Preserve the original victory-only score and calculation.
            const score = Object.values(stats).reduce((total, value) => total + value, 0);
            animateScore(score);
        } else if (game.status === "game_over") {
            title.textContent = "GAME OVER";
            description.textContent = `Your government fell in Round ${game.round}.`;
            const failed = Object.entries(stats)
                .filter(([code, value]) => value <= (code === "SEC" ? rule.security : rule.normal))
                .map(([code, value]) => `${indicatorNames[code]}: ${value}`);
            reason.textContent = failed.length
                ? `Game Over limit reached: ${failed.join(", ")}.`
                : "A national survival requirement was not met.";
        } else {
            title.textContent = "DEFEAT";
            description.textContent = "You survived all 10 rounds, but did not meet all victory goals.";
            const missed = Object.entries(goals)
                .filter(([code, target]) => stats[code] < target)
                .map(([code, target]) => `${indicatorNames[code]}: ${target - stats[code]} points short`);
            reason.textContent = missed.length ? `${missed.join(" · ")}.` : "";
        }

        const container = document.getElementById("final-indicators");
        container.replaceChildren();
        Object.keys(indicatorNames).forEach((code, index) => {
            renderIndicator(container, code, stats[code], goals, rule, index);
        });
        document.getElementById("indicators-panel").hidden = false;
    } catch (error) {
        document.getElementById("result-title").textContent = "Results unavailable";
        document.getElementById("result-error").textContent = error.message;
    }
}

function leaveResults(url) {
    sessionStorage.removeItem("game_id");
    sessionStorage.removeItem("last_decision");
    window.navigateTo(url);
}

document.getElementById("retry-button").addEventListener("click", () => leaveResults("/setup"));
document.getElementById("menu-button").addEventListener("click", () => leaveResults("/"));

loadResults();
