# gamble

[![CI](https://github.com/Greiye/Gamble/actions/workflows/ci.yml/badge.svg)](https://github.com/Greiye/Gamble/actions/workflows/ci.yml)

Drop-in European roulette ("Table Stakes") as a React module. Fills its parent container.

## Install

```bash
npm install github:Greiye/Gamble
```

Ships prebuilt ESM in `dist/` (built by Vite on install via `prepare`). Needs `react` in the host app.

## Use

```jsx
import Roulette, { meta } from "gamble";

<div style={{ width: "100%", height: "100vh" }}>
  <Roulette
    initialBankroll={wallet}                 // omit to show the setup screen
    initialStats={saved.stats}               // { goalMet, busted }
    onBankrollChange={(b) => setWallet(b)}   // cash in hand, excludes chips on the table
    onSpin={(s) => {}}                       // { result, color, wagered, returned, net, bankroll }
    onExit={(sum) => saveStats(sum.stats)}   // see below
    exitMode="none"                          // "none": unmount-ready after Leave; "setup" (default): back to setup
  />
</div>
```

`onExit` summary: `{ startBankroll, finalBankroll, net, goal, goalMet, busted, spins, stats }`.
Chips still on the table are returned to `finalBankroll`.

Other props: `currency` ("$"), `chipValues` ([1,5,25,100]), `spinMs` (4200), `rng` (inject a seeded
`() => [0,1)` for replays/tests), `style`, `className`.

`meta` = `{ id, title, description, orientation }` for a game launcher list.

## Engine (no React)

`import { drawPocket, settle, payoutFor, addBet, targetRotation } from "gamble/engine"`

## Dev (Vite)

```bash
npm install
npm run dev     # demo app at http://localhost:5173 (?ms=400 for fast spins)
npm run build   # library build -> dist/index.js, dist/engine.js (React external)
npm test        # engine tests: EV = -1/37 for every bet type, wheel alignment, settlement
```

## Development

```bash
npm install
npm run dev     # demo app
npm test        # engine + strategies tests (node:test)
npm run build   # library build in dist/
```

CI (GitHub Actions) runs install, tests, the library build and an export smoke check on every push to `main` and every pull request.

## Releases

Versions are cut by tag. Bump `version` in `package.json`, commit, then:

```bash
git tag v1.0.1 && git push origin v1.0.1
```

The Release workflow checks the tag matches `package.json`, runs tests and the build, and attaches an `npm pack` tarball to a GitHub release. Install a pinned version with `npm install github:Greiye/Gamble#v1.0.1`.

