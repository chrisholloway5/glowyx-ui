import { LoaderCircleIcon } from "lucide-react";
import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface SpinnerOwnProps {
  /** Text a screen reader reads for the spinner. Default "Loading". */
  label?: string | undefined;
}
export type SpinnerProps = SpinnerOwnProps & Omit<PartProps<"span">, "children">;

/** A spinning mark in a status region. It takes its colour from the text; `className="size-6"` resizes it. */
export const Spinner = forwardRef<HTMLElement, SpinnerProps>(function Spinner(
  { label = "Loading", ...props },
  ref,
) {
  return usePart(
    "span",
    "spinner",
    // relative holds the hidden label, or it would escape a scrolling container. In :where() it
    // loses to the caller's sr-only.
    "[:where(&)]:relative inline-flex size-4 shrink-0 [&>svg]:size-full",
    {
      ...props,
      children: (
        <>
          <LoaderCircleIcon
            aria-hidden="true"
            data-slot="spinner-icon"
            className="animate-spin motion-reduce:animate-none"
          />
          <span data-slot="spinner-label" className="sr-only">
            {label}
          </span>
        </>
      ),
    },
    ref,
    { role: "status" },
  );
});
