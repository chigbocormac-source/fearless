export type Market = "Gold" | "Forex" | "Crypto" | "Indices" | "Stocks" | "Custom";
export type Preset = "Sniper Lock V3.4" | "Trend Pullback" | "Sweep + CHoCH" | "Supply/Demand" | "Custom";
export type Session = "London" | "NY" | "Asia" | "London+NY" | "Any";
export type Emotion = "Calm" | "Bored" | "Angry";
export type Goal = "survive" | "hundred" | "funded";

export interface Rules {
  accountSize: number;
  riskPct: number;
  riskCap: number;
  goal: Goal;
  market: Market;
  preset: Preset;
  gates: [string, string, string];
  pair: string;
  session: Session;
  maxTrades: number;
  maxLosses: number;
  cooldownMin: number;
  tpRatio: string;
  lockedUntil: string;
  level: number;
  cleanTradeCount: number;
  weeklyStrikes: number;
  savedTotal: number;
  daysOnStreak: number;
  confidenceScore: number;
}

export interface Trade {
  id: string;
  date: string;
  session: Session;
  pair: string;
  entry: number;
  sl: number;
  tp: number;
  result: "W" | "L";
  pnl: number;
  emotion: Emotion;
  fearScore: number;
  checklistPassed: boolean;
  breakLock: boolean;
  strike: boolean;
  note?: string;
  levelAtTrade: number;
}

export interface Strike {
  id: string;
  date: string;
  reason: string;
  levelBefore: number;
  levelAfter: number;
}

export interface AppState {
  tradesToday: number;
  lossesToday: number;
  cooldownUntil: string | null;
  dayLocked: boolean;
  lastSessionDate: string;
  lastStreakDate: string;
  triggerAlertUntil: string | null;
  triggerAlertGate: number | null;
  triggerAlertNote: string | null;
}