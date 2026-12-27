"use client";

import { cn } from "cn";
import { ChevronDownIcon, CircleIcon, GlobeIcon, XIcon } from "lucide-react";
import {
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDismissed } from "../../hooks/use-dismissed.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { rankItems } from "../../lib/match-score.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { runsScript } from "../../lib/script-address.js";
import { useStore } from "../../lib/use-store.js";
import { Button } from "./button.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from "./combobox.js";
import {
  Menu,
  MenuContent,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "./menu.js";
import { Popover, PopoverContent } from "./popover.js";
import { ComboboxSearch, ComboboxTrigger, ComboboxValue } from "./searchable-select.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

/** Up to so many languages are seen at a glance. With more there is a search field. */
const FEW = 12;

export interface LanguageSwitcherLanguage {
  /** The language as a tag, such as "de" or "pt-BR". */
  code: string;
  /** Its name. Default: what it is called in itself, such as "Deutsch". */
  name?: string | undefined;
  /** The words for the region, in place of the browser's: "Latinoamérica" for "es-419". */
  region?: string | undefined;
  /** The address of this page in the language. It wins over `hrefFor`. */
  href?: string | undefined;
  /**
   * What `suggest` says, in the language itself: "Diese Seite gibt es auch auf Deutsch". Default:
   * the name alone.
   */
  suggestion?: string | undefined;
}

export interface LanguageSwitcherLabels {
  /** What is switched. It names the button, the list and the field. Default "Language". */
  trigger: string;
  /** The search field, from thirteen languages on. Default "Search". */
  search: string;
  /** Shows when no language fits what was typed. Default "Nothing found". */
  empty: string;
  /** What screen readers hear once people stop typing. Default `(count) => "5 results"`. */
  results: (count: number) => string;
  /** The button that says no to the suggestion. Default "Close". */
  dismiss: string;
}

const words: LanguageSwitcherLabels = {
  trigger: "Language",
  search: "Search",
  empty: "Nothing found",
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  dismiss: "Close",
};

export interface LanguageSwitcherOwnProps {
  /** The languages there are, in the order they are to have: codes, or more about each. */
  languages: readonly (string | LanguageSwitcherLanguage)[];
  /** The language of the page. "en-GB" finds "en", if there is nothing closer. */
  value?: string | undefined;
  /** The one at first, when the switcher keeps the value by itself, as in a form. */
  defaultValue?: string | undefined;
  /**
   * Gives the address of this page in a language, which makes the entries links. They work without a
   * script then.
   */
  hrefFor?: ((code: string) => string) | undefined;
  /** Called with the code that somebody chose. With links too, before the browser follows one. */
  onValueChange?: ((code: string) => void) | undefined;
  /**
   * `menu` is a button with a globe that opens a list, `inline` puts two or three in a row, and
   * `select` is a field for a form, which has no links. Default "menu".
   */
  variant?: "menu" | "inline" | "select" | undefined;
  /** What stands for a language outside of a list. "icon" is for the menu only. Default "name". */
  show?: "name" | "code" | "icon" | undefined;
  /** The height, as Button's: 32 or 40px. In a row, the size of the letters. Default "md". */
  size?: "sm" | "md" | undefined;
  /** Puts them in the order of their names. Default `false`: the order of `languages`. */
  sort?: boolean | undefined;
  /**
   * Offers the language that the browser prefers, if there is one and the page isn't in it. It never
   * goes there by itself. Default `false`.
   */
  suggest?: boolean | undefined;
  /** The key under which a no to that offer is kept for good. Default: until the tab is closed. */
  saveAs?: string | undefined;
  /** The name of the field in a form, for `select`. */
  name?: string | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The words it writes itself. */
  labels?: Partial<LanguageSwitcherLabels> | undefined;
}

export type LanguageSwitcherProps = LanguageSwitcherOwnProps &
  Omit<PartProps<"div">, keyof LanguageSwitcherOwnProps | "children" | "render">;

/** A language, ready to be shown. */
interface Entry {
  code: string;
  name: string;
  /** The language that the name is in. */
  lang: string;
  href: string | undefined;
  suggestion: string;
}

const tagOf = (code: string) => code.replaceAll("_", "-");

/** Whether two tags begin with the same language. */
const isSameLanguage = (a: string, b: string) => a.split("-", 1)[0] === b.split("-", 1)[0];

/** Looking a name up takes a while, and a page asks for the same ones again and again. */
const known = new Map<string, readonly [name: string, lang: string]>();

/**
 * The name of a language in the language `within`, and the language that the name is in: English
 * where the browser has no other. What nobody knows shows as it is.
 */
function nameOf(code: string, within: string): readonly [name: string, lang: string] {
  const key = `${code} ${within}`;
  const kept = known.get(key);
  if (kept) return kept;
  let found: readonly [string, string] = [code, within];
  try {
    const [tag, own] = [tagOf(code), tagOf(within)];
    const names = new Intl.DisplayNames([own, "en"], {
      type: "language",
      languageDisplay: "standard",
    });
    const name = names.of(tag);
    const { locale } = names.resolvedOptions();
    const lang = isSameLanguage(locale, "en") && !isSameLanguage(own, "en") ? "en" : own;
    if (name && name.toLowerCase() !== tag.toLowerCase()) found = [capital(name, lang), lang];
  } catch {
    // It throws for what can't be a language at all.
  }
  known.set(key, found);
  return found;
}

/**
 * Many languages write their own name small, but not at the start of a line. One with a capital in
 * mid-word, as isiZulu, stays as it is, and so does Georgian: its capitals are for whole words.
 */
function capital(name: string, lang: string): string {
  if (/^(?:\p{Ll}+\p{Lu}|\p{Script=Georgian})/u.test(name)) return name;
  const [first = ""] = name;
  return first.toLocaleUpperCase(lang) + name.slice(first.length);
}

/** Without its region: "pt" for "pt-BR", and "zh-Hant" for "zh-Hant-HK". */
const withoutRegion = (code: string) => tagOf(code).replace(/-(?:[a-z]{2}|\d{3})(?=-|$)/i, "");

function entryOf(
  language: string | LanguageSwitcherLanguage,
  hrefFor: ((code: string) => string) | undefined,
): Entry {
  const given: LanguageSwitcherLanguage =
    typeof language === "string" ? { code: language } : language;
  const { code, region } = given;
  const [own, lang] = nameOf(region ? withoutRegion(code) : code, code);
  const name = (given.name ?? own) + (region ? ` (${region})` : "");
  const href = given.href ?? hrefFor?.(code);
  return {
    code,
    name,
    lang: given.name === undefined ? lang : tagOf(code),
    href: runsScript(href) ? undefined : href,
    suggestion: given.suggestion ?? name,
  };
}

/** By letters alone: a server and a browser may know different rules for the same language. */
const orderOf = ({ name }: Entry) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const byName = (a: Entry, b: Entry) =>
  orderOf(a) < orderOf(b) ? -1 : orderOf(a) > orderOf(b) ? 1 : 0;

/** What a tag stands for: "zh-TW" is Chinese in the traditional script, in Taiwan. */
function read(code: string) {
  try {
    const { language, script, region } = new Intl.Locale(tagOf(code)).maximize();
    // Norwegian goes by two codes.
    return { kind: `${language === "no" ? "nb" : language} ${script}`, region };
  } catch {
    return undefined;
  }
}

/**
 * The entry for a language: the very one, or one that its readers can read as well. Another script
 * is no such one.
 */
function closest(entries: readonly Entry[], code: string): Entry | undefined {
  const same = tagOf(code).toLowerCase();
  const exact = entries.find((entry) => tagOf(entry.code).toLowerCase() === same);
  const wanted = read(code);
  if (exact || !wanted) return exact;
  const near = entries.filter((entry) => read(entry.code)?.kind === wanted.kind);
  return (
    near.find((entry) => read(entry.code)?.region === wanted.region) ??
    // One for all regions, or for many as "es-419", before that of another country.
    near.find((entry) => !/-[a-z]{2}$/i.test(tagOf(entry.code))) ??
    near[0]
  );
}

const onLanguages = (listener: () => void) => {
  window.addEventListener("languagechange", listener);
  return () => window.removeEventListener("languagechange", listener);
};
const ofBrowser = () => navigator.languages.join();
const ofNobody = () => "";

/** The language that a browser asks for before that of the page, if it is among the entries. */
function preferredOf(entries: readonly Entry[], current: Entry | undefined, asked: string) {
  if (!current || !asked) return undefined;
  for (const code of asked.split(",")) {
    const found = closest(entries, code);
    if (found) return found === current ? undefined : found;
  }
  return undefined;
}

/** In another tab or window, this page stays as it is. */
const isElsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** Names the language in itself. The browser may know another name than the server: the first one stays. */
function Name({ entry, className }: { entry: Entry; className?: string }) {
  return (
    <span
      data-slot="language-switcher-name"
      lang={entry.lang}
      dir="auto"
      suppressHydrationWarning
      className={className}
    >
      {entry.name}
    </span>
  );
}

/** The code, for the eye: it says nothing that the name doesn't. */
function Code({ entry, className }: { entry: Entry; className?: string }) {
  return (
    <span data-slot="language-switcher-code" aria-hidden="true" className={className}>
      {entry.code.toUpperCase()}
    </span>
  );
}

/** What stands in a row of a list. A name from right to left begins at its own side. */
const row = (entry: Entry) => (
  <>
    <Name entry={entry} className="min-w-0 flex-1 text-start" />
    <Code entry={entry} className="shrink-0 font-mono text-muted-foreground text-xs" />
  </>
);

const chosenMark = (
  <span
    data-slot="language-switcher-indicator"
    className={cn(popupClasses.itemIndicator, "[&>svg]:size-2")}
  >
    <CircleIcon
      aria-hidden="true"
      data-slot="language-switcher-mark"
      className="size-2 fill-current"
    />
  </span>
);

interface PartsProps {
  entries: readonly Entry[];
  current: Entry | undefined;
  choose: (entry: Entry) => void;
  labels: LanguageSwitcherLabels;
  show: "name" | "code" | "icon";
  size: "sm" | "md";
  disabled: boolean;
}

interface ListProps extends PartsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** They lead to other pages. */
  hasLinks: boolean;
  /** The language of the page, which may be none of the entries. */
  shown: Entry;
}

