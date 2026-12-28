"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRules, getState, setState, addStrike, setRules } from "@/lib/storage";
import { canUnlock, isCooldownActive, cooldownRemainingMs, tradesLeft, resetDailyIfNeeded } from "@/lib/logic";
import { Rules, AppState } from "@/lib/types";

export default function Guard() {
  const router = useRouter();
  const [rules, setLocalRules] = useState<Rules | null>(null);
  const [state, setLocalState] = useState<AppState | null>(null);
  const [gates, setGates] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [fear, setFear] = useState(5);
  const [breakOpen, setBreakOpen] = useState(false);
  const [breakText, setBreakText] = useState("");
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertMin, setAlertMin] = useState(10);
  const [alertGate, setAlertGate] = useState(2);

  useEffect(() => {
    const r = getRules();
    if (!r) { router.replace("/onboarding"); return; }
    const s = resetDailyIfNeeded(getState());
    setState(s);
    setLocalRules(r);
    setLocalState(s);
    const t = setInterval(() => setLocalState({ ...s }), 1000);
    return () => clearInterval(t);
  }, [router]);

  // Trigger alert timer
  useEffect(() => {
    if (!state?.triggerAlertUntil) return;
    const check = () => {
      if (Date.now() >= new Date(state.triggerAlertUntil!).getTime()) {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("⏰ Fearless", {
            body: "Check your chart. Is your gate ready yet?",
          });
        }
        const s: AppState = { ...state, triggerAlertUntil: null, triggerAlertGate: null, triggerAlertNote: null };
        setState(s);
        setLocalState(s);
      }
    };
    const t = setInterval(check, 5000);
    return () => clearInterval(t);
  }, [state?.triggerAlertUntil]);

  if (!rules || !state) return <div className="p-6">Loading…</div>;

  const unlocked = canUnlock(rules, state, gates);
  const cooldownMs = cooldownRemainingMs(state);
  const left = tradesLeft(rules, state);
  const yesCount = gates.filter(Boolean).length;
  const alertActive = state.triggerAlertUntil
    ? new Date(state.triggerAlertUntil).getTime() > Date.now()
    : false;
  const alertRemainMs = state.triggerAlertUntil
    ? Math.max(0, new Date(state.triggerAlertUntil).getTime() - Date.now())
    : 0;

  function toggleGate(i: 0 | 1 | 2) {
    const g = [...gates] as [boolean, boolean, boolean];
    g[i] = !g[i];
    setGates(g);
  }

  function confirmBreak() {
    const required = "I know I am breaking my rule and I accept I may blow my account.";
    if (breakText.trim() !== required) return;
    const r: Rules = {
      ...rules!,
      weeklyStrikes: rules!.weeklyStrikes + 1,
      cleanTradeCount: 0,
      level: Math.max(0, rules!.level - 1),
      confidenceScore: Math.max(0, rules!.confidenceScore - 10),
    };
    setRules(r);
    addStrike({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      reason: "Break The Lock",
      levelBefore: rules!.level,
      levelAfter: r.level,
    });
    setLocalRules(r);
    setBreakOpen(false);
    router.push("/journal?fear=" + fear + "&breaklock=1");
  }

  function startAlert() {
    const until = new Date(Date.now() + alertMin * 60000).toISOString();
    const s: AppState = {
      ...state!,
      triggerAlertUntil: until,
      triggerAlertGate: alertGate,
    };
    setState(s);
    setLocalState(s);
    setAlertOpen(false);
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }

  function cancelAlert() {
    const s: AppState = { ...state!, triggerAlertUntil: null, triggerAlertGate: null, triggerAlertNote: null };
    setState(s);
    setLocalState(s);
  }

  const totalSec = Math.floor(cooldownMs / 1000);
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const timeStr = hh > 0
    ? `${hh}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`
    : `${mm}:${String(ss).padStart(2, "0")}`;

  const aTotal = Math.floor(alertRemainMs / 1000);
  const aMm = Math.floor(aTotal / 60);
  const aSs = aTotal % 60;
  const alertTimeStr = `${aMm}:${String(aSs).padStart(2, "0")}`;

  return (
    <div className="p-6 pb-24 max-w-md mx-auto">
      <h1 className="text-2xl font-bold">🛡 Sniper Lock</h1>
      <p className="text-zinc-400 text-sm mt-1">
        Trades left: {left} / {rules.maxTrades} · Risk cap: ${rules.riskCap.toFixed(2)}
      </p>

      {isCooldownActive(state) && (
        <div className="mt-4 p-4 rounded-xl bg-amber-950 border border-amber-800 text-sm">
          ⏳ Cooldown: {timeStr} — do not revenge trade.
        </div>
      )}
      {state.dayLocked && (
        <div className="mt-4 p-4 rounded-xl bg-red-950 border border-red-800 text-sm">
          🔒 Day locked. Two losses. Close MT5. Come back tomorrow.
        </div>
      )}

      <div className="mt-6 space-y-2">
        {rules.gates.map((g, i) => (
          <button key={i} onClick={() => toggleGate(i as 0 | 1 | 2)}
            className={`w-full p-4 rounded-xl text-left border ${gates[i] ? "bg-emerald-900 border-emerald-600" : "bg-zinc-900 border-zinc-800"}`}>
            <div className="text-xs text-zinc-400">Gate {i + 1}</div>
            <div className="font-medium mt-1">{g}</div>
            <div className="text-right text-xs mt-1">{gates[i] ? "YES" : "NO"}</div>
          </button>
        ))}
      </div>

      {unlocked ? (
        <div className="mt-6 p-5 rounded-2xl bg-emerald-900 border border-emerald-600">
          <div className="text-xl font-bold">✅ UNLOCKED</div>
          <div className="text-sm mt-1">0.01 lot. Risk ${rules.riskCap.toFixed(2)}. {rules.tpRatio} only.</div>
          <div className="text-sm mt-2 italic text-emerald-200">You&apos;ve done the work. You may take this trade.</div>

          <div className="mt-4">
            <label className="text-xs text-zinc-200">Fear Check: {fear}/10</label>
            <input type="range" min={1} max={10} value={fear} onChange={e => setFear(+e.target.value)} className="w-full" />
            <div className="text-xs mt-1 text-zinc-200">
              {fear >= 8 ? "😰 Sit out. Backtest. There will be another setup." :
               fear >= 4 ? "🙂 Risk is small. You can handle this." :
               "😎 Double-check your SL. Confidence kills accounts."}
            </div>
          </div>

          <button onClick={() => router.push(`/journal?fear=${fear}`)}
            className="mt-4 w-full py-3 rounded-xl bg-emerald-600 font-semibold">
            Log This Trade →
          </button>
        </div>
      ) : (
        <>
          {alertActive ? (
            <div className="mt-6 p-5 rounded-2xl bg-amber-950 border border-amber-700">
              <div className="text-lg font-bold">⏳ WAITING FOR TRIGGER</div>
              <div className="text-sm mt-1 text-amber-200">
                Gate {state.triggerAlertGate! + 1}: {rules.gates[state.triggerAlertGate!]}
              </div>
              <div className="text-xs mt-2 text-amber-300">Re-check in: {alertTimeStr}</div>
              <button onClick={cancelAlert}
                className="mt-3 w-full py-2 rounded-xl border border-amber-700 text-amber-300 text-xs">
                Cancel Alert
              </button>
            </div>
          ) : (
            <div className="mt-6 p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
              <div className="text-xl font-bold">🔒 LOCKED</div>
              <div className="text-sm mt-1">No trade. Close MT5.</div>
              <div className="text-xs mt-2 text-zinc-400">
                You wrote these rules when you were calm. Trust that version of you.
              </div>

              {yesCount === 2 && !state.dayLocked && !isCooldownActive(state) && left > 0 && (
                <button onClick={() => setAlertOpen(true)}
                  className="mt-4 w-full py-2 rounded-xl border border-amber-700 text-amber-300 text-sm">
                  ⏰ Set Trigger Alert (waiting for 1 gate)
                </button>
              )}

              <button onClick={() => { setBreakOpen(true); setBreakText(""); }}
                className="mt-2 w-full py-2 rounded-xl border border-red-800 text-red-400 text-sm">
                Break The Lock
              </button>
            </div>
          )}
        </>
      )}

      {/* Break The Lock modal */}
      {breakOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
          <div className="bg-zinc-900 rounded-2xl p-5 max-w-sm w-full border border-red-800">
            <div className="font-bold">🔓 Break The Lock</div>
            <p className="text-xs text-zinc-400 mt-2">
              Type exactly: <span className="text-red-400">I know I am breaking my rule and I accept I may blow my account.</span>
            </p>
            <input value={breakText} onChange={e => setBreakText(e.target.value)}
              className="mt-3 w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 text-sm" />
            <p className="text-xs text-zinc-500 mt-2">
              This will be logged as a Strike. Your Confidence Level may drop.
            </p>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setBreakOpen(false)} className="flex-1 py-2 rounded-xl bg-zinc-800">Cancel</button>
              <button onClick={confirmBreak} className="flex-1 py-2 rounded-xl bg-red-700">I accept</button>
            </div>
          </div>
        </div>
      )}

      {/* Trigger Alert modal */}
      {alertOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-6 z-50">
          <div className="bg-zinc-900 rounded-2xl p-5 max-w-sm w-full border border-amber-700">
            <div className="font-bold">⏰ Trigger Alert</div>
            <p className="text-xs text-zinc-400 mt-2">Which gate are you waiting for?</p>
            <div className="flex gap-2 mt-2">
              {[0, 1, 2].map(i => (
                <button key={i} onClick={() => setAlertGate(i)}
                  className={`flex-1 py-2 rounded-xl text-xs border ${alertGate === i ? "bg-amber-900 border-amber-600" : "bg-zinc-800 border-zinc-700"}`}>
                  Gate {i + 1}
                </button>
              ))}
            </div>

            <p className="text-xs text-zinc-400 mt-4">Remind me to check in:</p>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {[5, 10, 15, 30].map(m => (
                <button key={m} onClick={() => setAlertMin(m)}
                  className={`py-2 rounded-xl text-xs border ${alertMin === m ? "bg-amber-900 border-amber-600" : "bg-zinc-800 border-zinc-700"}`}>
                  {m}m
                </button>
              ))}
            </div>

            <div className="flex gap-2 mt-4">
              <button onClick={() => setAlertOpen(false)} className="flex-1 py-2 rounded-xl bg-zinc-800">Cancel</button>
              <button onClick={startAlert} className="flex-1 py-2 rounded-xl bg-amber-700 font-medium">Start Timer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}