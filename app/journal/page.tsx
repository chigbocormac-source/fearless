"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getRules, getState, setState, addTrade, setRules } from "@/lib/storage";
import { Trade, Emotion } from "@/lib/types";

function JournalInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const fear = +(sp.get("fear") || 5);
  const breakLock = sp.get("breaklock") === "1";
  const [result, setResult] = useState<"W" | "L">("W");
  const [emotion, setEmotion] = useState<Emotion>("Calm");
  const [entry, setEntry] = useState("");
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");

  function save() {
    const rules = getRules()!;
    const state = getState();
    const isClean = !breakLock;

    const trade: Trade = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      session: rules.session,
      pair: rules.pair,
      entry: +entry || 0,
      sl: +sl || 0,
      tp: +tp || 0,
      result,
      pnl: result === "W" ? +(rules.riskCap * 3).toFixed(2) : -rules.riskCap,
      emotion,
      fearScore: fear,
      checklistPassed: isClean,
      breakLock,
      strike: breakLock,
      levelAtTrade: rules.level,
    };
    addTrade(trade);

    const s = { ...state, tradesToday: state.tradesToday + 1 };
    if (result === "L") {
      s.lossesToday += 1;
      s.cooldownUntil = new Date(Date.now() + rules.cooldownMin * 60000).toISOString();
      if (s.lossesToday >= rules.maxLosses) s.dayLocked = true;
    }
    setState(s);

    const r = { ...rules };
    if (isClean) {
      r.cleanTradeCount += 1;
      r.confidenceScore = Math.min(100, r.confidenceScore + 2);
      if (result === "L") r.savedTotal = +(r.savedTotal + r.riskCap).toFixed(2);
      if (r.cleanTradeCount >= 10 && r.level < 1) r.level = 1;
      if (r.cleanTradeCount >= 20 && r.level < 2) r.level = 2;
      r.daysOnStreak += 1;
    } else {
      r.cleanTradeCount = 0;
      r.confidenceScore = Math.max(0, r.confidenceScore - 10);
    }
    setRules(r);

    router.replace(result === "L" ? "/guard" : "/dashboard");
  }

  return (
    <div className="p-6 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold">📓 Journal</h1>
      <p className="text-xs text-zinc-500">Fear {fear}/10 {breakLock && "· Break The Lock"}</p>

      <input placeholder="ENTRY" value={entry} onChange={e => setEntry(e.target.value)}
        className="mt-3 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800" />
      <input placeholder="SL" value={sl} onChange={e => setSl(e.target.value)}
        className="mt-2 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800" />
      <input placeholder="TP" value={tp} onChange={e => setTp(e.target.value)}
        className="mt-2 w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800" />

      <div className="flex gap-2 mt-4">
        {(["W", "L"] as const).map(r => (
          <button key={r} onClick={() => setResult(r)}
            className={`flex-1 py-3 rounded-xl font-semibold ${result === r ? (r === "W" ? "bg-emerald-700" : "bg-red-700") : "bg-zinc-900"}`}>
            {r === "W" ? "WIN" : "LOSS"}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mt-3">
        {(["Calm", "Bored", "Angry"] as const).map(e => (
          <button key={e} onClick={() => setEmotion(e)}
            className={`flex-1 py-2 rounded-xl text-sm ${emotion === e ? "bg-zinc-700" : "bg-zinc-900"}`}>
            {e}
          </button>
        ))}
      </div>

      <button onClick={save} className="mt-6 w-full py-3 rounded-xl bg-emerald-600 font-semibold">
        Save Trade
      </button>
    </div>
  );
}

export default function Journal() {
  return <Suspense fallback={<div className="p-6">Loading…</div>}><JournalInner /></Suspense>;
}