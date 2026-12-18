// By The_headphones

const gamesGrid =
    document.getElementById("gamesGrid");

const searchInput =
    document.getElementById("searchInput");

const gameCount =
    document.getElementById("gameCount");

const noResults =
    document.getElementById("noResults");

const noResultsQuery =
    document.getElementById("noResultsQuery");

const clearSearchButton =
    document.getElementById("clearSearch");

const gameModal =
    document.getElementById("gameModal");

const gameWindow =
    gameModal.querySelector(".game-window");

const modalTitle =
    document.getElementById("modalTitle");

const modalSwatch =
    document.getElementById("modalSwatch");

const closeButton =
    document.getElementById("closeButton");

const fullscreenButton =
    document.getElementById("fullscreenButton");

const modalBackdrop =
    document.getElementById("modalBackdrop");

const iframeContainer =
    document.getElementById("iframeContainer");

const frameLoading =
    document.getElementById("frameLoading");

const frameLoadingName =
    document.getElementById("frameLoadingName");

const featuredSection =
    document.getElementById("featured");

const featuredStage =
    document.getElementById("featuredStage");

const spinner =
    document.getElementById("spinner");

const reloadButton =
    document.getElementById("reloadButton");

const newTabButton =
    document.getElementById("newTabButton");

const frameSlow =
    document.getElementById("frameSlow");

const frameSlowLink =
    document.getElementById("frameSlowLink");

const randomButton =
    document.getElementById("randomGame");

const recentSection =
    document.getElementById("recent");

const recentList =
    document.getElementById("recentList");


const reducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)");


/*
    Games. Loaded from games.json, which is the only
    place the game list lives. Stays null until loaded.
*/

let games = null;

// One box element per game, built once and moved between shelves.
const boxes = new Map();

// Each game's cover art, for the player's colour swatch.
const arts = new Map();

let currentGame = null;
let slowTimer = 0;

let shownGames = [];
let shelfColumns = 0;
let lastOpener = null;


/*
    Lighting. Each face is shaded by how directly it faces a light
    in front of the shelf, slightly to the left.
*/

const LIGHT_ANGLE = -35;

const FACE_NORMALS = {
    front: 0,
    right: 90,
    back: 180,
    left: -90
};

function lightBox(faces, turnDegrees) {

    for (const [name, normal] of Object.entries(FACE_NORMALS)) {

        const face = faces[name];

        if (!face) {
            continue;
        }

        const facing =
            Math.cos(((normal + turnDegrees - LIGHT_ANGLE) * Math.PI) / 180);

        const shade =
            Math.max(0, 0.58 * (1 - Math.max(0, facing)) - 0.05);

        face.style.setProperty("--shade", shade.toFixed(3));
    }


    // The shrink-wrap reflection slides the opposite way to the turn.
    if (faces.sheen) {

        const glare =
            -14 - Math.sin((turnDegrees * Math.PI) / 180) * 70;

        faces.sheen.style.setProperty("--glare", `${glare.toFixed(1)}%`);
    }
}


/*
    Build one 3D box. Shelf boxes are buttons; the featured
    box is a turnable object with a back cover.
*/

