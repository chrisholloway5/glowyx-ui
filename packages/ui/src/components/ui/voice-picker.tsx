"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "cn";
import { CheckIcon, PlayIcon, SquareIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type AudioLevelSource, useAudioLevel } from "../../hooks/use-audio-level.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { findText } from "../../lib/find-text.js";
import { Badge } from "./badge.js";
import { FieldTrigger, type FieldTriggerProps, FieldTriggerValue } from "./field-trigger.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { ModelMark } from "./model-mark.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { Popover, PopoverContent, type PopoverContentProps, PopoverTrigger } from "./popover.js";
import { RadioGroup } from "./radio-group.js";
import { SearchField } from "./search-field.js";
import { Spinner } from "./spinner.js";

export interface VoicePickerVoice {
  /** What your speech service calls it. */
  id: string;
  name: string;
  /** Its language as a tag, such as `"en-GB"`. It is written out for people. */
  lang?: string | undefined;
  /** How it sounds, in a few words. */
  description?: string | undefined;
  /** Words it is found by. The cards of a grid show them. */
  tags?: readonly string[] | undefined;
  /** The address of a sample. It is fetched when somebody presses play. */
  sampleUrl?: string | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
}

export interface VoicePickerLabels {
  /** The play button. Default `"Hear Aria"`. */
  hear: (voice: string) => string;
  /** The same button while the sample plays. Default `"Stop Aria"`. */
  stop: (voice: string) => string;
  /** Under a voice whose sample can't be played. Default `"The sample can’t be played"`. */
  failed: string;
  /** A chosen voice that isn't in the list. Default `"Aria, not on this device"`. */
  unavailable: (voice: string) => string;
  /** Default `"Loading voices"`. */
  loading: string;
  /** Default `"There are no voices."` */
  empty: string;
  /** Default `"No voice matches."` */
  noResults: string;
  /** The search's name. Default `"Search voices"`. */
  search: string;
  /** Said after a search. Default `"3 voices"`. */
  results: (count: number) => string;
  /** The filter's name. Default `"Language"`. */
  language: string;
  /** Its first option. Default `"All languages"`. */
  allLanguages: string;
}

const defaultLabels: VoicePickerLabels = {
  hear: (voice) => `Hear ${voice}`,
  stop: (voice) => `Stop ${voice}`,
  failed: "The sample can’t be played",
  unavailable: (voice) => `${voice}, not on this device`,
  loading: "Loading voices",
  empty: "There are no voices.",
  noResults: "No voice matches.",
  search: "Search voices",
  results: (count) => (count === 1 ? "1 voice" : `${count} voices`),
  language: "Language",
  allLanguages: "All languages",
};

export interface VoicePickerOwnProps {
  /** The voices to choose from. */
  voices: readonly VoicePickerVoice[];
  /** The id of the chosen voice, when you keep it yourself. `null` for none. */
  value?: string | null | undefined;
  /** What it starts with, and goes back to when its form resets. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Runs when somebody chooses, with the id and the voice. Hearing a sample isn't choosing. */
  onValueChange?: ((value: string, voice: VoicePickerVoice) => void) | undefined;
  /** The name of the chosen voice from the last visit, to show when it isn't in the list. */
  valueLabel?: string | undefined;
  /**
   * Plays the sample of a voice without a `sampleUrl`. Return a promise that ends with the sound, and
   * stop when `signal` says so. A promise that fails marks the voice.
   */
  onSample?: ((voice: VoicePickerVoice, options: { signal: AbortSignal }) => unknown) | undefined;
  /** A list that opens from a trigger, or cards on the page. Default `"popup"`. */
  layout?: "popup" | "grid" | undefined;
  /** The height of the trigger and of the rows. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Whether the voices are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** Whether there is a search, and a filter where they speak more than one language. Default from eight voices up. */
  showSearch?: boolean | undefined;
  /** Whether the popup is open. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** What is chosen, for screen readers, where no FieldLabel says it. Default `"Voice"`. */
  label?: string | undefined;
  /** The other words. */
  labels?: Partial<VoicePickerLabels> | undefined;
  /** The language in which languages are named. Default the reader's own. */
  locale?: string | undefined;
  /** The name under which a form gets the id. */
  name?: string | undefined;
  /** Whether a form needs an answer. Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** Can be opened and heard, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The parts. Default a VoicePickerTrigger, unless it is a grid, and a VoicePickerContent. */
  children?: ReactNode | undefined;
}

