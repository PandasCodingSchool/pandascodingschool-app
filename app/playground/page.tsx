import type { Metadata } from "next";
import Link from "next/link";
import { Playground } from "@/components/playground";
import { siteConfig } from "@/lib/config";

const title = "Online Code Playground";
const description =
  "Run JavaScript, TypeScript, Python, and SQL right in your browser with instant console output and zero setup. Free interactive coding playground.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/playground` },
  openGraph: {
    siteName: siteConfig.name,
    title: `${title} | ${siteConfig.name}`,
    description,
    url: `${siteConfig.url}/playground`,
    images: [{ url: `${siteConfig.url}/opengraph-image`, width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | ${siteConfig.name}`,
    description,
    images: [`${siteConfig.url}/opengraph-image`],
  },
};

export default function PlaygroundPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-muted-foreground">
          Try an idea quickly, or{" "}
          <Link href="/challenges" className="font-medium text-primary hover:text-primary/80">
            take on a real-world challenge
          </Link>
          .
        </p>
      </div>
      <Playground />
    </div>
  );
}
