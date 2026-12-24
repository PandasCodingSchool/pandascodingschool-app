"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";

interface ArticleShareProps {
  title: string;
  url: string;
}

export function ArticleShare({ title, url }: ArticleShareProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="font-medium text-muted-foreground">Share:</span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-card px-2.5 py-1.5 font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-primary" />
            Copied
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" />
            Copy link
          </>
        )}
      </button>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-md border border-border/70 bg-card px-2.5 py-1.5 font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        LinkedIn
      </a>
      <a
        href={`https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-md border border-border/70 bg-card px-2.5 py-1.5 font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        X
      </a>
    </div>
  );
}
