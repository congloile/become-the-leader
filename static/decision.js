const gameId = sessionStorage.getItem("game_id");

const message = document.getElementById("decision-message");
const choicesContainer = document.getElementById("choices-container");
const confirmButton = document.getElementById("confirm-button");

const difficultyRules = {
    easy: { limit: 10, secLimit: 20 },
    medium: { limit: 20, secLimit: 40 },
    hard: { limit: 30, secLimit: 50 }
};

// Display-only victory requirements; keep these in sync with COUNTRY_CONFIGS
// in game_engine.py when changing a country's winning conditions.
const countryVictoryGoals = {
    finland:    { ECO: 70, HAP: 80, ENV: 75 },
    newzealand: { ECO: 68, HAP: 75, ENV: 72 },
    singapore:  { ECO: 85, HAP: 70, ENV: 65 }
};

function renderVictoryGoals(game) {
    // Older saved games may not contain a country field.
    const country = game.country || "finland";
    const goals = countryVictoryGoals[country];

    if (!goals) {
        throw new Error(`Victory goals not configured for ${country}`);
    }

    for (const code of ["ECO", "HAP", "ENV"]) {
        document.getElementById(`goal-${code.toLowerCase()}`).textContent =
            `≥ ${goals[code]}`;
    }
}


// Victory goals remain available in every round, without taking up space.
const victoryPanel = document.getElementById("victory-goals");
const victoryToggle = document.getElementById("victory-toggle");
const victoryDetails = document.getElementById("victory-details");
const victoryHint = victoryToggle.querySelector(".victory-toggle-hint");

function setVictoryExpanded(expanded) {
    victoryPanel.classList.toggle("is-expanded", expanded);
    victoryToggle.setAttribute("aria-expanded", String(expanded));
    victoryDetails.setAttribute("aria-hidden", String(!expanded));
    victoryDetails.inert = !expanded;
    victoryHint.textContent = expanded ? "Hide details" : "View details";
}

function initializeVictoryPanel(round) {
    victoryPanel.classList.add("is-initializing");
    setVictoryExpanded(Number(round) === 1);
    // Apply the initial layout before enabling transitions.
    void victoryDetails.offsetHeight;
    victoryPanel.classList.remove("is-initializing");
    victoryToggle.disabled = false;
}

victoryToggle.addEventListener("click", () => {
    setVictoryExpanded(victoryToggle.getAttribute("aria-expanded") !== "true");
});


let currentRound = null;
let decisionSubmitted = false;
let selectedChoiceId = null;
let selectedButton = null;

function getPhase(round) {
    if (round <= 3) {
        return "Phase 1: Establish Your Government";
    }

    if (round <= 7) {
        return "Phase 2: Manage National Challenges";
    }

    return "Phase 3: Secure Your Legacy";
}

function renderIndicators(game) {
    const container = document.getElementById(
        "mini-indicators"
    );

    container.replaceChildren();

    const rules = difficultyRules[game.difficulty];
    const warningMargin = 10; // Display-only warning, in indicator points.

    // Keep the display order consistent with the Consequence screen.
    for (const code of ["ECO", "HAP", "ENV", "SEC"]) {
        const value = game.indicators[code];

        const item = document.createElement("div");
        item.className = "mini-indicator";
        item.dataset.indicator = code;

        // Use the same limits as the Victory Conditions panel.
        const limit = rules ? (code === "SEC" ? rules.secLimit : rules.limit) : null;
        const nearLimit = limit !== null && value <= limit + warningMargin;
        item.classList.toggle("is-at-risk", nearLimit);

        const header = document.createElement("div");
        header.className = "mini-indicator-header";

        const icon = document.createElement("img");
        icon.src = `/static/images/icons/ico_${code.toLowerCase()}.png`;
        icon.alt = "";
        icon.className = "indicator-icon";

        const label = document.createElement("span");
        label.className = "mini-indicator-label";

        const name = document.createElement("span");
        name.className = "mini-indicator-name";
        name.textContent = `${code}:`;

        const score = document.createElement("span");
        score.className = "mini-indicator-value";
        score.textContent = String(value);

        label.append(name, document.createTextNode(" "), score);

        header.append(icon, label);

        if (nearLimit) {
            const warning = document.createElement("span");
            warning.className = "indicator-risk-warning";
            warning.textContent = "⚠";
            warning.setAttribute("role", "img");
            const warningText = `Warning: ${code} is near or below the Game Over limit (${limit}).`;
            warning.setAttribute("aria-label", warningText);
            warning.title = warningText;
            header.appendChild(warning);
        }

        const track = document.createElement("div");
        track.className = "mini-track";
        track.setAttribute("aria-hidden", "true");

        const fill = document.createElement("div");
        fill.className = "mini-fill";
        fill.style.width = `${value}%`;

        track.appendChild(fill);
        item.append(header, track);
        container.appendChild(item);
    }
}

