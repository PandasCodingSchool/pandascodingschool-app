"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";

export function MidnightNewsletter() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Something went wrong.");
        return;
      }
      setStatus("success");
      track("newsletter_signup", { page: window.location.pathname });
      setEmail("");
    } catch {
      setStatus("error");
      setErrorMsg("Network error. Please try again.");
    }
  }

  return (
    <section
      id="newsletter"
      className="mx-auto max-w-7xl px-6 pb-24 sm:px-8"
    >
        <div
          data-reveal=""
          data-tilt=""
          data-tilt-max="4"
          className="flex flex-wrap items-end justify-between gap-10 rounded-[32px] bg-primary px-8 py-14 text-primary-foreground sm:px-14 sm:py-16"
        >
        <div className="min-w-0 flex-1 basis-[480px]">
          <h2 className="text-[clamp(40px,5.6vw,80px)] font-semibold leading-[0.98] tracking-[-0.04em]">
            Stay ahead in AI engineering.
          </h2>
          <p className="mt-5 max-w-[520px] text-lg leading-relaxed opacity-90">
            Weekly AI tools, engineering insights, build-in-public updates, and
            startup lessons. One email a week, no spam.
          </p>
        </div>

        <div className="min-w-0 flex-1 basis-[360px]">
          {status === "success" ? (
            <div className="rounded-full border-2 border-primary-foreground px-6 py-4 text-base font-semibold">
              You&apos;re in! Check your inbox to confirm.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-wrap gap-3">
              <label htmlFor="midnight-email" className="sr-only">
                Email address
              </label>
              <input
                id="midnight-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 basis-[220px] rounded-full border-2 border-primary-foreground bg-transparent px-6 py-4 text-[17px] text-primary-foreground placeholder:text-primary-foreground/70 focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                data-magnetic=""
                data-cursor="button"
                className="cursor-pointer rounded-full bg-primary-foreground px-8 py-4 text-[17px] font-semibold text-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {status === "loading" ? "Subscribing..." : "Subscribe"}
              </button>
            </form>
          )}
          {status === "error" && (
            <p className="mt-3 text-sm font-medium">{errorMsg}</p>
          )}
        </div>
        </div>
    </section>
  );
}
