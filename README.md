# Game Night

Party games for one shared phone or computer: Jeopardy and Imposter, with one player list and one scoreboard. It installs to a phone's home screen and works offline.

- `index.html`, `hub.js`, `hub.css`: the list of games, players and the scoreboard
- `shared.js`: players and wins, used by every game
- `jeopardy.html`, `app.js`, `style.css`, `questions.js`: Jeopardy
- `imposter.html`, `imposter.js`, `imposter.css`, `words.js`: Imposter
- `manifest.webmanifest` and `icon-*.png`: home screen name and icon
- `sw.js`: saves the app for offline play (list any new file in `FILES` and raise the number in `CACHE`)

To add a game, make a page for it, load `shared.js` first, and add it to `GAMES` in `hub.js`.

There is no build step. Vercel publishes every push to `main`.
