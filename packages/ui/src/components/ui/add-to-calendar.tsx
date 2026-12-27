"use client";

import { CalendarPlusIcon, ChevronDownIcon, DownloadIcon, RssIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, useEffect } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useNow } from "../../hooks/use-now.js";
import {
  type CalendarLink,
  type CalendarLinkEvent,
  type CalendarLinkName,
  calendarLinks,
  eventEnd,
  wholeEvent,
} from "../../lib/calendar-links.js";
import { downloadFile } from "../../lib/download-file.js";
import { icsBlob, toIcs } from "../../lib/ics.js";
import { LateMenu } from "../../lib/late-menu.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { Button, type ButtonProps } from "./button.js";

/** All words that AddToCalendar writes. */
export interface AddToCalendarLabels {
  /** What the button says. Default "Add to calendar". */
  add: string;
  /** The same button when it is too late. Default "This event is over". */
  over: string;
  /** The file, in the menu. Default "Calendar file (.ics)". */
  file: string;
  /** The calendar that goes on, in the menu. Default "Subscribe". */
  subscribe: string;
  /** Said behind a calendar on the web. Default "opens in a new tab". */
  newTab: string;
  /** Said once the browser has the file. Default "Calendar file saved". */
  saved: string;
}

const english: AddToCalendarLabels = {
  add: "Add to calendar",
  over: "This event is over",
  file: "Calendar file (.ics)",
  subscribe: "Subscribe",
  newTab: "opens in a new tab",
  saved: "Calendar file saved",
};

export interface AddToCalendarOwnProps {
  /**
   * What to add. `start` and `end` are moments, two days, or times on the clocks of `timeZone`. Without
   * an end it takes one hour, or one day.
   */
  event: CalendarLinkEvent;
  /** The name of the file, without its ending. Default `"event"`. */
  fileName?: string | undefined;
  /**
   * Your own: "studio.example". It belongs to the event's id in the file, so that a file that is opened
   * again changes the event and doesn't double it. Default: the host of the page.
   */
  domain?: string | undefined;
  /**
   * Calendars on the web, which turn the button into a menu: `"google"`, `"outlook"`, `"microsoft365"`,
   * or a name and an address of your own. One that can't take the event isn't offered.
   */
  links?: readonly (CalendarLinkName | CalendarLink)[] | undefined;
  /** The same file on your server, used in place of one made here. It works before any script has run. */
  href?: string | undefined;
  /** The address of a calendar that goes on, "webcal://studio.example/courses.ics". It adds "Subscribe". */
  feedHref?: string | undefined;
  /** Lets people add an event that is over. Default `false`. */
  allowPast?: boolean | undefined;
  /** The time on the server, so that its HTML knows already which events are over: see useNow. */
  now?: InstantLike | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Runs when something was chosen, with the calendar's name for one on the web. */
  onAdd?: ((kind: "file" | "feed" | "link", label: string) => void) | undefined;
  /** Your own words. Those you leave out are English. */
  labels?:
    | { [Name in keyof AddToCalendarLabels]?: AddToCalendarLabels[Name] | undefined }
    | undefined;
}

export type AddToCalendarProps = AddToCalendarOwnProps &
  Omit<ButtonProps, keyof AddToCalendarOwnProps | "children" | "render" | "nativeButton">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function report(problem: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.error(`Glowyx UI: AddToCalendar can't read its event, so its button is off. ${problem}`);
}

/** When an event is over and the addresses it has, or what is wrong with it. */
function read(event: CalendarLinkEvent, links: readonly (CalendarLinkName | CalendarLink)[]) {
  try {
    const found = links.flatMap((given) => {
      const { label, getHref } = typeof given === "string" ? calendarLinks[given] : given;
      const href = getHref(event);
      return href ? [{ label, href }] : [];
    });
    return { end: eventEnd(event), found };
  } catch (error) {
    return { end: null, found: [], problem: String(error) };
  }
}

const iconClasses = "shrink-0 text-muted-foreground";
/** At least as high as a Button. Words that are too long for one line go on in the next. */
const heights = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) py-1",
  md: "min-h-(--glowyx-control-md,--spacing(10)) py-2",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) py-2",
};

/**
 * A button that puts an event into the reader's own calendar: as a file, which every calendar app
 * opens, or by the address of a calendar on the web. Nothing is loaded or sent before it is pressed.
 * Every other prop and `ref` go to the button.
 */
