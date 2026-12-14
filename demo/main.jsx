import React from "react";
import { createRoot } from "react-dom/client";
import Roulette from "../src/index.js";
const log = (k) => (v) => { (window.__events ||= []).push([k, v]); };
createRoot(document.getElementById("root")).render(
  <div style={{ width: "100vw", height: "100vh" }}>
    <Roulette onSpin={log("spin")} onExit={log("exit")} onBankrollChange={log("bank")}
      spinMs={Number(new URLSearchParams(location.search).get("ms") ?? 4200)} />
  </div>
);