function buildBox(game, index, { featured = false } = {}) {

    const art = GameCovers.get(game);
    const number = String(index + 1).padStart(2, "0");

    const box3d = document.createElement("span");
    box3d.className = "box-3d";


    // Front cover
    const front = document.createElement("span");
    front.className = "face face-front";
    front.innerHTML = art.svg("cover-art");

    const title = document.createElement("span");
    title.className = "cover-title";
    title.textContent = game.title;
    title.dataset.size = art.title.size;
    title.style.fontWeight = art.title.weight;
    title.style.fontStretch = `${art.title.stretch}%`;
    title.style.letterSpacing = art.title.tracking || "0";
    title.style.fontSize = `${art.title.size}em`;

    if (art.title.align === "center") title.classList.add("is-center");
    if (art.title.skew) title.classList.add("is-skewed");
    if (art.title.upper) title.style.textTransform = "uppercase";
    if (art.title.lower) title.style.textTransform = "lowercase";
    if (art.title.offsetShadow) title.style.textShadow = `0.05em 0.05em 0 ${art.title.offsetShadow}`;

    const foot = document.createElement("span");
    foot.className = "cover-foot";

    const mark = document.createElement("span");
    mark.className = "cover-mark";
    mark.textContent = "GameHub";
    foot.appendChild(mark);

    if (game.category) {
        const sticker = document.createElement("span");
        sticker.className = "cover-sticker";
        sticker.textContent = game.category;
        foot.appendChild(sticker);
    }

    const sheen = document.createElement("span");
    sheen.className = "sheen";

    const frontShade = document.createElement("span");
    frontShade.className = "face-shade";

    front.append(title, foot, frontShade, sheen);


    // Spine
    const left = document.createElement("span");
    left.className = "face face-left spine";
    left.innerHTML =
        `<span class="spine-mark">GH</span>` +
        `<span class="spine-title"></span>` +
        `<span class="spine-no">${number}</span>` +
        `<span class="face-shade"></span>`;
    left.querySelector(".spine-title").textContent = game.title;


    // Other side and top
    const right = document.createElement("span");
    right.className = "face face-right";
    right.innerHTML = `<span class="face-shade"></span>`;

    const top = document.createElement("span");
    top.className = "face face-top";

    box3d.append(front, left, right, top);


    const faces = {
        front: front.querySelector(".face-shade"),
        left: left.querySelector(".face-shade"),
        right: right.querySelector(".face-shade"),
        sheen
    };


    // Back cover, only for the box on the turntable.
    if (featured) {

        const back = document.createElement("span");
        back.className = "face face-back back-cover";
        back.innerHTML =
            `<span class="back-title"></span>` +
            `<span class="back-art">${art.svg("cover-art")}</span>` +
            `<span class="back-copy"></span>` +
            `<span class="back-foot">` +
            `<span class="back-cat"></span>` +
            `<span class="back-code">${GameCovers.barcode(String(game.id || game.title))}<span>GH-${number}</span></span>` +
            `</span>` +
            `<span class="face-shade"></span>`;

        back.querySelector(".back-title").textContent = game.title;
        back.querySelector(".back-copy").textContent = game.description || "";
        back.querySelector(".back-cat").textContent = game.category || "";

        box3d.appendChild(back);
        faces.back = back.querySelector(".face-shade");
    }


    return { box3d, faces, art };
}


function createShelfBox(game, index) {

    const { box3d, faces, art } = buildBox(game, index);

    arts.set(game, art);

    const box = document.createElement("button");
    box.type = "button";
    box.className = "box";
    box.setAttribute(
        "aria-label",
        `${game.title}. ${game.category ? game.category + ". " : ""}${game.description || ""}`
    );

    box.style.setProperty("--cover-bg", art.bg);
    box.style.setProperty("--cover-ink", art.ink);
    box.style.setProperty("--spine", art.spine);
    box.style.setProperty("--spine-ink", art.spineInk);
    box.style.setProperty("--lean", `${art.lean.toFixed(2)}deg`);

    box.appendChild(box3d);
    lightBox(faces, art.lean);


    // Tilt toward the mouse.
    box.addEventListener("pointermove", event => {

        if (event.pointerType !== "mouse" || reducedMotion.matches) {
            return;
        }

        const rect = box.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        const turn = x * 34;

        box.classList.add("is-active");
        box.style.setProperty("--ry", `${turn.toFixed(2)}deg`);
        box.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
        lightBox(faces, art.lean + turn);
    });

    box.addEventListener("pointerleave", () => {

        box.classList.remove("is-active");
        box.style.removeProperty("--ry");
        box.style.removeProperty("--rx");
        lightBox(faces, art.lean);
    });

    box.addEventListener("click", () => pullAndOpen(game, box, art));


    const slot = document.createElement("div");
    slot.className = "slot";

    const shadow = document.createElement("span");
    shadow.className = "floor-shadow";
    shadow.setAttribute("aria-hidden", "true");

    slot.append(box, shadow);

    return slot;
}


