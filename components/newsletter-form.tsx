"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { track } from "@vercel/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, CheckCircle2 } from "lucide-react";

interface NewsletterFormProps {
  variant?: "default" | "inline" | "large";
  className?: string;
}

export function NewsletterForm({
  variant = "default",
  className = "",
}: NewsletterFormProps) {
  const inputId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || status === "loading") return;

    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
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
  };

  if (status === "success") {
    return (
      <div
        role="status"
        className={`flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-emerald-600 dark:text-emerald-400 ${className}`}
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" />
        <span className="text-sm font-medium">
          You&apos;re in! Check your inbox to confirm.
        </span>
      </div>
    );
  }

  const isLarge = variant === "large";
  const inputClass = isLarge
    ? "h-12 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-500 focus-visible:border-primary dark:border-slate-600 dark:bg-[#0B1220] dark:text-slate-100 dark:placeholder:text-slate-400"
    : "h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-500 focus-visible:border-primary dark:border-slate-600 dark:bg-[#0B1220] dark:text-slate-100 dark:placeholder:text-slate-400";

  return (
    <div className={className}>
      <form
        onSubmit={handleSubmit}
        className={
          isLarge
            ? "flex flex-col gap-3 sm:flex-row sm:items-center"
            : "flex flex-col gap-2 sm:flex-row sm:items-center"
        }
      >
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <Input
          id={inputId}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={status === "loading"}
          className={inputClass}
          required
        />
        <Button
          type="submit"
          size={isLarge ? "lg" : "default"}
          className={isLarge ? "h-12 shrink-0 px-8" : "h-10 shrink-0 px-5"}
          disabled={status === "loading"}
        >
          {status === "loading" ? "Subscribing..." : "Subscribe"}
          {isLarge && <ArrowRight className="ml-2 h-4 w-4" />}
        </Button>
      </form>

      {status === "error" ? (
        <p role="alert" className="mt-2 text-xs font-medium text-red-500">
          {errorMsg}
        </p>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Weekly AI &amp; system design notes. No spam —{" "}
          <Link href="/privacy" className="underline hover:text-foreground">
            Privacy Policy
          </Link>
          .
        </p>
      )}
    </div>
  );
}
