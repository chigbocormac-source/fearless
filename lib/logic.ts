import { Rules, AppState, Trade } from "./types";

export function riskCapFor(size: number): { pct: number; cap: number } {
  if (size <= 10) return { pct: 0.03, cap: +(size * 0.03).toFixed(2) };
  if (size <= 100) return { pct: 0.01, cap: +(size * 0.01).toFixed(2) };
  return { pct: 0.005, cap: +(size * 0.005).toFixed(2) };
}

export function isCooldownActive(state: AppState): boolean {
  if (!state.cooldownUntil) return false;
  return new Date(state.cooldownUntil).getTime() > Date.now();
}

export function cooldownRemainingMs(state: AppState): number {
  if (!state.cooldownUntil) return 0;
  return Math.max(0, new Date(state.cooldownUntil).getTime() - Date.now());
}

export function tradesLeft(rules: Rules, state: AppState): number {
  return Math.max(0, rules.maxTrades - state.tradesToday);
}

export function canUnlock(rules: Rules, state: AppState, gates: [boolean, boolean, boolean]): boolean {
  if (state.dayLocked) return false;
  if (isCooldownActive(state)) return false;
  if (tradesLeft(rules, state) <= 0) return false;
  return gates.every(Boolean);
}

export function resetDailyIfNeeded(state: AppState): AppState {
  const t = new Date().toISOString().slice(0, 10);
  if (state.lastSessionDate !== t) {
    return { ...state, tradesToday: 0, lossesToday: 0, cooldownUntil: null, dayLocked: false, lastSessionDate: t };
  }
  return state;
}

export function computeStats(trades: Trade[]) {
  const total = trades.length;
  const wins = trades.filter(t => t.result === "W").length;
  const pnl = trades.reduce((s, t) => s + t.pnl, 0);
  const winRate = total ? Math.round((wins / total) * 100) : 0;

  const bySession: Record<string, { w: number; l: number }> = {};
  trades.forEach(t => {
    bySession[t.session] = bySession[t.session] || { w: 0, l: 0 };
    if (t.result === "W") bySession[t.session].w++;
    else bySession[t.session].l++;
  });
  const bestSession = Object.entries(bySession)
    .map(([s, v]) => ({ s, wr: v.w + v.l ? v.w / (v.w + v.l) : 0 }))
    .sort((a, b) => b.wr - a.wr)[0]?.s || "—";

  const ruleBreaks = trades.filter(t => !t.checklistPassed).length;
  return { total, wins, pnl: +pnl.toFixed(2), winRate, bestSession, ruleBreaks };
}

export function projected6Months(rules: Rules): number {
  const daily = rules.riskCap;
  return +(rules.savedTotal + daily * 180).toFixed(2);
}

export function scoreBand(score: number): { label: string; emoji: string } {
  if (score >= 81) return { label: "Ready", emoji: "🎯" };
  if (score >= 61) return { label: "Solid", emoji: "✅" };
  if (score >= 31) return { label: "Building", emoji: "⚠️" };
  return { label: "Fragile", emoji: "🚨" };
}