"use client";

import { useState } from "react";

const layers = ["Campaign", "Database", "API", "Edge"];
const choices = ["Campaign → database", "Database → API", "API → edge", "Need more evidence", "All agree"];
const cases = [
  { prices: [300, 300, 300, 500], answer: 2, why: "The API has the sale price. Compare the edge cache key and age with this API response." },
  { prices: [300, 500, 500, 500], answer: 0, why: "Even the database shows ₹500. Check the campaign job result for this mug." },
  { prices: [300, null, 500, 500], answer: 3, why: "Request the database price at 12:04. Either of the first two handoffs could explain this trace." },
  { prices: [300, 300, 500, 500], answer: 1, why: "The API differs from the database. Check which replica and version the API read." },
  { prices: [0, 0, 0, 0], answer: 4, why: "This promotion offers a free sample. Every layer returned a valid zero." },
];

export function HermesIncidentLab() {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const sample = cases[index];

  return (
    <section aria-label="Price incident exercise" className="not-prose my-8 rounded-2xl border bg-card p-4 text-card-foreground sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong>MUG-42 · IN-WEST · 12:04 IST</strong>
        <select aria-label="Incident case" className="rounded-lg border bg-background p-2" value={index}
          onChange={(event) => {
            setIndex(Number(event.target.value));
            setGuess(null);
          }}>
          {cases.map((_, i) => <option key={i} value={i}>Case {i + 1} of {cases.length}</option>)}
        </select>
      </div>
      <ol className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {layers.map((layer, i) => (
          <li key={layer} className="rounded-xl border bg-muted/50 px-2 py-4 text-center">
            <div className="text-sm text-muted-foreground">{layer}</div>
            <strong className="text-xl tabular-nums">{sample.prices[i] === null ? "Unknown" : "₹" + sample.prices[i]}</strong>
          </li>
        ))}
      </ol>
      <fieldset>
        <legend className="mb-3 font-semibold">Where is the first disagreement?</legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((choice, i) => (
            <button key={choice} type="button" aria-pressed={guess === i} onClick={() => setGuess(i)}
              className="rounded-lg border px-3 py-2 text-sm hover:border-foreground aria-pressed:bg-foreground aria-pressed:text-background">
              {choice}
            </button>
          ))}
        </div>
      </fieldset>
      <div role="status" className="mt-4 rounded-xl bg-muted p-4 text-sm leading-relaxed">
        {guess === null ? "Choose a response to check your reasoning." : (
          <><strong>{guess === sample.answer ? "Correct. " : "Check again. "}{choices[sample.answer]}. </strong>{sample.why}</>
        )}
      </div>
    </section>
  );
}
