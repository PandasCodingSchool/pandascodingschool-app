import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/config";

const title = "Privacy Policy";
const description =
  "Learn how Panda Coding School handles newsletter email addresses, privacy-friendly analytics, and your data rights with zero third-party selling.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/privacy` },
  openGraph: {
    siteName: siteConfig.name,
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/privacy`,
    images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Last updated: December 24, 2026
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-xl font-semibold text-foreground">
            1. Newsletter Email Addresses
          </h2>
          <p className="mt-2">
            When you subscribe to the {siteConfig.name} newsletter, we collect
            only the email address you submit. Your email is sent directly to
            our email delivery provider (Brevo) solely to send weekly
            engineering tutorials, system design lessons, and tool updates.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            2. No Selling or Spam
          </h2>
          <p className="mt-2">
            We never sell, rent, or trade your email address with third parties.
            Every email includes a one-click unsubscribe link so you can opt out
            at any time.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            3. Privacy-Friendly Analytics
          </h2>
          <p className="mt-2">
            We use Vercel Analytics to measure aggregate page views and site
            performance without selling personal data or building cross-site ad
            profiles.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground">
            4. Contact &amp; Data Removal
          </h2>
          <p className="mt-2">
            If you have questions or want your subscriber record removed, reach
            out via{" "}
            <Link href="/about" className="text-primary underline">
              our About page
            </Link>{" "}
            or unsubscribe directly from any newsletter email.
          </p>
        </section>
      </div>
    </div>
  );
}
