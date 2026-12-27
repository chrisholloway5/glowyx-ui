"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Button } from "./button.js";
import { Callout, CalloutContent, CalloutTitle } from "./callout.js";
import { Item, ItemContent, ItemDescription, ItemList, ItemTitle } from "./item-list.js";

export interface DoubleEntry {
  id: string;
  title: string;
  href?: string | undefined;
  detail?: ReactNode | undefined;
  /** What is alike, such as "same phone number". */
  alike: readonly string[];
  /** It surely is the same. */
  sure?: boolean | undefined;
}

export interface DoubleEntryWarningLabels {
  /** Names the region. Default "Possible duplicates". */
  region: string;
  /** Default "This may be here already". */
  title: string;
  /** When one is `sure`. Default "This is here already". */
  sure: string;
  /** Default "and 4 more". */
  more: (count: string) => string;
  /** Default "It is a new one". */
  dismiss: string;
  /** Said once for a set of matches of which none is `sure`. Default "2 entries look like this one". */
  found: (count: number, text: string) => string;
}

export interface DoubleEntryWarningOwnProps {
  /** The entries that look like the one being typed, when your app holds them. */
  matches?: readonly DoubleEntry[] | undefined;
  /** Looks for them, in place of `matches`. When it fails, nothing is shown. */
  find?: ((context: { signal: AbortSignal }) => Promise<readonly DoubleEntry[]>) | undefined;
  /** A text or number that starts `find` again, after `delay`. With `""` or `null` nothing is sought. */
  watch?: string | number | null | undefined;
  /** Milliseconds after the last change of `watch`. Default `400`. */
  delay?: number | undefined;
  /** How many entries show. Default `3`. */
  max?: number | undefined;
  /** Opens an entry. With `href` it runs before the link. */
  onOpen?: ((entry: DoubleEntry, event: MouseEvent<HTMLElement>) => void) | undefined;
  /** Called with the ids when somebody says that it is a new one. */
  onDismiss?: ((ids: string[]) => void) | undefined;
  /** The ids that are put aside. */
  dismissed?: readonly string[] | undefined;
  /** Default none. */
  defaultDismissed?: readonly string[] | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Its words, for another language. */
  labels?: Partial<DoubleEntryWarningLabels> | undefined;
}

export type DoubleEntryWarningProps = DoubleEntryWarningOwnProps &
  Omit<PartProps<"div">, keyof DoubleEntryWarningOwnProps | "children">;

const defaults: DoubleEntryWarningLabels = {
  region: "Possible duplicates",
  title: "This may be here already",
  sure: "This is here already",
  more: (count) => `and ${count} more`,
  dismiss: "It is a new one",
  found: (count, text) =>
    count === 1 ? "1 entry looks like this one" : `${text} entries look like this one`,
};

const none: readonly string[] = [];
/** How long the room stays once the matches are gone, so that nothing below jumps under a finger. */
const KEEP = 1000;

/** What the notice stands in: it stays when the notice goes, and hands the focus on. */
function Place({
  root,
  part,
  find,
  children,
}: {
  root: RefObject<HTMLDivElement>;
  part: string;
  find: () => HTMLElement | null | undefined;
  children: ReactNode;
}) {
  useFocusHandover(root, part, find);
  return (
    <div ref={root} data-slot="double-entry-warning-place" className="contents">
      {children}
    </div>
  );
}

/**
 * Shows entries that look like the one being typed, so that nobody makes the same twice. It compares
 * nothing itself and never stops saving.
 */
