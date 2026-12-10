# Become the Leader

**Three nations. Ten rounds. One leadership journey.**

Become the Leader is a browser-based political strategy and decision-making simulation developed as a Software 2 team project at Metropolia University of Applied Sciences. Players take on the role of a national leader and respond to economic, social, environmental and security challenges through a series of policy decisions.

The game is designed for players aged 12 and above who are interested in politics, international affairs and strategic decision-making. Its purpose is to make the trade-offs involved in public policy more accessible through an interactive experience.

## Live Demo

**Play online:** [Become the Leader](https://become-the-leader.onrender.com)

The game is accessible directly through a web browser without
requiring any local installation.

> Note: The application is hosted on Render's free tier.
> The first request after a period of inactivity may take
> approximately one minute.

## Table of contents

- [Game overview](#game-overview)
- [How to play](#how-to-play)
- [Game mechanics](#game-mechanics)
- [Simulation-based game balancing](#simulation-based-game-balancing)
- [Technical architecture](#technical-architecture)
- [Project structure](#project-structure)
- [Installation and local development](#installation-and-local-development)
- [API reference](#api-reference)
- [Testing and quality assurance](#testing-and-quality-assurance)
- [Sustainable Development Goals](#sustainable-development-goals)
- [Limitations and future development](#limitations-and-future-development)
- [Project team and acknowledgements](#project-team-and-acknowledgements)

## Game overview

The player leads one of three countries: **Finland, New Zealand or Singapore**. Each country has its own starting conditions, victory targets and ten policy scenarios. The scenarios explore challenges such as energy policy, housing, employment, economic development, environmental sustainability and national security.

Rather than presenting policies as universally right or wrong, the game encourages players to consider potential benefits, costs and competing national priorities. A decision that improves one indicator may negatively affect another.

### Main features

- Three playable countries with distinct policy scenarios and national objectives.
- Thirty scenarios in total, with ten rounds per country.
- Three difficulty levels: Easy, Medium and Hard.
- Four national indicators that change in response to policy decisions.
- Qualitative policy analysis before confirming a decision.
- Detailed consequences showing the numerical and qualitative impact of each policy.
- Country-specific victory conditions and early failure conditions.
- Separate Top 10 leaderboards for each country and difficulty level.
- Responsive browser interface with consistent indicator colours, country backgrounds, page transitions and feedback animations.
- Server-side game logic and persistent game data using SQLite.

## How to play

1. Select **New Game** from the main menu.
2. Enter a player name, choose a country and select a difficulty level.
3. Review the country's victory targets and Game Over limits.
4. Read the current national challenge and compare the available policy options.
5. Select a policy to view its potential benefits and trade-offs. Confirm the decision to apply it.
6. Review the policy consequences, including indicator changes and the explanation of the outcome.
7. Continue to the next round until the game ends.
8. Review the final results. A victorious game is eligible for the leaderboard associated with the selected country and difficulty.

The exact numerical effects are revealed after confirmation rather than before the decision. Players must therefore use the qualitative policy information, current national conditions and long-term objectives to choose their strategy.

## Game mechanics

### National indicators

All four indicators use a scale from 0 to 100.

| Indicator   | Code | Description                                                           |
| ----------- | ---- | --------------------------------------------------------------------- |
| Economy     | ECO  | Economic performance, investment, employment and financial stability. |
| Happiness   | HAP  | Public wellbeing, living conditions and social satisfaction.          |
| Environment | ENV  | Environmental sustainability and the impact of national development.  |
| Security    | SEC  | National resilience, stability and security.                          |

### Starting conditions and victory targets

The countries have different starting conditions and objectives, so a strategy that works for one country may not work for another.

| Country     | Starting ECO | Starting HAP | Starting ENV | Starting SEC | ECO target | HAP target | ENV target |
| ----------- | -----------: | -----------: | -----------: | -----------: | ---------: | ---------: | ---------: |
| Finland     |           65 |           70 |           70 |           60 |         70 |         80 |         75 |
| New Zealand |           62 |           65 |           60 |           75 |         68 |         75 |         72 |
| Singapore   |           82 |           60 |           54 |           70 |         85 |         70 |         65 |

Economy, Happiness and Environment have country-specific victory targets. Security is a survival requirement rather than a fourth victory target. All four indicators must remain above their applicable Game Over limits throughout the game.

### Difficulty levels

Difficulty changes both the severity of negative policy effects and the minimum indicator values required to remain in the game. Positive policy effects remain unchanged.

| Difficulty | Negative effect multiplier | Game Over: ECO / HAP / ENV | Game Over: SEC |
| ---------- | -------------------------: | -------------------------: | -------------: |
| Easy       |                       0.60 |                10 or below |    20 or below |
| Medium     |                       0.80 |                20 or below |    40 or below |
| Hard       |                       1.10 |                30 or below |    50 or below |

### Policy effects and rounding

Each policy defines base effects on the national indicators. The game engine adjusts negative effects according to the selected difficulty, rounds them to the nearest integer (half values away from zero), and applies the resulting changes. Indicator values are clamped to the range 0–100.

For example, consider a policy with an Economy effect of −4 and a Happiness effect of +6 in Easy mode:

| Indicator | Before | Base effect | Actual change | After |
| --------- | -----: | ----------: | ------------: | ----: |
| Economy   |     82 |          −4 |            −2 |    80 |
| Happiness |     60 |          +6 |            +6 |    66 |

The negative Economy effect is multiplied by 0.60 and rounded, while the positive Happiness effect remains unchanged. If an indicator reaches the upper or lower boundary, its actual change can differ from the adjusted effect because of clamping.

### Game outcomes

- **Victory:** The player completes all ten rounds, meets all three country-specific victory targets, and has not reached a Game Over limit.
- **Defeat:** The player completes all ten rounds without reaching a Game Over limit but fails to meet at least one victory target.
- **Game Over:** At least one indicator reaches or falls below its applicable minimum threshold. This check takes priority over victory.

### Final score and leaderboard

The final score for a victorious game is the sum of its four final indicator values:

```text
Final Score = ECO + HAP + ENV + SEC
```

For example, a victorious game with ECO = 91, HAP = 81, ENV = 65 and SEC = 76 receives a score of **313**. The theoretical maximum is 400.

Only victories qualify for the leaderboard. Scores are grouped by country and difficulty so that players can compare results under the same game conditions.

## Simulation-based game balancing

Balancing was a central technical challenge of the project. The difficulty of a ten-round campaign cannot be evaluated reliably from individual policy effects alone: decisions accumulate, indicators interact through victory conditions, and early Game Over thresholds can eliminate otherwise promising strategies.

We used simulations to evaluate gameplay across different countries and difficulty levels. The balancing process consisted of:

1. Defining starting values, victory targets, policy effects and difficulty rules.
2. Simulating alternative sequences of policy choices.
3. Analysing the resulting outcomes and estimated victory rates.
4. Adjusting selected parameters and policy effects where necessary.
5. Repeating the simulations and validating the changes through manual gameplay.

This iterative approach helped identify overly restrictive goals, difficulty inconsistencies and policies that could make a campaign disproportionately easy or difficult. Country-specific parameters were considered alongside the shared difficulty rules.

The design objective is for Easy to provide an accessible introduction, Medium to require more deliberate planning, and Hard to offer a substantially more demanding strategic challenge. Simulation results depend on the choice-selection method and game configuration; they are not predictions of actual human-player success rates.

### Final Balancing Results

The final game configuration was evaluated through exhaustive
enumeration of all valid policy-choice sequences across all
three countries and difficulty levels.

| Country     |   Easy | Medium |  Hard |
| ----------- | -----: | -----: | ----: |
| Finland     | 32.55% | 17.32% | 1.17% |
| New Zealand | 34.28% | 18.95% | 5.18% |
| Singapore   | 31.64% | 17.87% | 4.39% |

A total of 13,056 decision paths were evaluated.

These results represent the proportion of winning decision
sequences under uniformly weighted policy choices, rather
than observed human-player success rates.

The simulation can be reproduced by running:

    python simulate_balance.py

### Final Test Results

All final validation tests passed successfully:

- Scenario validation: 30 scenarios and 62 policy options.
- SQLite storage and persistence tests.
- Concurrent game-state update protection.
- API request validation and error handling.
- Duplicate decision and round replay prevention.
- Independent player sessions.
- Complete 10-round gameplay.
- Victory-only leaderboard and score validation.
- Exhaustive balancing evaluation of 13,056 decision paths.

All tests were successfully executed on 10 December 2026.

## Technical architecture

The application uses a client–server architecture. The frontend is responsible for interaction and presentation, while the backend processes policy decisions and maintains the authoritative game state.

```mermaid
flowchart LR
    A[Browser: HTML, CSS, JavaScript] <-->|HTTP / JSON| B[Python Flask API]
    B --> C[Game engine]
    C --> D[Country scenario JSON files]
    B <-->|Read / write game state| E[(SQLite database)]
```

### Technology stack

| Layer            | Technology                    | Responsibility                                                                     |
| ---------------- | ----------------------------- | ---------------------------------------------------------------------------------- |
| Frontend         | HTML, CSS, vanilla JavaScript | Page structure, styling, user interaction and rendering.                           |
| Templates        | Jinja / Flask templates       | Serving HTML pages and resolving static assets.                                    |
| Backend          | Python and Flask              | HTTP routes, API validation and coordination of game operations.                   |
| Game logic       | Python                        | Policy effects, difficulty rules, score calculation inputs and outcome evaluation. |
| Data storage     | SQLite                        | Persistent game records and leaderboard data.                                      |
| Scenario content | JSON                          | Country-specific challenges, choices, effects and outcome descriptions.            |
| Communication    | HTTP / JSON, Fetch API        | Requests and responses between the browser and server.                             |
| Version control  | Git and GitHub                | Collaborative development and change tracking.                                     |

### Decision processing

When a player confirms a policy:

1. The frontend sends the game ID, current round and selected choice ID to the backend.
2. The backend validates the request and loads the stored game state.
3. The game engine identifies the applicable scenario and policy, applies difficulty-adjusted effects, and evaluates the resulting game status.
4. The backend updates the stored game state and returns the decision, previous and updated indicators, actual changes and outcome information as JSON.
5. The frontend displays the policy consequences and allows the player to proceed to the next round or final results.

Game state is maintained on the server. Browser session storage retains the current game ID and the most recent decision response for navigation between screens. The client does not decide whether a policy is valid or determine the authoritative game outcome.

## Project structure

The principal application files and directories are organised as follows (supporting files may also be present):

```text
.
├── app.py                 # Flask routes and API endpoints
├── game_engine.py         # Game rules and policy processing
├── game_storage.py        # SQLite storage operations
├── data/
│   ├── finland.json
│   ├── new_zealand.json
│   └── singapore.json
├── templates/            # HTML page templates
│   ├── index.html
│   ├── setup.html
│   ├── decision.html
│   ├── consequence.html
│   ├── results.html
│   └── highscores.html
├── static/               # CSS, JavaScript and images
│   ├── style.css
│   ├── transition.js
│   └── images/
├── requirements.txt      # Python dependencies
└── README.md
```

## Installation and local development

### Prerequisites

- Python 3 and pip
- Git
- A modern web browser with JavaScript enabled

### Setup

Clone this repository using the URL provided by GitHub's **Code** button, then open the cloned project directory in a terminal.

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows (PowerShell):

```powershell
.\.venv\Scripts\Activate.ps1
```

Or on macOS/Linux:

```bash
source .venv/bin/activate
```

Install the project dependencies:

```bash
python -m pip install -r requirements.txt
```

Start the Flask application from the project root:

```bash
python -m flask --app app run
```

Open <http://127.0.0.1:5000> in your browser. The Flask development server is intended for local development and testing only.

If the `python` command is unavailable on your system, use `python3` or the Windows `py` launcher as appropriate. The application must have write access to its SQLite database location. Use a persistent writable database location for deployment if leaderboard data is expected to survive restarts.

## API reference

The following endpoints implement the core communication between the frontend and backend.

| Method | Endpoint                                          | Purpose                                                                |
| ------ | ------------------------------------------------- | ---------------------------------------------------------------------- |
| POST   | `/api/start`                                      | Create a game using the selected name, country and difficulty.         |
| GET    | `/api/game/<game_id>`                             | Retrieve the stored game state and current scenario, where applicable. |
| POST   | `/api/choice`                                     | Process a selected policy for a specified round.                       |
| GET    | `/api/highscores?country=finland&difficulty=easy` | Retrieve the leaderboard for a country and difficulty.                 |

### Create a game

`POST /api/start`

```json
{
  "name": "Player",
  "country": "finland",
  "difficulty": "easy"
}
```

Supported country identifiers are `finland`, `newzealand` and `singapore`. Supported difficulty identifiers are `easy`, `medium` and `hard`.

### Submit a policy decision

`POST /api/choice`

```json
{
  "game_id": "<game_id returned by /api/start>",
  "round": 1,
  "choice_id": "A"
}
```

The selected choice must belong to the current scenario. The response includes the updated game state, decision information, base effects, indicator values before and after the decision, and the actual changes.

The API uses HTTP status codes to distinguish successful operations from invalid requests, missing games and state conflicts (such as submitting a decision for an earlier round). The frontend handles API responses and displays feedback to the player.

## Testing and quality assurance

Development included simulation-based balancing, backend/API testing and manual gameplay testing. Frontend components were refined iteratively to improve usability, visual consistency and responsive layouts.

The following areas form the release verification checklist. They should be checked against the exact repository revision intended for submission:

| Test area               | Expected behaviour                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| Game creation           | Valid selections create an independent game with the correct country and difficulty.                    |
| Policy processing       | Valid choices update the correct indicators and advance the game only once.                             |
| Difficulty and rounding | Negative effects are scaled and rounded correctly; positive effects remain unchanged.                   |
| Indicator boundaries    | Values remain between 0 and 100; actual changes equal the difference between final and previous values. |
| End conditions          | Victory, Defeat and Game Over are evaluated according to the configured rules.                          |
| Request validation      | Invalid JSON, invalid policies, unknown game IDs and stale rounds are rejected appropriately.           |
| Persistence             | Stored game state can be retrieved; victorious scores appear in the correct leaderboard.                |
| Navigation              | Normal navigation, reloads and repeated clicks do not apply a policy twice.                             |
| Frontend                | Layouts and controls remain usable on desktop and mobile, including reduced-motion preferences.         |
| Deployment              | A clean installation and the deployed version can complete the main gameplay flow.                      |

## Sustainable Development Goals

The project connects strategic decision-making with themes from the United Nations Sustainable Development Goals (SDGs). Policy scenarios encourage players to consider economic progress alongside social wellbeing, environmental protection and security.

Examples of relevant SDG themes include:

| SDG                                             | Connection to the game                                          |
| ----------------------------------------------- | --------------------------------------------------------------- |
| SDG 7 – Affordable and Clean Energy             | Energy supply, energy investment and sustainability trade-offs. |
| SDG 8 – Decent Work and Economic Growth         | Employment, investment and economic development.                |
| SDG 11 – Sustainable Cities and Communities     | Housing, infrastructure and urban development.                  |
| SDG 12 – Responsible Consumption and Production | Resource use and responsible economic policies.                 |
| SDG 13 – Climate Action                         | Environmental effects and climate-related policy choices.       |
| SDG 15 – Life on Land                           | Forest management and conservation.                             |
| SDG 16 – Peace, Justice and Strong Institutions | National resilience, security and responsible governance.       |

Further information: [United Nations Sustainable Development Goals](https://sdgs.un.org/goals).

The game is an independent educational project; it is not affiliated with or endorsed by the United Nations or any national government.

## Limitations and future development

The game is a simplified educational simulation, not a predictive economic model or policy recommendation system. Scenarios are inspired by real-world policy challenges, but their numerical effects, indicator values and difficulty settings are designed for gameplay. They do not represent measured causal estimates or official country statistics.

The current version uses a fixed ten-round campaign for each country and primarily immediate policy effects. Possible future improvements include:

- Conditional scenarios influenced by earlier policy choices.
- Delayed policy consequences that emerge in subsequent rounds.
- Additional countries and policy scenarios.
- More detailed post-game analysis of decisions and trade-offs.
- Further user testing and refinements to accessibility and game balancing.

These are potential extensions rather than features of the current release.

## Project Team and Acknowledgements

Developed as a three-person Software 2 group project in the
Information Technology degree programme at Metropolia University
of Applied Sciences, Autumn 2026.

### Team Members

- Cong Loi Le
- Muna Pandey
- Sanduni Hapuarachchige Dona

Individual contributions are documented in the Git commit history
and the Project Tracking Sheet.

### Credits

- [Flask](https://flask.palletsprojects.com/), [Python](https://www.python.org/) and [SQLite](https://www.sqlite.org/).
- [Google Fonts](https://fonts.google.com/) – Cinzel and Inter.
- [United Nations Sustainable Development Goals](https://sdgs.un.org/goals) – thematic reference.
