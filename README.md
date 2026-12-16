# gamble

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
