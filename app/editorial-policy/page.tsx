import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { fitMetaDescription } from "@/lib/seo";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const title = "Editorial Policy";
const description = fitMetaDescription(
  "How Panda Coding School selects, tests, scores, and updates AI developer tools, plus our sponsorship and affiliate disclosure."
);

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/editorial-policy` },
  openGraph: {
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/editorial-policy`,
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

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(title, description, "/editorial-policy")
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getBreadcrumbJsonLd([
              { name: "Home", url: "/" },
              { name: "Editorial Policy", url: "/editorial-policy" },
            ])
          ),
        }}
      />

      <p className="text-xs font-medium uppercase tracking-wide text-primary">
        Trust &amp; Transparency
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Editorial Policy
      </h1>
      <p className="mt-3 text-base text-muted-foreground">
        How we choose, test, rate, and update developer tools and engineering
        guides on {siteConfig.name}.
      </p>

      <div className="mt-10 space-y-10 text-sm leading-7 text-muted-foreground">
        <section>
          <h2 className="text-xl font-semibold text-foreground">
            1. How tools are chosen and tested
          </h2>
          <p className="mt-2">
            We review developer tools, AI coding assistants, and infrastructure
            platforms that engineers actually use in daily workflows. Tools are
            installed and evaluated on real repositories or realistic test tasks
            rather than judged from marketing pages alone.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            2. Rating scale (out of 5)
          </h2>
          <p className="mt-2">
            Every tool is scored on a 1.0 to 5.0 scale based on day-to-day
            developer productivity, reliability, pricing clarity, and developer
            experience:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">4.5 – 5.0:</strong> Standout
              workflow upgrade we actively recommend for its target use case.
            </li>
            <li>
              <strong className="text-foreground">3.5 – 4.4:</strong> Solid,
              dependable tool with clear trade-offs or pricing caveats.
            </li>
            <li>
              <strong className="text-foreground">2.5 – 3.4:</strong> Useful in
              narrow scenarios, but rough edges hold it back.
            </li>
            <li>
              <strong className="text-foreground">Below 2.5:</strong> Not
              recommended for general engineering teams right now.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            3. Review &amp; pricing update cadence
          </h2>
          <p className="mt-2">
            AI developer tools and pricing tiers change fast. Every tool review
            displays both a <strong className="text-foreground">Last reviewed</strong>{" "}
            date and a <strong className="text-foreground">Pricing checked on</strong>{" "}
            date. We re-verify active reviews quarterly or when major pricing or
            feature changes ship.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            4. AI-assisted news workflow
          </h2>
          <p className="mt-2">
            For our AI News briefings, an automated pipeline collects primary
            announcements and generates initial structured drafts. A human editor
            reviews every draft, verifies links and claims, and writes the
            engineering opinion section before publishing.
          </p>
        </section>

        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
          <h2 className="text-xl font-semibold text-foreground">
            5. Affiliate &amp; sponsorship disclosure
          </h2>
          <p className="mt-2 text-foreground">
            {/* TODO: Replace with confirmed affiliate/sponsorship policy (e.g. "None — we do not accept paid placements or affiliate commissions" or list active relationships). */}
            TODO: Confirm whether Panda Coding School uses affiliate links or
            accepts sponsorships (state &ldquo;none&rdquo; if none are used, or
            disclose active programs).
          </p>
        </section>

        <section>
          <p>
            Spotted an outdated price or factual error?{" "}
            <Link href="/contact" className="text-primary underline">
              Contact us
            </Link>{" "}
            so we can verify and update the page.
          </p>
        </section>
      </div>
    </div>
  );
}