/*
    Cover titles: shrink each one until its longest word
    fits the cover and it stays within the top of the box.
*/

const allTitles = () => [
    ...[...boxes.values()].map(slot => slot.querySelector(".cover-title")),
    ...spinner.querySelectorAll(".cover-title")
];

function fitTitles(force = false) {

    // After the font changes, every title needs measuring again, even ones off the shelf.
    if (force) {
        allTitles().forEach(title => delete title.dataset.fitted);
    }

    allTitles().forEach(title => {

        if (!title.isConnected || title.offsetWidth === 0) {
            return;
        }

        if (title.dataset.fitted) {
            return;
        }

        const maxHeight =
            title.parentElement.clientHeight * 0.42;

        let size =
            parseFloat(title.dataset.size);

        title.style.fontSize = `${size}em`;

        for (let i = 0; i < 40; i++) {

            const fits =
                title.scrollWidth <= title.clientWidth + 0.5 &&
                title.offsetHeight <= maxHeight;

            if (fits) {
                break;
            }

            size *= 0.95;
            title.style.fontSize = `${size.toFixed(3)}em`;
        }

        title.dataset.fitted = "1";
    });
}


/*
    Shelves. Games are split across as few shelves as the width
    allows, with the same number of boxes on each.
*/

function columnsThatFit() {

    const em =
        parseFloat(getComputedStyle(gamesGrid).fontSize) || 16;

    const width =
        gamesGrid.clientWidth - em * 1.2;

    return Math.max(1, Math.floor((width + em * 2.2) / (em * 13.2)));
}


function renderShelves(gameList) {

    shownGames = gameList;
    shelfColumns = columnsThatFit();

    gamesGrid.innerHTML = "";

    if (gameList.length === 0) {
        return;
    }

    const rows =
        Math.ceil(gameList.length / shelfColumns);

    const perRow =
        Math.ceil(gameList.length / rows);

    for (let start = 0; start < gameList.length; start += perRow) {

        const shelf = document.createElement("div");
        shelf.className = "shelf";

        const row = document.createElement("div");
        row.className = "shelf-row";

        gameList
            .slice(start, start + perRow)
            .forEach(game => row.appendChild(boxes.get(game)));

        const plank = document.createElement("div");
        plank.className = "plank";
        plank.setAttribute("aria-hidden", "true");
        plank.innerHTML =
            `<span class="plank-top"></span><span class="plank-front"></span>`;

        shelf.append(row, plank);
        gamesGrid.appendChild(shelf);
    }

    fitTitles();
}


function renderGames(gameList) {

    const total = games ? games.length : gameList.length;
    const word = total === 1 ? "game" : "games";

    gameCount.textContent =
        gameList.length === total
            ? `${total} ${word}`
            : `${gameList.length} of ${total} ${word}`;


    if (gameList.length === 0) {

        noResultsQuery.textContent =
            `“${searchInput.value.trim()}”`;

        noResults.classList.remove("hidden");
        renderShelves([]);

        return;
    }

    noResults.classList.add("hidden");
    renderShelves(gameList);
}


// Re-stack the shelves when the number of boxes per shelf changes.
new ResizeObserver(() => {

    if (games && columnsThatFit() !== shelfColumns) {
        renderShelves(shownGames);
    }

}).observe(gamesGrid);


/*
    Featured game on the turntable. Drag it (or use the
    arrow keys) to turn it; it turns slowly on its own.
*/

const spin = {
    angle: -28,
    velocity: 0,
    autoSpeed: 0,
    dragging: false,
    lastX: 0,
    lastTime: 0,
    idleSince: 0,
    frameTime: 0,
    visible: true,
    faces: null,
    running: false
};


