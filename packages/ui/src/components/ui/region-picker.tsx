"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type CountryCode,
  type CurrencyCode,
  countryName,
  currencyName,
} from "../../lib/region-data.js";
import {
  currencySign,
  firstChoice,
  isSameChoice,
  languageName,
  moveToCountry,
  type RegionPickerFieldName,
  type RegionPickerRegion,
  type RegionPickerValue,
  regionOptions,
} from "../../lib/region-picker-choice.js";
import { regionSearch } from "../../lib/region-search.js";
import { linkTo } from "../../lib/script-address.js";
import { Banner, BannerActions, BannerClose, BannerContent } from "./banner.js";
import { Button, type ButtonProps, buttonVariants } from "./button.js";
import { CountrySelect, CurrencySelect } from "./country-select.js";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.js";
import { Field, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { Listbox, ListboxItem } from "./listbox.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";

export type { RegionPickerFieldName, RegionPickerRegion, RegionPickerValue };

/** A choice in the words of the page, for a sentence. */
export interface RegionPickerNames {
  country: string;
  language: string;
  currency: string;
}

export interface RegionPickerLabels {
  /** What is set here: it names the button and what opens. Default `"Region"`, or the one field's name. */
  title: string;
  /** Default `"Deliver to"`. */
  country: string;
  /** Default `"Language"`. */
  language: string;
  /** Default `"Currency"`. */
  currency: string;
  /** Default `"Save"`. */
  save: string;
  /** Beside Save, for what is chosen and not saved, when it stands in the page. Default `"Not saved yet"`. */
  unsaved: string;
  /** When saving went wrong. Default `"That wasn't saved. Try again."` */
  failed: string;
  /** When another country has another language. Default `"Language is now English."` */
  languageChanged: (language: string, names: RegionPickerNames) => string;
  /** When another country has another currency. Default `"Currency is now euro."` */
  currencyChanged: (currency: string, names: RegionPickerNames) => string;
  /** The search over many links. Default `"Find a country"`. */
  search: string;
  /** When nothing fits what was typed there. Default `"No country found"`. */
  empty: string;
}

const english: Omit<RegionPickerLabels, "title"> = {
  country: "Deliver to",
  language: "Language",
  currency: "Currency",
  save: "Save",
  unsaved: "Not saved yet",
  failed: "That wasn't saved. Try again.",
  languageChanged: (language) => `Language is now ${language}.`,
  currencyChanged: (currency) => `Currency is now ${currency}.`,
  search: "Find a country",
  empty: "No country found",
};

const every: readonly RegionPickerFieldName[] = ["country", "language", "currency"];
/** Up to so many are seen at a glance. With more there is something to search in. */
const FEW = 12;

interface Picker {
  regions: readonly RegionPickerRegion[];
  value: RegionPickerValue;
  save: (value: RegionPickerValue) => unknown;
  fields: readonly RegionPickerFieldName[];
  /** What of them has more than one answer. */
  open: readonly RegionPickerFieldName[];
  first: readonly string[];
  variant: "popover" | "dialog" | "inline";
  size: "sm" | "md";
  locale: Intl.LocalesArgument;
  hasLinks: boolean;
  close: () => void;
  words: RegionPickerLabels;
}

const PickerContext = createContext<Picker | null>(null);

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`${part} must be inside a RegionPicker.`);
  return picker;
}

const namesOf = (
  { country, language, currency }: RegionPickerValue,
  locale: Intl.LocalesArgument,
): RegionPickerNames => ({
  country: countryName(country, locale),
  language: languageName(language, locale),
  currency: currencyName(currency, locale),
});

