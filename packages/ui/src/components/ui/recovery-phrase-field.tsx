"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CircleAlertIcon, CircleCheckIcon, LoaderCircleIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  defaultLabels,
  Offers,
  offersFor,
  plainWord,
  wordsOf,
} from "../../lib/recovery-phrase-field-words.js";
import { Input } from "./input.js";

export interface RecoveryPhraseFieldDetails {
  /** Every field has a word. */
  complete: boolean;
  /** And each is in the list. */
  valid: boolean;
}

export interface RecoveryPhraseFieldLabels {
  /** The name of all fields together. Default "Recovery phrase". */
  group: string;
  /** Default "Word 3 of 12". */
  word: (at: number, of: number) => string;
  /** The name of the list under a field. Default "Words". */
  list: string;
  /** Written and said once a field is left with such a word. Default "Word 3 isn't in the list". */
  unknown: (at: number) => string;
  /** The same for several. Default "Words 3 and 7 aren't in the list". */
  unknowns: (at: number[]) => string;
  /** Default "The text has 13 words, this phrase 12." */
  tooMany: (count: number, length: number) => string;
  /** Default "Checking the phrase". */
  checking: string;
  /** Default "The phrase is right". */
  right: string;
  /** Default "These words don't fit together". */
  wrong: string;
  /** Default "The phrase couldn't be checked". */
  failed: string;
}

export interface RecoveryPhraseFieldOwnProps {
  /** How many words the phrase has. Default `12`. */
  length?: number | undefined;
  /** The words that exist, such as the 2,048 of your list. Without it none is marked wrong. Default: none. */
  words?: readonly string[] | undefined;
  /** The words, when you keep them yourself. */
  value?: readonly string[] | undefined;
  /** The words at the start. Default: none. */
  defaultValue?: readonly string[] | undefined;
  /** Runs when a word changes, with one text for each field. Default: none. */
  onValueChange?: ((words: string[], details: RecoveryPhraseFieldDetails) => void) | undefined;
  /** Says whether the whole is right: `true`, `false` or what is wrong. Default: no check. */
  check?: ((words: string[]) => boolean | string | Promise<boolean | string>) | undefined;
  /** Dots for a word until its field has the focus. Default `true`. */
  covered?: boolean | undefined;
  /** The name of the fields in a form: one value for each word. Default: none. */
  name?: string | undefined;
  /** The height of the fields. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Shows, and changes nothing. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words of the interface, for another language. Default: English. */
  labels?: Partial<RecoveryPhraseFieldLabels> | undefined;
}

export type RecoveryPhraseFieldProps = RecoveryPhraseFieldOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof RecoveryPhraseFieldOwnProps>;

/**
 * Takes the words that bring back a key, one in each field: with help for each, a paste that fills all
 * and a check of the whole. It brings no list of words and sends them nowhere.
 */
