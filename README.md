# Game Night

Sixteen party games for one shared phone or computer, with one player list and one scoreboard. It installs to a phone's home screen and works offline.

- `index.html`, `hub.js`, `hub.css`: the list of games, players and the scoreboard
- `shared.js`: players and wins, used by every game
- `jeopardy.html`, `app.js`, `style.css`, `questions.js`: Jeopardy
- `imposter.html`, `imposter.js`, `imposter.css`, `words.js`: Imposter
- `games.js`: the list of games, with names, colors and pictures
- `play.html`, `party.js`, `party.css`: the setup screen, rules, timers, passing and scoring behind the smaller games
- `game-*.js`: rules, questions and screens for each of those games
- `manifest.webmanifest` and `icon-*.png`: home screen name and icon
- `sw.js`: saves the app for offline play (list any new file in `FILES`)
- `version.js`: the app's version. Raise it with every change, so open copies of the app show "An update is ready"
- `voice/`: the recorded AI voice, one file per line. `tools/voice.md` says how to record more

To add a game, add it to `games.js`, write `game-<id>.js`, and list that file in `sw.js`.

There is no build step. Vercel publishes every push to `main`.