/** The button with the globe, for a menu and for a list with a search field. */
function trigger({
  show,
  size,
  disabled,
  hasLinks,
}: Pick<ListProps, "show" | "size" | "disabled" | "hasLinks">): ReactElement {
  const icon = show === "icon";
  return (
    <Button
      variant="ghost"
      size={icon ? (size === "sm" ? "icon-sm" : "icon") : size}
      disabled={disabled}
      className={cn(
        "max-w-full",
        !icon && "px-3",
        // The links are there in its place.
        hasLinks && "noscript:hidden",
      )}
    />
  );
}

/**
 * What stands on the button. A button has all of it as its name; where its role is that of a field, the
 * label is an attribute, and what stands here the value.
 */
function Face({
  shown,
  show,
  label,
  isValue = false,
}: Pick<ListProps, "shown" | "show"> & { label: string; isValue?: boolean }) {
  return (
    <>
      <GlobeIcon aria-hidden="true" />
      {(!isValue || !shown.name) && (
        <span
          data-slot="language-switcher-label"
          aria-hidden={isValue || undefined}
          className={shown.name || show === "icon" ? "sr-only" : "truncate"}
        >
          {shown.name ? `${label}:` : label}
        </span>
      )}{" "}
      {shown.name && <Name entry={shown} className={show === "name" ? "truncate" : "sr-only"} />}
      {show === "code" && shown.name && <Code entry={shown} />}
      {show !== "icon" && (
        <ChevronDownIcon
          aria-hidden="true"
          data-slot="language-switcher-arrow"
          className="size-3.5 text-muted-foreground"
        />
      )}
    </>
  );
}

