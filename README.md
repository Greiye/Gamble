# @games/roulette

Drop-in European roulette ("Table Stakes") as a React module. Fills its parent container.

## Use

```jsx
import Roulette, { meta } from "@games/roulette";        // or a relative path to src/index.js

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

`import { drawPocket, settle, payoutFor, addBet, targetRotation } from "@games/roulette/engine"`

## Dev

```
npm install
npm test            # engine tests: EV = -1/37 for every bet type, wheel alignment, settlement
npm run build:demo  # then open demo/index.html (?ms=400 for fast spins)
```
