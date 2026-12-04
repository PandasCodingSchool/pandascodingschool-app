"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";

const config = {
  repo: process.env.NEXT_PUBLIC_GISCUS_REPO,
  repoId: process.env.NEXT_PUBLIC_GISCUS_REPO_ID,
  category: process.env.NEXT_PUBLIC_GISCUS_CATEGORY,
  categoryId: process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID,
};

const configured = Object.values(config).every(Boolean);

/** GitHub Discussions comments. Renders nothing until giscus is configured. */
export function Comments() {
  const container = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const node = container.current;
    if (!node || !resolvedTheme) return;

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    const attributes = {
      "data-repo": config.repo!,
      "data-repo-id": config.repoId!,
      "data-category": config.category!,
      "data-category-id": config.categoryId!,
      "data-mapping": "pathname",
      "data-reactions-enabled": "1",
      "data-input-position": "top",
      "data-loading": "lazy",
      "data-theme": resolvedTheme === "dark" ? "dark" : "light",
    };
    Object.entries(attributes).forEach(([name, value]) =>
      script.setAttribute(name, value)
    );
    node.appendChild(script);
    return () => node.replaceChildren();
  }, [pathname, resolvedTheme]);

  if (!configured) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-4 text-xl font-semibold text-foreground">Discussion</h2>
      <div ref={container} />
    </section>
  );
}
