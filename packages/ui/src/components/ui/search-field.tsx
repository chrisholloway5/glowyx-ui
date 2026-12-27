"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { SearchIcon, XIcon } from "lucide-react";
import { forwardRef, useEffect, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { focusInBar } from "../../lib/focus-in-bar.js";
import { hotkeyAria, hotkeyParts, isApple } from "../../lib/hotkey.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupInputProps,
} from "./input-group.js";
import { Kbd } from "./kbd.js";
import { Spinner } from "./spinner.js";

/** What changed the text, and the event it came from. */
export interface SearchFieldChangeDetails {
  reason: "input-change" | "clear-press" | "escape-key";
  event: Event;
}

export interface SearchFieldOwnProps {
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The text, when you keep it yourself. */
  value?: string | undefined;
  /** The text at the start, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs at each change of the text. */
  onValueChange?: ((value: string, details: SearchFieldChangeDetails) => void) | undefined;
  /**
   * Runs when there is something to look for: on Enter, and after a pause if `delay` is set. Its text
   * has no spaces around it, and never comes twice in a row. An emptied field gives `""` at once.
   */
  onSearch?: ((query: string) => void) | undefined;
  /** How long people have to stop typing until `onSearch` runs, in milliseconds. `0` waits for Enter. Default `0`. */
  delay?: number | undefined;
  /** Shows a spinner in place of the magnifier. Default `false`. */
  loading?: boolean | undefined;
  /** What screen readers read for the spinner. Default `"Searching"`. */
  loadingLabel?: string | undefined;
  /**
   * The keys that bring people here from anywhere on the page, such as `"/"` or `"mod+k"` (Command on
   * a Mac, Ctrl elsewhere). Without it there is none.
   */
  shortcut?: string | undefined;
  /** Accessible name of the clear button. Default `"Clear search"`. */
  clearLabel?: string | undefined;
  /** What was found, such as `"12 results"`, for screen readers once people stop typing. Show it on the page yourself. */
  resultText?: string | undefined;
  /** Styles the frame around the input. */
  className?: string | undefined;
}

/** Every prop of Input but `type`. */
export type SearchFieldProps = Omit<InputGroupInputProps, "type" | keyof SearchFieldOwnProps> &
  SearchFieldOwnProps;

/** How long after the last key the result is read. Before that it would cut off the letters. */
const PAUSE = 800;

/** Whether people can reach it now: not in a menu for phones that is hidden, nor behind a dialog. */
const isReachable = (input: HTMLInputElement) =>
  !input.disabled &&
  input.checkVisibility?.() !== false &&
  !input.closest('[inert],[aria-hidden="true"]');

const shortcutOf = (input: HTMLInputElement | null) => input?.getAttribute("aria-keyshortcuts");

