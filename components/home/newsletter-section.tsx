import Link from "next/link";
import { Check } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter-form";
import { PandaSquadLineup } from "@/components/panda-mascot";

export function NewsletterSection() {
  return (
    <section className="relative bg-[#FFC94F] pt-20 text-[#17150E] lg:pt-24">
      <div className="mx-auto max-w-[1100px] px-5 text-center sm:px-8">
        <div className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-6 items-center justify-center rounded-md bg-[#17150E] px-2 font-pixel text-[9px] text-[#FFC94F]">
            07
          </span>
          <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#17150E]">
            GOOD MORNING · WEEKLY DISPATCH
          </span>
        </div>

        <h2 className="mt-5 text-[clamp(44px,7.6vw,108px)] font-extrabold leading-[0.94] tracking-[-0.052em] text-[#17150E]">
          Your Panda desk is open.
        </h2>

        <p className="mx-auto mt-5 max-w-xl text-base font-medium text-[#17150E]/85 sm:text-lg">
          One sharp email a week covering AI agents, system design lessons, and practical production architectures.
        </p>

        <div className="mx-auto mt-8 max-w-xl rounded-[22px] border-2 border-[#1A1916] bg-white p-6 text-[#1A1916] shadow-[0_16px_42px_rgba(26,25,22,0.18)] sm:p-8">
          <NewsletterForm variant="large" />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-xs font-semibold text-[#17150E]/85">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            Practical code &amp; diagrams
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            One email per week
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            <Link href="/system-design" className="underline">
              22-Lesson Course
            </Link>
          </span>
        </div>
      </div>

      {/* Hopping Panda Squad Lineup standing directly on the 14px dark groundline */}
      <div className="mt-14">
        <PandaSquadLineup />
        <div className="h-[14px] w-full bg-[#17150E]" aria-hidden="true" />
      </div>
    </section>
  );
}
