"use client";

import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  IconButton,
  useSavedViews,
} from "glowyx-ui";
import { ArrowLeft, ChevronDown, ChevronUp, PackageCheck } from "lucide-react";
import type { Ref } from "react";
import { orderHref, pages } from "@/content/site";
import { orderViews } from "@/lib/orders";
import { getPiles } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { FIRST, listOfView, type Walk } from "@/lib/walk";
import { LinkButton } from "./link-button";
import { countText, numberText } from "./money";

/** The next one after this order that nobody has dealt with. */
export function nextOf({ ids, done }: Walk, from: string): string | undefined {
  const at = ids.indexOf(from);
  const isOpen = (id: string) => id !== from && !done.has(id);
  return ids.slice(at + 1).find(isOpen);
}

const useViews = () => useSavedViews({ storageKey: "order-views", defaults: orderViews }).views;

/** What a list is called: as the view that it is, or simply "Your list". */
function useNameOf(list: string): string {
  const view = useViews().find((each) => listOfView(each) === list);
  return !view ? "Your list" : view.id === "all" ? "All orders" : view.name;
}

/**
 * Stands above an order that was opened from a list: which list it is, how far somebody has got, and the way
 * to the next. It is as high while the list is still being taken down.
 */
export function WalkBar({
  walk,
  list,
  id,
  back,
  onOpen,
  keys,
}: {
  walk: Walk | null;
  list: string;
  /** `null` at the end of the list. */
  id: string | null;
  back: string;
  onOpen: (id: string) => void;
  keys: boolean;
}) {
  const name = useNameOf(list);
  const count = walk?.ids.length ?? 0;
  const at = walk ? (id === null ? count : id === FIRST ? 0 : walk.ids.indexOf(id)) : -1;
  const done = walk?.done.size ?? 0;
  const previous = walk?.ids[at - 1];
  const next = walk?.ids[at + 1];
  return (
    <div className="relative border-border border-b bg-muted/50 print:hidden">
      <nav aria-label="Work through the list" className="flex h-10 items-center gap-1 px-2 lg:px-4">
        <LinkButton variant="ghost" size="sm" href={back} className="min-w-0">
          <ArrowLeft className="rtl:-scale-x-100" /> <span className="truncate">{name}</span>
        </LinkButton>
        <p className="min-w-0 flex-1 truncate text-muted-foreground text-sm tabular-nums">
          {walk &&
            (at < 0
              ? `Not among its ${countText(count, "order")}`
              : id === null
                ? "The end"
                : `${numberText(at + 1)} of ${numberText(count)}`)}
          {done > 0 && <span className="text-foreground">, {numberText(done)} done</span>}
        </p>
        <IconButton
          label="Previous order"
          size="sm"
          shape="square"
          tooltipSide="bottom"
          {...(keys && { shortcut: "k" })}
          disabled={!previous}
          focusableWhenDisabled
          onClick={() => previous && onOpen(previous)}
        >
          <ChevronUp />
        </IconButton>
        <IconButton
          label="Next order"
          size="sm"
          shape="square"
          tooltipSide="bottom"
          {...(keys && { shortcut: "j" })}
          disabled={!next}
          focusableWhenDisabled
          onClick={() => next && onOpen(next)}
        >
          <ChevronDown />
        </IconButton>
      </nav>
      {/* How much of the list is dealt with. The words above say it too. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-primary transition-transform duration-300 rtl:origin-right motion-reduce:transition-none"
        style={{ transform: `scaleX(${count > 0 ? done / count : 0})` }}
      />
    </div>
  );
}

/** After the last order: what was left out on the way, and which list waits next. */
export function WalkEnd({
  walk,
  list,
  titleRef,
}: {
  walk: Walk | null;
  list: string;
  titleRef: Ref<HTMLHeadingElement>;
}) {
  const name = useNameOf(list);
  const views = useViews().filter((each) => each.id !== "all" && listOfView(each) !== list);
  const { data } = useAnswer(`piles:end:${views.map(({ id }) => id).join()}`, (signal) =>
    getPiles(views, signal),
  );
  const open = walk ? walk.ids.filter((id) => !walk.done.has(id)) : [];
  const more = views.flatMap((view) => {
    const count = data?.find(({ id }) => id === view.id)?.count ?? 0;
    return count > 0 ? [{ view, count }] : [];
  })[0];
  const [first] = open;
  return (
    <EmptyState size="lg">
      <EmptyStateMedia>
        <PackageCheck />
      </EmptyStateMedia>
      <EmptyStateTitle
        render={
          <h1 ref={titleRef} tabIndex={-1} className="focus-visible:outline-hidden">
            {walk?.ids.length === 0 ? `Nothing waits in “${name}”` : `That was all of “${name}”`}
          </h1>
        }
      />
      <EmptyStateDescription>
        {walk
          ? walk.ids.length === 0
            ? "No order is like that now."
            : open.length > 0
              ? `${numberText(walk.done.size)} done, and ${numberText(open.length)} left as they were.`
              : walk.ids.length === 1
                ? "It is done."
                : `All ${numberText(walk.ids.length)} are done.`
          : "\u00a0"}
      </EmptyStateDescription>
      <EmptyStateActions>
        {more && (
          <LinkButton href={`${pages.orders.href}?${listOfView(more.view)}&view=${more.view.id}`}>
            On to “{more.view.name}”: {numberText(more.count)}
          </LinkButton>
        )}
        {first && (
          <LinkButton variant="outline" href={orderHref(first, list)}>
            Look at what is left
          </LinkButton>
        )}
        <LinkButton variant="ghost" href={pages.start.href}>
          Start
        </LinkButton>
      </EmptyStateActions>
    </EmptyState>
  );
}
