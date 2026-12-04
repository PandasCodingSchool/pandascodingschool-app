"use client";

import { useEffect, useRef } from "react";
import { basicSetup, EditorView } from "codemirror";
import { keymap } from "@codemirror/view";
import { Annotation, Prec, Transaction } from "@codemirror/state";
import { indentWithTab } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql, SQLite } from "@codemirror/lang-sql";
import { oneDark } from "@codemirror/theme-one-dark";
import { cn } from "@/lib/utils";
import type { Language } from "@/types";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  label: string;
  language?: Language;
  /** Tailwind height class */
  height?: string;
}

const languages = {
  javascript: () => javascript(),
  typescript: () => javascript({ typescript: true }),
  python: () => python(),
  sql: () => sql({ dialect: SQLite }),
};

/** Marks changes coming from props, so they are not reported back as edits */
const external = Annotation.define<boolean>();

const layout = EditorView.theme({
  "&": { height: "100%", fontSize: "13px" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.5rem" },
});

export function CodeEditor({
  value,
  onChange,
  onRun,
  label,
  language = "javascript",
  height = "h-96",
}: CodeEditorProps) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  // The editor is created once per language, so it reads the latest props here
  const latest = useRef({ value, onChange, onRun });
  useEffect(() => {
    latest.current = { value, onChange, onRun };
  });

  useEffect(() => {
    const editor = new EditorView({
      parent: container.current!,
      doc: latest.current.value,
      extensions: [
        // Must outrank the default Mod-Enter binding, which inserts a line
        Prec.highest(
          keymap.of([
            {
              key: "Mod-Enter",
              run: () => {
                latest.current.onRun();
                return true;
              },
            },
          ])
        ),
        basicSetup,
        // Press Escape, then Tab, to move focus out of the editor
        keymap.of([indentWithTab]),
        indentUnit.of(language === "python" ? "    " : "  "),
        languages[language](),
        oneDark,
        layout,
        EditorView.contentAttributes.of({ "aria-label": label }),
        EditorView.updateListener.of((update) => {
          if (
            update.docChanged &&
            !update.transactions.some((t) => t.annotation(external))
          ) {
            latest.current.onChange(update.state.doc.toString());
          }
        }),
      ],
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [language, label]);

  // Applies outside changes: a saved draft, reset, or switching language
  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === value) return;
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: value },
      annotations: [external.of(true), Transaction.addToHistory.of(false)],
    });
  }, [value, language]);

  return (
    <div
      ref={container}
      className={cn("overflow-hidden bg-[#282c34]", height)}
    />
  );
}