function setupFeatured(game, index) {

    if (!game) {
        featuredSection.hidden = true;
        return;
    }

    const { box3d, faces, art } = buildBox(game, index, { featured: true });

    spin.faces = faces;

    spinner.style.setProperty("--cover-bg", art.bg);
    spinner.style.setProperty("--cover-ink", art.ink);
    spinner.style.setProperty("--spine", art.spine);
    spinner.style.setProperty("--spine-ink", art.spineInk);
    spinner.tabIndex = 0;
    spinner.setAttribute("role", "img");
    spinner.setAttribute(
        "aria-label",
        `Box for ${game.title}. Use the left and right arrow keys to turn it.`
    );

    spinner.replaceChildren(box3d);


    document.getElementById("featuredTitle").textContent =
        game.title;

    document.getElementById("featuredDescription").textContent =
        game.description || "";

    document.getElementById("featuredMeta").textContent =
        [game.category, `No. ${String(index + 1).padStart(2, "0")}`]
            .filter(Boolean)
            .join(" · ");

    document.getElementById("featuredPlay").onclick =
        event => openGame(game, event.currentTarget, art);


    featuredSection.hidden = false;
    applySpin();
    fitTitles();
    startSpinLoop();
}


function applySpin() {

    // Set on the stage so both the box and the turntable under it follow.
    featuredStage.style.setProperty("--angle", `${spin.angle.toFixed(2)}deg`);

    if (spin.faces) {
        lightBox(spin.faces, spin.angle);
    }
}


function spinFrame(time) {

    if (!spin.visible || featuredSection.hidden) {
        spin.running = false;
        return;
    }

    const dt =
        Math.min(0.05, spin.frameTime ? (time - spin.frameTime) / 1000 : 0);

    spin.frameTime = time;


    if (!spin.dragging) {

        if (Math.abs(spin.velocity) > 2) {

            // Coasting after a flick.
            spin.angle += spin.velocity * dt;
            spin.velocity *= Math.pow(0.06, dt);

        } else {

            spin.velocity = 0;

            // Ease back into a slow turn once it's been left alone.
            const idle = performance.now() - spin.idleSince > 2200;

            if (idle && !reducedMotion.matches) {
                spin.autoSpeed = Math.min(14, spin.autoSpeed + 10 * dt);
                spin.angle += spin.autoSpeed * dt;
            }
        }
    }

    spin.angle %= 360;
    applySpin();

    requestAnimationFrame(spinFrame);
}


function startSpinLoop() {

    if (spin.running) {
        return;
    }

    spin.running = true;
    spin.frameTime = 0;
    requestAnimationFrame(spinFrame);
}


featuredStage.addEventListener("pointerdown", event => {

    if (event.button !== 0 || !spin.faces) {
        return;
    }

    spin.dragging = true;
    spin.velocity = 0;
    spin.autoSpeed = 0;
    spin.lastX = event.clientX;
    spin.lastTime = event.timeStamp;

    featuredStage.setPointerCapture(event.pointerId);
    featuredStage.classList.add("is-dragging");
    startSpinLoop();
});

featuredStage.addEventListener("pointermove", event => {

    if (!spin.dragging) {
        return;
    }

    const dx = event.clientX - spin.lastX;
    const dt = (event.timeStamp - spin.lastTime) / 1000;

    spin.angle += dx * 0.5;

    if (dt > 0) {
        spin.velocity = spin.velocity * 0.5 + ((dx * 0.5) / dt) * 0.5;
    }

    spin.lastX = event.clientX;
    spin.lastTime = event.timeStamp;
});

function endDrag(event) {

    if (!spin.dragging) {
        return;
    }

    spin.dragging = false;
    spin.idleSince = performance.now();

    // Held still before letting go: no flick.
    if (event.timeStamp - spin.lastTime > 90) {
        spin.velocity = 0;
    }

    spin.velocity = Math.max(-900, Math.min(900, spin.velocity));
    featuredStage.classList.remove("is-dragging");
}

featuredStage.addEventListener("pointerup", endDrag);
featuredStage.addEventListener("pointercancel", endDrag);

