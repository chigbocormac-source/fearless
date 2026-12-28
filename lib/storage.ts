import { Rules, Trade, Strike, AppState } from "./types";

const KEYS = {
  rules: "fearless_rules",
  trades: "fearless_trades",
  strikes: "fearless_strikes",
  state: "fearless_state",
} as const;

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getRules(): Rules | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEYS.rules);
  return raw ? JSON.parse(raw) : null;
}
export function setRules(r: Rules) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.rules, JSON.stringify(r));
}

export function getTrades(): Trade[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(KEYS.trades);
  return raw ? JSON.parse(raw) : [];
}
export function addTrade(t: Trade) {
  if (typeof window === "undefined") return;
  const all = getTrades();
  all.push(t);
  localStorage.setItem(KEYS.trades, JSON.stringify(all));
}

export function getStrikes(): Strike[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(KEYS.strikes);
  return raw ? JSON.parse(raw) : [];
}
export function addStrike(s: Strike) {
  if (typeof window === "undefined") return;
  const all = getStrikes();
  all.push(s);
  localStorage.setItem(KEYS.strikes, JSON.stringify(all));
}

export function getState(): AppState {
  if (typeof window === "undefined") {
    return {
      tradesToday: 0, lossesToday: 0, cooldownUntil: null,
      dayLocked: false, lastSessionDate: "", lastStreakDate: "",
      triggerAlertUntil: null, triggerAlertGate: null, triggerAlertNote: null,
    };
  }
  const raw = localStorage.getItem(KEYS.state);
  if (!raw) {
    const fresh: AppState = {
      tradesToday: 0, lossesToday: 0, cooldownUntil: null,
      dayLocked: false, lastSessionDate: today(), lastStreakDate: "",
      triggerAlertUntil: null, triggerAlertGate: null, triggerAlertNote: null,
    };
    localStorage.setItem(KEYS.state, JSON.stringify(fresh));
    return fresh;
  }
  const parsed = JSON.parse(raw);
  // Backwards-compat: fill missing fields for existing users
  return {
    ...parsed,
    triggerAlertUntil: parsed.triggerAlertUntil ?? null,
    triggerAlertGate: parsed.triggerAlertGate ?? null,
    triggerAlertNote: parsed.triggerAlertNote ?? null,
  };
}
export function setState(s: AppState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEYS.state, JSON.stringify(s));
}