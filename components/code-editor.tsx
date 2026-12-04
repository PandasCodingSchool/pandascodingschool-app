"use client";

import { useRef } from "react";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  label: string;
}

const INDENT = "  ";

/** Replaces the selection while keeping the browser's undo history */
function insert(textarea: HTMLTextAreaElement, text: string) {
  if (!document.execCommand("insertText", false, text)) {
    textarea.setRangeText(
      text,
      textarea.selectionStart,
      textarea.selectionEnd,
      "end"
    );
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

export function CodeEditor({ value, onChange, onRun, label }: CodeEditorProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  // Escape lets keyboard users Tab out of the editor
  const releaseTab = useRef(false);
  const lineCount = value.split("\n").length;

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const textarea = e.currentTarget;

    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onRun();
    } else if (e.key === "Escape") {
      releaseTab.current = true;
      return;
    } else if (e.key === "Tab" && !e.shiftKey && !releaseTab.current) {
      e.preventDefault();
      insert(textarea, INDENT);
    } else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const before = textarea.value.slice(0, textarea.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      const indent = line.match(/^\s*/)?.[0] ?? "";
      const extra = /[{([]\s*$/.test(line) ? INDENT : "";
      insert(textarea, `\n${indent}${extra}`);
    }
    releaseTab.current = false;
  }

  return (
    <div className="flex h-96 overflow-hidden bg-[#22272e] font-mono text-[13px] leading-6">
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="shrink-0 select-none overflow-hidden whitespace-pre py-3 pl-3 pr-2 text-right text-[#636e7b]"
      >
        {Array.from({ length: lineCount }, (_, i) => i + 1).join("\n") + "\n\n"}
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onScroll={(e) => {
          if (gutterRef.current) {
            gutterRef.current.scrollTop = e.currentTarget.scrollTop;
          }
        }}
        aria-label={label}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className="min-w-0 flex-1 resize-none whitespace-pre bg-transparent py-3 pl-2 pr-3 text-[#adbac7] caret-white outline-none [tab-size:2]"
      />
    </div>
  );
}
