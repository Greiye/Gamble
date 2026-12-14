import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  WHEEL_ORDER, SECTOR, numColor, addBet, totalOf, drawPocket, settle, targetRotation,
} from "./engine.js";
import { styles } from "./styles.js";
import { STRATEGIES } from "./strategies.js";

const COLS = Array.from({ length: 12 }, (_, c) => [3 * c + 3, 3 * c + 2, 3 * c + 1]);
const HEX = { red: "#c62828", black: "#141414", green: "#1f7a3f" };

const WHEEL_GRADIENT = (() => {
  let cum = -SECTOR / 2;
  const stops = WHEEL_ORDER.map((n) => {
    const s = `${HEX[numColor(n)]} ${cum}deg ${cum + SECTOR}deg`;
    cum += SECTOR;
    return s;
  });
  return `conic-gradient(${stops.join(",")})`;
})();

/**
 * Roulette game module.
 *
 * Props (all optional):
 *  initialBankroll  number   Skip the setup screen and start with this bankroll.
 *  currency         string   Symbol shown before amounts. Default "$".
 *  chipValues       number[] Default [1, 5, 25, 100].
 *  spinMs           number   Spin animation length. Default 4200.
 *  rng              () => [0,1)  Random source (inject a seeded RNG for tests/replays).
 *  initialStats     { goalMet, busted }  Seed the session counters (persist via onExit).
 *  onBankrollChange (bankroll: number) => void   Cash in hand (excludes chips on the table).
 *  onSpin           (settlement) => void          { result, color, wagered, returned, net, bankroll }
 *  onExit           (summary) => void             Fired on Leave. See README.
 *  exitMode         "setup" | "none"  After Leave: return to setup screen (default) or render nothing.
 *  style, className  Applied to the root element. Root fills its parent (100% x 100%).
 */
