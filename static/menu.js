document.addEventListener("DOMContentLoaded", () => {
    const newGameButton = document.getElementById("new-game");

    console.log("Menu JavaScript loaded!");

    if (newGameButton) {
        newGameButton.addEventListener("click", () => {
            window.navigateTo("/setup");
        });
    } else {
        console.error("New Game button not found!");
    }

    // High Scores button
    const highScoresButton =
        document.getElementById("high-scores");

    if (highScoresButton) {
        highScoresButton.addEventListener("click", () => {
            window.navigateTo("/highscores");
        });
    } else {
        console.error("High Scores button not found!");
    }

    // About button
    const aboutButton = document.getElementById("about");

    if (aboutButton) {
        aboutButton.addEventListener("click", () => {
            window.navigateTo("/about");
        });
    } else {
        console.error("About button not found!");
    }

    // How to Play button
    const howToPlayButton = document.getElementById("how-to-play");

    if (howToPlayButton) {
        howToPlayButton.addEventListener("click", () => {
            window.navigateTo("/how-to-play");
        });
    } else {
        console.error("How to Play button not found!");
    }
});
