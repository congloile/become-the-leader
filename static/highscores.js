/* BECOME THE LEADER — LEADERBOARD */
const filters = document.querySelectorAll('.highscores-filters input[type="radio"]');
const scoresBody = document.getElementById("scores-body");
const scoresMessage = document.getElementById("scores-message");
const scoresTable = scoresBody.closest("table");
const rankingCountry = document.getElementById("ranking-country");
const rankingDifficulty = document.getElementById("ranking-difficulty");
const menuButton = document.getElementById("menu-button");
const countryNames = { finland: "Finland", newzealand: "New Zealand", singapore: "Singapore" };
const difficultyNames = { easy: "Easy", medium: "Medium", hard: "Hard" };
let latestRequest = 0;
let activeController;

// Preserve API-provided rank, name and score; never inject player-provided HTML.
function addScoreRow(player) {
    const row = document.createElement("tr");
    const rank = Number(player.rank);
    if ([1, 2, 3].includes(rank)) row.classList.add(`rank-${rank}`);
    const rankCell = document.createElement("td");
    const rankNumber = document.createElement("span");
    rankNumber.className = "rank-number";
    rankNumber.textContent = player.rank;
    rankCell.append(rankNumber);
    const nameCell = document.createElement("td");
    nameCell.className = "player-name";
    nameCell.textContent = player.player_name;
    const scoreCell = document.createElement("td");
    scoreCell.className = "player-score";
    scoreCell.textContent = player.score;
    row.append(rankCell, nameCell, scoreCell);
    scoresBody.append(row);
}

async function loadHighScores() {
    const country = document.querySelector('input[name="country"]:checked').value;
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    const requestId = ++latestRequest;
    if (activeController) activeController.abort();
    activeController = new AbortController();
    rankingCountry.textContent = countryNames[country];
    rankingDifficulty.textContent = difficultyNames[difficulty];
    rankingDifficulty.className = `difficulty-${difficulty}`;
    scoresBody.replaceChildren();
    scoresTable.setAttribute("aria-busy", "true");
    scoresMessage.classList.remove("is-error");
    scoresMessage.textContent = "Loading leaderboard…";
    try {
        const params = new URLSearchParams({ country, difficulty });
        const response = await fetch(`/api/highscores?${params.toString()}`, { signal: activeController.signal });
        if (!response.ok) throw new Error("Failed to load high scores. Please try again.");
        const data = await response.json();
        if (requestId !== latestRequest) return;
        if (!Array.isArray(data.scores)) throw new Error("Invalid high scores data.");
        for (const player of data.scores) addScoreRow(player);
        scoresMessage.textContent = data.scores.length ? "" : "No victories recorded for this nation and difficulty yet.";
    } catch (error) {
        // Ignore cancelled or stale responses, including rapid A → B → A changes.
        if (requestId !== latestRequest || error.name === "AbortError") return;
        scoresMessage.classList.add("is-error");
        scoresMessage.textContent = error.message || "Failed to load high scores.";
    } finally {
        if (requestId === latestRequest) scoresTable.setAttribute("aria-busy", "false");
    }
}

filters.forEach(input => input.addEventListener("change", loadHighScores));
menuButton.addEventListener("click", () => window.navigateTo("/"));
loadHighScores();
