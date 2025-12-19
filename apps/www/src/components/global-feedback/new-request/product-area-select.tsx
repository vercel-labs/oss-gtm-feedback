"use client";

import { ChevronDownIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { ProductAreaPill } from "@/components/area-pill";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { useProductAreas } from "@/hooks/use-product-areas";
import { cn } from "@/lib/utils";

export default function ProductAreaSelect({
  error,
  defaultValue = [],
  onChange,
}: {
  error?: string;
  defaultValue?: string[];
  onChange?: (areaIds: string[]) => void;
}) {
  const { areas, loading, error: loadingError } = useProductAreas();
  const [selectedAreaIds, setSelectedAreaIds] =
    useState<string[]>(defaultValue);

  // Update selected areas when defaultValue changes
  useEffect(() => {
    setSelectedAreaIds(defaultValue);
  }, [defaultValue]);

  const handleAreaToggle = (areaId: string, checked: boolean) => {
    const newAreaIds = checked
      ? [...selectedAreaIds, areaId]
      : selectedAreaIds.filter((id) => id !== areaId);
    setSelectedAreaIds(newAreaIds);
    onChange?.(newAreaIds);
  };

  const selectedAreas = areas.filter((area) =>
    selectedAreaIds.includes(area.id),
  );

  const placeholderText = loading
    ? "Loading product areas..."
    : "Select product areas";

  if (loadingError) {
    return (
      <div>
        <Label className="gap-1">
          Product Areas <span className="text-destructive text-sm">*</span>
        </Label>
        <div className="mt-2 text-destructive text-sm">
          Failed to load product areas
        </div>
        <FieldError error={error} />
      </div>
    );
  }

  return (
    <div>
      <Label className="gap-1">
        Product Area(s) <span className="text-destructive text-sm">*</span>
      </Label>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            disabled={loading}
            className={cn(
              "mt-2 min-h-11 w-full justify-between border-input bg-background px-3 py-2 font-normal outline-none outline-offset-0 hover:bg-background focus-visible:outline-[3px]",
              selectedAreas.length > 0 && "h-auto",
              error && "border-destructive",
            )}
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {selectedAreas.length > 0 ? (
                selectedAreas.map((area) => (
                  <ProductAreaPill
                    key={area.id}
                    area={area}
                    className="animate-fadeIn"
                    isLink={false}
                    aria-label={`Remove ${area.name}`}
                    onRemove={(e) => {
                      e?.stopPropagation();
                      handleAreaToggle(area.id, false);
                    }}
                  />
                ))
              ) : (
                <span className="text-muted-foreground">{placeholderText}</span>
              )}
            </div>
            <ChevronDownIcon
              size={16}
              className="ml-2 shrink-0 text-muted-foreground/80"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          className="max-h-64 w-full min-w-[var(--radix-dropdown-menu-trigger-width)] overflow-y-auto"
          align="start"
        >
          {areas.map((area) => (
            <DropdownMenuCheckboxItem
              key={area.id}
              checked={selectedAreaIds.includes(area.id)}
              onCheckedChange={(checked) => handleAreaToggle(area.id, checked)}
              onSelect={(e) => e.preventDefault()}
            >
              {area.name}
            </DropdownMenuCheckboxItem>
          ))}
          {areas.length === 0 && !loading && (
            <div className="px-2 py-1.5 text-center text-muted-foreground text-sm">
              No product areas available
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <FieldError error={error} />

      {/* Hidden input for form submission */}
      <input type="hidden" name="areaIds" value={selectedAreaIds.join(",")} />
    </div>
  );
}
