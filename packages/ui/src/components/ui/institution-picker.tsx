"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { MatchText, matchScore, rankItems } from "../../lib/match-score.js";
import { safeUrl } from "../../lib/safe-url.js";
import { AsyncCombobox, type AsyncComboboxLabels } from "./async-combobox.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { IconButton } from "./icon-button.js";
import { Spinner } from "./spinner.js";

export interface Institution {
  id: string;
  name: string;
  /** A short name, such as `"TU"`. */
  short?: string | undefined;
  town?: string | undefined;
  country?: string | undefined;
  /** Its logo. */
  src?: string | undefined;
}

export interface InstitutionPickerLabels extends AsyncComboboxLabels {
  /** The heading over those remembered. Default `"Used on this device"`. */
  used: string;
  /** The button that forgets one. Default `"Forget Northfield College"`. */
  forget: (name: string) => string;
  /** While the page changes. Default `"Going to Northfield College"`. */
  going: (name: string) => string;
}

const english = {
  used: "Used on this device",
  forget: (name: string) => `Forget ${name}`,
  going: (name: string) => `Going to ${name}`,
  empty: "Nothing found",
};

export interface InstitutionPickerOwnProps {
  /** Asks your server for the institutions that fit the query. Default: searches `institutions`. */
  load?: ((request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Institution>>) | undefined;
  /** A list given whole, searched here by name, short name and town. Default none. */
  institutions?: readonly Institution[] | undefined;
  /** Where choosing one leads: its own sign-in. Default: nowhere. */
  getHref?: ((institution: Institution) => string | undefined) | undefined;
  /** Called with the one that was chosen. */
  onValueChange?: ((institution: Institution) => void) | undefined;
  /** Remembers the ids and names of the last chosen ones on this device under this key. Default none. */
  rememberKey?: string | undefined;
  /** How many are remembered. Default `3`. */
  rememberMax?: number | undefined;
  /** What is shown when nothing is found. Default none. */
  notListed?: ReactNode | undefined;
  /** The height of the field. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** What shows while nothing is typed. Default none. */
  placeholder?: string | undefined;
  /** How long the typing has to pause before `load` is asked, in milliseconds. Default `250`, `0` for a given list. */
  delay?: number | undefined;
  /** Called with what `load` threw. Default: it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The words, in English unless you give others. Default English. */
  labels?: Partial<InstitutionPickerLabels> | undefined;
}

export type InstitutionPickerProps = InstitutionPickerOwnProps &
  Omit<
    ComponentPropsWithoutRef<"input">,
    keyof InstitutionPickerOwnProps | "children" | "multiple" | "value" | "defaultValue"
  >;

/** As many at a time as a list shows without much scrolling. */
const PAGE = 20;

/** A list given whole, searched here. A short name that was typed stands first. */
function searchInstitutions(
  institutions: readonly Institution[],
  query: string,
): readonly Institution[] {
  if (!query) return institutions;
  const ranked = rankItems([{ items: institutions }], query, {
    itemToStringLabel: ({ name }: Institution) => name,
    itemToKeywords: ({ short, town }: Institution) =>
      [short, town].filter((word) => word !== undefined),
  })[0]?.items as readonly Institution[] | undefined;
  const { compare } = new Intl.Collator(undefined, { usage: "search", sensitivity: "base" });
  const isShort = ({ short }: Institution) => short !== undefined && compare(short, query) === 0;
  return [...(ranked ?? [])].sort((a, b) => Number(isShort(b)) - Number(isShort(a)));
}

const none: readonly Institution[] = [];
const isSameList = (before: readonly Institution[], after: readonly Institution[]) =>
  before.length === after.length &&
  before.every((one, at) => {
    const other = after[at] as Institution;
    return (["id", "name", "short", "town", "country"] as const).every(
      (part) => one[part] === other[part],
    );
  });

/** Whether the link leaves the page, and doesn't only jump within it. */
const isAway = (href: string) => {
  const to = new URL(href, document.baseURI);
  return to.hash === "" || to.href.split("#")[0] !== location.href.split("#")[0];
};

type Kept = { id: string; name: string };
const nothing: Kept[] = [];
const isKept = (value: unknown): Kept[] | undefined =>
  Array.isArray(value) &&
  value.every((one) => typeof one?.id === "string" && typeof one.name === "string")
    ? (value as Kept[])
    : undefined;

/**
 * Finds one's school, clinic or firm among thousands, remembers it on this device and goes on to its
 * own sign-in. `className` styles the root; `ref` and other props go to the input.
 */
export const InstitutionPicker = forwardRef(function InstitutionPicker(
  {
    load,
    institutions = none,
    getHref,
    onValueChange,
    rememberKey,
    rememberMax = 3,
    notListed,
    size,
    disabled,
    delay,
    labels,
    onError,
    className,
    onChange,
    ...props
  }: InstitutionPickerProps,
  forwardedRef: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const words = { ...english, ...labels };
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(forwardedRef, input);
  const { value: kept, setValue: setKept } = useRemembered<Kept[]>(rememberKey, {
    defaultValue: nothing,
    parse: isKept,
  });
  const [going, setGoing] = useState<Kept>();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  /** The queries that nothing was found for. An answer that is known isn't loaded again. */
  const [vain, setVain] = useState<ReadonlySet<string>>(new Set());
  // The answers are kept by query, so another list starts the search again.
  const [given, setGiven] = useState({ list: institutions, version: 0 });
  if (given.list !== institutions) {
    const isSame = isSameList(given.list, institutions);
    setGiven({ list: institutions, version: given.version + (isSame ? 0 : 1) });
    if (!isSame) {
      setVain(new Set());
      setQuery("");
    }
  }
  const root = useRef<HTMLDivElement>(null);
  const forgotten = useRef<number | undefined>(undefined);
  // A forgotten one takes its button with it: the next one stands in, or the field.
  const shown = kept.slice(0, rememberMax);
  useFocusHandover(root, [given.version, ...shown.map(({ id }) => id)].join("\n"), () => {
    const at = forgotten.current;
    forgotten.current = undefined;
    if (at === undefined) return input.current;
    const rows = root.current?.querySelectorAll<HTMLElement>(
      "[data-slot=institution-picker-used-item]",
    );
    return rows?.[Math.min(at, rows.length - 1)] ?? input.current;
  });

  // Back from the sign-in, the browser shows the page as it was left.
  useEffect(() => {
    const back = () => setGoing(undefined);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  const byId = (one: Kept): Institution => institutions.find(({ id }) => id === one.id) ?? one;
  const hrefOf = (institution: Institution) => safeUrl(getHref?.(institution))?.href;

  const remember = ({ id, name }: Institution) => {
    if (rememberKey === undefined) return;
    setKept((last) => [{ id, name }, ...last.filter((one) => one.id !== id)].slice(0, rememberMax));
  };

  const choose = (institution: Institution) => {
    remember(institution);
    onValueChange?.(institution);
    const href = hrefOf(institution);
    if (href === undefined) return;
    if (isAway(href)) setGoing(institution);
    const link = document.createElement("a");
    link.href = href;
    link.click();
  };

  const forget = (id: string, index: number) => {
    forgotten.current = index;
    setKept((last) => last.filter((one) => one.id !== id));
  };

  const renderItem = (institution: Institution) => (
    <span data-slot="institution-picker-option" className="flex min-w-0 items-center gap-2">
      <Avatar aria-hidden="true" size="sm" shape="square">
        {institution.src !== undefined && <AvatarImage src={institution.src} alt="" />}
        <AvatarFallback>{initialsOf(institution.name)}</AvatarFallback>
      </Avatar>
      <span data-slot="institution-picker-text" className="flex min-w-0 flex-col wrap-anywhere">
        {/* A `bdi` that is a flex item itself goes to its own side, and not to the list's. */}
        <span data-slot="institution-picker-name">
          <bdi>
            <MatchText
              text={institution.name}
              ranges={matchScore(institution.name, query)?.ranges}
            />
          </bdi>
        </span>
        <span data-slot="institution-picker-facts" className="text-muted-foreground text-xs">
          {[...new Set([institution.short, institution.town, institution.country])].map(
            (note) =>
              note !== undefined && (
                <span data-slot="institution-picker-fact" key={note} className="me-2">
                  <span data-slot="institution-picker-comma" className="sr-only">
                    ,{" "}
                  </span>
                  <bdi>{note}</bdi>
                </span>
              ),
          )}
        </span>
      </span>
    </span>
  );

  return (
    <div
      ref={root}
      data-slot="institution-picker"
      className={cn("flex min-w-0 flex-col gap-2", className)}
    >
      <AsyncCombobox<Institution>
        {...props}
        key={given.version}
        ref={ref}
        open={open}
        onOpenChange={(isOpen, { reason }) => {
          setOpen(isOpen);
          if (isOpen && reason !== "input-change") setQuery("");
        }}
        onChange={(event) => {
          onChange?.(event);
          setQuery(event.target.value.trim());
        }}
        size={size}
        disabled={disabled}
        labels={words}
        delay={delay ?? (load ? undefined : 0)}
        onError={onError}
        load={async (request) => {
          let page: AsyncOptionsPage<Institution>;
          if (load) page = await load(request);
          else {
            const found = searchInstitutions(institutions, request.query);
            const start = Number(request.cursor ?? 0);
            page = {
              items: found.slice(start, start + PAGE),
              cursor: start + PAGE < found.length ? String(start + PAGE) : null,
            };
          }
          if (!request.signal.aborted && request.cursor === undefined && !page.items.length)
            setVain((last) => new Set(last).add(request.query));
          return page;
        }}
        itemToStringValue={(institution) => institution.id}
        itemToStringLabel={(institution) => institution.name}
        renderItem={renderItem}
        // Choosing is an action, so the field keeps nothing.
        value={null}
        onValueChange={(_, details) => {
          const institution = details.items[0];
          if (institution) choose(institution);
        }}
      />
      {going && (
        <p
          role="status"
          data-slot="institution-picker-going"
          className="flex items-center gap-2 text-muted-foreground text-sm"
        >
          <Spinner decorative size="xs" />
          <span data-slot="institution-picker-going-text" className="min-w-0 wrap-anywhere">
            {words.going(going.name)}
          </span>
        </p>
      )}
      {vain.has(query) && notListed !== undefined && (
        <div data-slot="institution-picker-not-listed" className="text-sm">
          {notListed}
        </div>
      )}
      {shown.length > 0 && (
        // Below the field: they are known only once the page has woken, and must not push it down.
        <div data-slot="institution-picker-used" className="flex flex-col gap-1">
          <p data-slot="institution-picker-used-title" className="text-muted-foreground text-sm">
            {words.used}
          </p>
          <ul
            data-slot="institution-picker-list"
            aria-label={words.used}
            className="flex flex-col gap-1"
          >
            {shown.map((one, index) => {
              const institution = byId(one);
              const href = hrefOf(institution);
              const look =
                "min-h-10 min-w-0 flex-1 content-center rounded-md border border-border bg-card px-3 py-1.5 text-start text-card-foreground text-sm wrap-anywhere hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";
              return (
                <li
                  data-slot="institution-picker-row"
                  key={one.id}
                  className="flex items-center gap-1"
                >
                  {href === undefined || disabled ? (
                    <button
                      type="button"
                      data-slot="institution-picker-used-item"
                      disabled={disabled}
                      className={look}
                      onClick={() => choose(institution)}
                    >
                      <bdi>{one.name}</bdi>
                    </button>
                  ) : (
                    <a
                      data-slot="institution-picker-used-item"
                      href={href}
                      aria-busy={going?.id === one.id || undefined}
                      className={look}
                      // Enter held on a button that forgets lands here, and would sign in.
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && event.repeat) event.preventDefault();
                      }}
                      onClick={(event) => {
                        remember(institution);
                        onValueChange?.(institution);
                        // With one of these the link opens elsewhere, and this page stays.
                        const { ctrlKey, metaKey, shiftKey, altKey } = event;
                        if (isAway(href) && !(ctrlKey || metaKey || shiftKey || altKey)) {
                          setGoing(one);
                        }
                      }}
                    >
                      <bdi>{one.name}</bdi>
                    </a>
                  )}
                  <IconButton
                    label={words.forget(one.name)}
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onClick={() => forget(one.id, index)}
                  >
                    <XIcon />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
});
