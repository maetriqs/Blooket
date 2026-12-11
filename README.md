# GameHub

Free browser games, all in one place.

**Play here: https://maetriqs.github.io/Blooket/**

If you are using this at school, stop.


## Games

| Game | Category | File |
|---|---|---|
| 2048 | Puzzle | `2048.html` |
| Super Hexagon | Dodging | `Super-Hexagon.html` |
| Minecraft Clone | Building | `mncrftcln.html` |
| Snake Game | Growing | `snake.html` |
| Flappy Bird | Flying | `Flappy-Bird.html` |
| Neon Rush | Endless Runner | `neon-rush.html` |
| Eaglercraft 1.12.2 | Sandbox | loaded from https://stellargdev.github.io/eaglerunblocked/ |
| Hue & Seek | Multiplayer | `hue-and-seek.html` |


## Adding a game

1. Put the game's HTML file in the main folder.
2. Add an entry to `games.json`. It's the only list the site reads:

```json
{
    "id": "My Game",
    "title": "My Game",
    "description": "One or two sentences about it.",
    "category": "Puzzle",
    "iframe": "my-game.html",
    "art": "tiles"
}
```

- `iframe` can be a file in this repo or a full `https://` link.
- `art` picks the box cover: `tiles`, `hexagon`, `voxel-day`, `voxel-night`, `snake`, `pipes`, `slope` or `paint`.
  Leave it out and the game gets a generated striped cover in its own colour.
- Add `"featured": true` to put a game on the turntable at the top of the page.
  If no game has it, the last game in the list is featured.


## Accounts

Players can make an account (username, email, password) and save games to it.
Accounts run on Supabase (project `xfxoxojmivmwkjevxnoi`):

- `profiles`: each player's username. Usernames are public so sign-up can check they're free.
- `saved_games`: which games each player saved. Row level security means players can only
  see, add and remove their own.

The site talks to Supabase from `accounts.js` using the project's publishable key. That key is
meant to be public; the row level security rules are what protect the data.

In the Supabase dashboard, under Authentication → URL Configuration, the Site URL should be
`https://maetriqs.github.io/Blooket/` so the confirmation email links back to the site.


## Running it on your own computer

The page loads `games.json`, which browsers block when you open `index.html` straight from your files.
Run a small web server in this folder instead:

```
python3 -m http.server
```

Then open http://localhost:8000.


## Files

- `index.html`, `style.css`, `app.js`: the home page (the shelf, search and game player)
- `covers.js`: the box art for each game
- `accounts.js`: sign-in, sign-up and saved games (Supabase)
- `games.json`: the game list
- `fonts/`: the Archivo font used by the home page
- `libs/`: PeerJS and three.js (used by Hue & Seek) and supabase-js (used for accounts)


# Credits to:

novice27b
(scratch account at: https://scratch.mit.edu/users/novice27b/ )
for making Super hexagon
(original project here: https://scratch.mit.edu/projects/54931060/ )

HyperPixel
(scratch account at: https://scratch.mit.edu/users/HyperPixel/ )
for making Flappy bird
(original project here: https://scratch.mit.edu/projects/17828009/ )

StellarGDev, for the original site this is forked from
(https://github.com/StellarGDev/unblocked2026 )

ChatGPT made the base project

I modified some things in the source code


Hue & Seek (3D online hide-and-seek) uses:
- PeerJS for peer-to-peer play
  (MIT License, Copyright (c) 2015 Michelle Bu and Eric Zhang: https://github.com/peers/peerjs ).
  A copy is in libs/peerjs.min.js.
- three.js r170 for the 3D graphics
  (MIT License, Copyright 2010-2024 Three.js Authors: https://github.com/mrdoob/three.js ).
  A copy is in libs/three.module.min.js.

The GameHub home page uses:
- Archivo (variable, with the width axis) for all its type
  (SIL Open Font License 1.1, Copyright 2020 The Archivo Project Authors: https://github.com/Omnibus-Type/Archivo ).
  A copy is in fonts/archivo-wdth.woff2, with its license in fonts/Archivo-OFL.txt.
- supabase-js 2.119.2 for accounts
  (MIT License, Copyright (c) 2020 Supabase: https://github.com/supabase/supabase-js ).
  A copy is in libs/supabase.min.js.
