"use client";

import { cn } from "cn";
import {
  Button,
  DashboardCard,
  type DashboardCardProps,
  IconButton,
  Toggle,
  useAnnounce,
} from "glowyx-ui";
import { ArrowDownIcon, ArrowUpIcon, PinIcon } from "lucide-react";
import { type ReactNode, type RefObject, useState } from "react";
import type { labels as ourLabels, Place } from "./dashboard-start-data";
import { movedBy } from "./dashboard-start-rows";

interface ShortcutsProps extends Pick<DashboardCardProps, "status" | "onRetry" | "skeleton"> {
  /** Gets the focus when something above it has gone. */
  heading: RefObject<HTMLSpanElement | null>;
  places: readonly Place[];
  pins: readonly string[];
  onPinsChange: ((ids: string[]) => void) | undefined;
  labels: typeof ourLabels;
  failed: ReactNode;
}

/** The pinned places, and, after a press on "Change", all of them with a pin and their order. */
export function Shortcuts({
  heading,
  places,
  pins,
  onPinsChange,
  labels,
  failed,
  ...card
}: ShortcutsProps) {
  // Those that come later count too, until somebody changes them here.
  const [own, setOwn] = useState<readonly string[] | null>(null);
  const ids = own ?? pins;
  const [isChanging, setIsChanging] = useState(false);
  const { announce, region } = useAnnounce();

  const placeOf = new Map(places.map((place) => [place.id, place]));
  // One that was taken away, or that this person may not see any more, drops out.
  const pinned = ids.filter((id) => placeOf.has(id));
  const others = places.filter(({ id }) => !pinned.includes(id));

  const change = (next: string[]) => {
    setOwn(next);
    onPinsChange?.(next);
  };
  const move = (place: Place, by: -1 | 1) => {
    const next = movedBy(pinned, place.id, by);
    change(next);
    announce(labels.moved(place.label, next.indexOf(place.id) + 1, next.length));
  };

  if (places.length === 0 && card.status === "ready") return null;

  return (
    <DashboardCard
      {...card}
      title={
        <span
          ref={heading}
          tabIndex={-1}
          className="rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {labels.places}
        </span>
      }
      label={labels.places}
      span={7}
      action={
        // There is nothing to change before the places are there.
        card.status === "loading" || card.status === "error" ? undefined : (
          <Button
            variant="link"
            size="sm"
            className="-my-0.5 px-0"
            onClick={() => setIsChanging(!isChanging)}
          >
            {isChanging ? labels.finish : labels.change}
          </Button>
        )
      }
    >
      {failed}
      {isChanging ? (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
          role="list"
          className="list-none text-sm"
        >
          {[...pinned.map((id) => placeOf.get(id) as Place), ...others].map((place) => {
            const at = pinned.indexOf(place.id);
            return (
              <li
                key={place.id}
                className="flex min-h-13 min-w-0 items-center gap-1 border-border py-1 not-first:border-t"
              >
                <span className="wrap-anywhere min-w-0 grow">{place.label}</span>
                {at >= 0 && (
                  <>
                    <IconButton
                      label={labels.earlier(place.label)}
                      disabled={at === 0}
                      focusableWhenDisabled
                      onClick={() => move(place, -1)}
                    >
                      <ArrowUpIcon />
                    </IconButton>
                    <IconButton
                      label={labels.later(place.label)}
                      disabled={at === pinned.length - 1}
                      focusableWhenDisabled
                      onClick={() => move(place, 1)}
                    >
                      <ArrowDownIcon />
                    </IconButton>
                  </>
                )}
                <Toggle
                  aria-label={labels.pinOf(place.label)}
                  pressed={at >= 0}
                  onPressedChange={(isPinned) =>
                    change(
                      isPinned ? [...pinned, place.id] : pinned.filter((id) => id !== place.id),
                    )
                  }
                >
                  <PinIcon aria-hidden="true" />
                  {labels.pin}
                </Toggle>
              </li>
            );
          })}
        </ul>
      ) : pinned.length === 0 ? (
        <p className="py-2 text-muted-foreground text-sm">{labels.noPlaces}</p>
      ) : (
        <ul
          // biome-ignore lint/a11y/noRedundantRoles: see above
          role="list"
          className="grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,max(8.5rem,30%)),1fr))] gap-2"
        >
          {pinned.map((id) => {
            const { label, href, icon } = placeOf.get(id) as Place;
            return (
              <li key={id} className="min-w-0">
                <a
                  href={href}
                  className={cn(
                    "wrap-anywhere flex h-full min-h-13 min-w-0 items-center gap-2 rounded-lg bg-muted px-3 py-2 font-medium text-sm transition-colors hover:bg-foreground/10 motion-reduce:transition-none",
                    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring forced-colors:border",
                    "[&>svg]:size-4 [&>svg]:shrink-0",
                  )}
                >
                  {icon}
                  <span className="min-w-0">{label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {region}
    </DashboardCard>
  );
}
