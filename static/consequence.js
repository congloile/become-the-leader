const gameId = sessionStorage.getItem("game_id");
const storedDecision = sessionStorage.getItem("last_decision");

const nextButton = document.getElementById("next-button");
const menuButton = document.getElementById("menu-button");

const indicatorNames = {
    ECO: "Economy",
    HAP: "Happiness",
    ENV: "Environment",
    SEC: "Security"
};

const countryNames = {
    finland: "Finland",
    newzealand: "New Zealand",
    singapore: "Singapore"
};

// The current icons are WebP; PNG is supported for older asset versions.
const iconDirectory = "/static/images/icons/";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const difficultyRules = {
    easy: { limit: 10, secLimit: 20, multiplier: 0.60 },
    medium: { limit: 20, secLimit: 40, multiplier: 0.80 },
    hard: { limit: 30, secLimit: 50, multiplier: 1.10 }
};

function formatChange(value) {
    return value > 0 ? `+${value}` : String(value);
}

function createDifficultyLabel(difficulty, suffix = "") {
    const label = document.createElement("span");
    label.className = `difficulty-label difficulty-${difficulty}`;
    label.textContent = difficulty.toUpperCase() + suffix;
    return label;
}

function renderRoundDisplay(game, round) {
    const display = document.getElementById("round-display");
    const progress = document.createElement("span");
    progress.className = "round-progress";

    const currentRound = document.createElement("strong");
    currentRound.className = "round-current";
    currentRound.textContent = round;
    progress.append("Round ", currentRound, " / 10");

    const countryKey = String(game.country || "")
        .toLowerCase().replace(/[\s_-]/g, "");
    const country = countryNames[countryKey] || game.country || "";

    display.replaceChildren(progress);

    function appendSeparator() {
        const separator = document.createElement("span");
        separator.className = "meta-separator";
        separator.textContent = "|";
        separator.setAttribute("aria-hidden", "true");
        display.appendChild(separator);
    }

    if (country) {
        appendSeparator();
        display.append(country);
    }

    appendSeparator();
    display.appendChild(createDifficultyLabel(game.difficulty));
}

function createIndicatorLabel(code) {
    const wrapper = document.createElement("span");
    wrapper.className = "impact-indicator";

    const icon = document.createElement("img");
    icon.className = "impact-indicator-icon";
    icon.alt = "";
    icon.width = 28;
    icon.height = 28;

    const basePath = `${iconDirectory}ico_${code.toLowerCase()}`;
    // If neither asset exists, keep the readable text label.
    icon.addEventListener("error", () => {
        if (icon.getAttribute("src") === `${basePath}.webp`) {
            icon.src = `${basePath}.png`;
        } else {
            icon.hidden = true;
        }
    });
    icon.src = `${basePath}.webp`;

    const label = document.createElement("span");
    label.textContent = indicatorNames[code];
    wrapper.append(icon, label);
    return wrapper;
}

// Animate only the displayed value. The backend remains the source of truth.
function animateAfterValue(cell, before, after, index) {
    cell.classList.add("after-value");
    cell.setAttribute("aria-label", String(after));

    if (before === after || reducedMotion.matches ||
        !Number.isFinite(before) || !Number.isFinite(after)) {
        cell.textContent = after;
        return;
    }

    cell.textContent = before;

    // Let the row reveal finish before the value starts moving.
    window.setTimeout(() => {
        if (reducedMotion.matches) {
            cell.textContent = after;
            return;
        }

        cell.classList.add(after > before ? "flash-positive" : "flash-negative");
        const duration = 550;
        let start = null;

        function update(timestamp) {
            if (start === null) start = timestamp;
            const progress = Math.min((timestamp - start) / duration, 1);
            cell.textContent = Math.round(before + (after - before) * progress);

            if (progress < 1 && !reducedMotion.matches) {
                window.requestAnimationFrame(update);
            } else {
                cell.textContent = after;
            }
        }

        window.requestAnimationFrame(update);
    }, 350 + index * 150);
}

function showPolicyOutcome(outcome) {
    const panel = document.getElementById("policy-outcome");

    if (!panel || !outcome || !outcome.summary) {
        return;
    }

    document.getElementById("outcome-summary").textContent =
        outcome.summary;

    const details = document.getElementById("outcome-details");
    details.replaceChildren();

    const list = document.createElement("ul");

    for (const [code, name] of Object.entries(indicatorNames)) {
        const explanation = outcome.impacts?.[code];

        if (!explanation) {
            continue;
        }

        const item = document.createElement("li");
        const label = document.createElement("strong");

        label.className = `indicator-${code.toLowerCase()}`;
        label.textContent = `${name}: `;
        item.appendChild(label);
        item.appendChild(document.createTextNode(explanation));

        list.appendChild(item);
    }

    details.appendChild(list);
    panel.hidden = false;
}

