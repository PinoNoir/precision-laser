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
    <Card size="sm" className="bg-card/60">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stocked Materials &amp; Sheet Specs
          </h2>
          <span className="font-mono text-[11px] text-muted-foreground">
            24&quot; × 12&quot; Stock Blanks · MIRA 9X Up to 35.4&quot; × 17.7&quot;
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border font-mono text-[11px] text-muted-foreground">
                <th className="pb-2 pr-3 font-medium">Material</th>
                <th className="pb-2 px-3 font-medium">Thickness</th>
                <th className="pb-2 px-3 font-medium">Laser Ops</th>
                <th className="pb-2 pl-3 text-right font-medium">3M 467MP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {STOCKED_MATERIAL_ROWS.map((row) => (
                <tr key={row.family}>
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-foreground">{row.family}</div>
                    <div className="text-[11px] text-muted-foreground">{row.variants}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-foreground">
                    {row.thickness}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-muted-foreground">{row.operations}</td>
                  <td className="py-2.5 pl-3 text-right font-mono text-[11px] text-muted-foreground">
                    {row.adhesive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
