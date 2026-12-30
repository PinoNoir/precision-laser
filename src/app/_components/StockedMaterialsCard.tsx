import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const STOCKED_MATERIAL_ROWS = [
  {
    family: 'Cast Acrylic',
    variants: 'Matte Black, Clear, Reverse-Engrave Backlit',
    thickness: '1/8", 1/4"',
    operations: 'Cut & Engrave',
    adhesive: 'Supported',
  },
  {
    family: 'Delrin (Acetal)',
    variants: 'Black Mechanical Homopolymer',
    thickness: '1/8", 1/4"',
    operations: 'Cut & Engrave',
    adhesive: 'None',
  },
  {
    family: 'Anodized Aluminum',
    variants: 'Black Tag & Control Panel Stock',
    thickness: '0.032", 0.063"',
    operations: 'Mark Only',
    adhesive: 'Supported',
  },
  {
    family: '2-Ply Phenolic / LaserMAX',
    variants: 'White-on-Black, White-on-Red',
    thickness: '1/16", 1/8"',
    operations: 'Cut & Engrave',
    adhesive: 'Supported',
  },
  {
    family: 'EVA Shadow Foam',
    variants: 'Dual-Layer Tool Control / FOD',
    thickness: '1/2"',
    operations: 'Cut & Engrave',
    adhesive: 'None',
  },
] as const;

export default function StockedMaterialsCard() {
  return (
    <section aria-labelledby="stocked-materials-heading" className="mt-10 w-full">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="stocked-materials-heading"
          className="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wider text-foreground-secondary"
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
          Stocked Materials &amp; Sheet Specs
        </h2>
        <span className="font-mono text-xs text-foreground">
          24&quot; × 12&quot; Stock Blanks
        </span>
      </div>

      <Card size="sm" className="w-full bg-surface-1">
        <CardContent>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border font-mono text-xs uppercase tracking-wider text-foreground">
                  <th className="pb-2.5 pr-4 font-bold">Material</th>
                  <th className="pb-2.5 px-4 font-bold">Finish / Grade</th>
                  <th className="pb-2.5 px-4 font-bold">Thickness</th>
                  <th className="pb-2.5 px-4 font-bold">Laser Ops</th>
                  <th className="pb-2.5 pl-4 text-right font-bold">3M 467MP Backing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {STOCKED_MATERIAL_ROWS.map((row) => (
                  <tr key={row.family} className="transition-colors hover:bg-surface-2/80">
                    <td className="py-3 pr-4 font-medium text-foreground">{row.family}</td>
                    <td className="py-3 px-4 text-foreground-secondary">{row.variants}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-foreground">
                      {row.thickness}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                      {row.operations}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {row.adhesive === 'Supported' ? (
                        <Badge
                          variant="secondary"
                          className="border-primary/30 bg-primary/10 font-mono text-[11px] text-primary"
                        >
                          Supported
                        </Badge>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