export type VoicePickerProps = VoicePickerOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof VoicePickerOwnProps>;

/** A sample that somebody asked for. */
interface Sample {
  id: string;
  /** Whether there is a sound yet. */
  sounds: boolean;
  /** Its player, for how loud and how far it is. */
  source: { current: HTMLMediaElement } | undefined;
}

/** The sample that plays anywhere on the page: another one takes its place. */
let stopSounding: (() => void) | undefined;

function useSamples(onSample: VoicePickerOwnProps["onSample"], onFail: () => void) {
  const [sample, setSample] = useState<Sample | null>(null);
  const [failed, setFailed] = useState<readonly string[]>([]);
  const end = useRef<(() => void) | undefined>(undefined);
  const stop = useCallback(() => end.current?.(), []);
  useEffect(() => stop, [stop]);

  const play = useStableCallback((voice: VoicePickerVoice) => {
    stopSounding?.();
    const control = new AbortController();
    const { id, sampleUrl } = voice;
    const player = sampleUrl ? new Audio(sampleUrl) : undefined;
    const over = () => {
      if (control.signal.aborted) return;
      control.abort();
      player?.pause();
      if (stopSounding === over) stopSounding = undefined;
      if (end.current === over) end.current = undefined;
      setSample(null);
    };
    const fail = () => {
      if (control.signal.aborted) return;
      over();
      setFailed((all) => [...all.filter((one) => one !== id), id]);
      onFail();
    };
    stopSounding = over;
    end.current = over;
    setFailed((all) => all.filter((one) => one !== id));
    setSample({ id, sounds: !player, source: player && { current: player } });
    if (player) {
      player.onplaying = () =>
        setSample((now) => (now?.source?.current === player ? { ...now, sounds: true } : now));
      player.onended = over;
      player.onerror = fail;
      player.play().catch(fail);
      return;
    }
    // In a promise, so that one that throws at once is marked too.
    new Promise((done) => done(onSample?.(voice, { signal: control.signal }))).then(over, fail);
  });
  return { sample, failed, play, stop };
}

/** A language as people write it. The browser's own voices may have an underscore in theirs. */
const tagOf = (lang: string) => lang.replaceAll("_", "-");
const mainOf = (lang: string) => tagOf(lang).split("-", 1)[0]?.toLowerCase() ?? "";

/** The name of a language, written out in another. The tag itself for one that isn't known. */
function languageName(lang: string, locale: Intl.LocalesArgument): string {
  try {
    const known = new Intl.DisplayNames(locale as string | undefined, {
      type: "language",
      languageDisplay: "standard",
    }).of(tagOf(lang));
    return known ?? lang;
  } catch {
    return lang;
  }
}

interface Context {
  voices: readonly VoicePickerVoice[];
  value: string | null;
  choose: (id: string) => void;
  close: () => void;
  layout: "popup" | "grid";
  size: "sm" | "md";
  loading: boolean;
  showSearch: boolean;
  open: boolean;
  label: string;
  labels: VoicePickerLabels;
  locale: Intl.LocalesArgument;
  required: boolean;
  readOnly: boolean;
  field: FormValueField;
  /** The chosen voice, or what is known of one that isn't in the list. */
  chosen: { name: string; voice: VoicePickerVoice | undefined } | undefined;
  canPlay: (voice: VoicePickerVoice) => boolean;
  sample: Sample | null;
  failed: readonly string[];
  play: (voice: VoicePickerVoice) => void;
  stop: () => void;
  focusRef: { current: HTMLElement | null };
}

const PickerContext = createContext<Context | null>(null);

function usePicker(part: string): Context {
  const context = useContext(PickerContext);
  if (!context) throw new Error(`Glowyx UI: ${part} has to stand inside a VoicePicker.`);
  return context;
}

/**
 * Chooses a voice, with a sample to hear first. Without children it draws its trigger and its popup, or
 * its cards. `className` and every other prop go to the element around them.
 */
