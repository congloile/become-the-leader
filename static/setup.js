const setupForm = document.getElementById("setup-form");
const playerName = document.getElementById("player-name");
const startButton = document.getElementById("start-button");
const backButton = document.getElementById("back-button");
const setupMessage = document.getElementById("setup-message");

const difficultyInputs = document.querySelectorAll(
    'input[name="difficulty"]'
);

// Country cards must have matching data-country values.
// All three countries are playable.
const countryCards = document.querySelectorAll(
    ".country-card[data-country]:not(.unavailable)"
);

const countryDetails = {
    finland: {
        label: "Finland",
        initial: { ECO: 65, HAP: 70, ENV: 70, SEC: 60 },
        goals: { ECO: 70, HAP: 80, ENV: 75 }
    },
    newzealand: {
        label: "New Zealand",
        initial: { ECO: 62, HAP: 65, ENV: 60, SEC: 75 },
        goals: { ECO: 68, HAP: 75, ENV: 72 }
    },
    singapore: {
        label: "Singapore",
        initial: { ECO: 82, HAP: 60, ENV: 54, SEC: 70 },
        goals: { ECO: 85, HAP: 70, ENV: 65 }
    }
};

let selectedCountry = "finland";
let isStarting = false;

function selectCountry(country) {
    const details = countryDetails[country];
    if (!details) return;

    selectedCountry = country;

    countryCards.forEach((card) => {
        const isSelected = card.dataset.country === country;
        card.classList.toggle("selected", isSelected);
        card.setAttribute("aria-pressed", String(isSelected));
    });

    const goalsBox = document.querySelector(".goals-box");
    if (goalsBox) {
        const title = goalsBox.querySelector("h3");
        const goals = goalsBox.querySelectorAll("[data-goal]");

        if (title) title.textContent = `${details.label} - Victory Goals`;
        goals.forEach((goal) => {
            goal.textContent = `≥ ${details.goals[goal.dataset.goal]}`;
        });
    }

    validateSetup();
}

countryCards.forEach((card) => {
    // The current HTML uses divs; make the available cards keyboard-accessible.
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    card.addEventListener("click", () => selectCountry(card.dataset.country));
    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            selectCountry(card.dataset.country);
        }
    });
});

// Enable Start Game only when setup is complete
function validateSetup() {
    const name = playerName.value.trim();

    const selectedDifficulty = document.querySelector(
        'input[name="difficulty"]:checked'
    );

    startButton.disabled = isStarting || !name || !selectedDifficulty || !selectedCountry;
}

playerName.addEventListener("input", validateSetup);

difficultyInputs.forEach((input) => {
    input.addEventListener("change", validateSetup);
});

// Back to Main Menu
backButton.addEventListener("click", () => {
    window.location.href = "/";
});

// Start a new game through Flask API
setupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    validateSetup();

    if (startButton.disabled) {
        return;
    }

    const name = playerName.value.trim();

    const difficulty = document.querySelector(
        'input[name="difficulty"]:checked'
    ).value;

    isStarting = true;
    startButton.disabled = true;
    startButton.textContent = "Starting...";
    startButton.setAttribute("aria-busy", "true");
    setupMessage.textContent = "";

    try {
        const response = await fetch("/api/start", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                country: selectedCountry,
                difficulty: difficulty
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Could not start game"
            );
        }

        // Clear the previous game's decision
        sessionStorage.removeItem("last_decision");

        // Remember the new Game ID
        sessionStorage.setItem("game_id", result.game_id);

        console.log("Game created:", result);

        // Go to Game Decision page
        window.location.href = "/decision";

    } catch (error) {
        isStarting = false;
        startButton.textContent = "Start Game";
        startButton.removeAttribute("aria-busy");
        setupMessage.textContent = error.message;
        validateSetup();
    }
});

selectCountry("finland");
