"use client";

import { cn } from "cn";
import { ArrowUpIcon, SparklesIcon, SquareIcon, Undo2Icon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { hotkeyParts, isApple } from "../../lib/hotkey.js";
import {
  type AssistField,
  type AssistPassage,
  gapOf,
  type InlineAssistAnswer,
  piecesOf,
  readPassage,
  tidied,
  typeInto,
} from "../../lib/inline-assist-text.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { Button } from "./button.js";
import { CopyButton } from "./copy-button.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import { Kbd } from "./kbd.js";
import { Popover, PopoverContent, type PopoverContentProps, PopoverTrigger } from "./popover.js";
import { StreamingText } from "./streaming-text.js";

export type { InlineAssistAnswer };

/** A ready-made request. */
export interface InlineAssistCommand {
  /** What `onRequest` gets as `command`. */
  value: string;
  /** What it says: a word or two, such as "Shorter". */
  label: string;
  icon?: ReactNode | undefined;
  /** Whether it is there when there is a text, when there is none, or always. Default `"text"`. */
  when?: "text" | "empty" | "always" | undefined;
}

export interface InlineAssistRequest {
  /** What was written in the line. Empty with a command. */
  prompt: string;
  /** The `value` of the command, or `null`. */
  command: string | null;
  /** The text to work on: what is marked, all of it, or the last suggestion. */
  text: string;
  /** Is aborted when nobody waits for it any more. */
  signal: AbortSignal;
}

export interface InlineAssistLabels {
  /** The name of the popover. Default "Assistant". */
  title: string;
  /** In the line when there is no text yet. Default "What should it say?". */
  askEmpty: string;
  /** In the line when there is a text. Default "What should change?". */
  askText: string;
  /** In the line when a part of the text is marked. Default "What should change in the marked text?". */
  askMarked: string;
  /** In the line below a suggestion. Default "What else should change?". */
  askFurther: string;
  /** The name of the list of commands. Default "Ready-made requests". */
  commands: string;
  /** Default "Send". */
  send: string;
  /** Default "Stop". */
  stop: string;
  /** For screen readers, once it begins. Default "Writing". */
  writing: string;
  /** For screen readers, once it is there. Default "The suggestion is there". */
  ready: string;
  /** The name of the text it suggests. Default "Suggestion". */
  suggestion: string;
  /** Default "Accept". */
  accept: string;
  /** Default "Insert below". */
  insert: string;
  /** Default "Try again". */
  again: string;
  /** Default "One step back". */
  back: string;
  /** Default "Discard". */
  discard: string;
  /** Default "Copy". */
  copy: string;
  /** Default "The text has changed meanwhile. Copy the suggestion and put it in yourself.". */
  changed: string;
  /** Default "That didn't work. Your request is still here.". */
  failed: string;
  /** Asked at Escape. Default "Drop this suggestion?". */
  leave: string;
  /** Default "Keep it". */
  stay: string;
  /** Default "Drop it". */
  drop: string;
}

const english: InlineAssistLabels = {
  title: "Assistant",
  askEmpty: "What should it say?",
  askText: "What should change?",
  askMarked: "What should change in the marked text?",
  askFurther: "What else should change?",
  commands: "Ready-made requests",
  send: "Send",
  stop: "Stop",
  writing: "Writing",
  ready: "The suggestion is there",
  suggestion: "Suggestion",
  accept: "Accept",
  insert: "Insert below",
  again: "Try again",
  back: "One step back",
  discard: "Discard",
  copy: "Copy",
  changed: "The text has changed meanwhile. Copy the suggestion and put it in yourself.",
  failed: "That didn't work. Your request is still here.",
  leave: "Drop this suggestion?",
  stay: "Keep it",
  drop: "Drop it",
};

export type InlineAssistMode = "replace" | "insert";

export interface InlineAssistOwnProps {
  /** The Textarea or Input it helps with. It reads what is marked in it, and writes there at Accept. */
  field?: RefObject<AssistField | null> | undefined;
  /** The text to work on, for an editor of your own in place of `field`. */
  value?: string | undefined;
  /** Asks your model, and gives back the text or its pieces as they come. */
  onRequest: (request: InlineAssistRequest) => InlineAssistAnswer;
  /** Runs at Accept. The `field` has the text by then; an editor of your own gets it from here. */
  onAccept?: ((text: string, details: { mode: InlineAssistMode }) => void) | undefined;
  /** Ready-made requests, below the line. */
  commands?: readonly InlineAssistCommand[] | undefined;
  /** Adds a button that puts the suggestion below the text. Default `false`. */
  insertable?: boolean | undefined;
  /** Draws the suggestion your way: as Markdown, or as changes to `before`. */
  renderSuggestion?:
    | ((text: string, details: { before: string; streaming: boolean }) => ReactNode)
    | undefined;
  /** Whether it is open, when you decide that. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** How wide it is: 20 or 26rem. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<InlineAssistLabels> | undefined;
  /** An InlineAssistTrigger, wherever it stands. */
  children?: ReactNode | undefined;
}

export type InlineAssistProps = InlineAssistOwnProps &
  Omit<PopoverContentProps, keyof InlineAssistOwnProps | "render">;

const TitleContext = createContext(english.title);

const nothing: readonly InlineAssistCommand[] = [];
const noText = () => "";

interface SessionProps
  extends Pick<
    InlineAssistOwnProps,
    "field" | "value" | "onRequest" | "onAccept" | "renderSuggestion"
  > {
  commands: readonly InlineAssistCommand[];
  insertable: boolean;
  words: InlineAssistLabels;
  line: RefObject<HTMLInputElement | null>;
  /** What Escape does while there is something to lose. Nothing else closes it then. */
  guard: { current: (() => void) | null };
  onClose: () => void;
}

/** What was asked last, to ask it again. */
type Asked = Pick<InlineAssistRequest, "prompt" | "command">;

/** A suggestion, and the request that it answers. */
interface Step {
  text: string;
  asked: Asked;
}

/** Lives as long as the popover is open. */
function Session({
  field: fieldRef,
  value = "",
  onRequest,
  onAccept,
  renderSuggestion,
  commands,
  insertable,
  words,
  line: lineRef,
  guard: guardRef,
  onClose,
}: SessionProps) {
  const id = useId();
  const { announce, region } = useAnnounce({ delay: 100 });

  // The field stays in use beside the popover, so what is in it is asked for and not kept.
  const subscribe = useCallback(
    (tell: () => void) => {
      const element = fieldRef?.current;
      element?.addEventListener("input", tell);
      return () => element?.removeEventListener("input", tell);
    },
    [fieldRef],
  );
  const read = (): AssistPassage =>
    fieldRef?.current
      ? readPassage(fieldRef.current)
      : { whole: value, text: value, start: 0, end: value.length, isMarked: false };
  const whole = useSyncExternalStore(subscribe, () => read().whole, noText);
  const isMarked = useSyncExternalStore(
    subscribe,
    () => read().isMarked,
    () => false,
  );

  const [prompt, setPrompt] = useState("");
  const [active, setActive] = useState(-1);
  /** The text it began with. */
  const [passage, setPassage] = useState<AssistPassage | null>(null);
  /** Each suggestion was made from the one before it. */
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const [isLeaving, setLeaving] = useState(false);
  const stay = useRef<HTMLButtonElement>(null);
  const running = useRef<AbortController | null>(null);
  const asked = useRef<Asked>({ prompt: "", command: null });

  const isWriting = draft !== null;
  const last = steps.at(-1)?.text;
  const hasResult = last !== undefined && !isWriting;
  const isChanged = passage !== null && passage.whole !== whole;
  const kind = whole.trim() === "" ? "empty" : "text";
  const query = prompt.trim().toLowerCase();
  const fitting =
    isWriting || steps.length > 0
      ? nothing
      : commands.filter(
          ({ label, when = "text" }) =>
            (when === "always" || when === kind) && label.toLowerCase().includes(query),
        );

  useEffect(() => () => running.current?.abort(), []);
  useEffect(() => {
    if (isLeaving) stay.current?.focus();
  }, [isLeaving]);

  const finish = (given: string, before: readonly Step[]) => {
    const text = tidied(given);
    running.current = null;
    setDraft(null);
    if (text.trim() === "") {
      setFailed(true);
      return;
    }
    setSteps([...before, { text, asked: asked.current }]);
    setPrompt("");
    announce(words.ready);
  };

  async function ask(request: Asked, before = steps) {
    running.current?.abort();
    const control = new AbortController();
    running.current = control;
    asked.current = request;
    const from = passage ?? read();
    setPassage(from);
    setSteps(before);
    setFailed(false);
    setLeaving(false);
    setActive(-1);
    setDraft("");
    announce(words.writing);
    lineRef.current?.focus({ preventScroll: true });
    let text = "";
    try {
      const { signal } = control;
      const answer = onRequest({ ...request, text: before.at(-1)?.text ?? from.text, signal });
      for await (const piece of piecesOf(answer)) {
        // A late one of a request that nobody waits for.
        if (signal.aborted) return;
        text += piece;
        setDraft(text);
      }
      if (!signal.aborted) finish(text, before);
    } catch (error) {
      if (control.signal.aborted) return;
      console.error(error);
      finish("", before);
    }
  }

  const stop = () => {
    running.current?.abort();
    running.current = null;
    // What has come by then can be used.
    if (draft) finish(draft, steps);
    else setDraft(null);
  };
  useEffect(() => {
    if (isWriting) guardRef.current = steps.length > 0 ? stop : onClose;
    // The first Escape asks, the next one takes the question back.
    else guardRef.current = hasResult ? () => setLeaving((was) => !was) : null;
    return () => {
      guardRef.current = null;
    };
  });

  const accept = (mode: InlineAssistMode) => {
    if (last === undefined || !passage) return;
    const element = fieldRef?.current;
    // Asked again here: an app can set the text without an event.
    if (read().whole !== passage.whole) {
      setPassage({ ...passage });
      return;
    }
    // Before the field gets the focus, which would ask whether to leave.
    guardRef.current = null;
    if (element) {
      const [from, text] =
        mode === "insert" ? [passage.end, gapOf(element) + last] : [passage.start, last];
      typeInto(element, from, passage.end, text);
    }
    onAccept?.(last, { mode });
    onClose();
  };

  const send = () => {
    const command = fitting[active];
    if (command) ask({ prompt: "", command: command.value });
    else if (prompt.trim()) ask({ prompt: prompt.trim(), command: null });
  };
  const move = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || fitting.length === 0 || event.nativeEvent.isComposing) return;
    event.preventDefault();
    // Past the last one is the line itself, where nothing is marked.
    const next = active + step;
    setActive(next < -1 ? fitting.length - 1 : next >= fitting.length ? -1 : next);
  };

  const invite =
    steps.length > 0
      ? words.askFurther
      : kind === "empty"
        ? words.askEmpty
        : isMarked
          ? words.askMarked
          : words.askText;
  const shown = draft ?? last;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hears the shortcut wherever the focus is in it
    <div
      data-slot="inline-assist-panel"
      data-state={isWriting ? "writing" : hasFailed ? "error" : hasResult ? "ready" : "asking"}
      className="flex min-h-0 flex-col"
      onKeyDown={(event) => {
        if (!(event.ctrlKey || event.metaKey) || !isSubmitKey(event, "mod-enter")) return;
        if (!hasResult || isChanged) return;
        event.preventDefault();
        accept("replace");
      }}
    >
      {isWriting && (
        <span
          aria-hidden="true"
          data-slot="inline-assist-light"
          className="absolute inset-x-0 top-0 h-0.5 animate-pulse bg-primary motion-reduce:animate-none forced-colors:bg-[Highlight]"
        />
      )}
      <div
        data-slot="inline-assist-line"
        className={cn(
          "flex items-center gap-2 border-border border-b px-3 py-2",
          // It has no box, so the line under it shows the focus.
          "has-[input:focus-visible]:border-ring has-[input:focus-visible]:shadow-[inset_0_-1px_0_var(--ring)] forced-colors:has-[input:focus-visible]:border-b-2 forced-colors:has-[input:focus-visible]:border-[Highlight]",
        )}
      >
        <SparklesIcon
          aria-hidden="true"
          data-slot="inline-assist-icon"
          className="size-4 shrink-0 text-primary"
        />
        <input
          ref={lineRef as RefObject<HTMLInputElement>}
          type="text"
          role="combobox"
          aria-label={invite}
          aria-autocomplete="list"
          aria-expanded={fitting.length > 0}
          aria-controls={fitting.length > 0 ? `${id}-list` : undefined}
          aria-activedescendant={fitting[active] && `${id}-${active}`}
          autoComplete="off"
          placeholder={invite}
          readOnly={isWriting}
          value={prompt}
          data-slot="inline-assist-input"
          className="h-8 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
          onChange={(event) => {
            setPrompt(event.target.value);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            move(event);
            if (event.ctrlKey || event.metaKey || !isSubmitKey(event)) return;
            event.preventDefault();
            if (!isWriting) send();
          }}
        />
        {isWriting ? (
          <IconButton label={words.stop} size="sm" variant="secondary" onClick={stop}>
            <SquareIcon aria-hidden="true" data-slot="inline-assist-icon" />
          </IconButton>
        ) : (
          <IconButton
            label={words.send}
            size="sm"
            variant="default"
            disabled={prompt.trim() === ""}
            onClick={() => ask({ prompt: prompt.trim(), command: null })}
          >
            <ArrowUpIcon aria-hidden="true" data-slot="inline-assist-icon" />
          </IconButton>
        )}
      </div>
      {fitting.length > 0 && (
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label={words.commands}
          data-slot="inline-assist-list"
          className="max-h-60 overflow-y-auto border-border border-t [[data-slot=inline-assist-line]+&]:border-t-0 p-1"
        >
          {fitting.map(({ value: command, label, icon }, at) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useFocusableInteractive: the focus stays in the line, whose keys choose
            <div
              key={command}
              id={`${id}-${at}`}
              role="option"
              aria-selected={at === active}
              data-slot="inline-assist-command"
              data-highlighted={at === active ? "" : undefined}
              className="flex min-h-8 cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-[calc(var(--radius)*0.6)] px-2 py-1.5 text-sm data-highlighted:bg-accent data-highlighted:text-accent-foreground pointer-coarse:min-h-11 forced-colors:data-highlighted:bg-[Highlight] forced-colors:data-highlighted:text-[HighlightText] [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0"
              // The line keeps the focus, and a phone its keyboard.
              onPointerDown={(event) => event.preventDefault()}
              onMouseDown={(event) => event.preventDefault()}
              onPointerMove={() => setActive(at)}
              onClick={() => ask({ prompt: "", command })}
            >
              {icon}
              {label}
            </div>
          ))}
        </div>
      )}
      {shown !== undefined && shown !== "" && (
        <section
          aria-label={words.suggestion}
          // It scrolls, so the keys have to get to it.
          {...{ tabIndex: 0 }}
          data-slot="inline-assist-suggestion"
          className="max-h-60 overflow-y-auto border-border border-t [[data-slot=inline-assist-line]+&]:border-t-0 px-3 py-2 text-sm wrap-break-word focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
        >
          {renderSuggestion ? (
            renderSuggestion(shown, { before: passage?.text ?? "", streaming: isWriting })
          ) : (
            <StreamingText text={shown} streaming={isWriting} />
          )}
        </section>
      )}
      {!isWriting && (hasFailed || hasResult) && (
        <div
          data-slot="inline-assist-end"
          className="flex flex-col gap-2 border-border border-t [[data-slot=inline-assist-line]+&]:border-t-0 px-3 py-2"
        >
          <InlineMessage tone="error" live="polite">
            {hasFailed ? words.failed : hasResult && isChanged ? words.changed : undefined}
          </InlineMessage>
          <div data-slot="inline-assist-actions" className="flex flex-wrap items-center gap-2">
            {isLeaving && hasResult ? (
              <>
                <span
                  id={`${id}-leave`}
                  data-slot="inline-assist-question"
                  className="me-auto text-sm"
                >
                  {words.leave}
                </span>
                <Button
                  ref={stay}
                  variant="outline"
                  size="sm"
                  aria-describedby={`${id}-leave`}
                  onClick={() => {
                    setLeaving(false);
                    lineRef.current?.focus();
                  }}
                >
                  {words.stay}
                </Button>
                <Button variant="destructive" size="sm" onClick={onClose}>
                  {words.drop}
                </Button>
              </>
            ) : (
              <>
                {hasResult &&
                  (isChanged ? (
                    <CopyButton
                      value={last}
                      label={words.copy}
                      showLabel
                      variant="secondary"
                      size="sm"
                    />
                  ) : (
                    <>
                      <Button size="sm" onClick={() => accept("replace")}>
                        {words.accept}
                        <span
                          aria-hidden="true"
                          data-slot="inline-assist-keys"
                          className="flex gap-0.5"
                        >
                          {hotkeyParts("mod+enter", isApple() ? "apple" : "other").map((key) => (
                            <Kbd
                              key={key}
                              className="border-current/30 bg-transparent text-current"
                            >
                              {key}
                            </Kbd>
                          ))}
                        </span>
                      </Button>
                      {insertable && kind === "text" && (
                        <Button variant="outline" size="sm" onClick={() => accept("insert")}>
                          {words.insert}
                        </Button>
                      )}
                    </>
                  ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    // What is on the screen may be older than the last request.
                    const shown = steps.at(-1);
                    if (hasFailed || !shown) ask(asked.current);
                    else ask(shown.asked, steps.slice(0, -1));
                  }}
                >
                  {words.again}
                </Button>
                {hasResult && (
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    {words.discard}
                  </Button>
                )}
                {steps.length > 1 && (
                  <IconButton
                    label={words.back}
                    size="sm"
                    className="ms-auto"
                    onClick={() => {
                      setFailed(false);
                      setSteps(steps.slice(0, -1));
                    }}
                  >
                    <Undo2Icon
                      aria-hidden="true"
                      data-slot="inline-assist-icon"
                      className="rtl:-scale-x-100"
                    />
                  </IconButton>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {region}
    </div>
  );
}

/**
 * Has your model write or change a text right where it stands. The field isn't touched before Accept,
 * and its own Undo takes that back.
 */
export const InlineAssist = forwardRef<HTMLDivElement, InlineAssistProps>(function InlineAssist(
  {
    field,
    value,
    onRequest,
    onAccept,
    commands = nothing,
    insertable = false,
    renderSuggestion,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    size = "md",
    labels,
    anchor,
    className,
    children,
    ...props
  },
  ref,
) {
  const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: InlineAssistLabels = { ...english, ...Object.fromEntries(given) };
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const line = useRef<HTMLInputElement>(null);
  const guard = useRef<(() => void) | null>(null);
  return (
    <TitleContext.Provider value={words.title}>
      <Popover
        open={open}
        onOpenChange={(next, details) => {
          // The field can be read and changed beside it. Only Escape means to leave.
          if (!next && guard.current) {
            details.cancel();
            if (details.reason === "escape-key") guard.current();
            return;
          }
          setOpen(next);
        }}
      >
        {children}
        <PopoverContent
          ref={ref}
          align="start"
          padding="none"
          anchor={anchor ?? field}
          aria-label={words.title}
          initialFocus={line}
          finalFocus={() => field?.current ?? true}
          data-assist=""
          className={(state) =>
            cn(
              "max-w-(--available-width) overflow-hidden",
              size === "sm" ? "w-80" : "w-104",
              typeof className === "function" ? className(state) : className,
            )
          }
          {...props}
        >
          <Session
            onClose={() => {
              guard.current = null;
              setOpen(false);
            }}
            {...{ field, value, onRequest, onAccept, commands, insertable, renderSuggestion }}
            {...{ words, line, guard }}
          />
        </PopoverContent>
      </Popover>
    </TitleContext.Provider>
  );
});

export type InlineAssistTriggerProps = Omit<IconButtonProps, "label"> & {
  /** What it does. Default: the title of the popover, "Assistant". */
  label?: string | undefined;
};

/** A button with a spark, for the corner of a field. */
export const InlineAssistTrigger = forwardRef<HTMLButtonElement, InlineAssistTriggerProps>(
  function InlineAssistTrigger({ label, children, ...props }, ref) {
    const title = useContext(TitleContext);
    return (
      <PopoverTrigger
        ref={ref}
        render={
          <IconButton label={label ?? title} size="sm" {...props}>
            {children ?? <SparklesIcon aria-hidden="true" data-slot="inline-assist-icon" />}
          </IconButton>
        }
      />
    );
  },
);
