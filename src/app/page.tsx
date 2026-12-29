import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';
import MachineSpecsBanner from './_components/MachineSpecsBanner';
import PricingTiersCard from './_components/PricingTiersCard';
import QuoteEntryCards from './_components/QuoteEntryCards';
import StockedMaterialsCard from './_components/StockedMaterialsCard';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto mt-12 flex w-full max-w-6xl flex-1 flex-col px-6 pb-12">
        <div className="max-w-3xl">
          <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-[44px] sm:leading-[1.08]">
            Precise CAD-to-Laser Fabrication &amp; Engraving.
          </h1>
          <p className="mt-3.5 text-[17px] leading-relaxed text-muted-foreground">
            Drop a{' '}
            <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-sm text-foreground">
              .dxf
            </code>{' '}
            part or configure a backlit marine switch panel. Run automated DFM checks against our
            AEON MIRA 9X bed, map CAD layers to LightBurn operations, and export unit-locked
            physical SVGs.
          </p>
        </div>

        <QuoteEntryCards />
        <MachineSpecsBanner />

        <section
          aria-label="Stocked materials and pricing tiers"
          className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]"
        >
          <StockedMaterialsCard />
          <PricingTiersCard />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
