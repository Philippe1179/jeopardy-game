# jeopardy-game

A Jeopardy-style trivia game for one to six players sharing one screen. It installs to a phone's home screen and works offline.

- `index.html`: the page
- `style.css`: the look
- `app.js`: screens, scoring and saving
- `questions.js`: every category, question and final
- `manifest.webmanifest` and `icon-*.png`: home screen name and icon
- `sw.js`: saves the game for offline play (list any new file in `FILES`)

There is no build step. Vercel publishes every push to `main`.
