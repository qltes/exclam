# exclam

free chess game review that runs in your browser. chess.com only gives you one free review a day and locks the rest behind a subscription, so i made my own. pull in your games from chess.com or lichess, or paste any pgn, and stockfish grades every move about the way chess.com does, from brilliant down to blunder. no account and no limit

chess960 works too, those games just dont get opening names or book moves

**try it at [qltes.github.io/exclam](https://qltes.github.io/exclam/)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/review-dark.png">
  <img src="docs/screenshots/review.png" alt="the opera game (morphy, paris 1858) at 16. Qb8+, graded brilliant">
</picture>

the grades fill in while the engine works through the game. you also get accuracy for both players, up to six key moments with a line on what went wrong, an eval graph you can drag through, and an arrow for the move you should have played. it saves after every position, so if you close the tab halfway it picks up where it left off

your games and reviews stay in your browser. the only outside requests are to chess.com and lichess to get your games, and theres no tracking

<p>
  <img src="docs/screenshots/library.png" alt="hikarus chess.com games in the library" width="76%">
  <img src="docs/screenshots/review-mobile.png" alt="a review on a phone" width="22%">
</p>

on a keyboard, `←` `→` step through the moves, `Home` `End` jump to either end, `Space` plays them, `f` flips the board and `1` `2` switch tabs

## how the grading works

stockfish gives every position a score, and that gets turned into a win chance first, because going from 0 to +2 matters way more than going from +8 to +10. then it looks at how much of that chance your move lost compared to the best one, and that decides the grade. a few like brilliant, great and miss have their own rules on top. the code is all in [`src/analysis`](src/analysis)

checked top to bottom, the first one that fits wins:

| grade      | when                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------- |
| forced     | the only legal move                                                                            |
| book       | still in the opening book, unless it loses more than 7.5% win chance                           |
| brilliant  | a real sacrifice that works, when you werent already completely winning or when it forces mate |
| great      | the engines pick when nothing else came close. taking back or taking free stuff doesnt count   |
| miss       | they messed up and you gave it right back, or you passed up a quick mate                       |
| best       | the engines pick, or just as good                                                              |
| excellent  | loses up to 3.5% win chance                                                                    |
| good       | up to 5%                                                                                       |
| inaccuracy | up to 7.5%                                                                                     |
| mistake    | up to 20%, or walking into a quick mate in a game thats already lost                           |
| blunder    | anything worse                                                                                 |

accuracy is the lichess formula for each move, then the average gets squared so messy games dont come out way too high. forced and book moves dont count. every number is in [`config.ts`](src/analysis/config.ts) if you want to mess with them

i compared it to 151 games that were also reviewed on chess.com. accuracy is about 3 points off on average, the grade is the same on 64% of the moves and the same or one step off on 90%. the mate rules were tuned on those same games, so the grade numbers might be a tiny bit generous. good, miss and inaccuracy are where it disagrees the most, and it catches a bit under half of their brilliant and great moves

## running it

you need node 20.19+ or 22.12+

```sh
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` puts the site in `dist/`. any static host works as long as it sends `index.html` for paths it doesnt know and serves `.wasm` as `application/wasm`. if its not at the root of the domain, build with `npm run build -- --base=/exclam/`. pushing to `main` deploys to github pages

its react and typescript on vite, with stockfish 19 lite in a web worker so the page doesnt freeze while it thinks

## not done yet

- settings, the other search depths and board themes are in there but theres no way to pick them
- an engine tab
- retrying a position from where you messed up

## credits

exclam itself is gpl-3.0, see [`LICENSE`](LICENSE)

the engine is [stockfish.js](https://github.com/nmrugg/stockfish.js), gpl-3.0. the full license ships with it and is linked from the credits page

the chess pieces are by [colin m.l. burnett](https://en.wikipedia.org/wiki/User:Cburnett), from [wikimedia](https://commons.wikimedia.org/wiki/File:Chess_klt45.svg), under [cc by-sa 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

also [chess.js](https://github.com/jhlywa/chess.js) (bsd-2-clause), [react-chessboard](https://github.com/Clariity/react-chessboard) (mit), openings from [lichess chess-openings](https://github.com/lichess-org/chess-openings) (cc0), icons from [lucide](https://lucide.dev) (isc), and the win chance and accuracy formulas are from [lichess](https://lichess.org/page/accuracy)

exclam isnt affiliated with chess.com or lichess in any way