function disableChoices() {
    document.querySelectorAll(".policy-button")
        .forEach((button) => {
            button.disabled = true;
        });
}

async function submitChoice(choiceId, button) {
    if (decisionSubmitted || currentRound === null) {
        return;
    }

    decisionSubmitted = true;
    disableChoices();

    button.classList.add("selected");
    message.textContent = "Processing your decision...";

    try {
        const response = await fetch("/api/choice", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                game_id: gameId,
                round: currentRound,
                choice_id: choiceId
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Could not process decision"
            );
        }

        // Keep the result for the Consequence Screen
        sessionStorage.setItem(
            "last_decision",
            JSON.stringify(result)
        );

        console.log("Decision result:", result);

        // Navigate to Consequence Screen
        window.navigateTo("/consequence");

    } catch (error) {
        message.textContent = error.message;

        // Allow another attempt if the request failed.
        // Refresh state first if the round has changed.
        decisionSubmitted = false;

        if (
            error.message.includes("Wrong round") ||
            error.message.includes("changed") ||
            error.message.includes("ended")
        ) {
            message.textContent +=
                " Return to Dashboard to refresh.";
        } else {
            // Reload to avoid submitting twice if a response
            // was lost after the server processed the choice.
            message.textContent +=
                " Refresh the page to check the game state.";
        }
    }
}


function renderChoices(choices) {
    choicesContainer.replaceChildren();

    selectedChoiceId = null;
    selectedButton = null;

    confirmButton.disabled = true;
    confirmButton.textContent = "Confirm Decision";
    document.getElementById("policy-preview").hidden = true;
    message.textContent = "";

    for (const choice of choices) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "policy-button";
        button.setAttribute("aria-pressed", "false");

        // Separate the option badge, policy title and selection indicator.
        const badge = document.createElement("span");
        badge.className = "policy-letter";
        badge.textContent = choice.id;

        const content = document.createElement("span");
        content.className = "policy-card-content";

        const title = document.createElement("span");
        title.className = "policy-card-title";
        title.textContent = choice.text;

        const status = document.createElement("span");
        status.className = "policy-card-status";
        status.textContent = "Selected policy";
        status.setAttribute("aria-hidden", "true");

        const check = document.createElement("span");
        check.className = "policy-card-check";
        check.setAttribute("aria-hidden", "true");

        content.append(title, status);
        button.append(badge, content, check);

        button.addEventListener("click", () => {
            if (decisionSubmitted || selectedButton === button) {
                return;
            }

            // Remove highlight from previous selection
            document.querySelectorAll(".policy-button")
                .forEach((item) => {
                    item.classList.remove("selected");
                    item.setAttribute("aria-pressed", "false");
                });

            // Highlight the selected policy
            button.classList.add("selected");
            button.setAttribute("aria-pressed", "true");

            // Remember the selection
            selectedChoiceId = choice.id;
            selectedButton = button;

            // Enable the confirmation button
            confirmButton.disabled = false;
            confirmButton.textContent =
                `Confirm Decision — Option ${choice.id}`;

            // The card and confirmation button already show the selection.
            // Keep the status message for processing and errors only.
            message.textContent = "";

            // Show qualitative analysis without revealing effects.
            renderPolicyAnalysis(choice);
        });

        choicesContainer.appendChild(button);
    }
}


