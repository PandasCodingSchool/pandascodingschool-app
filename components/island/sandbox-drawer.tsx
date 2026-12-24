"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, X, Sparkles, Terminal } from "lucide-react";
import type { IslandLesson } from "./lesson-data";

interface SandboxDrawerProps {
  open: boolean;
  lesson: IslandLesson;
  onClose: () => void;
  onRunSuccess: (xp: number) => void;
}

export function SandboxDrawer({
  open,
  lesson,
  onClose,
  onRunSuccess,
}: SandboxDrawerProps) {
  const [code, setCode] = useState(lesson.snippet);
  const [output, setOutput] = useState<string | null>(null);
  const [prevLessonId, setPrevLessonId] = useState(lesson.id);

  if (lesson.id !== prevLessonId) {
    setPrevLessonId(lesson.id);
    setCode(lesson.snippet);
    setOutput(null);
  }

  function handleRun() {
    setOutput(`>> Success! Executed ${lesson.id} (+${lesson.xp} XP)`);
    onRunSuccess(lesson.xp);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 40 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="fixed right-4 top-24 z-40 w-[calc(100%-2rem)] max-w-md rounded-3xl border border-[#1E293B]/10 bg-white/95 p-5 shadow-2xl backdrop-blur-xl sm:right-6"
        >
          <div className="flex items-center justify-between border-b border-[#1E293B]/10 pb-3">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7A9B76]">
                {lesson.id} • {lesson.tag}
              </span>
              <h3 className="text-base font-bold text-[#1E293B]">
                {lesson.title}
              </h3>
            </div>
            <button
              onClick={onClose}
              aria-label="Close code editor"
              className="rounded-full p-1.5 text-[#4A6572] transition hover:bg-[#F7F5F0] hover:text-[#1E293B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2.5 text-xs text-[#4A6572]">{lesson.description}</p>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={5}
            spellCheck={false}
            className="mt-3 w-full rounded-2xl border border-[#1E293B]/15 bg-[#1E293B] p-3.5 font-mono text-xs leading-relaxed text-[#86EFAC] focus:border-[#7A9B76] focus:outline-none"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              onClick={handleRun}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A6572] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2F4858]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Run Code
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#86EFAC]/25 px-3 py-1 font-mono text-[11px] font-semibold text-[#2F4858]">
              <Sparkles className="h-3 w-3 text-[#4ADE80]" />
              +{lesson.xp} XP
            </span>
          </div>

          <AnimatePresence>
            {output && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 flex items-center gap-2 rounded-xl border border-[#4ADE80]/40 bg-[#86EFAC]/15 px-3.5 py-2.5 font-mono text-xs font-semibold text-[#1E293B]"
              >
                <Terminal className="h-3.5 w-3.5 text-[#4ADE80]" />
                {output}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
