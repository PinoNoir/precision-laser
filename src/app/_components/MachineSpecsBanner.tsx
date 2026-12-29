import { Crosshair } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function MachineSpecsBanner() {
  return (
    <Card size="sm" className="mt-6 bg-card/60">
      <CardContent className="grid gap-4 font-mono text-xs sm:grid-cols-3">
        <div>
          <div className="text-muted-foreground">DEFAULT MACHINE BED</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Crosshair className="size-3.5 text-primary" />
            AEON MIRA 9X · 35.4&quot; × 17.7&quot;
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">LASER SOURCE</div>
          <div className="mt-1 text-sm font-medium text-foreground">
            75W RF CO2 · High-Speed Engraving
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">LIGHTBURN EXPORT STANDARD</div>
          <div className="mt-1 text-sm font-medium text-foreground">
            Physical in/mm · 0.001&quot; Cut
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