export const AddToCalendar = forwardRef<HTMLElement, AddToCalendarProps>(function AddToCalendar(
  {
    event: given,
    fileName = "event",
    domain,
    links = [],
    href,
    feedHref,
    allowPast = false,
    now: serverNow,
    onAdd,
    labels,
    variant = "outline",
    size = "md",
    disabled,
    onClick,
    className,
    ...props
  },
  ref,
) {
  const said = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: AddToCalendarLabels = { ...english, ...Object.fromEntries(said) };
  const { timeZone, now: settingsNow } = useDateSettings();
  const now = useNow({ now: serverNow ?? settingsNow });
  const { announce, region } = useAnnounce({ delay: 100 });

  const event = { ...given, timeZone: given.timeZone ?? timeZone };
  const { end, found, problem } = read(event, links);
  const isOver = !allowPast && now !== null && end !== null && end <= now;
  const isOff = disabled || isOver || problem !== undefined;
  const isMenu = feedHref !== undefined || found.length > 0;
  useEffect(() => {
    if (problem) report(problem);
  }, [problem]);

  const save = () => {
    if (!href) {
      const text = toIcs([wholeEvent(event)], { domain: domain ?? window.location.hostname });
      downloadFile(icsBlob(text), `${fileName}.ics`);
      announce(words.saved);
    }
    onAdd?.("file", words.file);
  };

  const word = isOver ? words.over : words.add;
  const inside = (
    <>
      <CalendarPlusIcon aria-hidden="true" data-slot="add-to-calendar-icon" />
      {/* The words that don't show lie under those that do, unseen: a server doesn't know what is over,
          and the button must not grow when the browser says so. */}
      <span data-slot="add-to-calendar-label" className="grid min-w-0 wrap-anywhere">
        <span data-slot="add-to-calendar-word" className="[grid-area:1/1]">
          {word}
        </span>
        <span
          data-slot="add-to-calendar-width"
          aria-hidden="true"
          className="invisible [grid-area:1/1]"
        >
          {isOver ? words.add : words.over}
        </span>
      </span>
    </>
  );
  const button = {
    ...props,
    variant,
    size,
    disabled: isOff,
    className: mergeClassName(["h-auto max-w-full whitespace-normal", heights[size]], className),
    "data-slot": "add-to-calendar",
    "data-over": isOver ? "" : undefined,
  };

  if (!isMenu) {
    // One that is off leads nowhere.
    // biome-ignore lint/a11y/useAnchorContent: the button puts its words into it
    const link = href && !isOff && { nativeButton: false, render: <a href={href} download /> };
    return (
      <>
        <Button
          {...button}
          ref={ref}
          {...link}
          onClick={(press) => {
            onClick?.(press);
            if (!press.defaultPrevented) save();
          }}
        >
          {inside}
        </Button>
        {region}
      </>
    );
  }

  const file = (
    <>
      <DownloadIcon aria-hidden="true" data-slot="add-to-calendar-icon" className={iconClasses} />
      {words.file}
    </>
  );
  return (
    <>
      <LateMenu
        triggerRef={ref as ForwardedRef<HTMLButtonElement>}
        trigger={
          <Button {...button} onClick={onClick}>
            {inside}
            <ChevronDownIcon aria-hidden="true" data-slot="add-to-calendar-icon" />
          </Button>
        }
      >
        {({ MenuItem, MenuLinkItem, MenuSeparator }) => (
          <>
            {href ? (
              <MenuLinkItem href={href} download onClick={save}>
                {file}
              </MenuLinkItem>
            ) : (
              <MenuItem onClick={save}>{file}</MenuItem>
            )}
            {feedHref !== undefined && (
              <MenuLinkItem href={feedHref} onClick={() => onAdd?.("feed", words.subscribe)}>
                <RssIcon
                  aria-hidden="true"
                  data-slot="add-to-calendar-icon"
                  className={iconClasses}
                />
                {words.subscribe}
              </MenuLinkItem>
            )}
            {found.length > 0 && <MenuSeparator />}
            {found.map(({ label, href: address }) => (
              <MenuLinkItem
                key={label}
                href={address}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onAdd?.("link", label)}
              >
                <span data-slot="add-to-calendar-link" className="relative min-w-0 wrap-anywhere">
                  {label}
                  <span data-slot="add-to-calendar-note" className="sr-only">
                    {` (${words.newTab})`}
                  </span>
                </span>
              </MenuLinkItem>
            ))}
          </>
        )}
      </LateMenu>
      {region}
    </>
  );
});
