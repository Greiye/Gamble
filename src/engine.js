// Pure roulette logic (European single-zero). No React, no DOM — safe to unit test
// or reuse in another renderer.

export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const POCKETS = WHEEL_ORDER.length; // 37
export const SECTOR = 360 / POCKETS;
export const HOUSE_EDGE = 1 / POCKETS; // 2.70%

export const BET_TYPES = [
  "straight", "red", "black", "odd", "even", "low", "high",
  "dozen1", "dozen2", "dozen3", "col1", "col2", "col3",
];

export function numColor(n) {
  if (n === 0) return "green";
  return RED.has(n) ? "red" : "black";
}

/** Profit multiplier for a winning bet, or -1 if it loses. */
export function payoutFor(bet, result) {
  const color = numColor(result);
  const nz = result !== 0;
  switch (bet.type) {
    case "straight": return bet.value === result ? 35 : -1;
    case "red": return color === "red" ? 1 : -1;
    case "black": return color === "black" ? 1 : -1;
    case "odd": return nz && result % 2 === 1 ? 1 : -1;
    case "even": return nz && result % 2 === 0 ? 1 : -1;
    case "low": return result >= 1 && result <= 18 ? 1 : -1;
    case "high": return result >= 19 ? 1 : -1;
    case "dozen1": return result >= 1 && result <= 12 ? 2 : -1;
    case "dozen2": return result >= 13 && result <= 24 ? 2 : -1;
    case "dozen3": return result >= 25 ? 2 : -1;
    case "col1": return nz && result % 3 === 1 ? 2 : -1;
    case "col2": return nz && result % 3 === 2 ? 2 : -1;
    case "col3": return nz && result % 3 === 0 ? 2 : -1;
    default: return -1;
  }
}

export const totalOf = (bets) => bets.reduce((s, b) => s + b.amount, 0);

/** Returns a new bets array with `amount` added to the matching spot. */
export function addBet(bets, type, value, amount) {
  if (!BET_TYPES.includes(type)) throw new Error(`Unknown bet type: ${type}`);
  const v = type === "straight" ? value : null;
  const idx = bets.findIndex((b) => b.type === type && b.value === v);
  if (idx < 0) return [...bets, { type, value: v, amount }];
  const copy = [...bets];
  copy[idx] = { ...copy[idx], amount: copy[idx].amount + amount };
  return copy;
}

/** Uniform pocket draw. `rng` must return [0,1). */
export function drawPocket(rng = Math.random) {
  return WHEEL_ORDER[Math.min(POCKETS - 1, Math.floor(rng() * POCKETS))];
}

/** Settles bets against a result. `returned` includes original stakes of winning bets. */
export function settle(bets, result) {
  const wagered = totalOf(bets);
  const returned = bets.reduce((sum, b) => {
    const m = payoutFor(b, result);
    return sum + (m > 0 ? b.amount * (m + 1) : 0);
  }, 0);
  return { result, color: numColor(result), wagered, returned, net: returned - wagered };
}

/** Wheel rotation (deg) that lands `result` under a top pointer, spinning forward from `current`. */
export function targetRotation(current, result, rng = Math.random) {
  const idx = WHEEL_ORDER.indexOf(result);
  const jitter = (rng() - 0.5) * SECTOR * 0.6;
  const extraSpins = 6 + Math.floor(rng() * 3);
  const base = current - (((current % 360) + 360) % 360);
  return base + extraSpins * 360 - idx * SECTOR - jitter;
}
