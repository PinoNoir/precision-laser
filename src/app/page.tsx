import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';
import HomeHero from './_components/HomeHero';
import PricingTiersCard from './_components/PricingTiersCard';
import QuoteEntryCards from './_components/QuoteEntryCards';
import StockedMaterialsCard from './_components/StockedMaterialsCard';

export default function HomePage() {
  return (
    <div className="bg-dot-grid flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex flex-1 flex-col">
        <HomeHero />

        <div className="mx-auto flex w-full max-w-6xl flex-col px-6 pt-3 pb-16">
          <QuoteEntryCards />
          <StockedMaterialsCard />
          <PricingTiersCard />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
