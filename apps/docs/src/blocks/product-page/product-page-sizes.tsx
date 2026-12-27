"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, SizeGuide } from "glowyx-ui";
import type { RefObject } from "react";
import type { labels as ourLabels, ProductPageSizes } from "./product-page-data";

export interface ProductPageGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gets the focus back when the table closes. */
  opener: RefObject<HTMLButtonElement | null>;
  guide: ProductPageSizes;
  name: string;
  value: string | undefined;
  /** The sizes that there are of what is chosen besides. */
  available: readonly string[];
  onChoose: (size: string) => void;
  locale: string;
  labels: typeof ourLabels;
}

/** The table of sizes. A press on one of them chooses it, and closes the table. */
export function ProductPageGuide({
  open,
  onOpenChange,
  opener,
  guide,
  name,
  value,
  available,
  onChoose,
  locale,
  labels,
}: ProductPageGuideProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent closeLabel={labels.close} finalFocus={opener}>
        <DialogHeader>
          <DialogTitle>{labels.guideTitle(name)}</DialogTitle>
        </DialogHeader>
        <SizeGuide
          sizes={guide.sizes}
          measures={guide.measures}
          value={value ?? null}
          available={available}
          onValueChange={(size) => {
            onChoose(size);
            onOpenChange(false);
          }}
          locale={locale}
          labels={labels.sizes}
        />
      </DialogContent>
    </Dialog>
  );
}
