"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setRules, setState, today } from "@/lib/storage";
import { riskCapFor } from "@/lib/logic";
import { Rules, Market, Preset, Session, Goal } from "@/lib/types";

const PRESETS: Record<string, [string, string, string]> = {
  "Sniper Lock V3.4": ["H1 bias aligned?", "M15 at Ceiling/Floor?", "M5 Sweep + CHoCH?"],
  "Trend Pullback": ["Daily trend aligned?", "At 9/21 EMA pullback?", "Engulfing confirmation?"],
  "Sweep + CHoCH": ["H1 bias?", "At key level?", "Sweep + CHoCH?"],
  "Supply/Demand": ["HTF bias?", "At fresh zone?", "Break + retest?"],
  "Custom": ["Gate 1", "Gate 2", "Gate 3"],
};

export default function Onboarding() {
  const router = useRouter();
  const [goal, setGoal] = useState<Goal>("hundred");
  const [size, setSize] = useState(10);
  const [market, setMarket] = useState<Market>("Gold");
  const [preset, setPreset] = useState<Preset>("Sniper Lock V3.4");
  const [pair, setPair] = useState("XAUUSD");
  const [session, setSession] = useState<Session>("London+NY");
  const [gates, setGates] = useState<[string, string, string]>(PRESETS["Sniper Lock V3.4"]);

  function finish() {
    const { pct, cap } = riskCapFor(size);
    const r: Rules = {
      accountSize: size, riskPct: pct, riskCap: cap,
      goal, market, preset, gates, pair, session,
      maxTrades: 2, maxLosses: 2, cooldownMin: 120, tpRatio: "1:3",
      lockedUntil: new Date(Date.now() + 7 * 864e5).toISOString(),
      level: 0, cleanTradeCount: 0, weeklyStrikes: 0,
      savedTotal: 0, daysOnStreak: 0, confidenceScore: 50,
    };
    setRules(r);
setState({
  tradesToday: 0, lossesToday: 0, cooldownUntil: null,
  dayLocked: false, lastSessionDate: today(), lastStreakDate: "",
  triggerAlertUntil: null, triggerAlertGate: null, triggerAlertNote: null,
});
  }

  return (
    <div className="p-6 max-w-md mx-auto pb-24">
      <h1 className="text-3xl font-bold">Fearless</h1>
      <p className="text-zinc-400 text-sm mt-1">Stop blowing your account. Start trading like a sniper.</p>

      <label className="block mt-6 text-sm text-zinc-300">What&apos;s your goal?</label>
      <div className="mt-2 space-y-2">
        {([
          { v: "survive", t: "Survive my $10" },
          { v: "hundred", t: "Turn $10 into $100" },
          { v: "funded", t: "Pass a $5k challenge" },
        ] as const).map(o => (
          <button key={o.v} onClick={() => setGoal(o.v)}
            className={`w-full p-3 rounded-xl text-left border ${goal === o.v ? "bg-emerald-900 border-emerald-600" : "bg-zinc-900 border-zinc-800"}`}>
            {o.t}
          </button>
        ))}
      </div>

      <label className="block mt-6 text-sm text-zinc-300">Account size (USD)</label>
      <input type="number" value={size} onChange={e => setSize(+e.target.value)}
        className="mt-1 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800" />
      <p className="text-xs text-zinc-500 mt-1">
        Risk cap: ${riskCapFor(size).cap} ({(riskCapFor(size).pct * 100).toFixed(1)}% per trade). Locked weekly.
      </p>

      <label className="block mt-4 text-sm text-zinc-300">Market</label>
      <select value={market} onChange={e => setMarket(e.target.value as Market)}
        className="mt-1 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800">
        {["Gold", "Forex", "Crypto", "Indices", "Stocks", "Custom"].map(m => <option key={m}>{m}</option>)}
      </select>

      <label className="block mt-4 text-sm text-zinc-300">Strategy preset</label>
      <select value={preset}
        onChange={e => {
          const p = e.target.value as Preset;
          setPreset(p);
          setGates([...PRESETS[p]] as [string, string, string]);
        }}
        className="mt-1 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800">
        {Object.keys(PRESETS).map(p => <option key={p}>{p}</option>)}
      </select>

      <p className="mt-4 text-sm text-zinc-300">Your 3 gates</p>
      <p className="text-xs text-zinc-500 mb-2">Edit them. Locked after Sunday. The Guard enforces them exactly.</p>
      <div className="space-y-2">
        {gates.map((g, i) => (
          <input key={i} value={g}
            onChange={e => { const ng = [...gates] as [string, string, string]; ng[i] = e.target.value; setGates(ng); }}
            className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm" />
        ))}
      </div>

      <label className="block mt-4 text-sm text-zinc-300">Pair</label>
      <input value={pair} onChange={e => setPair(e.target.value)}
        className="mt-1 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800" />

      <label className="block mt-4 text-sm text-zinc-300">Session</label>
      <select value={session} onChange={e => setSession(e.target.value as Session)}
        className="mt-1 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800">
        {["London", "NY", "Asia", "London+NY", "Any"].map(s => <option key={s}>{s}</option>)}
      </select>

      <button onClick={finish} className="mt-6 w-full py-3 rounded-xl bg-emerald-600 font-semibold">
        Lock My Rules →
      </button>
      <p className="text-xs text-zinc-500 mt-2 text-center">
        No login. No password. No BVN. Your data stays on this device.
      </p>
    </div>
  );
}