export const VoicePicker = forwardRef<HTMLDivElement, VoicePickerProps>(function VoicePicker(
  {
    voices,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    valueLabel,
    onSample,
    layout = "popup",
    size = "md",
    loading = false,
    showSearch = voices.length > 7,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    label = "Voice",
    labels: ownLabels,
    locale: localeProp,
    name,
    required = false,
    disabled = false,
    readOnly = false,
    children,
    className,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...defaultLabels, ...ownLabels };
  const locale = useFormatLocale(localeProp);
  const { key, ref } = useFormReset(forwardedRef);
  const [value, setValue] = useResetValue<string | null>(key, valueProp, defaultValue);
  const { announce, region } = useAnnounce({ delay: 0 });
  const samples = useSamples(onSample, () => announce(labels.failed));
  const { stop } = samples;
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  useEffect(() => {
    if (!open && layout === "popup") stop();
  }, [open, layout, stop]);

  // The browser's voices come and go. The name of one that was here stays known.
  const [names] = useState(() => new Map<string, string>());
  useEffect(() => {
    for (const { id, name } of voices) names.set(id, name);
  }, [voices, names]);
  const voice = voices.find((one) => one.id === value);
  const known = voice?.name ?? valueLabel ?? (value ? names.get(value) : undefined);

  const focusRef = useRef<HTMLElement>(null);
  const picker = {
    voices,
    value,
    choose(id: string) {
      const next = voices.find((one) => one.id === id);
      if (!next || id === value) return;
      stop();
      setValue(id);
      onValueChange?.(id, next);
    },
    close: () => setOpen(false),
    layout,
    size,
    loading,
    showSearch,
    open,
    label,
    labels,
    locale,
    required,
    readOnly,
    chosen: value ? { name: known ?? value, voice } : undefined,
    canPlay: (one: VoicePickerVoice) => Boolean(one.sampleUrl || onSample),
    ...samples,
    focusRef,
  };

  const parts = children ?? (
    <>
      {layout === "popup" && <VoicePickerTrigger />}
      <VoicePickerContent />
    </>
  );
  return (
    <div
      ref={ref}
      data-slot="voice-picker"
      data-layout={layout}
      data-size={size}
      className={cn("relative w-full min-w-0", className)}
      {...props}
    >
      <FormValue
        value={value}
        name={name}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        focusRef={focusRef}
      >
        {(field) => (
          <PickerContext.Provider value={{ ...picker, field }}>
            {layout === "popup" ? (
              <Popover open={open} onOpenChange={(next) => setOpen(next)}>
                {parts}
              </Popover>
            ) : (
              parts
            )}
          </PickerContext.Provider>
        )}
      </FormValue>
      {region}
    </div>
  );
});

export interface VoicePickerTriggerOwnProps {
  /** Shown while nothing is chosen. Default `"Choose a voice"`. */
  placeholder?: ReactNode | undefined;
}

export type VoicePickerTriggerProps = VoicePickerTriggerOwnProps &
  Omit<
    FieldTriggerProps,
    | keyof VoicePickerTriggerOwnProps
    | "size"
    | "popup"
    | "required"
    | "readOnly"
    | "invalid"
    | "showClear"
    | "onClear"
    | "clearLabel"
  >;

