import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { getTool } from "@/lib/content";
import { siteConfig } from "@/lib/config";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const title = "Cursor vs Windsurf Matrix & Pricing";
const description =
  "Side-by-side Cursor vs Windsurf comparison matrix: verified pricing tiers, categories, pros, cons, best-for workflows, and review dates.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/tools/cursor-vs-windsurf` },
  openGraph: {
    siteName: siteConfig.name,
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/tools/cursor-vs-windsurf`,
    images: [
      {
        url: `${siteConfig.url}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function CursorVsWindsurfPage() {
  const cursor = getTool("cursor");
  const windsurf = getTool("windsurf");

  if (!cursor || !windsurf) notFound();

  const pair = [cursor, windsurf];

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(title, description, "/tools/cursor-vs-windsurf")
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getBreadcrumbJsonLd([
              { name: "Home", url: "/" },
              { name: "AI Tools", url: "/tools" },
              { name: "Cursor vs Windsurf", url: "/tools/cursor-vs-windsurf" },
            ])
          ),
        }}
      />

      <Link
        href="/tools"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to AI Tools
      </Link>

      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Cursor vs Windsurf
      </h1>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">
        Side-by-side spec sheet and pricing matrix generated directly from our{" "}
        <Link href="/tools/cursor" className="text-primary hover:underline">
          Cursor
        </Link>{" "}
        and{" "}
        <Link href="/tools/windsurf" className="text-primary hover:underline">
          Windsurf
        </Link>{" "}
        reviews. Looking for workflow tradeoffs and feature breakdowns? Read our{" "}
        <Link href="/blog/cursor-vs-windsurf" className="font-semibold text-primary hover:underline">
          Cursor vs Windsurf workflow guide
        </Link>
        .
      </p>

      <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="p-4 font-semibold text-foreground">Attribute</th>
              {pair.map((t) => (
                <th key={t.slug} className="p-4 font-semibold text-foreground">
                  <Link
                    href={`/tools/${t.slug}`}
                    className="text-primary hover:underline"
                  >
                    {t.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            <tr>
              <td className="p-4 font-medium text-muted-foreground">Category</td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-foreground">
                  {t.category}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-muted-foreground">Pricing</td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-foreground">
                  {t.pricing}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-muted-foreground">Rating</td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                    {t.rating} / {t.ratingOutOf}
                  </span>
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-muted-foreground">
                Last reviewed
              </td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-muted-foreground">
                  {t.lastReviewed || "Not reviewed"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-muted-foreground">
                Pricing checked on
              </td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-muted-foreground">
                  {t.pricingCheckedOn || "Not reviewed"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-muted-foreground">Best for</td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 text-muted-foreground">
                  {t.bestFor || "Not reviewed"}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 align-top font-medium text-muted-foreground">
                Pros
              </td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 align-top text-muted-foreground">
                  {t.pros.length > 0 ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {t.pros.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  ) : (
                    "Not reviewed"
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 align-top font-medium text-muted-foreground">
                Cons
              </td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 align-top text-muted-foreground">
                  {t.cons.length > 0 ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {t.cons.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  ) : (
                    "Not reviewed"
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 align-top font-medium text-muted-foreground">
                Use cases
              </td>
              {pair.map((t) => (
                <td key={t.slug} className="p-4 align-top text-muted-foreground">
                  {t.useCases.length > 0 ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {t.useCases.map((u) => (
                        <li key={u}>{u}</li>
                      ))}
                    </ul>
                  ) : (
                    "Not reviewed"
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
