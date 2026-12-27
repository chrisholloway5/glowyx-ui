import { cn } from "cn";
import { CircleAlertIcon, ExternalLinkIcon, UsersIcon, XIcon } from "lucide-react";
import { type KeyboardEvent, memo, type ReactElement } from "react";
import { Menu, MenuContent, MenuItem } from "../components/ui/menu.js";
import { chipClasses } from "./chip-styles.js";
import { isEmail } from "./email-field-suggest.js";
import type { FieldSize } from "./field-styles.js";
import type { Recipient, RecipientsFieldLabels, RecipientsLine } from "./recipients-field-text.js";

/**
 * The chip that is being dragged. Kept here, because Safari doesn't show a kind of data of our own
 * while something is over a drop target.
 */
export const dragged: {
  current: { line: RecipientsLine; address: string; field: Element | null } | undefined;
} = { current: undefined };

export interface RecipientsChipsProps {
  line: RecipientsLine;
  list: readonly Recipient[];
  shown: number;
  labels: RecipientsFieldLabels;
  isOutside: (recipient: Recipient) => boolean;
  flashing: readonly string[];
  size: FieldSize;
  canChange: boolean;
  onKeys: (event: KeyboardEvent<HTMLButtonElement>, at: number) => void;
  onMenu: (at: number, anchor: HTMLElement) => void;
  onEdit: (at: number) => void;
  onRemove: (at: number) => void;
  hintId: string;
}

// Drawn again only when the recipients change, and not for a letter that is typed.
export const RecipientsChips = memo(function RecipientsChips({
  line,
  list,
  shown,
  labels,
  isOutside,
  flashing,
  size,
  canChange,
  onKeys,
  onMenu,
  onEdit,
  onRemove,
  hintId,
}: RecipientsChipsProps): ReactElement {
  const drawn = new Set<string>();
  return (
    <>
      {list.slice(0, shown).map((one, at) => {
        // The app may give somebody twice.
        const key = drawn.has(one.address) ? `${at} ${one.address}` : one.address;
        drawn.add(key);
        const isGroup = one.members !== undefined;
        const isWrong = !isGroup && !isEmail(one.address);
        const isFar = !isWrong && isOutside(one);
        const name = one.name || one.address;
        const said = [
          labels.chip(one.name, one.address),
          isGroup && labels.group(one.members?.length ?? 0),
          isWrong && labels.invalid,
          isFar && labels.outside,
        ];
        const Icon = isWrong
          ? CircleAlertIcon
          : isGroup
            ? UsersIcon
            : isFar
              ? ExternalLinkIcon
              : undefined;
        return (
          // biome-ignore lint/a11y/noStaticElementInteractions: dragging and the context menu are extras; F2 does the same
          <span
            key={key}
            data-slot="recipients-field-chip"
            data-address={one.address}
            data-invalid={isWrong || undefined}
            data-outside={isFar || undefined}
            data-flashing={flashing.includes(one.address) || undefined}
            draggable={canChange}
            onDragStart={(event) => {
              const field = event.currentTarget.closest("[data-slot=recipients-field]");
              dragged.current = { line, address: one.address, field };
              // Firefox drags nothing without data.
              event.dataTransfer.setData("text/plain", one.address);
            }}
            onDragEnd={() => {
              dragged.current = undefined;
            }}
            onContextMenu={(event) => {
              if (!canChange) return;
              event.preventDefault();
              onMenu(at, event.currentTarget);
            }}
            className={cn(
              chipClasses.chip,
              chipClasses.tone.default,
              chipClasses.size[size],
              isWrong && chipClasses.invalid,
              isFar && "border-warning",
              "data-flashing:ring-(length:--glowyx-ring-width,3px) data-flashing:ring-ring",
              "has-[button:focus-visible]:border-ring has-[button:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[button:focus-visible]:ring-ring",
              "forced-colors:has-[button:focus-visible]:outline-2 forced-colors:has-[button:focus-visible]:outline-[Highlight]",
            )}
          >
            {Icon && (
              <Icon
                data-slot="recipients-field-chip-icon"
                aria-hidden="true"
                className="size-3.5 shrink-0"
              />
            )}
            <button
              type="button"
              data-slot="recipients-field-name"
              data-chip-stop=""
              // Safari starts no drag from a button that isn't draggable itself.
              draggable={canChange}
              tabIndex={-1}
              aria-label={said.filter(Boolean).join(", ")}
              aria-describedby={canChange ? hintId : undefined}
              title={one.address}
              className={cn(chipClasses.label, "h-full min-h-6 text-start outline-none")}
              onKeyDown={(event) => onKeys(event, at)}
              onDoubleClick={() => canChange && onEdit(at)}
            >
              <bdi>{name}</bdi>
            </button>
            {canChange && (
              <button
                type="button"
                data-slot="recipients-field-remove"
                tabIndex={-1}
                aria-label={labels.remove(name)}
                className={chipClasses.remove}
                onClick={() => onRemove(at)}
              >
                <XIcon aria-hidden="true" />
              </button>
            )}
          </span>
        );
      })}
    </>
  );
});

export interface RecipientsChipMenuProps {
  line: RecipientsLine;
  /** The chip it is for. Without one there is no menu. */
  one: Recipient | undefined;
  anchor: HTMLElement | undefined;
  open: boolean;
  /** Called once it has closed, with the focus back on the chip. */
  onClosed: () => void;
  onClose: () => void;
  labels: RecipientsFieldLabels;
  /** The lines that a chip can go to. */
  targets: readonly RecipientsLine[];
  onEdit: () => void;
  onMove: (address: string, to: RecipientsLine) => void;
  onExpand: () => void;
  onRemove: () => void;
}

/** The menu of a chip, which does with a keyboard or a finger what a mouse does by dragging. */
export function RecipientsChipMenu({
  line,
  one,
  anchor,
  open,
  onClosed,
  onClose,
  labels,
  targets,
  onEdit,
  onMove,
  onExpand,
  onRemove,
}: RecipientsChipMenuProps): ReactElement {
  return (
    <Menu
      open={open}
      onOpenChange={(next) => !next && onClose()}
      onOpenChangeComplete={(next) => !next && onClosed()}
    >
      {one && anchor && (
        <MenuContent
          anchor={anchor}
          // A chip that has gone leaves the focus where the field has put it.
          finalFocus={() =>
            (anchor.isConnected && anchor.querySelector<HTMLElement>("[data-chip-stop]")) || false
          }
        >
          {!one.members && <MenuItem onClick={onEdit}>{labels.edit}</MenuItem>}
          {targets
            .filter((other) => other !== line)
            .map((other) => (
              <MenuItem key={other} onClick={() => onMove(one.address, other)}>
                {labels.move(labels[other])}
              </MenuItem>
            ))}
          {one.members && <MenuItem onClick={onExpand}>{labels.expand}</MenuItem>}
          <MenuItem onClick={onRemove}>{labels.removeItem}</MenuItem>
        </MenuContent>
      )}
    </Menu>
  );
}