spinner.addEventListener("keydown", event => {

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
        return;
    }

    event.preventDefault();

    spin.velocity = event.key === "ArrowLeft" ? -260 : 260;
    spin.autoSpeed = 0;
    spin.idleSince = performance.now();
    startSpinLoop();
});

// Only animate while the turntable is on screen.
new IntersectionObserver(entries => {

    spin.visible = entries[0].isIntersecting;

    if (spin.visible && spin.faces) {
        startSpinLoop();
    }

}).observe(featuredStage);


/*
    Open game. Shelf boxes come off the shelf toward
    you first, then the player opens.
*/

function pullAndOpen(game, box, art) {

    if (!gameModal.classList.contains("hidden")) {
        return;
    }

    if (reducedMotion.matches) {
        openGame(game, box, art);
        return;
    }

    box.classList.add("is-pulled");

    setTimeout(() => openGame(game, box, art), 190);
}


const gameKey = game => String(game.id || game.title);

function findGame(key) {
    return games ? games.find(game => gameKey(game) === key) : null;
}


function openGame(game, opener, art, { fromHistory = false } = {}) {

    if (!game.iframe) {

        alert(
            "This game does not have a file."
        );

        return;
    }

    lastOpener = opener || null;
    currentGame = game;
    art = art || arts.get(game);

    modalTitle.textContent = game.title;
    modalSwatch.style.setProperty("--swatch", art ? art.spine : "");
    frameLoadingName.textContent = game.title;
    newTabButton.href = game.iframe;
    frameSlowLink.href = game.iframe;

    loadGameFrame(game);

    gameModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    setPageInert(true);
    gameWindow.focus();

    rememberPlayed(game);

    // A history entry per game, so the phone's back button closes it
    // and the address can be shared to open that game directly.
    if (!fromHistory) {
        history.pushState(
            { gamehubGame: gameKey(game) },
            "",
            `#play=${encodeURIComponent(gameKey(game))}`
        );
    }
}


// A fresh iframe each time, so closing (or restarting) really stops the game and its sound.
function loadGameFrame(game) {

    removeGameFrame();

    frameLoading.hidden = false;
    frameSlow.hidden = true;

    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => {
        frameSlow.hidden = false;
    }, 9000);

    const frame = document.createElement("iframe");
    frame.id = "gameFrame";
    frame.title = game.title;
    frame.allowFullscreen = true;
    frame.allow = "fullscreen; gamepad; autoplay";

    frame.addEventListener("load", () => {

        if (!frame.isConnected) {
            return;
        }

        clearTimeout(slowTimer);
        frameLoading.hidden = true;
        frame.focus();
    });

    frame.src = game.iframe;
    iframeContainer.appendChild(frame);
}


function removeGameFrame() {

    const frame = document.getElementById("gameFrame");

    if (frame) {
        frame.remove();
    }
}


/*
    Close game.
*/

function closeGame() {

    if (gameModal.classList.contains("hidden")) {
        return;
    }

    // Opened with its own history entry: step back, and popstate does the closing.
    if (history.state && history.state.gamehubGame) {
        history.back();
        return;
    }

    closeGameNow();
}


function closeGameNow() {

    if (gameModal.classList.contains("hidden")) {
        return;
    }

    if (fullscreenElement()) {
        exitFullscreen();
    }

    gameModal.classList.add("hidden");
    removeGameFrame();
    clearTimeout(slowTimer);
    currentGame = null;
    document.body.style.overflow = "";
    setPageInert(false);

    document
        .querySelectorAll(".box.is-pulled, .box.is-active")
        .forEach(box => box.classList.remove("is-pulled", "is-active"));

    // The "played lately" list is rebuilt with this game first, so focus its new button.
    const fromRecent =
        lastOpener && lastOpener.classList.contains("recent-game");

    renderRecent();

    if (fromRecent) {
        const first = recentList.querySelector(".recent-game");
        if (first) first.focus({ preventScroll: true });
    } else if (lastOpener && lastOpener.isConnected) {
        lastOpener.focus({ preventScroll: true });
    }

    lastOpener = null;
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

    // While searching, the results matter more than the featured box.
    featuredSection.hidden =
        Boolean(query) || !spin.faces;

    if (!featuredSection.hidden) {
        startSpinLoop();
    }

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

clearSearchButton.addEventListener("click", () => {

    searchInput.value = "";
    applySearch();
    searchInput.focus();
});


/*
    Close button, click outside, fullscreen.
*/

closeButton.addEventListener(
    "click",
    closeGame
);

modalBackdrop.addEventListener(
    "click",
    closeGame
);

const fullscreenElement = () =>
    document.fullscreenElement || document.webkitFullscreenElement || null;

function exitFullscreen() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;

    if (exit) {
        Promise.resolve(exit.call(document)).catch(() => {});
    }
}

