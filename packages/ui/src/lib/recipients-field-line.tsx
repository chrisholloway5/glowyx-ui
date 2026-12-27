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
import { Menu, MenuContent, MenuItem } from "../components/ui/menu.js";
import { useAsyncOptions } from "../hooks/use-async-options.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { chipClasses } from "./chip-styles.js";
import { type FieldSize, fieldClasses } from "./field-styles.js";
import { popupClasses } from "./popup-styles.js";
import { dragged, RecipientsChips } from "./recipients-field-chips.js";
import {
  hasSeparator,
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
  id?: string | undefined;
  /** Adds what was typed or chosen. `false` when nothing was taken. */
  onAdd: (line: RecipientsLine, from: string | Recipient, pasted: boolean) => void;
  /** `fromMenu` when the focus is in the chip's menu, which stands outside the line. */
  onRemove: (line: RecipientsLine, at: number, fromMenu?: boolean) => void;
  onEdit: (line: RecipientsLine, at: number) => void;
  onMove: (from: RecipientsLine, address: string, to: RecipientsLine) => void;
  onExpand: (line: RecipientsLine, at: number) => void;
}

/** What the field can tell the box of a line. */
export interface RecipientsLineHandle {
  write: (text: string) => void;
}

const none = { items: [] as Recipient[] };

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
      id,
      onAdd,
      onRemove,
      onEdit,
      onMove,
      onExpand,
    },
    ref,
  ) {
    const own = useId();
    const inputId = id ?? `${own}input`;
    const labelId = `${own}label`;
    const hintId = `${own}hint`;
    const frame = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [text, setText] = useState("");
    const [focused, setFocused] = useState(false);
    const [menu, setMenu] = useState<{ address: string; anchor: HTMLElement }>();
    const canChange = !disabled && !readOnly;
    const highlighted = useRef<Recipient>(undefined);
    const [open, setOpen] = useState(false);

    useImperativeHandle(ref, () => ({
      write: (next) => {
        setText(next);
        input.current?.focus();
      },
    }));

    const options = useAsyncOptions<Recipient>({
      load: async (request) => (load ? load(request) : none),
      minLength: 1,
      keepPrevious: false,
    });
    const { setQuery, onOpenChange } = options;
    const isShown = open && load !== undefined && options.items.length > 0;
    useEffect(() => onOpenChange(open), [open, onOpenChange]);

    const write = (next: string) => {
      setText(next);
      setQuery(next);
    };
    const add = (from: string | Recipient, pasted: boolean) => {
      write("");
      setOpen(false);
      onAdd(line, from, pasted);
    };

    const stops = () => [
      ...(frame.current?.querySelectorAll<HTMLElement>("[data-chip-stop]") ?? []),
    ];
    const isRtl = () => getComputedStyle(frame.current as Element).direction === "rtl";

    const onKeys = useStableCallback((event: KeyboardEvent<HTMLButtonElement>, at: number) => {
      const all = stops();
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
        const anchor = event.currentTarget.parentElement as HTMLElement;
        setMenu({ address: list[at]?.address ?? "", anchor });
      } else return;
      event.preventDefault();
    });
    const openMenu = useStableCallback((at: number, anchor: HTMLElement) =>
      setMenu({ address: list[at]?.address ?? "", anchor }),
    );
    const edit = useStableCallback((at: number) => onEdit(line, at));
    const remove = useStableCallback((at: number) => onRemove(line, at));

    const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
      const pasted = event.clipboardData.getData("text");
      if (!hasSeparator(pasted) && !pasted.includes("<")) return;
      event.preventDefault();
      add(text + pasted, true);
    };

    const shown = focused || menu ? list.length : Math.min(list.length, FOLD);
    const at = list.findIndex((one) => one.address === menu?.address);
    const chosen = canChange ? list[at] : undefined;
    // Somebody else took the chip, or the right to change it, while its menu was open.
    const isStranded = menu !== undefined && chosen === undefined;
    useEffect(() => {
      if (!isStranded) return;
      setMenu(undefined);
      input.current?.focus();
    }, [isStranded]);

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
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}
          onDragOver={(event) => {
            if (canChange && dragged.current) event.preventDefault();
          }}
          onDrop={(event) => {
            if (!canChange || !dragged.current) return;
            event.preventDefault();
            const [from, address] = dragged.current;
            dragged.current = undefined;
            onMove(from, address, line);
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
              type="button"
              data-slot="recipients-field-more"
              className={cn(
                chipClasses.chip,
                chipClasses.tone.default,
                chipClasses.size[size],
                "min-h-6",
              )}
              onClick={() => input.current?.focus()}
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
              if (/[,;]\s*$/.test(next) && hasSeparator(next)) add(next, false);
              else {
                write(next);
                setOpen(next.trim() !== "");
              }
            }}
          >
            <BaseAutocomplete.Input
              ref={input}
              id={inputId}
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
              onBlur={() => {
                if (text.trim() && canChange) add(text, false);
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                const { key, currentTarget: box } = event;
                if (key === "Enter" && text.trim() && !(isShown && highlighted.current)) {
                  event.preventDefault();
                  add(text, false);
                  return;
                }
                const back = isRtl() ? "ArrowRight" : "ArrowLeft";
                const atStart = box.selectionStart === 0 && box.selectionEnd === 0;
                if (atStart && (key === back || (key === "Backspace" && !event.repeat))) {
                  const last = stops().at(-1);
                  if (!last) return;
                  event.preventDefault();
                  last.focus();
                }
              }}
            />
            <BaseAutocomplete.Portal>
              <BaseAutocomplete.Positioner
                data-slot="recipients-field-positioner"
                className={popupClasses.positioner}
                sideOffset={6}
              >
                <BaseAutocomplete.Popup
                  data-slot="recipients-field-suggestions"
                  className={cn(
                    popupClasses.surface,
                    "max-h-72 w-(--anchor-width) min-w-60 overflow-y-auto",
                  )}
                >
                  <BaseAutocomplete.List>
                    {(one: Recipient) => (
                      <BaseAutocomplete.Item
                        key={one.address}
                        value={one}
                        className={popupClasses.item}
                      >
                        <span
                          data-slot="recipients-field-suggestion"
                          className="flex min-w-0 flex-col wrap-anywhere"
                        >
                          <bdi>{one.name || one.address}</bdi>
                          {one.name && (
                            <bdi
                              data-slot="recipients-field-suggestion-address"
                              className="text-muted-foreground text-xs"
                            >
                              {one.address}
                            </bdi>
                          )}
                        </span>
                      </BaseAutocomplete.Item>
                    )}
                  </BaseAutocomplete.List>
                </BaseAutocomplete.Popup>
              </BaseAutocomplete.Positioner>
            </BaseAutocomplete.Portal>
          </BaseAutocomplete.Root>
          <span id={hintId} hidden>
            {labels.hint}
          </span>
        </div>
        <Menu open={menu !== undefined} onOpenChange={(next) => !next && setMenu(undefined)}>
          {menu && chosen && (
            <MenuContent
              anchor={menu.anchor}
              // A chip that has gone leaves the focus where the field has put it.
              finalFocus={() =>
                (menu.anchor.isConnected &&
                  menu.anchor.querySelector<HTMLElement>("[data-chip-stop]")) ||
                false
              }
            >
              <MenuItem onClick={() => onEdit(line, at)}>{labels.edit}</MenuItem>
              {(["to", "cc", "bcc"] as const)
                .filter((other) => other !== line)
                .map((other) => (
                  <MenuItem key={other} onClick={() => onMove(line, chosen.address, other)}>
                    {labels.move(labels[other])}
                  </MenuItem>
                ))}
              {chosen.members && (
                <MenuItem onClick={() => onExpand(line, at)}>{labels.expand}</MenuItem>
              )}
              <MenuItem onClick={() => onRemove(line, at, true)}>{labels.removeItem}</MenuItem>
            </MenuContent>
          )}
        </Menu>
      </div>
    );
  },
);
