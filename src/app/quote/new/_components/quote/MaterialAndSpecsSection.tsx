'use client';

import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DEFAULT_MACHINE_ID, MACHINE_BEDS } from '@/lib/laser/machineConfig';
import { MATERIAL_CATALOG } from '@/lib/laser/materialCatalog';
import type { MaterialSpec } from '@/lib/laser/types';

interface MaterialAndSpecsSectionProps {
  material: MaterialSpec;
  onMaterialChange: (id: string) => void;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  quantityDiscountPct: number;
  add3mAdhesive: boolean;
  onAdhesiveChange: (val: boolean) => void;
  keepProtectiveMasking: boolean;
  onMaskingChange: (val: boolean) => void;
  operatorNotes: string;
  onOperatorNotesChange: (notes: string) => void;
  isRush48h: boolean;
  onRushChange: (val: boolean) => void;
}

export default function MaterialAndSpecsSection({
  material,
  onMaterialChange,
  quantity,
  onQuantityChange,
  quantityDiscountPct,
  add3mAdhesive,
  onAdhesiveChange,
  keepProtectiveMasking,
  onMaskingChange,
  operatorNotes,
  onOperatorNotesChange,
  isRush48h,
  onRushChange,
}: MaterialAndSpecsSectionProps) {
  const defaultBed = MACHINE_BEDS[DEFAULT_MACHINE_ID];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-foreground">
          Material &amp; Job Specs
        </h3>
        <span className="font-mono text-[10px] text-muted-foreground">
          {defaultBed.name} ({defaultBed.widthIn}&quot;×{defaultBed.heightIn}&quot;)
        </span>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Material</Label>
        <Select
          value={material.id}
          onValueChange={(val) => {
            if (val) onMaterialChange(val);
          }}
        >
          <SelectTrigger className="w-full text-xs">
            <SelectValue>{material.name}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {MATERIAL_CATALOG.map((m) => (
              <SelectItem key={m.id} value={m.id} className="text-xs">
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-xs text-muted-foreground">Quantity</Label>
            {quantityDiscountPct > 0 && (
              <Badge
                variant="secondary"
                className="h-4 px-1.5 font-mono text-[10px] text-emerald-400"
              >
                -{Math.round(quantityDiscountPct * 100)}%
              </Badge>
            )}
          </div>
          <Input
            type="number"
            min={1}
            max={1000}
            value={quantity}
            onChange={(e) => onQuantityChange(Math.max(1, Number(e.target.value) || 1))}
            className="font-mono text-xs"
          />
        </div>

        <div className="flex flex-col justify-end space-y-1.5 pb-0.5">
          <label
            className={`flex cursor-pointer items-center gap-2 text-xs ${
              material.supports3mAdhesive ? 'text-foreground' : 'text-muted-foreground opacity-60'
            }`}
          >
            <Checkbox
              disabled={!material.supports3mAdhesive}
              checked={add3mAdhesive && material.supports3mAdhesive}
              onCheckedChange={(checked) => onAdhesiveChange(Boolean(checked))}
            />
            <span>3M 467MP Adhesive</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
            <Checkbox
              checked={keepProtectiveMasking}
              onCheckedChange={(checked) => onMaskingChange(Boolean(checked))}
            />
            <span>Keep Masking Film</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
            <Checkbox
              checked={isRush48h}
              onCheckedChange={(checked) => onRushChange(Boolean(checked))}
            />
            <span>48-Hour Rush (+35%)</span>
          </label>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="operator-notes" className="text-xs text-muted-foreground">
          Operator / Finishing Notes (Optional)
        </Label>
        <Input
          id="operator-notes"
          type="text"
          maxLength={140}
          value={operatorNotes}
          onChange={(e) => onOperatorNotesChange(e.target.value)}
          placeholder="e.g. Grain horizontal, deburr back edge, match Rev B..."
          className="text-xs"
        />
      </div>
    </div>
  );
}