fullscreenButton.addEventListener("click", async () => {

    if (fullscreenElement()) {
        exitFullscreen();
        return;
    }

    const enter =
        iframeContainer.requestFullscreen || iframeContainer.webkitRequestFullscreen;

    try {

        if (enter) {
            await enter.call(iframeContainer);
        }

    } catch (error) {

        console.error(
            "Fullscreen failed:",
            error
        );
    }
});

function updateFullscreenButton() {

    const on = Boolean(fullscreenElement());

    fullscreenButton.title = on ? "Exit fullscreen" : "Fullscreen";
    fullscreenButton.querySelector(".tool-label").textContent =
        on ? "Exit fullscreen" : "Fullscreen";
}

document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

// Phones and iPhones can't put a box fullscreen: hide the button rather than have it do nothing.
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
    fullscreenButton.hidden = true;
}


reloadButton.addEventListener("click", () => {

    if (currentGame) {
        loadGameFrame(currentGame);
        gameWindow.focus();
    }
});


/*
    History: back closes the game, forward reopens it,
    and a #play=<id> address opens that game on arrival.
*/

window.addEventListener("popstate", event => {

    const key =
        event.state && event.state.gamehubGame;

    if (!key) {
        closeGameNow();
        return;
    }

    const game = findGame(key);

    if (game && gameModal.classList.contains("hidden") && !schoolCheckOpen()) {
        openGame(game, null, null, { fromHistory: true });
    }
});


let pendingDeepLink = null;

function readDeepLink() {

    const match =
        location.hash.match(/^#play=(.+)$/);

    if (!match) {
        return;
    }

    let key = "";

    try {
        key = decodeURIComponent(match[1]);
    } catch (error) {
        return;
    }

    // Swap the address for the plain page first, so back from the game stays on GameHub.
    history.replaceState(null, "", location.pathname + location.search);

    pendingDeepLink = findGame(key);
}

function openPendingDeepLink() {

    if (pendingDeepLink && !schoolCheckOpen()) {
        const game = pendingDeepLink;
        pendingDeepLink = null;
        openGame(game, null, null);
    }
}


/*
    Played lately: the last few games opened in this browser.
*/

const RECENT_KEY = "gamehub.recent";
const RECENT_MAX = 3;

function readRecent() {

    try {
        const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        return Array.isArray(list) ? list.filter(key => typeof key === "string") : [];
    } catch (error) {
        return [];
    }
}

function rememberPlayed(game) {

    const key = gameKey(game);
    const list = [key, ...readRecent().filter(other => other !== key)].slice(0, 10);

    try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch (error) {
        // Storage blocked: nothing to remember, nothing breaks.
    }
}

function renderRecent() {

    if (!games) {
        return;
    }

    const played =
        readRecent()
            .map(findGame)
            .filter(Boolean)
            .slice(0, RECENT_MAX);

    recentList.replaceChildren(
        ...played.map(game => {

            const art = arts.get(game);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "recent-game";
            button.style.setProperty("--swatch", art ? art.spine : "");
            button.textContent = game.title;
            button.addEventListener("click", () => openGame(game, button, art));

            const item = document.createElement("li");
            item.appendChild(button);

            return item;
        })
    );

    recentSection.hidden = played.length === 0;
}


/*
    Random game: takes a box off the shelf for you,
    from whatever the search is currently showing.
*/

randomButton.addEventListener("click", () => {

    const pool =
        shownGames.length ? shownGames : (games || []);

    if (!pool.length) {
        return;
    }

    const game = pool[Math.floor(Math.random() * pool.length)];
    const box = boxes.get(game).querySelector(".box");

    box.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "auto" : "smooth" });
    pullAndOpen(game, box, arts.get(game));
});


