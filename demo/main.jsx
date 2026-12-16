import React from "react";
import { createRoot } from "react-dom/client";
import Roulette from "../src/index.js";

// ?ms=400 for fast spins. Events are logged to window.__events for e2e checks.
const log = (k) => (v) => (window.__events ||= []).push([k, v]);
const spinMs = Number(new URLSearchParams(location.search).get("ms") ?? 4200);

createRoot(document.getElementById("root")).render(
  <Roulette spinMs={spinMs} onSpin={log("spin")} onExit={log("exit")} onBankrollChange={log("bank")} />
);