// Shared by all rounds and countries: read analysis from each choice.
function renderPolicyAnalysis(choice) {
    const panel = document.getElementById("policy-preview");
    if (!panel) {
        console.warn("Missing #policy-preview in decision.html");
        return;
    }

    const analysis = choice.analysis || {};

    document.getElementById("preview-title").textContent =
        `Policy Analysis — Option ${choice.id}`;

    document.getElementById("preview-summary").textContent =
        analysis.summary || "Analysis is being prepared for this policy.";

    for (const [id, items] of [
        ["preview-pros", analysis.benefits],
        ["preview-cons", analysis.risks]
    ]) {
        const list = document.getElementById(id);
        list.replaceChildren();

        if (!Array.isArray(items) || items.length === 0) {
            const item = document.createElement("li");
            item.textContent = "Details will be added soon.";
            list.appendChild(item);
            continue;
        }

        for (const text of items) {
            const item = document.createElement("li");
            item.textContent = text;
            list.appendChild(item);
        }
    }

    panel.hidden = false;

    // Replay the short reveal when switching between policies.
    panel.classList.remove("is-revealing");
    void panel.offsetWidth;
    panel.classList.add("is-revealing");
}

function setCountryBackground(country) {
    const backgrounds = {
        finland: "/static/images/finland-bg.jpg",
        newzealand: "/static/images/newzealand-bg.jpg",
        singapore: "/static/images/singapore-bg.jpg"
    };

    const image = backgrounds[country];

    if (image) {
        document.body.style.setProperty(
            "--country-background",
            `url("${image}")`
        );
    }
}

async function loadDecision() {
    if (!gameId) {
        window.location.replace("/setup");
        return;
    }

    try {
        const response = await fetch(
            `/api/game/${encodeURIComponent(gameId)}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Cannot load game");
        }

        const game = result.game;

        // Set background according to the selected country
        setCountryBackground(game.country);

        const countryInfo = {
            finland: {
                name: "Finland",
                flag: "🇫🇮"
            },
            newzealand: {
                name: "New Zealand",
                flag: "🇳🇿"
            },
            singapore: {
                name: "Singapore",
                flag: "🇸🇬"
            }
        };

        const selectedCountry = countryInfo[game.country];

if (selectedCountry) {
    document.getElementById("country-name").textContent =
        selectedCountry.name;

    document.getElementById("country-flag").textContent =
        selectedCountry.flag;
}


        if (game.status !== "playing") {
            window.location.replace("/results");
            return;
        }

        const scenario = result.scenario;

        if (!scenario) {
            throw new Error("Scenario not available");
        }

        currentRound = game.round;

        document.getElementById("round-display").innerHTML =
            `Round <span class="current-round">${game.round}</span> / 10`;

        const difficultyDisplay = document.getElementById("difficulty-display");
        difficultyDisplay.textContent = game.difficulty.toUpperCase();
        difficultyDisplay.dataset.difficulty = game.difficulty;

        document.getElementById("phase-display")
            .textContent = getPhase(game.round);

        document.getElementById("scenario-title")
            .textContent = scenario.title;

        document.getElementById("scenario-description")
            .textContent = scenario.description ||
            "Choose the policy you believe is best for your country.";

        renderIndicators(game);

        // Display the selected country's victory targets only.
        renderVictoryGoals(game);

        // Display Game Over conditions
        const rules = difficultyRules[game.difficulty];

        document.getElementById("goal-limits").innerHTML =
            `<strong>Game Over:</strong> ECO/HAP/ENV ` +
            `<strong>≤ ${rules.limit}</strong> · SEC ` +
            `<strong>≤ ${rules.secLimit}</strong>`;

        initializeVictoryPanel(game.round);
        renderChoices(scenario.choices);

        console.log("Scenario loaded:", scenario);

    } catch (error) {
        message.textContent = error.message;
    }
}

document.getElementById("menu-button")
    .addEventListener("click", () => {
        if (window.confirm("Return to Main Menu?")) {
            sessionStorage.removeItem("game_id");
            sessionStorage.removeItem("last_decision");
            window.navigateTo("/");
        }
    });


// Confirm the selected policy
confirmButton.addEventListener("click", () => {
    if (
        decisionSubmitted ||
        selectedChoiceId === null ||
        selectedButton === null ||
        currentRound === null
    ) {
        return;
    }

    // Prevent repeated confirmation clicks
    confirmButton.disabled = true;

    // Submit only after confirmation
    submitChoice(selectedChoiceId, selectedButton);
});


loadDecision();