// Reuse the country artwork from the Decision screen.
function setCountryBackground(country) {
    const backgrounds = {
        finland: "/static/images/finland-bg.jpg",
        newzealand: "/static/images/newzealand-bg.jpg",
        singapore: "/static/images/singapore-bg.jpg"
    };
    const key = String(country || "").toLowerCase().replace(/[\s_-]/g, "");
    const image = Object.hasOwn(backgrounds, key) ? backgrounds[key] : null;

    if (!image) {
        // Keep the original navy background if the country is unavailable.
        document.body.classList.remove("consequence-country-background");
        document.body.style.removeProperty("--country-background");
        return;
    }

    document.body.style.setProperty("--country-background", `url("${image}")`);
    document.body.classList.add("consequence-country-background");
}

function showConsequence(result) {
    const game = result.game;
    setCountryBackground(game.country);
    const rules = difficultyRules[game.difficulty];

    const before = result.before;
    const after = result.after;
    const changes = result.changes;
    const baseEffects = result.base_effects || {};

    renderRoundDisplay(game, result.decision.round);

    document.getElementById("decision-title").textContent =
        `${result.decision.choice_id}. ${result.decision.text}`;

    const difficultyNote = document.getElementById("difficulty-note");
    difficultyNote.replaceChildren(
        createDifficultyLabel(game.difficulty, ":"),
        ` negative effects ×${rules.multiplier.toFixed(2)}, ` +
        "positive effects unchanged."
    );

    const tableBody = document.getElementById("impact-body");
    tableBody.replaceChildren();

    for (const [rowIndex, code] of ["ECO", "HAP", "ENV", "SEC"].entries()) {
        const row = document.createElement("tr");

        const values = [
            indicatorNames[code],
            before[code],
            baseEffects[code] === undefined
                ? "—"
                : formatChange(baseEffects[code]),
            formatChange(changes[code]),
            after[code]
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            if (index === 0) {
                cell.appendChild(createIndicatorLabel(code));
            } else if (index === 4) {
                animateAfterValue(cell, before[code], after[code], rowIndex);
            } else {
                cell.textContent = value;
            }

            if (index === 3) {
                if (changes[code] > 0) {
                    cell.className = "positive";
                } else if (changes[code] < 0) {
                    cell.className = "negative";
                }
            }

            row.appendChild(cell);
        });

        tableBody.appendChild(row);
    }

    showPolicyOutcome(result.decision.outcome);
    showWarnings(after, rules);

    const message = document.getElementById("game-message");

    if (game.status === "playing") {
        message.textContent = "";
        nextButton.textContent = `Continue to Round ${game.round}`;
        nextButton.disabled = false;

        nextButton.addEventListener("click", () => {
            sessionStorage.removeItem("last_decision");
            window.navigateTo("/decision");
        });
    } else {
        if (game.status === "victory") {
            message.textContent = "";
        } else {
            message.textContent =
                `GAME OVER — ${game.status === "defeat"
                    ? "Victory goals not met."
                    : "An indicator reached its limit."}`;
        }

        nextButton.textContent = "View Final Results";
        nextButton.disabled = false;

        // Open final Victory / Game Over screen
        nextButton.addEventListener("click", () => {
            window.navigateTo("/results");
        });
    }
}

function showWarnings(indicators, rules) {
    const warnings = [];

    for (const [code, value] of Object.entries(indicators)) {
        const limit = code === "SEC"
            ? rules.secLimit
            : rules.limit;

        if (value <= limit) {
            warnings.push(
                `${indicatorNames[code]} reached the Game Over limit: ` +
                `${value} (limit ${limit}).`
            );
        } else if (value <= limit + 10) {
            warnings.push(
                `${indicatorNames[code]} is close to its limit: ` +
                `${value} (limit ${limit}).`
            );
        }
    }

    const panel = document.getElementById("warning-panel");

    if (warnings.length > 0) {
        panel.hidden = false;

        document.getElementById("warning-message").textContent =
            warnings.join(" ");
    } else {
        panel.hidden = true;
    }
}

menuButton.addEventListener("click", () => {
    if (window.confirm("Return to Main Menu?")) {
        sessionStorage.removeItem("game_id");
        sessionStorage.removeItem("last_decision");

        window.navigateTo("/");
    }
});

if (!gameId) {
    window.location.replace("/setup");
} else {
    let result = null;

    try {
        result = JSON.parse(storedDecision);
    } catch (error) {
        console.error("Cannot read decision result:", error);
    }

    if (!result || result.game_id !== gameId) {
        window.location.replace("/dashboard");
    } else {
        showConsequence(result);
    }
}