/** The field that shows the chosen voice and opens the list. It takes its size from the VoicePicker. */
export const VoicePickerTrigger = forwardRef<HTMLButtonElement, VoicePickerTriggerProps>(
  function VoicePickerTrigger({ placeholder = "Choose a voice", children, ...props }, ref) {
    const { chosen, size, field, label, labels, loading, locale, required, focusRef } =
      usePicker("VoicePickerTrigger");
    const { onFocus, onBlur, invalid, disabled, ...names } = field;
    const lang = chosen?.voice?.lang;
    return (
      <PopoverTrigger
        ref={(element) => {
          focusRef.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        render={
          <FieldTrigger
            {...names}
            aria-label={names["aria-labelledby"] ? undefined : label}
            size={size}
            placeholder={loading ? labels.loading : placeholder}
            disabled={disabled}
            invalid={invalid}
            required={required}
            onFocus={onFocus}
            onBlur={onBlur}
            {...props}
          />
        }
      >
        {children ??
          (chosen && (
            <FieldTriggerValue>
              <ModelMark
                name={chosen.name}
                tone={chosen.voice ? "auto" : "neutral"}
                shape="circle"
                size={size === "sm" ? "xs" : "sm"}
              />
              <span data-slot="voice-picker-value">
                {chosen.voice || loading ? chosen.name : labels.unavailable(chosen.name)}
                {lang && (
                  <span
                    data-slot="voice-picker-value-language"
                    className="ms-2 text-muted-foreground"
                    suppressHydrationWarning
                  >
                    {languageName(lang, locale)}
                  </span>
                )}
              </span>
            </FieldTriggerValue>
          )) ?? <FieldTriggerValue />}
      </PopoverTrigger>
    );
  },
);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** Keeps a control that isn't the value, such as the search, from answering for the Field around it. */
function Apart({ children }: { children: ReactNode }) {
  return <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>;
}

export interface VoicePickerContentOwnProps {
  /** Draws one voice. Default a VoicePickerItem. */
  children?: ((voice: VoicePickerVoice) => ReactNode) | undefined;
}

export type VoicePickerContentProps = VoicePickerContentOwnProps &
  Omit<PopoverContentProps, keyof VoicePickerContentOwnProps | "className" | "style" | "render"> &
  Pick<ComponentPropsWithoutRef<"div">, "className" | "style">;

/** The voices, with a search where there are many: in a popup, or as cards where it stands. */
export const VoicePickerContent = forwardRef<HTMLDivElement, VoicePickerContentProps>(
  function VoicePickerContent(
    { children, className, side, sideOffset, align = "start", container, ...props },
    ref,
  ) {
    const picker = usePicker("VoicePickerContent");
    const { voices, layout, field, label, labels, locale, loading, open, focusRef } = picker;
    const [query, setQuery] = useState("");
    const [language, setLanguage] = useState("");
    const list = useRef<HTMLDivElement>(null);
    const popup = layout === "popup";
    // It starts anew each time it opens.
    const [wasOpen, setWasOpen] = useState(open);
    if (wasOpen !== open) {
      setWasOpen(open);
      setQuery("");
      setLanguage("");
    }

    const languages = useMemo(() => {
      const mains = new Set(voices.flatMap(({ lang }) => (lang ? [mainOf(lang)] : [])));
      return [...mains]
        .map((main) => ({ main, name: languageName(main, locale) }))
        .sort((a, b) => a.name.localeCompare(b.name, locale));
    }, [voices, locale]);
    const words = useMemo(
      () =>
        voices.map(({ name, lang, description, tags = [] }) =>
          [
            name,
            description,
            ...tags,
            // As the reader calls it, and as those who speak it do.
            ...(lang ? [languageName(lang, locale), languageName(lang, tagOf(lang)), lang] : []),
          ].join("\n"),
        ),
      [voices, locale],
    );
    const terms = query.split(/\s+/).filter(Boolean);
    const found = voices.filter(
      ({ lang }, i) =>
        (!language || (lang && mainOf(lang) === language)) &&
        terms.every((term) => findText(words[i] ?? "", [term], { limit: 1 }).length > 0),
    );
    const filtered = terms.length > 0 || language !== "";

    const filters = picker.showSearch && voices.length > 0 && (
      <div
        data-slot="voice-picker-filters"
        className={cn(
          "flex shrink-0 flex-wrap gap-2",
          popup ? "border-border border-b p-2" : "mb-4",
        )}
      >
        <Apart>
          <SearchField
            size="sm"
            aria-label={labels.search}
            placeholder={labels.search}
            value={query}
            onValueChange={setQuery}
            resultText={found.length > 0 ? labels.results(found.length) : labels.noResults}
            className="min-w-0 flex-[2_1_9rem]"
            // In a form Enter would send it.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        </Apart>
        {languages.length > 1 && (
          <Apart>
            <NativeSelect
              size="sm"
              aria-label={labels.language}
              value={language}
              onValueChange={setLanguage}
              className="min-w-0 flex-[1_1_8rem]"
            >
              <NativeSelectOption value="">{labels.allLanguages}</NativeSelectOption>
              {languages.map(({ main, name }) => (
                <NativeSelectOption key={main} value={main}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Apart>
        )}
      </div>
    );

    const note = "px-3 py-6 text-center text-muted-foreground text-sm";
    const content = (
      <>
        {filters}
        <div
          data-slot="voice-picker-list"
          className={cn("relative min-w-0", popup && "min-h-0 flex-1 overflow-y-auto p-1")}
        >
          {found.length > 0 ? (
            <Apart>
              <RadioGroup<string | null>
                ref={list}
                id={popup ? undefined : field.id}
                aria-label={field["aria-labelledby"] ? undefined : label}
                aria-labelledby={field["aria-labelledby"]}
                aria-describedby={popup ? undefined : field["aria-describedby"]}
                aria-invalid={popup ? undefined : field["aria-invalid"]}
                value={picker.value}
                onValueChange={(next) => {
                  if (next !== null) picker.choose(next);
                }}
                disabled={field.disabled}
                readOnly={picker.readOnly}
                // Not `required`: each radio button would be checked by itself, though FormValue does it.
                aria-required={picker.required || undefined}
                className={
                  popup
                    ? "gap-0"
                    : "grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))] gap-3"
                }
              >
                {found.map((voice) => (
                  <Fragment key={voice.id}>
                    {children ? children(voice) : <VoicePickerItem voice={voice} />}
                  </Fragment>
                ))}
              </RadioGroup>
            </Apart>
          ) : loading ? (
            <div
              data-slot="voice-picker-loading"
              className="flex items-center justify-center gap-2 px-3 py-6 text-muted-foreground text-sm"
            >
              <Spinner label={labels.loading} />
              <span aria-hidden="true">{labels.loading}</span>
            </div>
          ) : (
            <p data-slot="voice-picker-empty" className={note}>
              {filtered ? labels.noResults : labels.empty}
            </p>
          )}
        </div>
      </>
    );

    if (popup)
      return (
        <PopoverContent
          ref={ref}
          {...{ side, sideOffset, align, container }}
          aria-label={field["aria-labelledby"] ? undefined : label}
          aria-labelledby={field["aria-labelledby"]}
          // Where the arrow keys choose. The search is one step before it.
          initialFocus={() =>
            list.current?.querySelector<HTMLElement>("[role=radio][aria-checked=true]") ??
            list.current?.querySelector<HTMLElement>("[role=radio]") ??
            true
          }
          className={cn(
            "max-h-[min(var(--glowyx-voice-picker-list-height,24rem),var(--available-height))] w-[max(var(--anchor-width),20rem)] gap-0 overflow-hidden p-0",
            className,
          )}
          {...props}
        >
          {content}
        </PopoverContent>
      );
    const { chosen } = picker;
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: it only tells the Field around it where the focus is
      <div
        ref={(element) => {
          // The Field's label and an error lead to the cards.
          focusRef.current =
            element?.querySelector<HTMLElement>("[role=radio][tabindex='0']") ?? element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        data-slot="voice-picker-content"
        onFocus={field.onFocus}
        onBlur={field.onBlur}
        className={className}
        {...(props as ComponentPropsWithoutRef<"div">)}
      >
        {chosen && !chosen.voice && !loading && (
          <p data-slot="voice-picker-unavailable" className="mb-3 text-muted-foreground text-sm">
            {labels.unavailable(chosen.name)}
          </p>
        )}
        {content}
      </div>
    );
  },
);

/** How loud the sample is, for the mark in its button. */
const LEVEL = "--glowyx-voice-picker-level";

/** Shows how far the sample is, and moves with its voice. It never renders for that. */
function Sounding({
  source,
  button,
}: {
  source: Sample["source"];
  button: RefObject<HTMLButtonElement | null>;
}) {
  const ring = useRef<SVGCircleElement>(null);
  const calm = useReducedMotion();
  const level = useAudioLevel(source as AudioLevelSource | undefined, { active: !calm });
  const paint = () => {
    const player = source?.current;
    if (!player || !ring.current) return;
    const share = player.duration > 0 ? player.currentTime / player.duration : 0;
    ring.current.style.strokeDashoffset = `${1 - Math.min(1, share || 0)}`;
    button.current?.style.setProperty(LEVEL, level.get().toFixed(3));
  };
  useFrame(paint, !calm && source !== undefined);
  // Or the mark stays as large as the last sound made it.
  useEffect(() => {
    const element = button.current;
    return () => {
      element?.style.removeProperty(LEVEL);
    };
  }, [button]);
  const latest = useStableCallback(paint);
  useEffect(() => {
    if (!calm || !source) return;
    const player = source.current;
    player.addEventListener("timeupdate", latest);
    return () => player.removeEventListener("timeupdate", latest);
  }, [calm, source, latest]);

  return (
    <svg
      data-slot="voice-picker-progress"
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="absolute inset-0 size-full -rotate-90 fill-none stroke-primary forced-colors:stroke-[Highlight]"
    >
      <circle cx="18" cy="18" r="17" strokeWidth="2" opacity="0.25" />
      {source ? (
        <circle
          ref={ring}
          cx="18"
          cy="18"
          r="17"
          strokeWidth="2"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset="1"
        />
      ) : (
        // Nobody knows how long this one is.
        <circle
          cx="18"
          cy="18"
          r="17"
          strokeWidth="2"
          pathLength="1"
          strokeDasharray="0.25 0.75"
          className="origin-center animate-spin [animation-duration:2s] motion-reduce:animate-none"
        />
      )}
    </svg>
  );
}

function PlayButton({ voice, className }: { voice: VoicePickerVoice; className: string }) {
  const { sample, play, stop, labels } = usePicker("VoicePickerItem");
  const button = useRef<HTMLButtonElement>(null);
  const forward = useDirection() === "rtl" ? "ArrowLeft" : "ArrowRight";
  const own = sample?.id === voice.id ? sample : undefined;
  /** To the button of the voice above or below: the arrows of the group would choose. */
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!event.key.startsWith("Arrow")) return;
    event.stopPropagation();
    event.preventDefault();
    const group = event.currentTarget.closest("[role=radiogroup]");
    const all = [...(group?.querySelectorAll<HTMLElement>("[data-slot=voice-picker-play]") ?? [])];
    const step = event.key === "ArrowDown" || event.key === forward ? 1 : -1;
    all[all.indexOf(event.currentTarget) + step]?.focus();
  };
  return (
    <button
      ref={button}
      type="button"
      data-slot="voice-picker-play"
      data-playing={own ? "" : undefined}
      aria-label={own ? labels.stop(voice.name) : labels.hear(voice.name)}
      className={cn(
        "relative z-1 flex size-9 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border-0 bg-transparent p-0 text-inherit",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "transition-[filter] duration-150 hover:brightness-95 motion-reduce:transition-none",
        className,
      )}
      onClick={() => (own ? stop() : play(voice))}
      onKeyDown={onKeyDown}
    >
      {own?.sounds && <Sounding source={own.source} button={button} />}
      <ModelMark
        name={voice.name}
        tone="auto"
        shape="circle"
        className="size-7 scale-[calc(1_+_0.14*var(--glowyx-voice-picker-level,0))] [&>svg:not([class*='size-'])]:size-3.5"
      >
        {!own ? (
          <PlayIcon
            aria-hidden="true"
            data-slot="voice-picker-play-icon"
            className="size-3.5 translate-x-px fill-current"
          />
        ) : own.sounds ? (
          <SquareIcon
            aria-hidden="true"
            data-slot="voice-picker-stop-icon"
            className="size-3 fill-current"
          />
        ) : (
          // The button's name says Stop already.
          <Spinner label="" role="presentation" className="size-3.5" />
        )}
      </ModelMark>
    </button>
  );
}

export interface VoicePickerItemOwnProps {
  /** The voice it stands for. */
  voice: VoicePickerVoice;
}

export type VoicePickerItemProps = VoicePickerItemOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, "children">;

/** One voice: a button that plays its sample, and beside it what chooses it. */
export const VoicePickerItem = forwardRef<HTMLDivElement, VoicePickerItemProps>(
  function VoicePickerItem({ voice, className, ...props }, ref: ForwardedRef<HTMLDivElement>) {
    const { layout, size, locale, labels, failed, canPlay, choose, close, readOnly, field } =
      usePicker("VoicePickerItem");
    const id = useId();
    const popup = layout === "popup";
    const { name, lang, description, tags = [], disabled = false } = voice;
    const broken = failed.includes(voice.id);
    const off = disabled || field.disabled;
    const plays = canPlay(voice);
    const describedBy = [
      description && `${id}-description`,
      lang && `${id}-language`,
      broken && `${id}-failed`,
    ];

    const language = lang && (
      <Badge
        id={`${id}-language`}
        variant="outline"
        data-slot="voice-picker-language"
        className="max-w-full shrink-0 font-normal text-muted-foreground"
        suppressHydrationWarning
      >
        {languageName(lang, locale)}
      </Badge>
    );
    const tick = (
      <BaseRadio.Indicator
        keepMounted
        data-slot="voice-picker-tick"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center text-primary not-data-checked:invisible forced-colors:text-[Highlight]",
          !popup && "absolute end-4 top-4",
        )}
      >
        <CheckIcon aria-hidden="true" data-slot="voice-picker-tick-icon" className="size-4" />
      </BaseRadio.Indicator>
    );
    const text = (
      <span data-slot="voice-picker-text" className="flex min-w-0 flex-1 flex-col wrap-anywhere">
        <span id={`${id}-name`} data-slot="voice-picker-name" className="font-medium text-sm">
          {name}
        </span>
        {description && (
          <span
            id={`${id}-description`}
            data-slot="voice-picker-description"
            className="text-muted-foreground text-xs/relaxed"
          >
            {description}
          </span>
        )}
        {broken && (
          <span
            id={`${id}-failed`}
            data-slot="voice-picker-failed"
            className="text-destructive text-xs/relaxed"
          >
            {labels.failed}
          </span>
        )}
      </span>
    );

    return (
      <div
        ref={ref}
        data-slot="voice-picker-item"
        data-disabled={off ? "" : undefined}
        className={cn(
          popup
            ? [
                "group/voice relative flex min-w-0 items-center gap-2 rounded-sm ps-1.5",
                size === "sm" ? "min-h-10" : "min-h-12",
                "[@media(hover:hover)]:not-data-disabled:hover:bg-muted",
                "has-[[role=radio]:focus-visible]:bg-muted has-[[role=radio]:focus-visible]:inset-ring-2 has-[[role=radio]:focus-visible]:inset-ring-ring forced-colors:has-[[role=radio]:focus-visible]:outline-2 forced-colors:has-[[role=radio]:focus-visible]:-outline-offset-2 forced-colors:has-[[role=radio]:focus-visible]:outline-[Highlight] forced-colors:has-[[role=radio]:focus-visible]:outline-solid",
                off && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
              ]
            : [
                "group/voice",
                choiceClasses.surface,
                choiceClasses.size[size],
                choiceClasses.selected,
                choiceClasses.states,
                "flex-col items-start",
              ],
          className,
        )}
        {...props}
      >
        {/* All voices stand in one Field, and each would take its id. */}
        <BaseField.Item render={contentsOnly}>
          <BaseRadio.Root
            value={voice.id}
            disabled={disabled}
            aria-labelledby={`${id}-name`}
            aria-describedby={describedBy.filter(Boolean).join(" ") || undefined}
            data-slot="voice-picker-choice"
            className={cn(
              "min-w-0 cursor-(--glowyx-cursor-action,pointer) outline-none data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-readonly:cursor-default",
              popup
                ? [
                    "flex flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 self-stretch py-1.5 pe-2",
                    !plays && "ps-1.5",
                  ]
                : // The whole card chooses.
                  "flex w-full flex-1 flex-col gap-2.5 before:absolute before:inset-0 before:rounded-[inherit]",
            )}
            onClick={(event) => {
              // With a pointer the choice is made. The arrow keys choose on their way, and click too.
              if (popup && !off && !readOnly && event.detail > 0) close();
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !popup || off || readOnly) return;
              choose(voice.id);
              close();
            }}
          >
            {text}
            {popup ? (
              language
            ) : (
              <span data-slot="voice-picker-tags" className="flex flex-wrap gap-1.5 empty:hidden">
                {language}
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-normal">
                    {tag}
                  </Badge>
                ))}
              </span>
            )}
            {tick}
          </BaseRadio.Root>
        </BaseField.Item>
        {/* After the choice, so that Tab goes from the chosen voice to its own sample. */}
        {plays && <PlayButton voice={voice} className={cn("order-first", !popup && "-ms-1")} />}
      </div>
    );
  },
);

