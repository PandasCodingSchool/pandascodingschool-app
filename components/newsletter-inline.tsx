import { Mail } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter-form";

interface NewsletterInlineProps {
  title?: string;
  description?: string;
}

export function NewsletterInline({
  title = "Get weekly engineering & system design notes",
  description = "One practical breakdown a week — architecture diagrams, AI workflows, and real trade-offs. Unsubscribe anytime.",
}: NewsletterInlineProps) {
  return (
    <aside
      aria-label="Newsletter signup"
      className="my-10 rounded-xl border border-border/80 bg-card p-6 text-center shadow-2xs sm:p-8"
    >
      <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
        <Mail className="h-4 w-4" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
      <div className="mx-auto mt-4 max-w-md">
        <NewsletterForm variant="inline" />
      </div>
    </aside>
  );
}
