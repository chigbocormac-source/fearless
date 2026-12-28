"use client";
import { useEffect, useState } from "react";
import { getRules, getTrades, getState } from "@/lib/storage";
import { computeStats, projected6Months, scoreBand, tradesLeft } from "@/lib/logic";
import { Rules, Trade, AppState } from "@/lib/types";

export default function Dashboard() {
  const [rules, setRules] = useState<Rules | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [state, setLocalState] = useState<AppState | null>(null);

  useEffect(() => {
    setRules(getRules());
    setTrades(getTrades());
    setLocalState(getState());
  }, []);

  if (!rules || !state) return <div className="p-6">Loading…</div>;
  const stats = computeStats(trades);
  const band = scoreBand(rules.confidenceScore);
  const ladder = [10, 100, 500, 5000];
  const cleanProgress = Math.min(100, (rules.cleanTradeCount / 10) * 100);

  return (
    <div className="p-6 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold">📊 Stats</h1>
      <p className="text-xs text-zinc-500">
        Level {rules.level} · {rules.cleanTradeCount}/10 clean trades
      </p>

      {/* Profit Lock */}
      <div className="mt-4 p-5 rounded-2xl bg-linear-to-br from-emerald-900 to-zinc-900 border border-emerald-700">
        <div className="text-xs text-emerald-400">PROFIT LOCK</div>
        <div className="text-3xl font-bold mt-1">${rules.savedTotal.toFixed(2)}</div>
        <div className="text-xs text-zinc-400">saved from bad trades</div>
        <div className="mt-3 h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, (rules.savedTotal / 100) * 100)}%` }} />
        </div>
        <div className="text-xs text-zinc-400 mt-1">
          At this pace → ${projected6Months(rules)} in 6 months
        </div>
      </div>

      {/* Confidence Score + Streak */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="text-xs text-zinc-400">CONFIDENCE</div>
          <div className="text-2xl font-bold">
            {rules.confidenceScore}<span className="text-sm text-zinc-500">/100</span>
          </div>
          <div className="text-xs mt-1">{band.emoji} {band.label}</div>
        </div>
        <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="text-xs text-zinc-400">STREAK</div>
          <div className="text-2xl font-bold">🔥 {rules.daysOnStreak}</div>
          <div className="text-xs mt-1 text-zinc-500">days clean</div>
        </div>
      </div>

      {/* Clean trades to next level */}
      <div className="mt-4 p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
        <div className="flex justify-between text-xs text-zinc-400">
          <span>NEXT LEVEL (L{rules.level + 1})</span>
          <span>{rules.cleanTradeCount}/10</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full bg-emerald-500" style={{ width: `${cleanProgress}%` }} />
        </div>
        <div className="text-xs text-zinc-500 mt-1">
          {rules.cleanTradeCount >= 10
            ? "Ready to level up!"
            : `${10 - rules.cleanTradeCount} more clean trades to go.`}
        </div>
      </div>

      {/* Money Ladder */}
      <div className="mt-4 p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
        <div className="text-xs text-zinc-400">MONEY LADDER</div>
        <div className="flex justify-between text-xs mt-2">
          {ladder.map(v => (
            <span key={v} className={rules.accountSize >= v ? "text-emerald-400 font-semibold" : "text-zinc-600"}>
              ${v}
            </span>
          ))}
        </div>
        <div className="mt-2 h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full bg-emerald-500" style={{
            width: `${Math.min(100, (rules.accountSize / 5000) * 100)}%`,
          }} />
        </div>
      </div>

      {/* Small stats */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <Stat label="Win rate" value={`${stats.winRate}%`} />
        <Stat label="Total P&L" value={`$${stats.pnl}`} />
        <Stat label="Best session" value={stats.bestSession} />
        <Stat label="Trades left" value={`${tradesLeft(rules, state)}`} />
        <Stat label="Strikes" value={`${rules.weeklyStrikes}`} />
        <Stat label="Rule breaks" value={`${stats.ruleBreaks}`} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}