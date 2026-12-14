// Reference content for the Strategies tab.
export const STRATEGIES = [
  {
    name: "Flat betting",
    desc: "Same stake every spin regardless of outcome. Lowest variance, slowest bleed toward the 2.70% edge. Best for extending session length on a fixed bankroll.",
  },
  {
    name: "Martingale",
    desc: "Double the bet after every loss on an even-money spot; reset to base after a win. Recovers prior losses plus one unit — but a single losing streak (table max or bankroll limit) wipes you out. EV is still negative; this only reshapes variance into 'small frequent wins, rare catastrophic loss.'",
  },
  {
    name: "Reverse Martingale (Paroli)",
    desc: "Double the bet after a win, reset after a loss. Caps downside at one unit per sequence but caps upside too. Popular for 'let it ride' streak-chasing; does not change the underlying edge.",
  },
  {
    name: "D'Alembert",
    desc: "Increase bet by one unit after a loss, decrease by one unit after a win. Gentler progression than Martingale, smaller swings, still cannot overcome house edge — just slower ruin.",
  },
  {
    name: "Fibonacci",
    desc: "Bet sizes follow the Fibonacci sequence; step forward on a loss, step back two on a win. Slower escalation than Martingale but same structural flaw: a long losing streak forces bet sizes past what bankroll or table limits allow.",
  },
  {
    name: "James Bond",
    desc: "Fixed unit split across high numbers, a dozen, and zero to cover most of the board in one placement. Covers more outcomes per spin but the weighted payout still nets to the same negative EV.",
  },
];

