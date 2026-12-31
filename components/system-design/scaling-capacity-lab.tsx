"use client";

import { useState } from "react";

const DEFAULTS = {
  load: 700,
  rate: 200,
  count: 4,
  pool: 20,
  down: false,
  surge: false,
};

const CONNECTION_BUDGET = 80;

export function ScalingCapacityLab() {
  const [load, setLoad] = useState(DEFAULTS.load);
  const [rate, setRate] = useState(DEFAULTS.rate);
  const [count, setCount] = useState(DEFAULTS.count);
  const [pool, setPool] = useState(DEFAULTS.pool);
  const [down, setDown] = useState(DEFAULTS.down);
  const [surge, setSurge] = useState(DEFAULTS.surge);

  const live = Math.max(0, count - (down ? 1 : 0));
  const totalPools = count + (surge ? 1 : 0);
  const available = live * rate;
  const slack = available - load;
  const limitPerPool = Math.floor(CONNECTION_BUDGET / totalPools);
  const needed = Math.ceil(load / rate) + 1;
  const possibleConnections = totalPools * pool;
  const overBudget = possibleConnections > CONNECTION_BUDGET;
  const meterPct = Math.min(100, Math.round((available / load) * 100));

  function handleReset() {
    setLoad(DEFAULTS.load);
    setRate(DEFAULTS.rate);
    setCount(DEFAULTS.count);
    setPool(DEFAULTS.pool);
    setDown(DEFAULTS.down);
    setSurge(DEFAULTS.surge);
  }

  return (
    <section
      aria-labelledby="scaling-lab-title"
      className="not-prose my-8 rounded-2xl border border-border bg-[#1A1C24] p-5 text-[#FFFAF0] shadow-md sm:p-7"
    >
      <p className="mb-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#FFC94F]">
        PANDABYTE / CAPACITY LAB
      </p>
      <h3
        id="scaling-lab-title"
        className="text-xl font-bold tracking-tight text-white sm:text-2xl"
      >
        Can the shop survive a failure?
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[#E2E6F1]">
        Start with four instances. Switch one off, then add capacity. Watch what
        happens to the connection budget.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid grid-cols-[1fr_auto] items-center gap-1.5 text-sm font-semibold text-[#FFFAF0]">
          <span>Peak requests per second</span>
          <output className="font-mono font-bold tabular-nums text-[#FFC94F]">
            {load.toLocaleString()}
          </output>
          <input
            type="range"
            min={100}
            max={1600}
            step={50}
            value={load}
            onChange={(e) => setLoad(Number(e.target.value))}
            className="col-span-2 h-6 w-full cursor-pointer accent-[#FFD15A]"
          />
        </label>

        <label className="grid grid-cols-[1fr_auto] items-center gap-1.5 text-sm font-semibold text-[#FFFAF0]">
          <span>RPS per instance</span>
          <output className="font-mono font-bold tabular-nums text-[#FFC94F]">
            {rate.toLocaleString()}
          </output>
          <input
            type="range"
            min={50}
            max={500}
            step={25}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="col-span-2 h-6 w-full cursor-pointer accent-[#FFD15A]"
          />
        </label>

        <label className="grid grid-cols-[1fr_auto] items-center gap-1.5 text-sm font-semibold text-[#FFFAF0]">
          <span>Instances deployed</span>
          <output className="font-mono font-bold tabular-nums text-[#FFC94F]">
            {count}
          </output>
          <input
            type="range"
            min={1}
            max={12}
            step={1}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="col-span-2 h-6 w-full cursor-pointer accent-[#FFD15A]"
          />
        </label>

        <label className="grid grid-cols-[1fr_auto] items-center gap-1.5 text-sm font-semibold text-[#FFFAF0]">
          <span>Pool limit per instance</span>
          <output className="font-mono font-bold tabular-nums text-[#FFC94F]">
            {pool}
          </output>
          <input
            type="range"
            min={1}
            max={30}
            step={1}
            value={pool}
            onChange={(e) => setPool(Number(e.target.value))}
            className="col-span-2 h-6 w-full cursor-pointer accent-[#FFD15A]"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-6">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#FFFAF0]">
          <input
            type="checkbox"
            checked={down}
            onChange={(e) => setDown(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-[#FFC94F]"
          />
          <span>Take one instance offline</span>
        </label>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#FFFAF0]">
          <input
            type="checkbox"
            checked={surge}
            onChange={(e) => setSurge(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-[#FFC94F]"
          />
          <span>Budget for one extra rollout instance</span>
        </label>
      </div>

      <div
        aria-live="polite"
        className="mt-5 border-t border-[#545863] pt-4 text-sm"
      >
        <p className="font-mono font-bold text-[#FFC94F]">
          {live} online · {available.toLocaleString()} RPS capacity
        </p>

        <div
          aria-hidden="true"
          className="mt-2 h-3.5 w-full overflow-hidden rounded-lg bg-[#43495A]"
        >
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${meterPct}%`,
              backgroundColor: slack < 0 ? "#FF9981" : "#78E6BD",
            }}
          />
        </div>

        <p className="mt-2.5 text-[#E2E6F1]">
          {slack < 0
            ? `Short by ${(-slack).toLocaleString()} RPS.`
            : slack === 0
              ? "Exactly at capacity. No headroom."
              : `${slack.toLocaleString()} RPS spare.`}{" "}
          To survive one loss, deploy at least {needed} instances.
          {needed > 12 ? " This exceeds the slider range." : ""}
        </p>

        <p
          className={`mt-3 font-mono font-bold ${
            overBudget ? "text-[#FF9981]" : "text-[#FFC94F]"
          }`}
        >
          {possibleConnections.toLocaleString()} possible connections /{" "}
          {CONNECTION_BUDGET} allowed
        </p>
        <p className="mt-1 text-[#E2E6F1]">
          {overBudget
            ? `Over budget by ${(possibleConnections - CONNECTION_BUDGET).toLocaleString()}. `
            : "Within budget. "}
          {totalPools} pools allow at most {limitPerPool} connections each.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg bg-[#FFC94F] px-4 py-2 text-sm font-bold text-[#17150E] transition-colors hover:bg-[#FFD873] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#84C2FF]"
        >
          Reset example
        </button>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#BAC7DB]">
        Assumes even traffic, independent requests and one pool per instance.
        The 80-connection budget covers all deployed instances when healthy,
        plus any rollout copy. It does not guarantee database throughput.
      </p>
    </section>
  );
}
