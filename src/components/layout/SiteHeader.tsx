import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import BrandLogoLink from './BrandLogoLink';

export default function SiteHeader() {
  return (
    <header className="border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <BrandLogoLink />
        </div>
        <nav className="flex items-center gap-3">
          <Link href="/quote/new" className={cn(buttonVariants({ variant: 'default' }))}>
            Launch Quote Workspace
            <ArrowRight className="size-4" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