export interface RegionPickerOwnProps {
  /** Where you deliver, with what can be read and paid with there. */
  regions: readonly RegionPickerRegion[];
  /** What is set, when you keep it yourself. */
  value?: RegionPickerValue | undefined;
  /** What is set at first. Default: the first region with its usual language and currency. */
  defaultValue?: RegionPickerValue | undefined;
  /**
   * Called once with all three when somebody saves. Return a promise, and it stays open until that settles.
   * When it is rejected, it says so and nothing is lost. With links it runs before the browser follows one.
   */
  onValueChange?: ((value: RegionPickerValue) => unknown) | undefined;
  /**
   * Which of the three can be set. A language or a currency alone opens as a list that applies at once,
   * without Save. Default: all three.
   */
  fields?: readonly RegionPickerFieldName[] | undefined;
  /** The likely countries, on top of the list. */
  first?: readonly string[] | undefined;
  /** It opens beside its button, or as a dialog, or it stands in the page. Default `"popover"`. */
  variant?: "popover" | "dialog" | "inline" | undefined;
  /** The height of the button and the fields: 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of the page, in which countries and currencies are named. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<RegionPickerLabels> | undefined;
  /** The parts. Default: a `RegionPickerTrigger` and a `RegionPickerContent`, or the latter alone in the page. */
  children?: ReactNode | undefined;
}

export type RegionPickerProps = RegionPickerOwnProps;

/** The country to deliver to, the language and the currency, each for itself, in one place. */
export function RegionPicker({
  regions,
  value: valueProp,
  defaultValue,
  onValueChange,
  fields = every,
  first = [],
  variant = "popover",
  size = "md",
  locale: ownLocale,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  labels,
  children,
}: RegionPickerProps) {
  const locale = useFormatLocale(ownLocale);
  const [value, setValue] = useControllableState<RegionPickerValue>({
    value: valueProp,
    defaultValue: defaultValue ?? firstChoice(regions),
    name: "value",
  });
  const [isOpen, setIsOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });

  const isSaving = useRef(false);
  // Closed meanwhile, nobody would learn that it went wrong.
  const setOpen = (open: boolean) => {
    if (open || !isSaving.current) setIsOpen(open);
  };

  const only = fields.length === 1 ? fields[0] : undefined;
  const words = { ...english, ...labels };
  const picker: Picker = {
    ...{ regions, value, fields, first, variant, size, locale },
    open: fields.filter((field) => regionOptions(regions, field).length > 1),
    hasLinks: regions.some(({ href }) => href !== undefined),
    save: async (next) => {
      isSaving.current = true;
      try {
        // Kept only once it is saved: a shop that says no goes on as it was.
        await onValueChange?.(next);
        setValue(next);
      } finally {
        isSaving.current = false;
      }
    },
    close: () => setOpen(false),
    words: { ...words, title: labels?.title ?? (only ? words[only] : "Region") },
  };

  const parts = children ?? (
    <>
      {variant !== "inline" && <RegionPickerTrigger />}
      <RegionPickerContent />
    </>
  );
  const Root = variant === "dialog" ? Dialog : Popover;
  return (
    <PickerContext.Provider value={picker}>
      {variant === "inline" ? (
        parts
      ) : (
        <Root open={isOpen} onOpenChange={setOpen}>
          {parts}
        </Root>
      )}
    </PickerContext.Provider>
  );
}

export interface RegionPickerTriggerOwnProps {
  /** The names, the codes as in "DE · EUR", or a globe alone. Default `"name"`. */
  show?: "name" | "code" | "icon" | undefined;
}

export type RegionPickerTriggerProps = RegionPickerTriggerOwnProps &
  Omit<ButtonProps, "children" | "size">;

/** On a small screen with large letters the names need the room of the icons. */
const small = "max-[15rem]:hidden";

const dot = (
  <span aria-hidden="true" data-slot="region-picker-dot" className="text-muted-foreground">
    ·
  </span>
);

