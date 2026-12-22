# Brillion

A pixel-art chess trivia game: **brilli**ant + Kr**illion**. You get seven prompts with 25 seconds each, and the rarer your answer, the deeper you dive.

**Play it: https://brillion.pages.dev**

- **Daily dive** and an **archive** of past ones
- **Infinite**, which keeps dealing prompts until you stop
- **Zugzwang**, a multiplayer game where you pass a mine by giving an answer nobody has used
- **Thirteen formats**: naming things, best and worst moves, unusual mates, flash memory, eval bar and more

Brillion is a fan-made game inspired by [Krillion](https://krillion.io) and isn't connected to it.

## Run it

It's plain HTML, CSS and JavaScript with no build step. Serve the `site` folder and open it:

```
python -m http.server 8767 -d site
```

## Run the server

`server/` adds accounts, saves, the score graph, live Zugzwang games, feedback and traffic counts. It's a Cloudflare Worker with a D1 database and one Durable Object per live room, and it serves `site/` too. In `server/`:

```
npm install
npm run setup    # creates the local database
npm run dev      # http://localhost:8790
npm test         # in a second window, checks the running server
```

To put it online with your own Cloudflare account, run `npx wrangler d1 create brillion`, replace the `database_id` in `wrangler.jsonc` with yours, then `npm run deploy`.

**What it stores.** An account is a username, dives and scores, with no email. The browser turns the password into a key with 600,000 rounds of PBKDF2, and the server keeps only a salted hash of that key. Each account gets one recovery code, also kept as a hash. Addresses are only used as hashes with a random salt that changes daily, and both are deleted within a few days.

## Without the server

`site/net.js` picks what's available. Any plain web host works, but dives stay in the browser, Zugzwang only has bots or other tabs, there's no score graph or traffic count, and feedback points to GitHub issues.

It can also run as a page on claude.ai, using that page's `user`, `room` and `db` services.

## Files

| Path | What it does |
|---|---|
| `site/game.js` | Rounds, scoring, saves, archive, account, results |
| `site/party.js` | Zugzwang. The host's page runs the game, and another player's page takes over if the host leaves |
| `site/net.js` | Sign-in, cloud saves, live rooms |
| `site/server.js`, `site/login.js` | Talks to the server, and the account forms |
| `server/src/worker.js` | The server |
| `site/traffic.js` | Counts visits and modes played |
| `site/feedback.js` | Feedback form |
| `site/match.js` | Turns typed text into an answer, with typo suggestions |
| `site/art.js` | Sprites, the sea and the chess board |
| `site/data.js` | Generated prompts and puzzles |
| `build/` | Everything that makes and checks `data.js` |

## Changing the questions

Needs Python with `python-chess`, and Node for the tests. Run these in `build/`:

1. Edit `bank.txt` (naming prompts), `openings.txt`, `games.txt`, `years.txt` or `classics.txt`.
2. `python compile.py` writes `site/data.js`.
3. `node test.js`, `python check_puzzles.py` and `python linetest.py` check it.

`mine.py`, `grade.py`, `clever.py` and `gen.py` make new board puzzles. They need Stockfish (`STOCKFISH`) and a file of games (`GAMES`, one `{"pgn": "..."}` per line). The games used here aren't included.

Rules the tests enforce: each prompt has exactly one One in a Brillion, and at most one Too Clever. Add new boards at the end only, because saved dives refer to them by position.

## Licence

The code is [MIT](LICENSE). `build/eco` is the [lichess chess-openings](https://github.com/lichess-org/chess-openings) list, released under CC0. The fonts, Pixelify Sans and VT323, load from Google Fonts under the Open Font License.