export const RecoveryPhraseField = forwardRef<HTMLDivElement, RecoveryPhraseFieldProps>(
  function RecoveryPhraseField(
    {
      length = 12,
      words: list,
      value,
      defaultValue,
      onValueChange,
      check,
      covered = true,
      name,
      size = "md",
      disabled = false,
      readOnly = false,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const id = useId();
    const listId = `${id}-list`;
    const root = useRef<HTMLDivElement>(null);
    const { key: resets, ref } = useFormReset(useMergedRefs(root, forwardedRef));
    const { announce, region } = useAnnounce();
    const [own, setOwn] = useState<readonly string[]>(defaultValue ?? []);
    const given = value ?? own;
    const entries = Array.from({ length }, (_, at) => given[at] ?? "");
    const [focus, setFocus] = useState<number>();
    /** Whether the word in the field with the focus is being typed: it is judged once that is over. */
    const [typing, setTyping] = useState(false);
    const [active, setActive] = useState(-1);
    const [closed, setClosed] = useState(false);
    const [tooLong, setTooLong] = useState<string>();
    const usable = !disabled && !readOnly;

    /** The words of the list by their plain form. */
    const known = useMemo(
      () => list && new Map(list.map((word) => [plainWord(word), word])),
      [list],
    );
    const isKnown = (word: string) => !known || known.has(plainWord(word));
    const complete = entries.every(Boolean);
    const whole = entries.join(" ");
    const ready = complete && entries.every(isKnown);

    const typed = focus === undefined ? "" : (entries[focus] ?? "");
    const { offers, guessed } =
      usable && known && !closed ? offersFor(typed, known) : { offers: [], guessed: false };
    // A whole word stays as it is until an arrow chooses another, and a wrong one isn't put right by a guess.
    const first = guessed || known?.has(plainWord(typed)) ? -1 : 0;
    const current = offers.length ? (active < 0 ? first : Math.min(active, offers.length - 1)) : -1;

    const inputs = () => root.current?.querySelectorAll("input") ?? [];
    const go = (at: number) => (inputs()[at] as HTMLInputElement | undefined)?.focus();
    // React writes the value of a field into the page's HTML too, where others can read it. So the
    // fields get their words here, past React, and a server writes none.
    useIsomorphicLayoutEffect(() => {
      inputs().forEach((input, at) => {
        const word = entries[at] as string;
        if (input.value !== word) input.value = word;
      });
    });

    const update = (words: string[]) => {
      // As the list writes it.
      const next = words.map((word) => known?.get(plainWord(word)) ?? word);
      setOwn(next);
      setTyping(false);
      setTooLong(undefined);
      setActive(-1);
      setClosed(false);
      const done = next.every(Boolean);
      onValueChange?.(next, { complete: done, valid: done && next.every(isKnown) });
    };

    const withWord = (at: number, word: string) =>
      entries.map((other, i) => (i === at ? word : other));

    /** Writes the word and goes to the next field. */
    const take = (at: number, word: string) => {
      if (word !== entries[at]) update(withWord(at, word));
      setClosed(true);
      go(at + 1);
    };

    /** Several words at once: all from the first field, fewer from the one they came to. */
    const fill = (at: number, parts: string[]) => {
      const from = parts.length === length ? 0 : at;
      if (parts.length > length - from) {
        setTooLong(words.tooMany(parts.length, length));
        announce(words.tooMany(parts.length, length));
        return;
      }
      const next = [...entries];
      next.splice(from, parts.length, ...parts);
      update(next);
      setClosed(true);
      go(Math.min(from + parts.length, length - 1));
    };

    const onPaste = (at: number) => (event: ClipboardEvent) => {
      const parts = wordsOf(event.clipboardData.getData("text"));
      if (!usable || !parts.length) return;
      event.preventDefault();
      if (parts.length > 1) fill(at, parts);
      else update(withWord(at, parts[0] as string));
    };

    const onChange = (at: number, text: string) => {
      if (!/\s/.test(text)) {
        update(withWord(at, text.toLowerCase()));
        setTyping(true);
        return;
      }
      // Some phones type no key for a space, and some fill in several words.
      const parts = wordsOf(text);
      if (parts.length > 1) fill(at, parts);
      else if (parts[0]) take(at, parts[0]);
    };

    const onKeyDown = (at: number) => (event: KeyboardEvent<HTMLInputElement>) => {
      const { key } = event;
      // The keys of an input method, which ends a word with Enter. Safari tells it by 229 alone.
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (key === "Backspace" && !entries[at] && at > 0) {
        event.preventDefault();
        // Not while the key is held: it would rub out one word after the other.
        if (!event.repeat) go(at - 1);
        return;
      }
      if (!usable) return;
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        setClosed(false);
        const { length: count } = offers;
        // From none, up goes to the last.
        const from = key === "ArrowDown" ? current + 1 : (current < 0 ? count : current) - 1;
        if (count) setActive((from + count) % count);
      } else if (key === "Escape" && offers.length) {
        event.preventDefault();
        setClosed(true);
      } else if (key === "Enter" || key === " ") {
        event.preventDefault();
        const offer = offers[current];
        const word = entries[at] as string;
        if (offer !== undefined) take(at, offer);
        else if (word && isKnown(word)) take(at, word);
        else setTyping(false);
      }
    };

    /** The numbers of the words that aren't in the list. */
    const strange = entries.flatMap((word, at) =>
      word === "" || isKnown(word) || (focus === at && typing) ? [] : [at + 1],
    );
    const problem =
      tooLong ??
      (strange.length > 1 ? words.unknowns(strange) : strange[0] && words.unknown(strange[0]));
    const told = useRef(strange);
    const news = useStableCallback(() => {
      const more = strange.some((at) => !told.current.includes(at));
      told.current = strange;
      if (more && !tooLong) announce(problem as string);
    });
    const strangers = strange.join();
    // biome-ignore lint/correctness/useExhaustiveDependencies: said when other words are strange
    useEffect(news, [strangers, news]);

    /** What `check` answered, and about which words. */
    const [answer, setAnswer] = useState<{
      about: string;
      state: "right" | "wrong" | "failed";
      text?: string | undefined;
    }>();
    const ask = useStableCallback((phrase: string[]) => check?.(phrase));
    const asks = ready && check !== undefined;
    useEffect(() => {
      setAnswer(undefined);
      if (!asks) return;
      let gone = false;
      new Promise<boolean | string | undefined>((resolve) => resolve(ask(whole.split(" ")))).then(
        (result) => {
          if (gone) return;
          if (result === true) setAnswer({ about: whole, state: "right" });
          else {
            const text = (typeof result === "string" && result) || undefined;
            setAnswer({ about: whole, state: "wrong", text });
          }
        },
        () => gone || setAnswer({ about: whole, state: "failed" }),
      );
      return () => {
        gone = true;
      };
    }, [asks, whole, ask]);

    const answered = answer?.about === whole && asks ? answer : undefined;
    const state = !asks ? undefined : (answered?.state ?? "checking");
    const stateText = state && (answered?.text ?? words[state]);
    useEffect(() => {
      if (stateText && state !== "checking") announce(stateText);
    }, [stateText, state, announce]);

    // The browser keeps a form from being sent with a word or a phrase that is wrong.
    useEffect(() => {
      inputs().forEach((input, at) => {
        const word = entries[at] as string;
        const unknown = word && !isKnown(word) ? words.unknown(at + 1) : "";
        input.setCustomValidity(unknown || (state === "wrong" ? (stateText as string) : ""));
      });
    });

    const [seen, setSeen] = useState(resets);
    if (seen !== resets) {
      setSeen(resets);
      setOwn([...(defaultValue ?? [])]);
      setTooLong(undefined);
    }

    useFocusHandover(root, length, () => inputs()[length - 1] as HTMLInputElement);
    // A disabled field gives up the focus: it stays with the whole instead.
    useIsomorphicLayoutEffect(() => {
      const element = root.current;
      if (disabled && element?.contains(element.ownerDocument.activeElement)) element.focus();
    }, [disabled]);

    const Sign =
      state === "right"
        ? CircleCheckIcon
        : state === "checking"
          ? LoaderCircleIcon
          : CircleAlertIcon;

    return (
      // biome-ignore lint/a11y/useSemanticElements: it takes the focus and every attribute of a div
      <div
        ref={ref}
        data-slot="recovery-phrase-field"
        data-size={size}
        data-state={state}
        data-disabled={disabled ? "" : undefined}
        role="group"
        aria-label={words.group}
        tabIndex={-1}
        className={cn(
          "@container grid w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)] gap-3 text-sm focus-visible:outline-hidden",
          className,
        )}
        {...props}
      >
        <ol
          data-slot="recovery-phrase-field-list"
          className="grid @2xl:grid-cols-4 @lg:grid-cols-3 @xs:grid-cols-2 grid-cols-1 gap-2"
        >
          {entries.map((_, at) => {
            const here = focus === at;
            const open = here && offers.length > 0;
            const wrong = strange.includes(at + 1);
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a field is its place
                key={at}
                data-slot="recovery-phrase-field-item"
                className="relative flex min-w-0 items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  data-slot="recovery-phrase-field-number"
                  className="w-6 shrink-0 text-end text-muted-foreground tabular-nums"
                >
                  {at + 1}
                </span>
                {/* In a Field, Base UI would give every input the Field's one label and id. */}
                <BaseField.Root data-slot="recovery-phrase-field-box" className="min-w-0 flex-1">
                  <Input
                    size={size}
                    className="font-mono"
                    dir="ltr"
                    type={covered && !here ? "password" : "text"}
                    role={here && list ? "combobox" : undefined}
                    aria-expanded={here && list ? open : undefined}
                    aria-autocomplete={here && list ? "list" : undefined}
                    aria-controls={open ? listId : undefined}
                    aria-activedescendant={
                      current >= 0 && open ? `${listId}-${current}` : undefined
                    }
                    aria-label={words.word(at + 1, length)}
                    aria-invalid={wrong || state === "wrong" ? true : undefined}
                    name={name}
                    disabled={disabled}
                    readOnly={readOnly}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    data-1p-ignore=""
                    data-bwignore=""
                    data-form-type="other"
                    data-lpignore="true"
                    onFocus={() => {
                      setFocus(at);
                      setTyping(false);
                      setActive(-1);
                      setClosed(false);
                    }}
                    onBlur={() => setFocus(undefined)}
                    onChange={(event) => onChange(at, event.target.value)}
                    onPaste={onPaste(at)}
                    onKeyDown={onKeyDown(at)}
                  />
                </BaseField.Root>
                {wrong && (
                  <CircleAlertIcon
                    aria-hidden="true"
                    data-slot="recovery-phrase-field-unknown"
                    className="size-4 shrink-0 text-destructive forced-colors:text-inherit"
                  />
                )}
                {open && (
                  <Offers
                    id={listId}
                    label={words.list}
                    offers={offers}
                    current={current}
                    onTake={(offer) => take(at, offer)}
                  />
                )}
              </li>
            );
          })}
        </ol>
        {problem && (
          <p data-slot="recovery-phrase-field-problem" className="text-destructive">
            {problem}
          </p>
        )}
        {state && (
          <p data-slot="recovery-phrase-field-state" className="flex items-center gap-1.5">
            <Sign
              aria-hidden="true"
              data-slot="recovery-phrase-field-sign"
              className={cn(
                "size-4 shrink-0",
                state === "checking" && "animate-spin motion-reduce:animate-none",
              )}
            />
            {stateText}
          </p>
        )}
        {region}
      </div>
    );
  },
);