/** The button that says what is set. When there is nothing to choose it is only text. */
export const RegionPickerTrigger = forwardRef<HTMLButtonElement, RegionPickerTriggerProps>(
  function RegionPickerTrigger({ show = "name", className, variant = "ghost", ...props }, ref) {
    const { value, fields, open, size, locale, words, hasLinks, ...picker } =
      usePicker("RegionPickerTrigger");
    const names = namesOf(value, locale);
    const codes = { ...value, language: value.language.toUpperCase() };
    const isIcon = show === "icon";
    // A short one with three codes would be long: the language is what one reads already.
    const seen = fields.filter(
      (field) => show !== "code" || fields.length < 3 || field !== "language",
    );

    const face = (
      <>
        <GlobeIcon
          aria-hidden="true"
          data-slot="region-picker-globe"
          className={isIcon ? undefined : small}
        />
        {/* The same names in every browser's data can't be promised. */}
        <span data-slot="region-picker-name" className="sr-only" suppressHydrationWarning>
          {`${words.title}: ${fields.map((field) => names[field]).join(", ")}`}
        </span>
        {!isIcon && (
          <span
            data-slot="region-picker-state"
            aria-hidden="true"
            className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-start tabular-nums"
          >
            {seen.map((field, at) => (
              <span
                key={field}
                data-slot="region-picker-part"
                className="flex min-w-0 items-center gap-x-1.5"
              >
                <span
                  data-slot="region-picker-word"
                  className="min-w-0 wrap-anywhere"
                  suppressHydrationWarning
                >
                  {show === "code" || field === "currency" ? codes[field] : names[field]}
                </span>
                {at < seen.length - 1 && dot}
              </span>
            ))}
          </span>
        )}
      </>
    );

    if (open.length === 0 && !hasLinks) {
      return (
        <span
          data-slot="region-picker-text"
          className={cn(
            "relative inline-flex min-w-0 max-w-full items-center gap-2 text-sm [&>svg]:size-4 [&>svg]:shrink-0",
            className,
          )}
        >
          {face}
        </span>
      );
    }
    const Trigger = picker.variant === "dialog" ? DialogTrigger : PopoverTrigger;
    return (
      <Trigger
        ref={ref}
        data-slot="region-picker-trigger"
        data-show={show}
        render={
          <Button
            {...props}
            variant={variant}
            size={isIcon ? (size === "sm" ? "icon-sm" : "icon") : size}
            className={cn(
              // Long names take a second line rather than leave the page.
              !isIcon && "h-auto min-w-0 max-w-full shrink whitespace-normal py-1",
              !isIcon && (size === "sm" ? "min-h-8 px-2" : "min-h-10 px-3"),
              typeof className === "string" && className,
            )}
          />
        }
      >
        {face}
        {!isIcon && (
          <ChevronDownIcon
            aria-hidden="true"
            data-slot="region-picker-arrow"
            className={cn("size-3.5 text-muted-foreground", small)}
          />
        )}
      </Trigger>
    );
  },
);

/** The sign, where a currency has one: francs are written "CHF" anyway. */
const signOf = (code: string, locale: Intl.LocalesArgument) => {
  const sign = currencySign(code, locale);
  return sign === code ? "" : sign;
};

/** A currency: its code and its name, in a list with its sign before them, each in a column. */
const currencyRow = (code: string, locale: Intl.LocalesArgument, isListed = true) => (
  <span
    data-slot="region-picker-currency"
    className={cn(
      "grid min-w-0 items-baseline gap-x-2 text-start",
      isListed
        ? "grid-cols-[2.25rem_2.25rem_minmax(0,1fr)]"
        : "grid-cols-[auto_minmax(0,1fr)] [&>:last-child]:truncate",
    )}
  >
    {isListed && (
      <span data-slot="region-picker-sign" aria-hidden="true" className="text-muted-foreground">
        {signOf(code, locale)}
      </span>
    )}
    <span data-slot="region-picker-code" className="tabular-nums">
      {code}
    </span>
    <span data-slot="region-picker-word" className="wrap-anywhere" suppressHydrationWarning>
      {currencyName(code, locale)}
    </span>
  </span>
);

/** In itself: whoever can't read this page finds it. */
const languageRow = (tag: string) => (
  <span
    data-slot="region-picker-word"
    lang={tag.replace("_", "-")}
    dir="auto"
    suppressHydrationWarning
  >
    {languageName(tag, tag)}
  </span>
);