export interface UseBrowserVoicesOptions {
  /** Only voices for this language, such as `"de"`, or `"de-AT"` for one country. Default all. */
  lang?: string | undefined;
}

export interface UseBrowserVoicesReturn {
  /** For VoicePicker. Empty on a server, and until the browser has loaded them. */
  voices: readonly VoicePickerVoice[];
  /** Whether they are still on their way. */
  pending: boolean;
  /**
   * Reads a text aloud on the device. The promise ends when it was read or stopped by `signal`, and fails
   * when it can't be. Give it to `onSample`.
   */
  speak: (
    text: string,
    voiceId: string,
    options?: { signal?: AbortSignal | undefined },
  ) => Promise<void>;
}

/** How long a browser may take to load its voices, in milliseconds. Some have none and never say so. */
const PATIENCE = 2000;

function readVoices(lang: string | undefined): VoicePickerVoice[] {
  const wanted = lang && tagOf(lang).toLowerCase();
  const seen = new Set<string>();
  return (window.speechSynthesis?.getVoices() ?? []).flatMap((voice) => {
    const own = tagOf(voice.lang);
    const low = own.toLowerCase();
    // Some systems list a voice twice under two addresses.
    const twin = `${voice.name} ${low}`;
    if (seen.has(twin) || seen.has(voice.voiceURI)) return [];
    if (wanted && low !== wanted && !low.startsWith(`${wanted}-`)) return [];
    seen.add(twin).add(voice.voiceURI);
    return [{ id: voice.voiceURI, name: voice.name, lang: own }];
  });
}

