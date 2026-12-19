import { Check } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter-form";

export function NewsletterSection() {
  return (
    <section className="border-t border-border bg-[#F5F8FC] transition-colors dark:bg-[#111D30]">
      <div className="mx-auto max-w-[1260px] px-6 py-20 sm:px-8 lg:py-24">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-8 text-center shadow-[0_12px_40px_var(--shadow-soft)] dark:border-[#273449] dark:bg-[#17243A] sm:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[80px]"
          />

          <p className="relative font-mono text-xs font-medium uppercase tracking-[0.16em] text-primary">
            Weekly Briefing
          </p>
          <h2 className="relative mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Stay ahead of the engineering curve.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Get practical AI engineering insights, tools and technical deep dives
            delivered to your inbox.
          </p>

          <div className="relative mx-auto mt-8 max-w-md">
            <NewsletterForm variant="large" />
          </div>

          <div className="relative mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-primary" />
              Practical code &amp; architectures
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-primary" />
              One email a week
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-primary" />
              Unsubscribe anytime
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
