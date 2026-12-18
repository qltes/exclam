# exclam

free chess game review that runs in your browser. chess.com only gives you one free review a day and locks the rest behind a subscription, so i made my own. you pull in your games from chess.com or lichess or just paste a pgn, and stockfish goes through every move and grades it basically the same way chess.com does, brilliant all the way down to blunder. no account, no limit on how many games you review, and your games never leave your device

**try it at [qltes.github.io/exclam](https://qltes.github.io/exclam/)**

![the opera game (morphy, paris 1858) at 16. Qb8+, graded brilliant](docs/screenshots/review.png)

## what it does

- **imports your games** from a chess.com username, a lichess username or game link, or any pgn you paste in from whatever site or app
- **runs the analysis on your own machine.** its stockfish 19 (the lite wasm build) in a web worker so the page doesnt freeze while it thinks, and the grades fill in move by move as it gets to them
- **grades every move** as brilliant, great, best, excellent, good, book, inaccuracy, mistake, miss, blunder or forced, with a badge on the board and in the move list
- **explains the moves that actually mattered.** up to six key moments get a one liner like "allows mate in 3", "missed mate in 2 with Qh7+", "leaves the knight hanging" or "Qf6 was best"
- **accuracy for both players**, an eval graph you can click or drag through, and a table of how many of each grade each side got. click a count and it jumps to the next move with that grade
- **shows the better move** as an arrow on inaccuracies, mistakes, misses and blunders, and "show best" plays it out on the board
- **saves as it goes.** analysis gets saved after every position so if you close the tab halfway it just picks up where it left off, and games you already reviewed open instantly
- also clocks from the pgn, captured pieces and material count, opening names, autoplay, light and dark mode and such

### keyboard

| key            | does                               |
| -------------- | ---------------------------------- |
| `←` `→`        | previous and next move             |
| `Home` `End`   | start and end of the game          |
| `f`            | flip the board                     |
| `Space`        | play through the moves             |
| `1` `2`        | switch between review and moves    |

## screenshots

the home page, theres a live sample review of the opera game and a box to look up your games

![home page](docs/screenshots/home.png)

the library, one card per game with the final position, the result, the opening and your accuracy once its reviewed. this ones hikaru on chess.com

![library of chess.com games](docs/screenshots/library.png)

dark mode with the moves tab open, and what it looks like on a phone

<p>
  <img src="docs/screenshots/review-dark.png" alt="review in dark mode with the moves tab" width="76%">
  <img src="docs/screenshots/review-mobile.png" alt="review on a phone" width="22%">
</p>

## how the grading works

all of this is in [`src/analysis`](src/analysis), and every number you might want to mess with is in [`config.ts`](src/analysis/config.ts)

### win chance

stockfish scores positions in centipawns, but going from 0 to +2 matters way more than going from +8 to +10. so every score gets turned into a win chance from 0 to 100 first, using the curve lichess fitted to real games:

```
win% = 50 + 50 * (2 / (1 + e^(-0.00368208 * cp)) - 1)
```

scores get capped at 10 pawns either way and a forced mate counts as 100 (or 0). then a move gets judged by how much win chance it threw away compared to the best move, from 0 to 1. im calling that the loss below

### grades

checked top to bottom, the first one that fits wins:

| grade      | when                                                         |
| ---------- | ------------------------------------------------------------ |
| forced     | the only legal move. doesnt count toward accuracy            |
| book       | still in the opening book, counting from move 1              |
| brilliant  | a sacrifice that works, more below                           |
| great      | the only good move, more below                               |
| miss       | you let your opponent off the hook after they messed up, more below |
| best       | the engines top move, or a loss under 0.001                  |
| excellent  | loss up to 0.02                                              |
| good       | loss up to 0.05                                              |
| inaccuracy | loss up to 0.075                                             |
| mistake    | loss up to 0.2                                               |
| blunder    | anything more than that                                      |

the opening book is the lichess [chess-openings](https://github.com/lichess-org/chess-openings) list turned into 7,982 positions (3,865 of them have a name). it matches by position and not by move order, so transpositions still count and still get named

### brilliant

a move counts as a sacrifice if it leaves one of your pieces somewhere the opponent can win it, and what they win is worth at least a pawn more than whatever the move just took. that comes from static exchange evaluation, basically both sides keep trading on that square with their cheapest piece and whoever comes out ahead tells you what the piece is really worth. the trades get played out on an actual board instead of just counting attackers, so pinned pieces and kings walking into check are handled for free. leaving a piece thats already attacked where it is counts too, as long as you werent in check and didnt just attack something just as big

on top of being a sacrifice, the move has to lose 0.03 or less, leave you at 50% or better, and you cant already be above 90%, because giving stuff away when youre already completely winning isnt impressive. the one exception is a sacrifice that forces mate, thats how 16. Qb8+ in the screenshot counts even though white was already winning

### great

the engines top move when its second choice was at least 0.2 worse, so pretty much every other move would have been a blunder. recapturing or taking a piece that was just free doesnt count, everyone finds those

### miss

your opponent just lost 0.1 or more, you were at 70% or better, and you gave 0.1 or more of it back and ended up somewhere between 30% and 60%. if you drop below 30% from there its just a mistake or a blunder

### key moments

brilliant, great, miss, mistake and blunder moves. if theres more than six, the ones that cost the most stay, and brilliants always stay

### accuracy

every move gets a score from 0 to 100 based on how much win chance it lost (in percentage points), using the formula lichess uses:

```
move accuracy = 103.1668 * e^(-0.04354 * lost) - 3.1669
```

then a player gets the average of their moves (forced ones left out), squared: `100 * (average / 100)^2`. a plain average is way too nice to messy games, chess.com gives those like 50 when the average says 70. squaring drags those down and barely touches the clean ones

### compared to chess.com

chess.com puts its own accuracy in its api for games that got reviewed there, so i fitted accuracy against 214 of those from 107 public games across daily, rapid, blitz and bullet. on games it wasnt fitted on its 3.4 points off on average

the api doesnt give move grades though, so i checked those by hand against games reviewed on chess.com. most of them line up but not all of them:

- chess.com gives brilliants for sacrifices in positions that were already won, even when stockfish had something clearly better. exclam goes with the engine on those
- great sometimes lands on a different move
- chess.com runs its own analysis and exclam runs stockfish 19 lite at depth 16 in your browser, so the scores can come out a bit different in sharp positions

## how the analysis runs

- theres one engine for the whole app. jobs wait their turn in a queue, and the engine only starts the first time something actually needs it, so the sample on the home page uses saved scores and never starts it
- it uses the single threaded lite build, about 1.8 mb of wasm. the multithreaded one is faster but needs cross-origin isolation headers on the server, this one works on any static host
- a game with n moves is only n + 1 positions, since the position after one move is the position before the next. each one gets searched to depth 16 for the top two lines (the gap between them is what great needs), capped at 5 seconds because every now and then a position gets stuck
- positions with no legal moves skip the engine, the rules already tell you whats going on
- every position gets saved to indexeddb as soon as its done, keyed by game and depth. grades and accuracy dont get saved since theyre quick to work out from the scores, so if you change `config.ts` it rescores games you already analyzed

## running it

you need node 20.19+ or 22.12+ (vite 8 needs one of those)

```sh
npm install
npm run dev
```

then open http://localhost:5173. `npm install` also runs [`scripts/copy-engine.ts`](scripts/copy-engine.ts), which copies the engine out of the stockfish package into `public/engine` and deletes the builds that arent used, otherwise the package is like 200 mb

| script              | what it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `npm run dev`       | dev server                                                         |
| `npm run build`     | typecheck, then a production build in `dist/`                      |
| `npm run preview`   | serves the production build                                        |
| `npm test`          | runs the tests with vitest                                         |
| `npm run typecheck` | just tsc, no output                                                |
| `npm run lint`      | eslint                                                             |
| `npm run format`    | prettier                                                           |
| `npm run openings`  | rebuilds `public/openings.json` from the tsv files in `scripts/data` |

in dev mode `/dev/ui` shows every ui component in light and dark side by side

### hosting

its just a static site so `dist/` can go on any static host. the host only has to do two things:

- send `index.html` for paths it doesnt know, since the app has its own routes like `/review/...` and `/u/chesscom/...`
- serve `.wasm` files as `application/wasm`. a lot of hosts answer a missing file with `index.html` and a 200, which makes the engine hang forever with no error, so exclam checks the type before starting it and shows an error instead

the live site is on github pages. every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs the tests, builds with `--base=/exclam/` since pages serves it under the repo name, and copies `index.html` to `404.html`. pages has no fallback for routes like `/review/...`, but it serves `404.html` for anything it cant find, so the app still loads there and the router takes over

## project layout

```
src/
  analysis/    grading, accuracy, sacrifice detection, opening book, config.ts
  engine/      the stockfish worker, the uci protocol and the job queue
  import/      chess.com, lichess and pgn importers
  store/       zustand stores for the game being reviewed, the library and settings
  db/          indexeddb cache for games, analysis and accuracies
  components/  board, library, review and ui components, each with a css module
  pages/       home, library, review and credits
  styles/      tokens.css has every color, size and text style
scripts/       copy-engine.ts, build-openings.ts and the opening data
tests/         grading, sacrifice detection, importers, pgn parsing, the engine protocol and tokens
```

built with react 19, typescript, vite, react-router, zustand, chess.js, react-chessboard and idb-keyval. styling is just plain css modules on top of one token file, no ui framework

## not done yet

- a settings sheet. the fast (depth 12), standard (16) and deep (20) presets are already there but theres no way to pick one yet, same with the extra board themes
- an engine tab
- retry mode, so you can play the position again from where you messed up
- more tuning against chess.com reviews, mostly brilliant and great moves

## privacy

your games and their analysis stay in your browser, in indexeddb. the only requests exclam makes are to the public chess.com and lichess apis to find your games, and for its own files (the engine and the opening book). no accounts, no tracking, nothing

## credits

- [stockfish](https://github.com/nmrugg/stockfish.js), the stockfish.js build. gpl-3.0, the full license ships with the engine and is linked from the credits page
- [chess.js](https://github.com/jhlywa/chess.js) for legal moves and reading pgns. bsd-2-clause
- [react-chessboard](https://github.com/Clariity/react-chessboard) for the board. mit
- [chess pieces by colin m.l. burnett](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces). cc by-sa 3.0
- [lichess chess-openings](https://github.com/lichess-org/chess-openings) for opening names. cc0
- [lucide](https://lucide.dev) for the icons. isc

exclam isnt affiliated with chess.com or lichess in any way
