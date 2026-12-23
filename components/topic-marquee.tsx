import Link from "next/link";

const TOPICS = [
  { label: "Open-Weight LLMs", href: "/news" },
  { label: "vLLM & Self-Hosting", href: "/news" },
  { label: "Kubernetes & Docker", href: "/blog" },
  { label: "AI Agent Architectures", href: "/blog" },
  { label: "Cursor & Copilot SDK", href: "/blog" },
  { label: "RAG & Vector Search", href: "/blog" },
  { label: "Coding Challenges", href: "/challenges" },
  { label: "Interactive Playground", href: "/playground" },
];

export function TopicMarquee() {
  const items = [...TOPICS, ...TOPICS];

  return (
    <div className="marquee-wrapper relative w-full overflow-hidden border-y border-border/60 bg-card/40 py-3.5 backdrop-blur-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-background to-transparent" />
      <div className="marquee-track gap-3 px-4">
        {items.map((item, idx) => (
          <Link
            key={`${item.label}-${idx}`}
            href={item.href}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-1.5 text-xs font-medium tracking-wide text-muted-foreground transition-colors hover:border-brand/50 hover:text-foreground"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
