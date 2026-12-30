"use client";

import { SplitReveal } from "@/components/motion-ui/split-reveal";

export default function HomeHero() {
  return (
    <section
      aria-labelledby="home-hero-heading"
      className="w-full border-b border-border-subtle bg-surface-1 py-12 sm:py-14"
    >
      <div className="mx-auto w-full max-w-6xl px-6">
        <div className="max-w-4xl">
          <SplitReveal
            as="h1"
            id="home-hero-heading"
            granularity="words"
            className="font-heading text-5xl font-semibold tracking-tight sm:leading-[1.08] text-primary"
          >
            Custom Laser Cutting &amp; Engraving, Quoted Instantly.
          </SplitReveal>

          <SplitReveal
            as="p"
            granularity="lines"
            delay={0.16}
            className="mt-3.5 text-[17px] leading-relaxed text-foreground"
          >
            Upload your .DXF files or design a custom backlit marine switch
            panel in minutes. Preview your part to scale, choose from stocked
            materials, and get an instant quote.
          </SplitReveal>
        </div>
      </div>
    </section>
  );
}
