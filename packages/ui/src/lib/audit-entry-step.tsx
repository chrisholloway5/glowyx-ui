/** The button or link to the entry before or after. Only AuditEntry, a client component, draws it. */
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "../components/ui/button.js";
import { buttonVariants } from "./button-variants.js";
import { safeUrl } from "./safe-url.js";

export function Step({
  to,
  label,
  back,
  onStep,
}: {
  to: (() => void) | string | undefined;
  label: string;
  back: boolean;
  onStep: () => void;
}) {
  const Arrow = back ? ChevronLeftIcon : ChevronRightIcon;
  const inside = (
    <>
      {back && (
        <Arrow
          data-slot="audit-entry-icon"
          aria-hidden="true"
          className="size-4 shrink-0 rtl:-scale-x-100"
        />
      )}
      <span data-slot="audit-entry-arrow" className="min-w-0 wrap-anywhere">
        {label}
      </span>
      {!back && (
        <Arrow
          data-slot="audit-entry-icon"
          aria-hidden="true"
          className="size-4 shrink-0 rtl:-scale-x-100"
        />
      )}
    </>
  );
  const slot = back ? "audit-entry-previous" : "audit-entry-next";
  const address = typeof to === "string" ? safeUrl(to)?.href : undefined;
  if (address !== undefined) {
    return (
      <a
        data-slot={slot}
        href={address}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "max-w-full")}
      >
        {inside}
      </a>
    );
  }
  return (
    <Button
      variant="outline"
      size="sm"
      className="max-w-full"
      data-slot={slot}
      // Kept in place when there is nowhere to go, so that the focus stays where it was.
      disabled={typeof to !== "function"}
      focusableWhenDisabled
      onClick={onStep}
    >
      {inside}
    </Button>
  );
}
