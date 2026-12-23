"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Play, Sparkles, Star, Users, Globe } from "lucide-react";
import { IslandCanvas } from "./island-canvas";
import { ControlDock } from "./control-dock";
import { SandboxDrawer } from "./sandbox-drawer";
import { ISLAND_LESSONS, type IslandLesson } from "./lesson-data";

export function PandaIslandHero() {
  const reducedMotion = Boolean(useReducedMotion());
  const [autoRotate, setAutoRotate] = useState(!reducedMotion);
  const [topView, setTopView] = useState(false);
  const [muted, setMuted] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [jumpTrigger, setJumpTrigger] = useState(0);
  const [hoveredLesson, setHoveredLesson] = useState<IslandLesson | null>(null);
  const [activeLesson, setActiveLesson] = useState<IslandLesson>(ISLAND_LESSONS.laptop);
  const [xpToast, setXpToast] = useState<number | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.code === "Space" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        setJumpTrigger((n) => n + 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSelectLesson(lesson: IslandLesson) {
    setActiveLesson(lesson);
    setEditorOpen(true);
  }

  function handleRunSuccess(xp: number) {
    setIsCelebrating(true);
    setXpToast(xp);
    setTimeout(() => setIsCelebrating(false), 2200);
    setTimeout(() => setXpToast(null), 2600);
  }

  return (
    <div className="relative overflow-hidden bg-[#F7F5F0] text-[#1E293B]">
      {/* Floating / Sticky Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B]/10 bg-[#FAF9F6]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7A9B76] text-lg text-white shadow-sm">
              🐼
            </span>
            <span className="text-sm font-bold tracking-tight text-[#1E293B] sm:text-base">
              Pandas Coding School
            </span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-[#1E293B]/10 bg-white/80 p-1 shadow-xs lg:flex">
            {[
              { label: "Courses", href: "/blog" },
              { label: "Interactive Island", href: "#island" },
              { label: "Sandbox", href: "/playground" },
              { label: "For Kids", href: "/challenges" },
              { label: "Pricing", href: "/newsletter" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#2F4858] transition hover:bg-[#F7F5F0] hover:text-[#1E293B]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/newsletter"
              className="hidden rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#2F4858] transition hover:bg-white sm:inline-flex"
            >
              Log In
            </Link>
            <button
              onClick={() => setEditorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#7A9B76] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6E8F6B]"
            >
              Start Coding Free
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split Layout */}
      <section
        id="island"
        className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16"
      >
        {/* Left Column */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.25, 1, 0.5, 1] }}
          className="lg:col-span-5"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#7A9B76]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2F4858] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#7A9B76]" />
            Interactive 3D Coding Platform
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#1E293B] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
            Learn Code.{" "}
            <span className="text-[#7A9B76]">Play in 3D.</span>{" "}
            Grow with Pandas.
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[#4A6572] sm:text-lg">
            Explore an interactive floating island where Python, JavaScript, and
            real engineering concepts come alive. Click any bamboo or code block
            to inspect and run live code.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              onClick={() => setEditorOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A6572] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#2F4858]"
            >
              Explore the Island
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/playground"
              className="inline-flex items-center gap-2 rounded-full border border-[#1E293B]/15 bg-white px-5 py-3 text-sm font-semibold text-[#1E293B] shadow-xs transition hover:bg-[#FAF9F6]"
            >
              <Play className="h-3.5 w-3.5 fill-[#7A9B76] text-[#7A9B76]" />
              Watch Demo
            </Link>
          </div>

          {/* 3 Compact Stat Pills */}
          <div className="mt-9 flex flex-wrap gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E293B]/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2F4858] shadow-xs">
              <Users className="h-3.5 w-3.5 text-[#7A9B76]" />
              45,000+ Young Coders
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E293B]/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2F4858] shadow-xs">
              <Globe className="h-3.5 w-3.5 text-[#7A9B76]" />
              12+ Interactive Worlds
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E293B]/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2F4858] shadow-xs">
              <Star className="h-3.5 w-3.5 fill-[#4ADE80] text-[#4ADE80]" />
              4.9★ Review
            </div>
          </div>
        </motion.div>

        {/* Right Column: 3D Island Stage */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 18 }}
          className="relative h-[460px] w-full rounded-3xl border border-[#1E293B]/10 bg-gradient-to-b from-[#FAF9F6] to-[#EFECE4] shadow-xl sm:h-[540px] lg:col-span-7"
        >
          <IslandCanvas
            autoRotate={autoRotate}
            topView={topView}
            isCelebrating={isCelebrating}
            jumpTrigger={jumpTrigger}
            reducedMotion={reducedMotion}
            onHoverLesson={setHoveredLesson}
            onSelectLesson={handleSelectLesson}
          />

          {/* Floating HUD Callouts */}
          <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
            <div className="rounded-full border border-[#1E293B]/10 bg-white/90 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#2F4858] shadow-sm backdrop-blur-md">
              Interactive Lesson 01
            </div>
            <div className="rounded-full border border-[#4ADE80]/40 bg-white/90 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#1E293B] shadow-sm backdrop-blur-md">
              Code Sandbox: <span className="text-[#4ADE80]">Success: 100 XP!</span>
            </div>
          </div>

          <div className="pointer-events-none absolute right-4 top-4 hidden flex-col items-end gap-2 sm:flex">
            <div className="rounded-full border border-[#1E293B]/10 bg-white/85 px-3 py-1 text-[11px] font-medium text-[#4A6572] shadow-xs backdrop-blur-md">
              Click a bamboo to inspect code
            </div>
            <div className="rounded-full border border-[#1E293B]/10 bg-white/85 px-3 py-1 font-mono text-[11px] font-medium text-[#4A6572] shadow-xs backdrop-blur-md">
              Press SPACE to jump
            </div>
          </div>

          {/* Contextual Hover Lesson Tooltip */}
          <AnimatePresence>
            {hoveredLesson && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 rounded-2xl border border-[#7A9B76]/35 bg-white/95 px-4 py-2.5 text-center shadow-lg backdrop-blur-md"
              >
                <p className="font-mono text-[11px] font-semibold text-[#7A9B76]">
                  {hoveredLesson.id}: {hoveredLesson.title} → Click to Inspect
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* +100 XP Celebration Toast */}
          <AnimatePresence>
            {xpToast && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#4ADE80] bg-[#1E293B] px-5 py-2 font-mono text-sm font-bold text-[#86EFAC] shadow-2xl"
              >
                +{xpToast} XP! 🎉
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Control Dock */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <ControlDock
              autoRotate={autoRotate}
              topView={topView}
              muted={muted}
              editorOpen={editorOpen}
              onToggleRotate={() => setAutoRotate((v) => !v)}
              onToggleTopView={() => setTopView((v) => !v)}
              onToggleMute={() => setMuted((v) => !v)}
              onToggleEditor={() => setEditorOpen((v) => !v)}
              onJump={() => setJumpTrigger((n) => n + 1)}
            />
          </div>
        </motion.div>
      </section>

      {/* Slide-in Live Code Sandbox Drawer */}
      <SandboxDrawer
        open={editorOpen}
        lesson={activeLesson}
        onClose={() => setEditorOpen(false)}
        onRunSuccess={handleRunSuccess}
      />
    </div>
  );
}
