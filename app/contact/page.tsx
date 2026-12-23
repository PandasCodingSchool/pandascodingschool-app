import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { getPrimaryAuthor } from "@/data/authors";
import { siteConfig } from "@/lib/config";
import { fitMetaDescription } from "@/lib/seo";
import { getBreadcrumbJsonLd, getWebPageJsonLd } from "@/lib/json-ld";

const title = "Contact";
const description = fitMetaDescription(
  "Contact Panda Coding School for factual corrections, technical feedback, system design questions, or editorial inquiries."
);

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/contact` },
  openGraph: {
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/contact`,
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

export default function ContactPage() {
  const author = getPrimaryAuthor();
  // TODO: Confirm/update contact email in data/authors.ts
  const contactEmail = author.email;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getWebPageJsonLd(title, description, "/contact")
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            getBreadcrumbJsonLd([
              { name: "Home", url: "/" },
              { name: "Contact", url: "/contact" },
            ])
          ),
        }}
      />

      <p className="text-xs font-medium uppercase tracking-wide text-primary">
        Get in Touch
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Contact {siteConfig.name}
      </h1>
      <p className="mt-3 text-base text-muted-foreground">
        Have a technical correction, feedback on a lesson or coding challenge,
        or an editorial question? Email directly—no contact forms or ticket
        queues.
      </p>

      <div className="mt-8 rounded-2xl border border-border/60 bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Email
            </p>
            <a
              href={`mailto:${contactEmail}`}
              className="text-lg font-semibold text-primary hover:underline"
            >
              {contactEmail}
            </a>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Maintained by{" "}
          <Link
            href={`/authors/${author.slug}`}
            className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            {author.name}
          </Link>
          . For review methodology and disclosures, see our{" "}
          <Link
            href="/editorial-policy"
            className="text-primary hover:underline"
          >
            Editorial Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
