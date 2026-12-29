'use client';

import BrandLogoLink from '@/components/layout/BrandLogoLink';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export type WorkspaceTab = 'dxf' | 'marine';

interface WorkspaceHeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
}

export default function WorkspaceHeader({ activeTab, onTabChange }: WorkspaceHeaderProps) {
  return (
    <header className="border-b border-border bg-background/90 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <BrandLogoLink />
          <span className="hidden h-4 w-px bg-border sm:inline-block" />

          <Tabs value={activeTab} onValueChange={(val) => onTabChange(val as WorkspaceTab)}>
            <TabsList>
              <TabsTrigger value="dxf" className="px-3 text-xs">
                Upload CAD (.dxf)
              </TabsTrigger>
              <TabsTrigger value="marine" className="px-3 text-xs">
                Marine Panel Builder
              </TabsTrigger>
              <TabsTrigger value="csv" disabled className="hidden px-3 text-xs md:inline-flex">
                CSV Batch Tags (Phase 3)
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <Badge variant="outline" className="font-mono text-[11px]">
          Phase 1 Local Prototype
        </Badge>
      </div>
    </header>
  );
}
