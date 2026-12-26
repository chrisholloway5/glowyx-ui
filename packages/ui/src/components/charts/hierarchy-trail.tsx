"use client";

import { EllipsisIcon } from "lucide-react";
import { Fragment, type RefObject, useEffect, useRef, useState } from "react";
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsSeparator,
} from "../ui/breadcrumbs.js";

export interface HierarchyTrailProps {
  /** What the data-slots begin with, the same as the chart's: "sunburst-chart". */
  slot: string;
  /** Names the landmark: "Traffic, path". */
  label: string;
  /** The way from the top to the open branch, both included: `path` of useHierarchyView. */
  path: readonly { id: string; name: string }[];
  /** Stands for a top without a name. */
  topLabel: string;
  /** Names the button that unfolds a long way. */
  moreLabel: string;
  /** Opens a branch further up. */
  onOpen: (id: string) => void;
}

/** With more steps than this the way is folded: the first stays, and the last two. */
const MOST = 4;

const step = "inline-flex min-h-6 min-w-6 items-center text-start";

/**
 * The way back up from an opened branch, above a chart that opens. It has one line from the start, also at the top, so that
 * the plot stays where it is when a branch opens. Long names are cut here: the chart says them whole.
 */
export function HierarchyTrail({
  slot,
  label,
  path,
  topLabel,
  moreLabel,
  onOpen,
}: HierarchyTrailProps) {
  const hereRef = useRef<HTMLSpanElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  /** Whether the focus is on a step. React says nothing of a focus that it takes away itself, so this still knows of it. */
  const insideRef = useRef(false);
  const last = path.length - 1;
  const here = path[last]?.id;
  /** The branch whose way was unfolded. With the next one it is folded again. */
  const [whole, setWhole] = useState<string | null>(null);
  const folded = path.length > MOST && whole !== here;
  const shown = folded ? [0, last - 1, last] : path.map((_, i) => i);

  // The step with the focus may go with the branch: it was pressed, a key went up, or the data lost it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it goes with the open branch
  useEffect(() => {
    const step = hereRef.current;
    if (!insideRef.current || !step) return;
    const { activeElement } = step.getRootNode() as Document | ShadowRoot;
    if (!step.closest("nav")?.contains(activeElement)) step.focus({ preventScroll: true });
  }, [here]);
  // The dots go when they are pressed, and the first step that they stood for comes in their place.
  useEffect(() => {
    if (whole !== null) firstRef.current?.focus({ preventScroll: true });
  }, [whole]);

  return (
    <Breadcrumbs
      label={label}
      data-slot={`${slot}-path`}
      className="shrink-0 print:hidden"
      onFocus={() => {
        insideRef.current = true;
      }}
      onBlur={() => {
        insideRef.current = false;
      }}
    >
      <BreadcrumbsList size="sm" className={folded ? "flex-nowrap" : undefined}>
        {shown.map((i) => {
          const { id, name } = path[i] as (typeof path)[number];
          return (
            <Fragment key={id}>
              {i > 0 ? <BreadcrumbsSeparator /> : null}
              {folded && i === last - 1 ? (
                <>
                  <BreadcrumbsItem className="shrink-0">
                    <BreadcrumbsLink
                      data-slot={`${slot}-path-more`}
                      aria-label={moreLabel}
                      render={<button type="button" onClick={() => setWhole(here ?? null)} />}
                      className={`${step} justify-center`}
                    >
                      <EllipsisIcon aria-hidden="true" className="size-4" />
                    </BreadcrumbsLink>
                  </BreadcrumbsItem>
                  <BreadcrumbsSeparator />
                </>
              ) : null}
              <BreadcrumbsItem>
                {i === last ? (
                  <span
                    ref={hereRef as RefObject<HTMLSpanElement>}
                    data-slot={`${slot}-here`}
                    aria-current="location"
                    tabIndex={-1}
                    className={`${step} rounded-sm font-medium text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring`}
                  >
                    <bdi data-slot={`${slot}-path-name`} className="max-w-48 truncate">
                      {name || topLabel}
                    </bdi>
                  </span>
                ) : (
                  <BreadcrumbsLink
                    render={
                      <button
                        ref={i === 1 ? (firstRef as RefObject<HTMLButtonElement>) : undefined}
                        type="button"
                        onClick={() => {
                          // Safari doesn't focus a button that is clicked.
                          insideRef.current = true;
                          onOpen(id);
                        }}
                      />
                    }
                    className={step}
                  >
                    <bdi data-slot={`${slot}-path-name`} className="max-w-48 truncate">
                      {name || topLabel}
                    </bdi>
                  </BreadcrumbsLink>
                )}
              </BreadcrumbsItem>
            </Fragment>
          );
        })}
      </BreadcrumbsList>
    </Breadcrumbs>
  );
}