/**
 * A search input with a button that clears it. `className` styles the frame; `ref` and every other
 * prop go to the input. It needs a name: a FieldLabel, or an `aria-label`.
 */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    size,
    variant,
    value: valueProp,
    defaultValue = "",
    onValueChange,
    onSearch,
    delay = 0,
    loading = false,
    loadingLabel = "Searching",
    shortcut,
    clearLabel = "Clear search",
    resultText = "",
    className,
    disabled,
    readOnly,
    ...props
  },
  forwardedRef,
) {
  const input = useRef<HTMLInputElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLInputElement>();
  const ref = useMergedRefs(input, resetRef, forwardedRef);
  const [value, setValue] = useResetValue(key, valueProp, defaultValue);

  /** What was last looked for, or `null` for a text that came from outside and never was. */
  const last = useRef<string | null>("");
  /** What people wrote last. */
  const written = useRef<string | null>(null);
  const search = (text: string) => {
    const query = text.trim();
    if (query === last.current) return;
    last.current = query;
    onSearch?.(query);
  };
  // What stands there when the pause is over: the owner may have changed or cleared it meanwhile.
  const searchLater = useDebouncedCallback(() => search(input.current?.value ?? ""), delay);
  const searchNow = (text: string) => {
    searchLater.cancel();
    search(text);
  };
  // A reset takes the text away without a search, and a search that waits would bring its results.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each reset counts
  useEffect(() => {
    searchLater.cancel();
    written.current = null;
  }, [key, searchLater]);
  // Nobody has looked for the text at the start, after a reset, or from the owner: Enter does. And
  // what was looked for before may be asked again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a reset may bring the same text
  useEffect(() => {
    if (value === written.current) return;
    written.current = null;
    last.current = value.trim() ? null : "";
  }, [key, value]);

  const change = (next: string, details: SearchFieldChangeDetails) => {
    written.current = next;
    setValue(next);
    onValueChange?.(next, details);
  };
  /** After a key, or at the end of a word that an input method composed. */
  const searchAfter = (text: string) => {
    if (!text.trim()) searchNow(text);
    else if (delay > 0) searchLater();
  };
  const hydrated = useHydrated();
  // What people typed into a server's page before it woke up. React doesn't know of it, and would put
  // back the text at the start with the next thing that changes here.
  const isTaken = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as it wakes up
  useEffect(() => {
    const typed = input.current?.value ?? value;
    if (hydrated || typed === value) return;
    // React's strict mode runs this twice.
    if (!isTaken.current) change(typed, { reason: "input-change", event: new Event("input") });
    isTaken.current = true;
    searchAfter(typed);
    // eslint-disable-next-line -- what is typed later comes with its own events
  }, []);
  const clear = (reason: "clear-press" | "escape-key", event: Event) => {
    change("", { reason, event });
    searchNow("");
    focusInBar(input.current);
  };

  useHotkey(
    shortcut ?? null,
    () => {
      // A page may have two, such as one for phones that is hidden here. The first one people can
      // reach takes the focus, whichever of them heard the key.
      const root = input.current?.getRootNode() as Document | ShadowRoot | undefined;
      const same = [
        ...(root?.querySelectorAll<HTMLInputElement>("[data-slot=search-field-input]") ?? []),
      ].filter((each) => shortcutOf(each) === shortcutOf(input.current));
      const target = (same.length > 0 ? same : [input.current]).find(
        (each) => each && isReachable(each),
      );
      focusInBar(target);
      target?.select();
    },
    { inDialogs: true },
  );
  // A server can't know whose keyboard it is.
  const apple = hydrated && isApple();

  const { announce, region } = useAnnounce({ delay: Math.max(PAUSE, delay + 200) });
  const state = `${loading} ${resultText} ${value}`;
  const heard = useRef(state);
  useEffect(() => {
    // Not what was there when the page came: nobody has searched yet.
    if (heard.current === state) return;
    heard.current = state;
    announce(loading || !value.trim() ? "" : resultText);
  }, [announce, loading, resultText, state, value]);

  return (
    <InputGroup
      data-slot="search-field"
      size={size}
      variant={variant}
      disabled={disabled}
      readOnly={readOnly}
      // An icon and a button fit beside the text in any width.
      className={cn(
        "flex-nowrap rounded-(--glowyx-search-field-radius,var(--glowyx-input-group-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md)))))",
        className,
      )}
    >
      <InputGroupAddon data-slot="search-field-icon">
        {loading ? <Spinner label={loadingLabel} /> : <SearchIcon aria-hidden="true" />}
      </InputGroupAddon>
      <InputGroupInput
        enterKeyHint="search"
        {...(shortcut && { "aria-keyshortcuts": hotkeyAria(shortcut) })}
        {...mergeProps<"input">(
          {
            onKeyDown: (event) => {
              const { nativeEvent } = event;
              // Safari ends a composed word before it sends the key that ended it, which only 229 tells.
              if (nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
              if (event.key === "Enter") searchNow(event.currentTarget.value);
              else if (event.key === "Escape" && value !== "" && !event.currentTarget.readOnly) {
                // Not for the dialog or popover around it, which the next one closes.
                event.preventDefault();
                event.stopPropagation();
                clear("escape-key", nativeEvent);
              }
            },
            onCompositionStart: () => searchLater.cancel(),
            onCompositionEnd: (event) => searchAfter(event.currentTarget.value),
          },
          props as object,
        )}
        ref={ref}
        data-slot="search-field-input"
        type="search"
        value={value}
        onValueChange={(next, { event }) => {
          change(next, { reason: "input-change", event });
          if (!(event as InputEvent).isComposing) searchAfter(next);
        }}
        // The browser's own look and its cross, which would stand beside ours.
        className="min-w-0 flex-1 appearance-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {/* Both in one place, so that nothing moves when the one gives way to the other. */}
      <InputGroupAddon align="end" className="grid items-center justify-items-end">
        {shortcut && (
          <Kbd
            aria-hidden="true"
            data-slot="search-field-shortcut"
            className={cn(
              "[grid-area:1/1] me-[calc(var(--glowyx-input-group-inset)-var(--glowyx-input-group-edge))] bg-transparent text-muted-foreground",
              // No keys to press on a phone.
              "pointer-coarse:hidden",
              value !== "" && "invisible",
            )}
          >
            {hotkeyParts(shortcut, apple ? "apple" : "other").join(apple ? "" : " ")}
          </Kbd>
        )}
        <InputGroupButton
          data-slot="search-field-clear"
          iconOnly
          aria-label={clearLabel}
          className={cn(
            "[grid-area:1/1] [[data-slot=search-field]:is([data-disabled],[data-readonly])_&]:invisible",
            value === "" && "invisible",
          )}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => clear("clear-press", event.nativeEvent)}
        >
          <XIcon aria-hidden="true" />
        </InputGroupButton>
      </InputGroupAddon>
      {region}
    </InputGroup>
  );
});