/** Kept while they are spoken: Chrome forgets one that nobody holds, and never says that it ended. */
const spoken = new Set<SpeechSynthesisUtterance>();

const speak: UseBrowserVoicesReturn["speak"] = (text, voiceId, { signal } = {}) =>
  new Promise((resolve, reject) => {
    const synthesis = window.speechSynthesis;
    if (!synthesis) return reject(new Error("This browser doesn't speak."));
    if (signal?.aborted) return resolve();
    const line = new SpeechSynthesisUtterance(text);
    const voice = synthesis.getVoices().find((one) => one.voiceURI === voiceId);
    if (voice) {
      line.voice = voice;
      // Android goes by this and not by the voice.
      line.lang = voice.lang;
    }
    const stop = () => synthesis.cancel();
    const done = () => {
      spoken.delete(line);
      signal?.removeEventListener("abort", stop);
    };
    line.onend = () => {
      done();
      resolve();
    };
    line.onerror = ({ error }) => {
      done();
      if (error === "canceled" || error === "interrupted") resolve();
      else reject(new Error(error));
    };
    signal?.addEventListener("abort", stop);
    spoken.add(line);
    synthesis.cancel();
    synthesis.speak(line);
  });

/**
 * The voices that the browser itself has, for reading aloud on the device. They differ from one device to
 * the next, so keep the name of the chosen one too, for `valueLabel`.
 */
export function useBrowserVoices({ lang }: UseBrowserVoicesOptions = {}): UseBrowserVoicesReturn {
  const [found, setFound] = useState<{ voices: readonly VoicePickerVoice[]; pending: boolean }>({
    voices: [],
    pending: true,
  });
  useEffect(() => {
    const synthesis = window.speechSynthesis;
    const look = () => {
      const voices = readVoices(lang);
      const none = !synthesis || synthesis.getVoices().length === 0;
      setFound((now) => ({ voices, pending: none && now.pending && synthesis !== undefined }));
    };
    look();
    synthesis?.addEventListener?.("voiceschanged", look);
    const timer = setTimeout(
      () => setFound((now) => (now.pending ? { ...now, pending: false } : now)),
      PATIENCE,
    );
    return () => {
      synthesis?.removeEventListener?.("voiceschanged", look);
      clearTimeout(timer);
    };
  }, [lang]);
  return useMemo(() => ({ ...found, speak }), [found]);
}
