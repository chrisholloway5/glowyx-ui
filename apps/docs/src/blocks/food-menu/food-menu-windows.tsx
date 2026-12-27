"use client";

import { Drawer, DrawerContent, DrawerTitle } from "glowyx-ui";
import type { ReactNode } from "react";

export { FoodMenuOptions } from "./food-menu-options";

export interface FoodMenuOrderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  closeLabel: string;
  /** Gets the title as the drawer needs it. */
  children: (title: ReactNode) => ReactNode;
}

/** The order on a phone, over the menu. */
export function FoodMenuOrder({
  open,
  onOpenChange,
  title,
  closeLabel,
  children,
}: FoodMenuOrderProps) {
  return (
    <Drawer side="bottom" open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DrawerContent closeLabel={closeLabel}>
        {children(<DrawerTitle>{title}</DrawerTitle>)}
      </DrawerContent>
    </Drawer>
  );
}
