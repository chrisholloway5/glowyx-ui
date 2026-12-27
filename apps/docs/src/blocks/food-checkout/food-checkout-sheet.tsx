"use client";

import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetContent,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  Button,
} from "glowyx-ui";
import type { ReactNode, RefObject } from "react";
import type { FoodCheckoutLabels } from "./food-checkout-desk";

/** One part of the order over the page of a phone. */
export function FoodSheet({
  title,
  isOpen,
  onOpenChange,
  row,
  formId,
  labels,
  children,
}: {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** What opened it, which gets the focus back. */
  row: RefObject<HTMLButtonElement | null>;
  /** The form in it, which the button at the end sends. */
  formId: string;
  labels: FoodCheckoutLabels;
  children: ReactNode;
}) {
  return (
    <BottomSheet open={isOpen} onOpenChange={onOpenChange}>
      {/* A press doesn't focus a button in Safari, so it wouldn't be found again by itself. */}
      <BottomSheetContent finalFocus={row} handleLabels={{ close: labels.close }}>
        <BottomSheetHeader>
          <BottomSheetTitle>{title}</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody>{children}</BottomSheetBody>
        <BottomSheetFooter>
          <Button
            type="submit"
            form={formId}
            className="h-auto min-h-10 min-w-0 max-w-full whitespace-normal py-2 wrap-anywhere"
          >
            {labels.done}
          </Button>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}
