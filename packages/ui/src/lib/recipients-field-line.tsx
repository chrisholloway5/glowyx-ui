import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn } from "cn";
import {
  type ClipboardEvent,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { chipClasses } from "./chip-styles.js";
import { type FieldSize, fieldClasses } from "./field-styles.js";
import { dragged, RecipientsChipMenu, RecipientsChips } from "./recipients-field-chips.js";
import { useRecipientsRest } from "./recipients-field-rest.js";
import { RecipientsSuggestions, useRecipientsSuggestions } from "./recipients-field-suggestions.js";
import {
  hasSeparator,
  isFinished,
  type Recipient,
  type RecipientsFieldLabels,
  type RecipientsLine,
} from "./recipients-field-text.js";

/** So many chips show while the focus is elsewhere. */
const FOLD = 20;

export interface RecipientsLineProps {
  line: RecipientsLine;
  list: readonly Recipient[];
  labels: RecipientsFieldLabels;
  isOutside: (recipient: Recipient) => boolean;
  /** The addresses that flash, because somebody tried to add them again. */
  flashing: readonly string[];
  load?:
    | ((request: { query: string; signal: AbortSignal }) => Promise<{ items: Recipient[] }>)
    | undefined;
  size: FieldSize;
  disabled: boolean;
  readOnly: boolean;
  /** Called with what `load` threw. Default: it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The lines that a chip can go to. */
  targets: readonly RecipientsLine[];
  /** Adds what was typed or chosen, and returns the text of what found no room. */
  onAdd: (line: RecipientsLine, from: string | Recipient, pasted: boolean) => string;
  /** `fromMenu` when the focus is in the chip's menu, which stands outside the line. */
  onRemove: (line: RecipientsLine, at: number, fromMenu?: boolean) => void;
  onEdit: (line: RecipientsLine, at: number) => void;
  onMove: (from: RecipientsLine, address: string, to: RecipientsLine) => void;
  onExpand: (line: RecipientsLine, at: number) => void;
}

/** What the field can tell the box of a line. */
export interface RecipientsLineHandle {
  /** Puts a text into the box, after what stands there. */
  write: (text: string) => void;
  /** Gives the focus to a chip, or to the box if there is none. */
  goTo: (address: string | undefined) => void;
}

/** What the arrow keys go to in a line: its chips. */
const stopsOf = (frame: Element | null) => [
  ...(frame?.querySelectorAll<HTMLElement>("[data-chip-stop]") ?? []),
];

/** One line of a Recipients Field: its chips, the menu of a chip and the box that suggests. */
export const RecipientsLineField = forwardRef<RecipientsLineHandle, RecipientsLineProps>(
  function RecipientsLineField(
    {
      line,
      list,
      labels,
      isOutside,
      flashing,
      load,
      size,
      disabled,
      readOnly,
      onError,
      form,
      targets,
      onAdd,
      onRemove,
      onEdit,
      onMove,
      onExpand,
    },
    ref,
  ) {
    const own = useId();
    const inputId = `${own}input`;
    const labelId = `${own}label`;
    const hintId = `${own}hint`;
    const frame = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [text, setText] = useState("");
    const [focused, setFocused] = useState(false);
    const [menu, setMenu] = useState<{ address: string; anchor: HTMLElement; open: boolean }>();
    /** Who gets the focus once all chips are drawn. */
    const [wanted, setWanted] = useState<{ address: string | undefined }>();
    const canChange = !disabled && !readOnly;
    const more = useRef<HTMLButtonElement>(null);
    /** A chip moves within its own field only. */
    const canDrop = (element: Element) =>
      canChange && dragged.current?.field?.contains(element) === true;
    const highlighted = useRef<Recipient>(undefined);
    const [open, setOpen] = useState(false);

    useImperativeHandle(ref, () => ({
      write: (next) => {
        setText(text.trim() ? `${text}, ${next}` : next);
        input.current?.focus();
      },
      goTo: (address) => setWanted({ address }),
    }));

    const options = useRecipientsSuggestions(load, onError);
    const { setQuery, onOpenChange } = options;
    const isShown = open && load !== undefined && options.items.length > 0;
    useEffect(() => onOpenChange(open), [open, onOpenChange]);

    const write = (next: string) => {
      setText(next);
      setQuery(next);
    };
    const add = (from: string | Recipient, pasted: boolean) => {
      if (!canChange) return;
      setOpen(false);
      write(onAdd(line, from, pasted));
    };
    const rest = useRecipientsRest(input, (isLeft) => {
      if (isLeft) setFocused(false);
      if (text.trim()) add(text, false);
    });

    useEffect(() => {
      if (!wanted) return;
      setWanted(undefined);
      const chip = stopsOf(frame.current).find(
        (one) => one.parentElement?.dataset.address === wanted.address,
      );
      (chip ?? input.current)?.focus();
    }, [wanted]);
    const isRtl = () => getComputedStyle(frame.current as Element).direction === "rtl";

    const onKeys = useStableCallback((event: KeyboardEvent<HTMLButtonElement>, at: number) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const all = stopsOf(frame.current);
      const [back, on] = isRtl() ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
      const { key } = event;
      if (key === back) all[Math.max(at - 1, 0)]?.focus();
      else if (key === on) (all[at + 1] ?? input.current)?.focus();
      else if (!canChange) return;
      // A held key would take one chip after the other.
      else if (event.repeat) return void event.preventDefault();
      else if (key === "Delete" || key === "Backspace") onRemove(line, at);
      else if (key === "Enter") onEdit(line, at);
      else if (key === "F2" || key === "ContextMenu") {
        openMenu(at, event.currentTarget.parentElement as HTMLElement);
      } else {
        // A letter goes on into the box.
        if ([...key].length === 1 && key !== " ") input.current?.focus();
        return;
      }
      event.preventDefault();
    });
    const openMenu = useStableCallback((at: number, anchor: HTMLElement) =>
      setMenu({ address: list[at]?.address ?? "", anchor, open: true }),
    );
    const edit = useStableCallback((at: number) => onEdit(line, at));
    const remove = useStableCallback((at: number) => onRemove(line, at));

    const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
      const pasted = event.clipboardData.getData("text");
      if (!canChange || (!hasSeparator(pasted) && !pasted.includes("<"))) return;
      event.preventDefault();
      const { value, selectionStart, selectionEnd } = event.currentTarget;
      add(value.slice(0, selectionStart ?? 0) + pasted + value.slice(selectionEnd ?? 0), true);
    };

    const shown = focused || menu || wanted ? list.length : Math.min(list.length, FOLD);
    const at = list.findIndex((one) => one.address === menu?.address);
    const chosen = canChange ? list[at] : undefined;
    // Somebody else took the chip, or the right to change it, while its menu was open.
    const isStranded = menu !== undefined && chosen === undefined;
    const wasOpen = menu?.open;
    useEffect(() => {
      if (!isStranded) return;
      setMenu(undefined);
      if (wasOpen) input.current?.focus();
    }, [isStranded, wasOpen]);

    return (
      <div
        data-slot="recipients-field-line"
        data-line={line}
        className="flex min-w-0 flex-wrap gap-x-2 gap-y-1"
      >
        <label
          id={labelId}
          htmlFor={inputId}
          data-slot="recipients-field-label"
          className="w-24 shrink-0 pt-2 text-muted-foreground text-sm wrap-anywhere"
        >
          {labels[line]}
        </label>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be named by a label beside it */}
        <div
          ref={frame}
          role="group"
          aria-labelledby={labelId}
          data-slot="recipients-field-frame"
          data-disabled={disabled || undefined}
          aria-disabled={disabled || undefined}
          className={cn(
            fieldClasses.box,
            fieldClasses.frameStates,
            "flex min-w-0 flex-1 basis-48 flex-wrap items-center gap-1 rounded-md p-1",
          )}
          onFocus={(event) => {
            rest.onFocus();
            // The button that unfolds would go from under the focus.
            if ((event.target as Element) !== more.current) setFocused(true);
          }}
          onBlur={rest.onBlur}
          onDragOver={(event) => {
            if (canDrop(event.currentTarget)) event.preventDefault();
          }}
          onDrop={(event) => {
            const chip = dragged.current;
            if (!chip || !canDrop(event.currentTarget)) return;
            event.preventDefault();
            dragged.current = undefined;
            onMove(chip.line, chip.address, line);
          }}
        >
          <RecipientsChips
            line={line}
            list={list}
            shown={shown}
            labels={labels}
            isOutside={isOutside}
            flashing={flashing}
            size={size}
            canChange={canChange}
            onKeys={onKeys}
            onMenu={openMenu}
            onEdit={edit}
            onRemove={remove}
            hintId={hintId}
          />
          {shown < list.length && (
            <button
              ref={more}
              type="button"
              data-slot="recipients-field-more"
              // The box unfolds the line as well. Out of use, it takes no focus.
              tabIndex={disabled ? 0 : -1}
              onMouseDown={(event) => event.preventDefault()}
              className={cn(
                chipClasses.chip,
                chipClasses.tone.default,
                chipClasses.size[size],
                "min-h-6",
              )}
              onClick={() => setWanted({ address: disabled ? list[shown]?.address : undefined })}
            >
              {labels.more(list.length - shown)}
            </button>
          )}
          <BaseAutocomplete.Root
            items={options.items}
            filter={null}
            value={text}
            open={isShown}
            onOpenChange={(next) => setOpen(next)}
            itemToStringValue={(one: Recipient) => one.address}
            onItemHighlighted={(one) => {
              highlighted.current = one;
            }}
            onValueChange={(next, details) => {
              if (details.reason === "item-press") {
                const picked = options.items.find((one) => one.address === next);
                if (picked) add(picked, false);
                return;
              }
              // Escape on a closed list would throw away what was typed.
              if (details.reason !== "input-change") return;
              // Android's keyboard would write the word again that has become a chip.
              if (isFinished(next) && !(details.event as InputEvent).isComposing) add(next, false);
              else {
                write(next);
                setOpen(next.trim() !== "");
              }
            }}
          >
            <BaseAutocomplete.Input
              ref={input}
              id={inputId}
              form={form}
              data-slot="recipients-field-input"
              type="text"
              inputMode="email"
              autoComplete="off"
              spellCheck={false}
              disabled={disabled}
              readOnly={readOnly}
              className={cn(
                "min-h-6 min-w-24 flex-1 border-0 bg-transparent px-1 text-foreground outline-none",
                fieldClasses.text[size],
              )}
              onPaste={onPaste}
              onKeyDown={(event) => {
                // The Enter that ends a composed word. Safari tells it by 229 only.
                if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                const { key, currentTarget: box } = event;
                if (key === "Enter" && text.trim() && !(isShown && highlighted.current)) {
                  event.preventDefault();
                  add(text, false);
                  return;
                }
                const back = isRtl() ? "ArrowRight" : "ArrowLeft";
                const atStart = box.selectionStart === 0 && box.selectionEnd === 0;
                if (atStart && (key === back || (key === "Backspace" && !event.repeat))) {
                  const last = stopsOf(frame.current).at(-1);
                  if (!last) return;
                  event.preventDefault();
                  last.focus();
                }
              }}
            />
            <RecipientsSuggestions anchor={frame} />
          </BaseAutocomplete.Root>
          <span id={hintId} hidden>
            {labels.hint}
          </span>
        </div>
        <RecipientsChipMenu
          line={line}
          one={chosen}
          anchor={menu?.anchor}
          open={menu?.open === true}
          onClose={() => setMenu((last) => last && { ...last, open: false })}
          // Later: folded at once, the line would lose the chip that gets the focus back.
          onClosed={() => setTimeout(() => setMenu((last) => (last?.open ? last : undefined)), 0)}
          labels={labels}
          targets={targets}
          onEdit={() => onEdit(line, at)}
          onMove={(address, to) => onMove(line, address, to)}
          onExpand={() => onExpand(line, at)}
          onRemove={() => onRemove(line, at, true)}
        />
      </div>
    );
  },
);
