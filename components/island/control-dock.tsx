"use client";

import { RotateCw, Eye, Volume2, VolumeX, Code2, Sparkles } from "lucide-react";

interface ControlDockProps {
  autoRotate: boolean;
  topView: boolean;
  muted: boolean;
  editorOpen: boolean;
  onToggleRotate: () => void;
  onToggleTopView: () => void;
  onToggleMute: () => void;
  onToggleEditor: () => void;
  onJump: () => void;
}

export function ControlDock({
  autoRotate,
  topView,
  muted,
  editorOpen,
  onToggleRotate,
  onToggleTopView,
  onToggleMute,
  onToggleEditor,
  onJump,
}: ControlDockProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#1E293B]/10 bg-white/90 px-3 py-2 shadow-lg backdrop-blur-md">
      <button
        onClick={onToggleRotate}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
          autoRotate
            ? "bg-[#7A9B76] text-white"
            : "text-[#2F4858] hover:bg-[#F7F5F0]"
        }`}
      >
        <RotateCw className="h-3.5 w-3.5" />
        3D Rotate
      </button>

      <button
        onClick={onToggleTopView}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
          topView
            ? "bg-[#7A9B76] text-white"
            : "text-[#2F4858] hover:bg-[#F7F5F0]"
        }`}
      >
        <Eye className="h-3.5 w-3.5" />
        {topView ? "Top View" : "Iso View"}
      </button>

      <button
        onClick={onJump}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#2F4858] transition hover:bg-[#F7F5F0]"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#7A9B76]" />
        Jump (Space)
      </button>

      <button
        onClick={onToggleMute}
        aria-label={muted ? "Unmute audio" : "Mute audio"}
        className="rounded-full p-2 text-[#2F4858] transition hover:bg-[#F7F5F0]"
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>

      <button
        onClick={onToggleEditor}
        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
          editorOpen
            ? "bg-[#4A6572] text-white"
            : "bg-[#1E293B] text-white hover:bg-[#2F4858]"
        }`}
      >
        <Code2 className="h-3.5 w-3.5" />
        Code Editor
      </button>
    </div>
  );
}
