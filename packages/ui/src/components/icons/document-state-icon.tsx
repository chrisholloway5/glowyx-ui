import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { iconWeights, type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";
import { drawnMark, fadedMark, MarksOver } from "../../lib/state-marks.js";

export interface DocumentStateIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How far the document is: a `draft`, in `review`, `signed`, `published`, or `archived`. Default
   * `"draft"`.
   */
  state?: "draft" | "review" | "signed" | "published" | "archived" | undefined;
}

export type DocumentStateIconProps = DocumentStateIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

const states = ["draft", "review", "signed", "published", "archived"];

/**
 * The outline is ten patterns long, and lies so that a dash is at each corner. The middle of a dash
 * stays where it is in both, so the gaps close from their ends.
 */
const outline = {
  dashed: "[stroke-dasharray:4px_6px] [stroke-dashoffset:8px]",
  whole: "[stroke-dasharray:10px_0px] [stroke-dashoffset:11px]",
};

/** One page from the first draft to the archive. All of it is CSS on the state. */
export const DocumentStateIcon = forwardRef<SVGSVGElement, DocumentStateIconProps>(
  function DocumentStateIcon(
    { state: asked = "draft", size, weight = "regular", label, className, ...props },
    ref,
  ) {
    // From plain JavaScript a state can be any word, as from a server that knows one more.
    const state = states.includes(asked) ? asked : "draft";
    const line = iconWeights[weight];
    const review = state === "review";
    const archived = state === "archived";

    return (
      // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
      <svg
        ref={ref}
        {...stateIconProps(
          "document-state-icon",
          { on: true, size, weight, label },
          className,
          props,
        )}
        data-on={undefined}
        data-state={state}
        {...props}
      >
        <MarksOver
          marks={(wider) => {
            const shape = { strokeWidth: line + wider, fill: wider ? undefined : "none" };
            return (
              <>
                {/* It opens. */}
                <g
                  data-slot="document-state-icon-eye"
                  className={cn(
                    fadedMark(review),
                    "origin-[15.75px_16.75px]",
                    !review && "[scale:1_0.1]",
                  )}
                >
                  <path
                    d="M9.25 16.75c2-3 4.1-4 6.5-4s4.5 1 6.5 4c-2 3-4.1 4-6.5 4s-4.5-1-6.5-4Z"
                    {...shape}
                  />
                  <circle cx="15.75" cy="16.75" r="1.6" stroke="none" />
                </g>
                <g
                  data-slot="document-state-icon-globe"
                  className={cn(fadedMark(state === "published"), "origin-[16.5px_17px]")}
                >
                  <circle cx="16.5" cy="17" r="5.25" {...shape} />
                  <path
                    d="M11.25 17h10.5M16.5 11.75c-3 2.6-3 7.9 0 10.5 3-2.6 3-7.9 0-10.5"
                    fill="none"
                    strokeWidth={line * 0.65}
                  />
                </g>
                <g
                  data-slot="document-state-icon-tray"
                  className={cn(
                    "[transition-property:opacity,translate] duration-250 ease-out",
                    archived ? "delay-75" : "opacity-0 [translate:0px_4px]",
                  )}
                >
                  <path
                    d="M2.25 13.5h3.6a1.5 1.5 0 0 1 1.5 1.35 1.5 1.5 0 0 0 1.5 1.35h6.3a1.5 1.5 0 0 0 1.5-1.35 1.5 1.5 0 0 1 1.5-1.35h3.6v4.75a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3Z"
                    {...shape}
                  />
                  {/* The foot of the page is out of sight in it, and not below it either. */}
                  {!!wider && <path d="M2.25 18h19.5v6H2.25z" />}
                </g>
              </>
            );
          }}
        >
          <g
            data-slot="document-state-icon-page"
            className={cn(
              "transition-[translate] duration-250 ease-out",
              archived && "[translate:0px_1.5px]",
            )}
          >
            <path
              data-slot="document-state-icon-outline"
              d="M8.25 21.75a3 3 0 0 1-3-3V5.25a3 3 0 0 1 3-3h5.38a1.5 1.5 0 0 1 1.06.44l3.62 3.62a1.5 1.5 0 0 1 .44 1.06V18.75a3 3 0 0 1-3 3Z"
              pathLength={100}
              className={cn(
                "[transition-property:stroke-dasharray,stroke-dashoffset] duration-250 ease-out",
                state === "draft" ? outline.dashed : outline.whole,
              )}
            />
            <path d="M12.75 5.25V7.5a.75.75 0 0 0 .75.75h2.25" />
            <path
              data-slot="document-state-icon-ink"
              d="M8.5 17.5c2-1.5 2-6 3.4-6 1.5 0-.6 6 1.4 6 1.2 0 1-2 2.4-2"
              pathLength={100}
              className={drawnMark(state === "signed")}
            />
          </g>
        </MarksOver>
      </svg>
    );
  },
);
