"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import { runCode, type RunResult } from "@/lib/runner";
import type { Language } from "@/types";

/** State for running code without tests, as in the playground and articles */
export function useRunner(eventName: string) {
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("");

  async function run(language: Language, code: string, setup?: string) {
    if (running) return;
    setRunning(true);
    setResult(null);
    setResult(await runCode({ language, code, setup, onStatus: setStatus }));
    setStatus("");
    setRunning(false);
    track(eventName, { language });
  }

  return { result, running, status, run, clear: () => setResult(null) };
}