export default function Roulette({
  initialBankroll,
  currency = "$",
  chipValues = [1, 5, 25, 100],
  spinMs = 4200,
  rng = Math.random,
  initialStats,
  onBankrollChange,
  onSpin,
  onExit,
  exitMode = "setup",
  style,
  className,
}) {
  const preset = Number(initialBankroll) > 0 ? Number(initialBankroll) : null;

  const [bankrollInput, setBankrollInput] = useState(String(preset ?? 1000));
  const [bankroll, setBankroll] = useState(preset ?? 1000);
  const [startBankroll, setStartBankroll] = useState(preset ?? 1000);
  const [started, setStarted] = useState(preset !== null);
  const [exited, setExited] = useState(false);
  const [chip, setChip] = useState(chipValues[Math.min(1, chipValues.length - 1)]);
  const [bets, setBets] = useState([]);
  const [lastBets, setLastBets] = useState([]);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [spins, setSpins] = useState(0);
  const [goal, setGoal] = useState(null);
  const [goalInput, setGoalInput] = useState("100");
  const [tab, setTab] = useState("table");
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState({ goalMet: 0, busted: 0, ...initialStats });

  const timerRef = useRef(null);
  const cb = useRef({});
  cb.current = { onBankrollChange, onSpin, onExit };

  useEffect(() => () => clearTimeout(timerRef.current), []);
  useEffect(() => {
    if (started) cb.current.onBankrollChange?.(bankroll);
  }, [bankroll, started]);

  const fmt = (v) => `${currency}${v.toFixed(2)}`;
  const totalWagered = totalOf(bets);
  const netProfit = bankroll + totalWagered - startBankroll;
  const minChip = Math.min(...chipValues);
  const busted = !spinning && bankroll + totalWagered < minChip;
  const goalPct = goal ? Math.max(0, Math.min(100, (netProfit / goal) * 100)) : 0;
  const goalReached = goal !== null && netProfit >= goal;

  function placeBet(type, value = null) {
    if (spinning) return;
    if (chip > bankroll) return setMessage("Not enough balance for that chip size.");
    setBankroll((b) => b - chip);
    setBets((prev) => addBet(prev, type, value, chip));
    setMessage("");
  }

  function repeatBet() {
    if (spinning || lastBets.length === 0) return;
    const cost = totalOf(lastBets);
    if (cost > bankroll) return setMessage("Not enough balance to repeat that bet.");
    setBankroll((b) => b - cost);
    setBets((prev) => lastBets.reduce((acc, b) => addBet(acc, b.type, b.value, b.amount), prev));
    setMessage("");
  }

  function clearBets() {
    if (spinning) return;
    setBankroll((b) => b + totalWagered);
    setBets([]);
  }

  function spin() {
    if (spinning) return;
    if (bets.length === 0) return setMessage("Place at least one bet first.");
    const placed = bets;
    const result = drawPocket(rng);
    setSpinning(true);
    setMessage("");
    setRotation((r) => targetRotation(r, result, rng));

    timerRef.current = setTimeout(() => {
      const s = settle(placed, result);
      const newBankroll = bankroll + s.returned; // bankroll already excludes `placed`
      setBankroll(newBankroll);
      setLastResult(result);
      setHistory((h) => [result, ...h].slice(0, 14));
      setLastBets(placed);
      setBets([]);
      setSpins((n) => n + 1);
      setSpinning(false);
      setMessage(
        s.net > 0
          ? `${result} (${s.color}) — won ${fmt(s.returned)}, net +${fmt(s.net)}.`
          : s.returned > 0
            ? `${result} (${s.color}) — returned ${fmt(s.returned)}, net -${fmt(-s.net)}.`
            : `${result} (${s.color}) — no hits.`
      );
      cb.current.onSpin?.({ ...s, bankroll: newBankroll });
    }, spinMs);
  }

  function startSession() {
    const val = parseFloat(bankrollInput);
    if (!(val > 0)) return;
    setBankroll(val);
    setStartBankroll(val);
    setStarted(true);
  }

  function leaveGame() {
    if (spinning) return;
    const finalBankroll = bankroll + totalWagered; // chips on the table are returned
    const net = finalBankroll - startBankroll;
    const goalMet = goal !== null && net >= goal;
    const wentBust = !goalMet && finalBankroll < minChip;
    const nextStats = {
      goalMet: stats.goalMet + (goalMet ? 1 : 0),
      busted: stats.busted + (wentBust ? 1 : 0),
    };
    setStats(nextStats);
    cb.current.onExit?.({
      startBankroll, finalBankroll, net, goal, goalMet, busted: wentBust, spins, stats: nextStats,
    });
    setStarted(false);
    setBets([]);
    setLastBets([]);
    setHistory([]);
    setLastResult(null);
    setMessage("");
    setGoal(null);
    setSpins(0);
    setTab("table");
    if (exitMode === "none") setExited(true);
  }

  function setGoalFromInput() {
    const val = parseFloat(goalInput);
    if (val > 0) setGoal(val);
  }

  const isBetActive = (type, value = null) => bets.some((b) => b.type === type && b.value === value);
  const amountOn = (type, value = null) => bets.find((b) => b.type === type && b.value === value)?.amount;

  const wheelLabels = useMemo(
    () =>
      WHEEL_ORDER.map((n, i) => (
        <div
          key={i}
          style={{
            position: "absolute", top: "50%", left: "50%", width: "50%", height: 0,
            // -90: CSS rotate() starts at 3 o'clock, conic-gradient starts at 12 o'clock
            transform: `rotate(${i * SECTOR - 90}deg)`,
            transformOrigin: "0 0",
          }}
        >
          <div
            style={{
              position: "absolute", right: 4, top: 0, transform: "translateY(-50%)", lineHeight: 1,
              fontSize: 8, fontWeight: 700, color: "#fff",
              textShadow: "0 0 2px #000, 0 0 2px #000", fontFamily: "'Courier New', monospace",
            }}
          >
            {n}
          </div>
        </div>
      )),
    []
  );

  if (exited) return null;

  const rootProps = { className };

  if (!started) {
    return (
      <div {...rootProps} style={{ ...styles.page, ...style }}>
        <div style={styles.setupCard}>
          <div style={styles.setupEyebrow}>SESSION SETUP</div>
          <h1 style={styles.setupTitle}>Table Stakes</h1>
          <p style={styles.setupSub}>
            European wheel, 37 pockets, single zero. True uniform odds — rotate your phone
            sideways for the table.
          </p>
          <label style={styles.label}>Starting bankroll ({currency})</label>
          <input
            style={styles.input}
            type="number"
            min="1"
            value={bankrollInput}
            onChange={(e) => setBankrollInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && startSession()}
          />
          <button style={styles.primaryBtn} onClick={startSession}>Sit Down</button>
          <div style={styles.oddsNote}>
            Straight 35:1 · Dozens/Columns 2:1 · Even-money bets 1:1 · House edge 2.70%
          </div>
          {(stats.goalMet > 0 || stats.busted > 0) && (
            <div style={styles.counterRow}>
              <div style={styles.counterBox}>
                <div style={styles.counterNum}>{stats.goalMet}</div>
                <div style={styles.counterLabel}>LEFT ON GOAL</div>
              </div>
              <div style={styles.counterBox}>
                <div style={styles.counterNum}>{stats.busted}</div>
                <div style={styles.counterLabel}>BUSTED OUT</div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div {...rootProps} style={{ ...styles.landscapeRoot, ...style }}>
      <div style={styles.leftCol}>
        <div style={styles.topBar}>
          <div>
            <div style={styles.balanceLabel}>BALANCE</div>
            <div style={styles.balanceValue}>{fmt(bankroll)}</div>
          </div>
          <button style={styles.resetBtn} onClick={leaveGame} disabled={spinning}>Leave</button>
        </div>

        <div style={styles.wheelZone}>
          <div style={styles.pointer} />
          <div
            style={{
              ...styles.wheel,
              background: WHEEL_GRADIENT,
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? `transform ${spinMs / 1000}s cubic-bezier(0.15,0.85,0.25,1)` : "none",
            }}
          >
            {wheelLabels}
            <div style={styles.hub} />
          </div>
        </div>

        {lastResult !== null && (
          <div style={styles.resultRow}>
            <span style={{ ...styles.resultChip, background: HEX[numColor(lastResult)] }}>{lastResult}</span>
            <div style={styles.history}>
              {history.map((h, i) => (
                <span key={i} style={{ ...styles.histDot, background: HEX[numColor(h)] }}>{h}</span>
              ))}
            </div>
          </div>
        )}

        <div style={styles.chipRow}>
          {chipValues.map((v) => (
            <button
              key={v}
              onClick={() => setChip(v)}
              style={{
                ...styles.chipBtn,
                outline: chip === v ? "2px solid #d4af6a" : "none",
                opacity: v > bankroll ? 0.4 : 1,
              }}
            >
              {currency}{v}
            </button>
          ))}
        </div>

        <div style={styles.wageredRow}>
          <span style={styles.balanceLabel}>ON TABLE</span>
          <span style={styles.wageredValue}>{fmt(totalWagered)}</span>
        </div>

        <div style={styles.actionRow}>
          <button style={styles.clearBtn} onClick={clearBets} disabled={spinning || bets.length === 0}>Clear</button>
          <button style={styles.repeatBtn} onClick={repeatBet} disabled={spinning || lastBets.length === 0}>Repeat Bet</button>
        </div>
        <button style={styles.spinBtn} onClick={spin} disabled={spinning || bets.length === 0}>
          {spinning ? "Spinning…" : "Spin"}
        </button>
        {message && <div style={styles.message}>{message}</div>}
        {busted && <div style={styles.bustNote}>Out of chips — Leave to end the session.</div>}

        <div style={styles.goalBox}>
          <div style={styles.balanceLabel}>GOAL TRACKER</div>
          {goal === null ? (
            <div style={styles.goalSetRow}>
              <input
                style={styles.goalInput}
                type="number"
                min="1"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && setGoalFromInput()}
              />
              <button style={styles.goalSetBtn} onClick={setGoalFromInput}>Set</button>
            </div>
          ) : (
            <>
              <div style={styles.goalNums}>
                <span style={{ color: netProfit >= 0 ? "#8fd19e" : "#e07a6f" }}>
                  {netProfit >= 0 ? "+" : "-"}{fmt(Math.abs(netProfit))}
                </span>
                <span style={{ color: "#8a8270" }}> / {fmt(goal)}</span>
              </div>
              <div style={styles.goalBarTrack}>
                <div
                  style={{
                    ...styles.goalBarFill,
                    width: `${goalPct}%`,
                    background: goalReached ? "#8fd19e" : "#d4af6a",
                  }}
                />
              </div>
              {goalReached && <div style={styles.goalHit}>Goal reached — consider walking.</div>}
              <button style={styles.goalClearBtn} onClick={() => setGoal(null)}>Change goal</button>
            </>
          )}
        </div>
      </div>

      <div style={styles.rightCol}>
        <div style={styles.tabRow}>
          {["table", "strategies"].map((t) => (
            <button
              key={t}
              style={{ ...styles.tabBtn, ...(tab === t ? styles.tabBtnActive : {}) }}
              onClick={() => setTab(t)}
            >
              {t === "table" ? "Table" : "Strategies"}
            </button>
          ))}
        </div>
        {tab === "strategies" ? (
          <StrategiesTab />
        ) : (
          <TableTab placeBet={placeBet} isBetActive={isBetActive} amountOn={amountOn} />
        )}
      </div>
    </div>
  );
}

function TableTab({ placeBet, isBetActive, amountOn }) {
  const Outside = ({ label, type, color, mini }) => (
    <div
      onClick={() => placeBet(type)}
      style={{
        ...styles.outsideCell,
        ...(mini ? styles.outsideCellMini : {}),
        outline: isBetActive(type) ? "2px solid #d4af6a" : "1px solid #3a2a1a",
        background: color || "#0f3d24",
      }}
    >
      {label}
      {amountOn(type) && <div style={styles.marker}>{amountOn(type)}</div>}
    </div>
  );

  const straight = (n, extra) => (
    <div key={n} onClick={() => placeBet("straight", n)} style={extra}>
      {n}
      {amountOn("straight", n) && <div style={styles.marker}>{amountOn("straight", n)}</div>}
    </div>
  );

  return (
    <>
      <div style={styles.tableWrap}>
        {straight(0, styles.zeroCell)}
        <div style={styles.grid12}>
          {COLS.map((col, ci) => (
            <div key={ci} style={styles.gridCol}>
              {col.map((n) => straight(n, { ...styles.numCell, background: HEX[numColor(n)] }))}
            </div>
          ))}
        </div>
        <div style={styles.colBetStack}>
          <Outside label="2:1" type="col3" mini />
          <Outside label="2:1" type="col2" mini />
          <Outside label="2:1" type="col1" mini />
        </div>
      </div>
      <div style={styles.outsideGrid}>
        <Outside label="1st 12" type="dozen1" />
        <Outside label="2nd 12" type="dozen2" />
        <Outside label="3rd 12" type="dozen3" />
      </div>
      <div style={styles.outsideGrid6}>
        <Outside label="1-18" type="low" />
        <Outside label="Even" type="even" />
        <Outside label="Red" type="red" color={HEX.red} />
        <Outside label="Black" type="black" color={HEX.black} />
        <Outside label="Odd" type="odd" />
        <Outside label="19-36" type="high" />
      </div>
    </>
  );
}

function StrategiesTab() {
  return (
    <div style={styles.stratWrap}>
      <div style={styles.stratNote}>
        No betting system changes the per-spin edge (2.70% European, house keeps it on every spin
        independent of bet size). These only reshape variance — how wins and losses are distributed
        over a session.
      </div>
      {STRATEGIES.map((s) => (
        <div key={s.name} style={styles.stratCard}>
          <div style={styles.stratName}>{s.name}</div>
          <div style={styles.stratDesc}>{s.desc}</div>
        </div>
      ))}
    </div>
  );
}