/*
    Keyboard: Escape closes the game (or clears the search),
    "/" jumps to the search box.
*/

document.addEventListener(
    "keydown",
    event => {

        // The school check is a dialog of its own; leave its keys alone.
        if (schoolCheckOpen()) {
            return;
        }

        const modalOpen =
            !gameModal.classList.contains("hidden");

        if (event.key === "Escape") {

            if (modalOpen) {
                closeGame();
            } else if (document.activeElement === searchInput && searchInput.value) {
                searchInput.value = "";
                applySearch();
            }

            return;
        }

        const typing =
            event.target.closest &&
            event.target.closest("input, textarea, select, [contenteditable]");

        if (event.key === "/" && !modalOpen && !typing) {
            event.preventDefault();
            searchInput.focus();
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

        games.forEach((game, index) => {
            boxes.set(game, createShelfBox(game, index));
        });

        // The game marked "featured", otherwise the newest one.
        const featured =
            games.find(game => game.featured) || games[games.length - 1];

        setupFeatured(featured, games.indexOf(featured));

        renderRecent();
        randomButton.disabled = false;


        // Respects anything typed while the list was loading.
        applySearch();

        readDeepLink();
        openPendingDeepLink();


        // Refit cover titles once the real font is in, since it changes their width.
        if (document.fonts && document.fonts.load) {
            document.fonts
                .load("900 16px 'Archivo Variable'")
                .then(() => fitTitles(true))
                .catch(() => {});
        }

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
    School check. Asked once per browser tab before the shelf shows.
    "Yes" shows a come-back-later note, "No" lets you in.
    (index.html's <head> skips it early if this tab already said "No".)
*/

const gateCard =
    document.querySelector("#schoolGate .gate-card");

const gateAsk =
    document.getElementById("gateAsk");

const gateStop =
    document.getElementById("gateStop");

const gateBackButton =
    document.getElementById("gateBack");

// Everything behind the check; made inert so keyboards and screen readers can't reach it.
const pageBehindGate = [
    document.querySelector(".topbar"),
    document.querySelector("main"),
    document.querySelector(".footer")
];

function schoolCheckOpen() {
    return !document.documentElement.classList.contains("gate-passed");
}

function setPageInert(inert) {
    pageBehindGate.forEach(part => {
        if (part) {
            part.inert = inert;
        }
    });
}

function showGateStep(step) {

    const stop = step === "stop";

    gateAsk.hidden = stop;
    gateStop.hidden = !stop;

    gateCard.setAttribute("aria-labelledby", stop ? "gateStopTitle" : "gateTitle");
    gateCard.setAttribute("aria-describedby", stop ? "gateStopText" : "gateText");

    if (stop) {
        gateBackButton.focus();
    } else {
        gateCard.focus();
    }
}

document.getElementById("gateYes").addEventListener("click", () => {
    showGateStep("stop");
});

gateBackButton.addEventListener("click", () => {
    showGateStep("ask");
});

document.getElementById("gateNo").addEventListener("click", () => {

    document.documentElement.classList.add("gate-passed");

    try {
        sessionStorage.setItem("gamehub.atSchool", "no");
    } catch (error) {
        // Storage blocked: the question just comes back next time.
    }

    setPageInert(false);
    openPendingDeepLink();
});

if (schoolCheckOpen()) {
    setPageInert(true);
    gateCard.focus();
}


/*
    Start website.
*/

loadGames();