function LanguageMenu(props: ListProps) {
  const { entries, current, shown, choose, labels, show, size, disabled, hasLinks } = props;
  const { open, onOpenChange } = props;
  return (
    <Menu open={open} onOpenChange={onOpenChange} disabled={disabled}>
      <MenuTrigger
        data-slot="language-switcher-trigger"
        render={trigger({ show, size, disabled, hasLinks })}
      >
        <Face shown={shown} show={show} label={labels.trigger} />
      </MenuTrigger>
      <MenuContent align="end" className="min-w-48">
        <MenuRadioGroup<string | null>
          aria-label={labels.trigger}
          value={current?.code ?? null}
          onValueChange={(code) => {
            const entry = entries.find((one) => one.code === code);
            if (entry) choose(entry);
          }}
        >
          {entries.map((entry) =>
            entry.href === undefined ? (
              <MenuRadioItem key={entry.code} value={entry.code} closeOnClick>
                {row(entry)}
              </MenuRadioItem>
            ) : (
              <MenuLinkItem
                key={entry.code}
                href={entry.href}
                hrefLang={tagOf(entry.code)}
                aria-current={entry === current ? "true" : undefined}
                className="pe-8"
                onClick={(event) => {
                  if (!isElsewhere(event)) choose(entry);
                }}
              >
                {row(entry)}
                {entry === current && chosenMark}
              </MenuLinkItem>
            ),
          )}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

/** A row of the list with a search field, which is a link. Base UI leaves a click on one to the link. */
function LinkRow({ entry, choose }: { entry: Entry; choose: (entry: Entry) => void }) {
  const pressed = useRef(false);
  return (
    <ComboboxItem
      value={entry}
      className="text-inherit no-underline"
      render={
        <a
          href={entry.href}
          hrefLang={tagOf(entry.code)}
          // The arrow keys lead through the rows, from the search field.
          tabIndex={-1}
          draggable={false}
        />
      }
      onMouseDown={() => {
        pressed.current = true;
      }}
      // Pressed on the button, let go here: a press for a row, but no click for a link.
      onMouseUp={(event) => {
        const began = pressed.current;
        pressed.current = false;
        if (began || event.button !== 0) return;
        event.preventBaseUIHandler();
        if (event.currentTarget.hasAttribute("data-highlighted")) event.currentTarget.click();
      }}
      onClick={(event) => {
        // It would close the list for another tab as well, where the address begins with "#".
        event.preventBaseUIHandler();
        if (!isElsewhere(event)) choose(entry);
      }}
    >
      {row(entry)}
    </ComboboxItem>
  );
}

/** Many languages, with a search field over them: by their own names, the page's names, and codes. */
function LanguageSearch({
  field,
  name,
  ...props
}: ListProps & { field: boolean; name?: string | undefined }) {
  const { entries, current, shown, choose, labels, show, size, disabled, hasLinks } = props;
  const { open, onOpenChange } = props;
  const page = shown.code;
  const [typed, setTyped] = useState("");
  const [found] = useMemo(
    () =>
      rankItems([{ items: entries }], typed, {
        itemToStringLabel: (entry) => entry.name,
        itemToKeywords: ({ code }) => [code, nameOf(code, page)[0], nameOf(code, "en")[0]],
      }),
    [entries, typed, page],
  );
  return (
    <Combobox<Entry>
      items={entries}
      filteredItems={found?.items ?? []}
      onInputValueChange={setTyped}
      value={current ?? null}
      onValueChange={(entry) => {
        if (entry) choose(entry);
      }}
      isItemEqualToValue={(a, b) => a.code === b.code}
      itemToStringLabel={(entry) => entry.name}
      itemToStringValue={(entry) => entry.code}
      open={open}
      onOpenChange={onOpenChange}
      name={name}
      disabled={disabled}
    >
      {field ? (
        <ComboboxTrigger
          data-slot="language-switcher-trigger"
          size={size}
          icon={<GlobeIcon />}
          placeholder={labels.trigger}
          aria-label={labels.trigger}
        >
          <ComboboxValue>
            {(entry: Entry) =>
              show === "code" ? <FieldCode entry={entry} /> : <Name entry={entry} />
            }
          </ComboboxValue>
        </ComboboxTrigger>
      ) : (
        <ComboboxTrigger
          data-slot="language-switcher-trigger"
          aria-label={labels.trigger}
          render={trigger({ show, size, disabled, hasLinks })}
        >
          <Face shown={shown} show={show} label={labels.trigger} isValue />
        </ComboboxTrigger>
      )}
      <ComboboxContent aria-label={labels.trigger} align={field ? "start" : "end"}>
        <ComboboxSearch placeholder={labels.search} resultsLabel={labels.results} />
        <ComboboxEmpty>{labels.empty}</ComboboxEmpty>
        <ComboboxList aria-label={labels.trigger}>
          {(entry: Entry) =>
            field || entry.href === undefined ? (
              <ComboboxItem key={entry.code} value={entry}>
                {row(entry)}
              </ComboboxItem>
            ) : (
              <LinkRow
                key={entry.code}
                entry={entry}
                choose={(chosen) => {
                  choose(chosen);
                  onOpenChange(false);
                }}
              />
            )
          }
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

function FieldCode({ entry }: { entry: Entry }) {
  return (
    <>
      <Name entry={entry} className="sr-only" />
      <Code entry={entry} />
    </>
  );
}

function LanguageField({ name, ...props }: ListProps & { name?: string | undefined }) {
  const { entries, current, choose, labels, size, show, disabled, open, onOpenChange } = props;
  return (
    <Select
      value={current?.code ?? null}
      onValueChange={(code) => {
        const entry = entries.find((one) => one.code === code);
        if (entry) choose(entry);
      }}
      open={open}
      onOpenChange={onOpenChange}
      name={name}
      disabled={disabled}
    >
      <SelectTrigger data-slot="language-switcher-trigger" size={size} aria-label={labels.trigger}>
        <GlobeIcon
          aria-hidden="true"
          data-slot="language-switcher-globe"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <SelectValue placeholder={labels.trigger}>
          {current && (show === "code" ? <FieldCode entry={current} /> : <Name entry={current} />)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {entries.map((entry) => (
          <SelectItem
            key={entry.code}
            value={entry.code}
            label={entry.name}
            className="[&>[data-slot=select-item-text]]:flex-1"
          >
            <span data-slot="language-switcher-row" className="flex items-center gap-2">
              {row(entry)}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const lineClasses =
  "relative inline-flex min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm border-0 bg-transparent px-1 text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:no-underline disabled:opacity-50 aria-[current=true]:font-medium aria-[current=true]:text-foreground motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:min-w-11 forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100";

/** The languages in a row, with dots between them. */
function LanguageRow({ entries, current, choose, labels, show, size, disabled }: PartsProps) {
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
      role="list"
      aria-label={labels.trigger}
      data-slot="language-switcher-list"
      className={cn(
        "-mx-1 my-0 flex min-w-0 list-none flex-wrap items-center p-0",
        size === "sm" ? "text-xs" : "text-sm",
      )}
    >
      {entries.map((entry, index) => {
        const own = {
          "data-slot": "language-switcher-item",
          "aria-current": entry === current ? ("true" as const) : undefined,
          className: lineClasses,
          onClick: (event: MouseEvent) => {
            if (!isElsewhere(event)) choose(entry);
          },
          children: show === "code" ? <FieldCode entry={entry} /> : <Name entry={entry} />,
        };
        return (
          <li
            key={entry.code}
            data-slot="language-switcher-place"
            className="flex max-w-full items-center"
          >
            {entry.href === undefined ? (
              <button type="button" disabled={disabled} {...own} />
            ) : (
              <a href={entry.href} hrefLang={tagOf(entry.code)} {...own} />
            )}
            {index < entries.length - 1 && (
              <span
                data-slot="language-switcher-dot"
                aria-hidden="true"
                className="text-muted-foreground"
              >
                ·
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

interface OfferProps {
  entry: Entry;
  open: boolean;
  root: RefObject<HTMLElement | null>;
  labels: LanguageSwitcherLabels;
  choose: () => void;
  refuse: () => void;
}

/** The quiet line under the switcher, in the language of the reader. It takes no room of the page. */
function Offer({ entry, open, root, labels, choose, refuse }: OfferProps) {
  const popup = useRef<HTMLDivElement>(null);
  const own = {
    "data-slot": "language-switcher-offer-link",
    lang: entry.lang,
    dir: "auto",
    className: cn(lineClasses, "px-0 text-start text-foreground underline"),
    children: entry.suggestion,
  };
  return (
    <Popover
      open={open}
      onOpenChange={(_, { reason }) => {
        // The page is there to be used: only an Escape in the line itself says no to it.
        if (reason === "escape-key" && popup.current?.contains(document.activeElement)) refuse();
      }}
    >
      <PopoverContent
        ref={popup}
        data-slot="language-switcher-offer"
        // Beside the switcher, so that Tab leads from the one to the other.
        container={root}
        anchor={root}
        aria-label={labels.trigger}
        size="auto"
        padding="none"
        collisionPadding={8}
        initialFocus={false}
        finalFocus={false}
        className="flex-row items-center gap-2 py-1.5 ps-3 pe-1.5 text-sm in-data-anchor-hidden:invisible"
      >
        {entry.href === undefined ? (
          <button type="button" {...own} onClick={choose} />
        ) : (
          <a
            href={entry.href}
            hrefLang={tagOf(entry.code)}
            {...own}
            onClick={(event) => {
              if (!isElsewhere(event)) choose();
            }}
          />
        )}
        <Button variant="ghost" size="icon-xs" aria-label={labels.dismiss} onClick={refuse}>
          <XIcon aria-hidden="true" />
        </Button>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Lets people read the same page in another language. Each language is named in itself, so that its
 * readers find it on a page they can't read. With one language only it draws nothing.
 */
export const LanguageSwitcher = forwardRef<HTMLElement, LanguageSwitcherProps>(
  function LanguageSwitcher(
    {
      languages,
      value: valueProp,
      defaultValue = "",
      hrefFor,
      onValueChange,
      variant = "menu",
      show = "name",
      size = "md",
      sort = false,
      suggest = false,
      saveAs,
      name,
      disabled = false,
      labels: ownLabels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const labels = { ...words, ...ownLabels };
    const root = useRef<HTMLElement>(null);
    const { key, ref } = useFormReset(useMergedRefs(forwardedRef, root));
    const [value, setValue] = useResetValue(key, valueProp, defaultValue);
    const [open, setOpen] = useState(false);

    const entries = useMemo(() => {
      const all = languages.map((language) =>
        entryOf(language, variant === "select" ? undefined : hrefFor),
      );
      return sort ? all.sort(byName) : all;
    }, [languages, hrefFor, variant, sort]);
    const current = useMemo(() => closest(entries, value), [entries, value]);

    // Until the tab is closed, a no holds for all pages of the site.
    const refusal = useDismissed(suggest ? (saveAs ?? "glowyx-language") : undefined, {
      store: saveAs === undefined ? "session" : "local",
    });
    // A new function each time: see useStore.
    const asked = useStore(onLanguages, () => ofBrowser(), ofNobody);
    const preferred = suggest ? preferredOf(entries, current, asked) : undefined;

    const choose = (entry: Entry) => {
      // Whoever chooses a language needs no advice any more.
      if (suggest) refusal.dismiss();
      if (entry === current) return;
      // A link has the next page say which one it is.
      if (entry.href === undefined) setValue(entry.code);
      onValueChange?.(entry.code);
    };
    // The line goes away, and the focus would go with it.
    const focusSwitcher = () =>
      root.current?.querySelector<HTMLElement>("button,a")?.focus({ preventScroll: true });

    const parts: PartsProps = {
      entries,
      current,
      choose,
      labels,
      show,
      size,
      disabled,
    };
    const list: ListProps = {
      ...parts,
      open,
      onOpenChange: setOpen,
      hasLinks: entries.some(({ href }) => href !== undefined),
      shown: current ?? entryOf(value, undefined),
    };
    const field = variant === "select";
    let inside: ReactNode;
    if (variant === "inline") inside = <LanguageRow {...parts} />;
    else if (entries.length > FEW) inside = <LanguageSearch {...list} field={field} name={name} />;
    else if (field) inside = <LanguageField {...list} name={name} />;
    else inside = <LanguageMenu {...list} />;

    const whole = usePart(
      "div",
      "language-switcher",
      cn(
        "flex max-w-full",
        // In a bar the name of the language stays whole, and what can wrap gives way.
        { menu: "w-fit shrink-0", inline: "w-fit min-w-0", select: "w-full min-w-0" }[variant],
        className,
      ),
      {
        "data-variant": variant,
        "data-size": size,
        ...props,
        children: (
          <>
            {inside}
            {variant === "menu" && list.hasLinks && (
              <noscript>
                <LanguageRow {...parts} />
              </noscript>
            )}
            {preferred && (
              <Offer
                entry={preferred}
                open={refusal.known && !refusal.dismissed && !open}
                root={root}
                labels={labels}
                choose={() => {
                  choose(preferred);
                  focusSwitcher();
                }}
                refuse={() => {
                  refusal.dismiss();
                  focusSwitcher();
                }}
              />
            )}
          </>
        ),
      } as PartProps<"div">,
      ref,
      {},
    );
    return entries.length > 1 ? whole : null;
  },
);
