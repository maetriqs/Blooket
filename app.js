// By The_headphones

const gamesGrid =
    document.getElementById("gamesGrid");

const searchInput =
    document.getElementById("searchInput");

const gameCount =
    document.getElementById("gameCount");

const noResults =
    document.getElementById("noResults");

const gameModal =
    document.getElementById("gameModal");

const gameFrame =
    document.getElementById("gameFrame");

const modalTitle =
    document.getElementById("modalTitle");

const closeButton =
    document.getElementById("closeButton");

const fullscreenButton =
    document.getElementById("fullscreenButton");

const modalBackdrop =
    document.getElementById("modalBackdrop");

const iframeContainer =
    document.getElementById("iframeContainer");


/*
    Games. Loaded from games.json, which is the only
    place the game list lives. Stays null until loaded.
*/

let games = null;


/*
    Render game cards.
*/

function renderGames(gameList) {

    gamesGrid.innerHTML = "";

    gameCount.textContent =
        `${gameList.length} ${
            gameList.length === 1
                ? "game"
                : "games"
        }`;


    if (gameList.length === 0) {

        noResults.classList.remove(
            "hidden"
        );

        return;
    }


    noResults.classList.add(
        "hidden"
    );


    gameList.forEach(game => {

        gamesGrid.appendChild(
            createGameCard(game)
        );

    });
}


/*
    Create a game card.
*/

function createGameCard(game) {

    const card =
        document.createElement("article");

    card.className =
        "game-card";


    const thumbnail =
        document.createElement("div");

    thumbnail.className =
        "game-thumbnail";


    const icon =
        document.createElement("span");

    icon.className =
        "game-icon";

    icon.textContent =
        game.icon || "🎮";


    thumbnail.appendChild(icon);


    const info =
        document.createElement("div");

    info.className =
        "game-info";


    const title =
        document.createElement("h3");

    title.textContent =
        game.title;


    const description =
        document.createElement("p");

    description.textContent =
        game.description || "";


    info.appendChild(title);

    info.appendChild(description);


    if (game.category) {

        const category =
            document.createElement("span");

        category.className =
            "tag";

        category.textContent =
            game.category;

        info.appendChild(category);
    }


    card.appendChild(thumbnail);

    card.appendChild(info);


    card.addEventListener(
        "click",
        () => openGame(game)
    );


    return card;
}


/*
    Open game.
*/

function openGame(game) {

    if (!game.iframe) {

        alert(
            "This game does not have a file."
        );

        return;
    }


    modalTitle.textContent =
        game.title;


    gameFrame.src =
        game.iframe;


    gameModal.classList.remove(
        "hidden"
    );


    document.body.style.overflow =
        "hidden";
}


/*
    Close game.
*/

function closeGame() {

    gameModal.classList.add(
        "hidden"
    );


    gameFrame.src = "";


    document.body.style.overflow =
        "";
}


/*
    Search games.
*/

function applySearch() {

    // Nothing to filter until games.json has loaded.
    if (!games) {

        return;
    }


    const query =
        searchInput.value
            .trim()
            .toLowerCase();


    if (!query) {

        renderGames(games);

        return;
    }


    const results =
        games.filter(game => {

            const text = [

                game.title,

                game.description,

                game.category,

                ...(game.tags || [])

            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();


            return text.includes(query);

        });


    renderGames(results);
}


searchInput.addEventListener(
    "input",
    applySearch
);


/*
    Close button.
*/

closeButton.addEventListener(
    "click",
    closeGame
);


/*
    Click outside game.
*/

modalBackdrop.addEventListener(
    "click",
    closeGame
);


/*
    Fullscreen.
*/

fullscreenButton.addEventListener(
    "click",
    async () => {

        try {

            if (
                iframeContainer.requestFullscreen
            ) {

                await iframeContainer.requestFullscreen();

            }

        } catch (error) {

            console.error(
                "Fullscreen failed:",
                error
            );

        }

    }
);


/*
    Escape key.
*/

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key === "Escape" &&
            !gameModal.classList.contains(
                "hidden"
            )
        ) {

            closeGame();

        }

    }
);


/*
    Load games.json.
*/

async function loadGames() {

    try {

        const response =
            await fetch("games.json");


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const data =
            await response.json();


        if (!Array.isArray(data)) {

            throw new Error(
                "games.json must contain a list of games"
            );
        }


        games = data;


        // Respects anything typed while the list was loading.
        applySearch();

    } catch (error) {

        console.error(
            "Could not load games.json. If you opened index.html " +
            "straight from your files, run it from a web server instead.",
            error
        );


        gameCount.textContent = "";

        gamesGrid.innerHTML = "";


        const message =
            document.createElement("p");

        message.className =
            "loading";

        message.textContent =
            "Couldn't load the game list. Try refreshing the page.";


        gamesGrid.appendChild(message);
    }
}


/*
    Start website.
*/

loadGames();