export const DoubleEntryWarning = forwardRef<HTMLDivElement, DoubleEntryWarningProps>(
  function DoubleEntryWarning(
    {
      matches,
      find,
      watch,
      delay = 400,
      max = 3,
      onOpen,
      onDismiss,
      dismissed: dismissedProp,
      defaultDismissed = none,
      size = "md",
      locale: givenLocale,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const say = { ...defaults, ...labels };
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const [found, setFound] = useState<readonly DoubleEntry[]>([]);
    const [dismissed, setDismissed] = useControllableState<readonly string[], never[]>({
      value: dismissedProp,
      defaultValue: defaultDismissed,
      name: "dismissed",
    });

    const seek = useStableCallback((signal: AbortSignal) => find?.({ signal }) ?? []);
    const seeks = find !== undefined && matches === undefined;
    /** What is there from the start is looked for at once, and what is typed after a pause. */
    const wait = useRef(0);
    useEffect(() => {
      if (!seeks) return;
      const pause = wait.current;
      wait.current = delay;
      if (watch === null || watch === "") {
        // eslint-disable-next-line -- an emptied field empties the list
        setFound([]);
        return;
      }
      const controller = new AbortController();
      const { signal } = controller;
      const show = (entries: readonly DoubleEntry[]) => {
        if (!signal.aborted) setFound(entries);
      };
      const timer = setTimeout(() => {
        // Those of the text before are none of this one, also when nobody knows any.
        new Promise<readonly DoubleEntry[]>((done) => done(seek(signal))).then(show, () =>
          show([]),
        );
      }, pause);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [watch, delay, seeks, seek]);

    const entries = (matches ?? found).filter(({ id }) => !dismissed.includes(id));
    const shown = entries.slice(0, max);
    const sure = entries.some((entry) => entry.sure);
    const locale = useFormatLocale(givenLocale);
    const count = new Intl.NumberFormat(locale);

    const listFormat = new Intl.ListFormat(locale, { type: "unit" });

    const set = entries
      .map(({ id }) => id)
      .sort()
      .join("\n");
    const { announce, region } = useAnnounce({ delay: 100 });
    const said = useRef(new Set<string>());
    useEffect(() => {
      const key = `${sure}\n${set}`;
      if (!set || said.current.has(key)) return;
      said.current.add(key);
      announce(sure ? say.sure : say.found(entries.length, count.format(entries.length)));
    });

    // The room that was taken last, held for a moment once there is nothing to show.
    const height = useRef(0);
    const [held, setHeld] = useState(0);
    useIsomorphicLayoutEffect(() => {
      if (set) {
        height.current = root.current?.offsetHeight ?? 0;
        setHeld(0);
      } else if (height.current) {
        setHeld(height.current);
        height.current = 0;
      }
    });
    useEffect(() => {
      if (!held) return;
      const timer = setTimeout(() => setHeld(0), KEEP);
      return () => clearTimeout(timer);
    }, [held]);

    // The field before the notice, where the focus goes when what had it goes.
    const place = useRef<HTMLDivElement>(null);
    // No element until there is something to say; then it stays, to see the focus go.
    const [had, setHad] = useState(false);
    if (!had && shown.length > 0) setHad(true);
    const field = () => {
      const element = place.current;
      if (!element) return null;
      const scope = element.closest("form, [role$=dialog]") ?? element.ownerDocument.body;
      const stops = tabbableIn(scope).filter((stop) => !element.contains(stop));
      const before = stops.filter(
        (stop) => element.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_PRECEDING,
      );
      return before[before.length - 1] ?? stops[0];
    };

    function dismiss() {
      const ids = entries.map(({ id }) => id);
      setDismissed([...dismissed, ...ids]);
      onDismiss?.(ids);
    }

    return (
      <>
        {region}
        {had && (
          <Place root={place as RefObject<HTMLDivElement>} part={set} find={field}>
            {shown.length > 0 ? (
              <Callout
                ref={ref}
                tone={sure ? "warning" : "info"}
                // The title says it, in words that can be changed.
                toneLabel={null}
                size={size}
                className={cn("wrap-break-word w-full min-w-0", className as string)}
                role="region"
                aria-label={say.region}
                {...props}
                data-slot="double-entry-warning"
                data-sure={sure ? "" : undefined}
              >
                <CalloutTitle>{sure ? say.sure : say.title}</CalloutTitle>
                <CalloutContent className="flex min-w-0 flex-col gap-2">
                  <ItemList size="sm" className="-mx-3 w-auto" aria-label={say.region}>
                    {shown.map((entry) => (
                      <Item
                        key={entry.id}
                        href={entry.href}
                        onClick={onOpen ? (event) => onOpen(entry, event) : undefined}
                      >
                        <ItemContent>
                          <ItemTitle lines={3} className="line-clamp-none">
                            <bdi>{entry.title}</bdi>
                          </ItemTitle>
                          <ItemDescription lines={3} className="line-clamp-none" render={<div />}>
                            {entry.detail != null && <div>{entry.detail}</div>}
                            <div data-slot="double-entry-warning-alike" suppressHydrationWarning>
                              {listFormat.format(entry.alike)}
                            </div>
                          </ItemDescription>
                        </ItemContent>
                      </Item>
                    ))}
                  </ItemList>
                  {entries.length > shown.length && (
                    <p
                      data-slot="double-entry-warning-note"
                      className="m-0"
                      suppressHydrationWarning
                    >
                      {say.more(count.format(entries.length - shown.length))}
                    </p>
                  )}
                  <Button variant="outline" size="sm" className="self-start" onClick={dismiss}>
                    {say.dismiss}
                  </Button>
                </CalloutContent>
              </Callout>
            ) : (
              held > 0 && (
                <div
                  ref={ref as ForwardedRef<HTMLDivElement>}
                  data-slot="double-entry-warning-room"
                  aria-hidden="true"
                  style={{ minHeight: held }}
                />
              )
            )}
          </Place>
        )}
      </>
    );
  },
);
