# The app folder, in plain words

Open `index.html` first: it is just the frame of the page and a list of the script files.

- `pages/` one file per screen you can see (Home, Players, Games, Leaderboard, Stats, Settings).
- `components/` small reusable pieces the screens share (switch, sheet, icons, swipe row).
- `data/` saving and loading, and reading the current session.
- `logic/` rules and calculations (rankings, export, what happens when a game finishes).
- `css/` how it looks, one small file per area.
- `engine.js` decides who plays next. `sw.js` makes it work offline.

The rules for working here are in `../CLAUDE.md`.