interface ChoiceProps {
  field: "language" | "currency";
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

/** The languages or the currencies of a country, as a field. */
function Choice({ field, options, value, onChange }: ChoiceProps) {
  const { size, locale } = usePicker("RegionPickerContent");
  if (field === "currency" && options.length > FEW) {
    return (
      <CurrencySelect
        currencies={options as CurrencyCode[]}
        value={value as CurrencyCode}
        onValueChange={(next) => next && onChange(next)}
        locale={locale}
        size={size}
      />
    );
  }
  const row = (code: string, isListed = true) =>
    field === "currency" ? currencyRow(code, locale, isListed) : languageRow(code);
  return (
    <Select value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger size={size}>
        <SelectValue>{value && row(value, false)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((code) => (
          <SelectItem
            key={code}
            value={code}
            // Typing "eu" finds the euro by its code and by its name.
            label={field === "currency" ? currencyName(code, locale) : languageName(code, code)}
          >
            {row(code)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** One thing to set: a list that applies what is pressed at once. */
function Single({ field, options, value, onChange }: ChoiceProps) {
  const { size, locale, words } = usePicker("RegionPickerContent");
  return (
    <Listbox<string>
      aria-label={words.title}
      variant="plain"
      size={size}
      maxHeight="min(20rem,var(--available-height,20rem))"
      value={value}
      onValueChange={(next) => next && onChange(next)}
    >
      {options.map((code) => (
        <ListboxItem
          key={code}
          value={code}
          label={field === "currency" ? currencyName(code, locale) : languageName(code, code)}
        >
          {field === "currency" ? currencyRow(code, locale) : languageRow(code)}
        </ListboxItem>
      ))}
    </Listbox>
  );
}

const opensElsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** Every region as a link to its own shop. They work without a script and in a new tab. */
function RegionLinks() {
  const { regions, first, value, locale, words, save, close, size } =
    usePicker("RegionPickerContent");
  const [typed, setTyped] = useState("");
  const { announce, region: spoken } = useAnnounce();
  const codes = useMemo(() => {
    const all = regionOptions(regions, "country") as CountryCode[];
    const compare = new Intl.Collator(locale).compare;
    const place = (code: string) => (first.includes(code) ? first.indexOf(code) : first.length);
    return all.sort(
      (a, b) => place(a) - place(b) || compare(countryName(a, locale), countryName(b, locale)),
    );
  }, [regions, first, locale]);
  const { search } = useMemo(
    () => regionSearch("country", codes, (code) => countryName(code, locale)),
    [codes, locale],
  );
  const found = search(typed);
  const rows = found.flatMap((code) => regions.filter(({ country }) => country === code));
  const here = regions.filter(
    ({ country, languages, currencies }) =>
      country === value.country &&
      languages.includes(value.language) &&
      currencies.includes(value.currency),
  );
  const current = here.find(({ languages }) => languages[0] === value.language) ?? here[0];
  return (
    <div data-slot="region-picker-links" className="relative grid min-w-0 gap-3">
      {regions.length > FEW && (
        <Input
          type="search"
          aria-label={words.search}
          placeholder={words.search}
          size={size}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            announce(search(event.target.value).length === 0 ? words.empty : "");
          }}
        />
      )}
      {spoken}
      {rows.length === 0 && (
        <p
          data-slot="region-picker-empty"
          className="m-0 py-6 text-center text-muted-foreground text-sm"
        >
          {words.empty}
        </p>
      )}
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets
        role="list"
        aria-label={words.title}
        data-slot="region-picker-list"
        className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-x-4 gap-y-0.5 p-0 empty:hidden"
      >
        {rows.map((region) => {
          const { country, languages, currencies, href } = region;
          const isCurrent = region === current;
          const usual = {
            country,
            language: languages[0] ?? value.language,
            currency: currencies[0] ?? value.currency,
          };
          const go = (event: MouseEvent) => {
            if (opensElsewhere(event)) return;
            close();
            // Who goes back to their own shop goes on in the language they read there.
            void save(isCurrent ? value : usual);
          };
          return (
            <li
              key={`${country} ${languages} ${currencies} ${href}`}
              className="min-w-0"
              data-slot="region-picker-place"
            >
              <a
                {...{ ...linkTo(href), onClick: go }}
                hrefLang={languages[0]?.replace("_", "-")}
                aria-current={isCurrent ? "true" : undefined}
                data-slot="region-picker-link"
                className={cn(
                  "flex min-h-11 min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-foreground text-sm no-underline transition-colors duration-150 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
                  isCurrent && "bg-primary/12 font-medium",
                )}
              >
                <span data-slot="region-picker-shop" className="grid min-w-0 flex-1">
                  <span
                    data-slot="region-picker-word"
                    className="wrap-anywhere"
                    suppressHydrationWarning
                  >
                    {countryName(country, locale)}
                  </span>{" "}
                  <span
                    data-slot="region-picker-detail"
                    className="font-normal text-muted-foreground text-xs wrap-anywhere"
                  >
                    {languages.map((tag, at) => (
                      <span key={tag} data-slot="region-picker-language">
                        {at > 0 && ", "}
                        {languageRow(tag)}
                      </span>
                    ))}{" "}
                    {dot} {currencies.join(", ")}
                  </span>
                </span>
                {isCurrent && (
                  <CheckIcon
                    aria-hidden="true"
                    data-slot="region-picker-check"
                    className="size-4 shrink-0 text-primary"
                  />
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The fields, whose changes are gathered until somebody saves: each could load the shop again. */
function RegionFields() {
  const { regions, value, save, open, first, variant, size, locale, words, close } =
    usePicker("RegionPickerContent");
  const [draft, setDraft] = useState(value);
  // What somebody chose themselves: a country that hasn't it doesn't make them choose it again.
  const [chosen, setChosen] = useState(value);
  const [note, setNote] = useState("");
  // Saved elsewhere meanwhile: what one sees here would be old.
  const [before, setBefore] = useState(value);
  if (!isSameChoice(before, value)) {
    setBefore(value);
    setDraft(value);
    setChosen(value);
    setNote("");
  }
  const [state, setState] = useState<"idle" | "saving" | "failed">("idle");
  const { announce, region: spoken } = useAnnounce();
  const id = useId();
  const isInline = variant === "inline";
  const isChanged = !isSameChoice(draft, value);
  const isSaving = state === "saving";

  const run = async (next: RegionPickerValue) => {
    setState("saving");
    try {
      await save(next);
      setState("idle");
      close();
    } catch (error) {
      setState("failed");
      throw error;
    }
  };

  const change = (field: RegionPickerFieldName, code: string) => {
    setState("idle");
    if (field !== "country") {
      setNote("");
      setDraft({ ...draft, [field]: code });
      setChosen({ ...chosen, [field]: code });
      return;
    }
    const next = moveToCountry(regions, chosen, code);
    const names = namesOf(next, locale);
    const said = [
      next.language !== draft.language && words.languageChanged(names.language, names),
      next.currency !== draft.currency && words.currencyChanged(names.currency, names),
    ]
      .filter(Boolean)
      .join(" ");
    setDraft(next);
    setNote(said);
    announce(said);
  };

  const failure = state === "failed" && (
    <p
      role="alert"
      data-slot="region-picker-error"
      className="m-0 text-destructive text-sm wrap-anywhere"
    >
      {words.failed}
    </p>
  );

  const only = open.length === 1 ? open[0] : undefined;
  if (only && only !== "country" && !isInline) {
    return (
      <div
        data-slot="region-picker-single"
        className="grid min-w-0 aria-busy:*:opacity-60"
        aria-busy={isSaving}
      >
        <Single
          field={only}
          options={regionOptions(regions, only)}
          value={draft[only]}
          onChange={(code) => {
            if (isSaving) return;
            const next = { ...value, [only]: code };
            setDraft(next);
            // It wasn't taken: the mark goes back to what is still set.
            run(next).catch((error: unknown) => {
              setDraft(value);
              throw error;
            });
          }}
        />
        {failure && (
          <div data-slot="region-picker-note" className="px-3 pt-1 pb-3">
            {failure}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-slot="region-picker-fields"
      // In a closed list Escape would empty the country, which is never empty here: it closes the popup.
      onKeyDownCapture={(event) => {
        if (event.key !== "Escape" || !(event.target instanceof HTMLInputElement)) return;
        if (event.target.getAttribute("aria-expanded") === "true") return;
        event.stopPropagation();
        close();
      }}
      className={cn("relative grid min-w-0 gap-4", isInline && "@container/region")}
    >
      <div
        data-slot="region-picker-grid"
        className={cn(
          "grid min-w-0 grid-cols-1 gap-4",
          isInline &&
            open.length > 1 &&
            "@min-[36rem]/region:auto-cols-fr @min-[36rem]/region:grid-flow-col @min-[36rem]/region:grid-cols-none",
        )}
      >
        {open.map((field) => (
          <Field key={field} disabled={isSaving}>
            <FieldLabel>{words[field]}</FieldLabel>
            {field === "country" ? (
              <CountrySelect
                countries={regionOptions(regions, "country") as CountryCode[]}
                first={first as CountryCode[]}
                value={draft.country as CountryCode}
                onValueChange={(code) => code && change("country", code)}
                locale={locale}
                size={size}
                aria-describedby={note ? `${id}note` : undefined}
              />
            ) : (
              <Choice
                field={field}
                options={regionOptions(regions, field, draft.country)}
                value={draft[field]}
                onChange={(code) => change(field, code)}
              />
            )}
          </Field>
        ))}
      </div>
      {note && (
        <p
          id={`${id}note`}
          data-slot="region-picker-note"
          className="m-0 text-muted-foreground text-sm wrap-anywhere"
        >
          {note}
        </p>
      )}
      {spoken}
      {failure}
      <div
        data-slot="region-picker-actions"
        className={cn("flex min-w-0 flex-wrap items-center gap-3", !isInline && "*:w-full")}
      >
        <Button
          size={size}
          loading={isSaving}
          className="h-auto min-h-8 max-w-full whitespace-normal py-1.5"
          onClick={() => (isChanged ? run(draft) : close())}
        >
          {words.save}
        </Button>
        {isInline && isChanged && state === "idle" && (
          <span
            data-slot="region-picker-unsaved"
            className="min-w-0 text-muted-foreground text-sm wrap-anywhere"
          >
            {words.unsaved}
          </span>
        )}
      </div>
    </div>
  );
}

export interface RegionPickerContentOwnProps {
  /** What stands above the fields, such as a sentence on what goes where. */
  children?: ReactNode | undefined;
}

export type RegionPickerContentProps = RegionPickerContentOwnProps &
  Omit<PartProps<"div">, "render" | "children">;

/** What opens: the fields with Save, one short list, or the links to your shops. */
export const RegionPickerContent = forwardRef<HTMLDivElement, RegionPickerContentProps>(
  function RegionPickerContent({ children, className, ...props }, ref) {
    const { variant, open, hasLinks, words } = usePicker("RegionPickerContent");
    const inside = (
      <>
        {children}
        {hasLinks ? <RegionLinks /> : <RegionFields />}
      </>
    );
    const inPage = usePart(
      "div",
      "region-picker-content",
      cn("grid w-full min-w-0 gap-4", className),
      { "aria-label": words.title, ...props, children: inside },
      ref as ForwardedRef<HTMLElement>,
      { role: "group" },
    );
    if (open.length === 0 && !hasLinks) return null;
    if (variant === "inline") return inPage;
    if (variant === "dialog") {
      return (
        <DialogContent {...props} ref={ref} size={hasLinks ? "lg" : "sm"} className={className}>
          <DialogHeader>
            <DialogTitle>{words.title}</DialogTitle>
          </DialogHeader>
          {inside}
        </DialogContent>
      );
    }
    const isList = open.length === 1 && open[0] !== "country" && !hasLinks;
    return (
      <PopoverContent
        aria-label={words.title}
        {...props}
        ref={ref}
        align="end"
        size={hasLinks ? "lg" : "md"}
        padding={isList ? "none" : "md"}
        className={className}
      >
        {inside}
      </PopoverContent>
    );
  },
);

export interface RegionPickerNoticeLabels {
  /** The sentence. Default `"Suggested for you: Germany, English, Euro"`. */
  text: (names: RegionPickerNames) => string;
  /** Default `"Switch to Germany"`. */
  accept: (names: RegionPickerNames) => string;
  /** The cross. Default `"Stay here"`. */
  dismiss: string;
  /** Its name in a screen reader's list of regions. Default `"Suggested region"`. */
  region: string;
}

const noticeWords: RegionPickerNoticeLabels = {
  text: ({ country, language, currency }) =>
    `Suggested for you: ${country}, ${language}, ${currency}`,
  accept: ({ country }) => `Switch to ${country}`,
  dismiss: "Stay here",
  region: "Suggested region",
};

export interface RegionPickerNoticeOwnProps {
  /** What you guess, such as from the visitor's address. `null` shows nothing. */
  suggested: RegionPickerValue | null;
  /** Called when somebody says yes. Nothing changes before that. */
  onAccept?: ((value: RegionPickerValue) => void) | undefined;
  /** Called when somebody closes it. It goes by itself. */
  onDismiss?: (() => void) | undefined;
  /** The address of the suggested shop. The button is a link then. */
  href?: string | undefined;
  /** Remembers a no under this name, for the next visits too. */
  rememberAs?: string | undefined;
  /** Whether it shows, when you hold that yourself. */
  open?: boolean | undefined;
  /** The language of the names, best the reader's own. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<RegionPickerNoticeLabels> | undefined;
}

export type RegionPickerNoticeProps = RegionPickerNoticeOwnProps &
  Omit<PartProps<"section">, keyof RegionPickerNoticeOwnProps | "children">;

/** A line that offers another region, and never goes there by itself. Put it first in the page. */
export const RegionPickerNotice = forwardRef<HTMLElement, RegionPickerNoticeProps>(
  function RegionPickerNotice(
    { suggested, onAccept, onDismiss, href, rememberAs, open, locale: ownLocale, labels, ...props },
    ref,
  ) {
    const locale = useFormatLocale(ownLocale);
    const words = { ...noticeWords, ...labels };
    // It goes once somebody has said yes, too.
    const [accepted, setAccepted] = useState(false);
    if (!suggested || accepted) return null;
    const names = namesOf(suggested, locale);
    const follow = (event: MouseEvent) => {
      if (!opensElsewhere(event)) onAccept?.(suggested);
    };
    const look = {
      className: "h-auto min-h-8 max-w-full whitespace-normal py-1",
      children: words.accept(names),
      suppressHydrationWarning: true,
    };
    return (
      <Banner
        data-slot="region-picker-notice"
        tone="default"
        variant="soft"
        label={words.region}
        icon={<GlobeIcon />}
        rememberAs={rememberAs}
        open={open}
        onOpenChange={(isOpen) => {
          if (!isOpen) onDismiss?.();
        }}
        {...props}
        ref={ref}
      >
        <BannerContent>
          <span data-slot="region-picker-notice-text" suppressHydrationWarning>
            {words.text(names)}
          </span>
        </BannerContent>
        <BannerActions>
          {href === undefined ? (
            <Button
              size="sm"
              {...look}
              onClick={() => {
                setAccepted(true);
                onAccept?.(suggested);
              }}
            />
          ) : (
            <a
              {...{ ...linkTo(href), onClick: follow }}
              {...look}
              data-slot="region-picker-notice-link"
              className={cn(buttonVariants({ size: "sm" }), look.className)}
            />
          )}
        </BannerActions>
        <BannerClose label={words.dismiss} />
      </Banner>
    );
  },
);
