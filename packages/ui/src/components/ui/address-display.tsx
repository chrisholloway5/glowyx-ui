"use client";

import { cn } from "cn";
import { PencilIcon, Trash2Icon } from "lucide-react";
import { type ComponentPropsWithoutRef, Fragment, forwardRef, type ReactNode, useId } from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type Address, type AddressField, addressLines } from "../../lib/address-formats.js";
import { Badge } from "./badge.js";
import {
  ChoiceCardDescription,
  ChoiceCardMeta,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { CopyButton } from "./copy-button.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";

/** What both have to say about an address. */
interface Written {
  /** Its parts: `{ name, line1, city, postalCode, country: "DE" }`. Null has none yet. */
  address: Address | null | undefined;
  /** The country you send from: `"GB"`. Its own name is left out, as on a letter that stays inside it. */
  from?: string | undefined;
  /** Parts that aren't shown and aren't copied, such as `["name"]`. */
  hide?: readonly AddressField[] | undefined;
  /** The language of the country's name. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Shows a button that copies the address, line by line. Default `false`. */
  copyable?: boolean | undefined;
  /** What the button that copies is called. Default `"Copy address"`. */
  copyLabel?: string | undefined;
  /** What stands there without an address. Default: a dash. */
  fallback?: ReactNode | undefined;
  /** What a screen reader reads for that dash. Default `"No address"`. */
  emptyLabel?: string | undefined;
  /** The text: 14 or 15px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
}

export interface AddressDisplayOwnProps extends Written {
  /** Line by line, or all on one, with commas. Default `"lines"`. */
  layout?: "lines" | "inline" | undefined;
}

export interface AddressDisplayProps
  extends AddressDisplayOwnProps,
    Omit<ComponentPropsWithoutRef<"span">, keyof AddressDisplayOwnProps | "children"> {}

const textSizes = { sm: "text-sm/5", md: "text-[0.9375rem]/6" };

const plain = (text: string | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

/** The address as it is shown and copied: its lines, and all of it on one. */
function useWritten({ address, from, hide = [], locale: own }: Written) {
  const locale = useFormatLocale(own);
  if (!address) return { lines: [], single: "" };
  const shown = { ...address };
  for (const part of hide) if (part !== "country") delete shown[part];
  const options = { from: hide.includes("country") ? shown.country : from, locale };
  return {
    lines: addressLines(shown, options),
    single: addressLines(shown, { ...options, single: true })[0] ?? "",
  };
}

/** The text with its postcode in one piece. */
function withPostcode(text: string, postcode: string): ReactNode {
  const at = postcode ? text.lastIndexOf(postcode) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span data-slot="address-display-postcode" className="whitespace-nowrap">
        {postcode}
      </span>
      {text.slice(at + postcode.length)}
    </>
  );
}

/**
 * A postal address the way its country writes it: the order of the parts, the line breaks and what
 * stands between them. Parts that are missing leave no gap.
 */
export const AddressDisplay = forwardRef<HTMLSpanElement, AddressDisplayProps>(
  function AddressDisplay(
    {
      address,
      from,
      hide,
      locale,
      layout = "lines",
      copyable = false,
      copyLabel = "Copy address",
      fallback,
      emptyLabel = "No address",
      size = "md",
      className,
      ...props
    },
    ref,
  ) {
    const { lines, single } = useWritten({ address, from, hide, locale });
    const inline = layout === "inline";
    const name = plain(address?.name);
    const postcode = plain(address?.postalCode);
    // The last one: a house number may have the same digits.
    const postLine = lines.map((line) => line.includes(postcode)).lastIndexOf(true);

    let text: ReactNode;
    if (lines.length === 0) {
      text = fallback ?? (
        <>
          <span data-slot="address-display-dash" aria-hidden="true">
            –
          </span>
          <span data-slot="address-display-empty" className="sr-only">
            {emptyLabel}
          </span>
        </>
      );
    } else if (inline) {
      // Each on its own from the text around, whose direction may be another.
      text = (
        <bdi data-slot="address-display-line" suppressHydrationWarning>
          {withPostcode(single, postcode)}
        </bdi>
      );
    } else {
      text = lines.map((line, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none moves
        <Fragment key={i}>
          {/* A block in the page's direction with the line in its own, so all begin at one edge. */}
          <span
            data-slot="address-display-line"
            className={cn("block", line === name && "font-medium")}
          >
            <bdi suppressHydrationWarning>
              {i === postLine ? withPostcode(line, postcode) : line}
            </bdi>
          </span>
          {/* Keeps the lines apart where they are read as one name. Nobody sees or copies it. */}
          {i < lines.length - 1 && " "}
        </Fragment>
      ));
    }

    const box = cn(
      "relative min-w-0 max-w-full wrap-anywhere",
      textSizes[size],
      lines.length === 0 && "text-muted-foreground",
    );
    const own = { "data-slot": "address-display", "data-layout": layout, "data-size": size };
    if (!copyable || lines.length === 0) {
      return (
        <span
          ref={ref}
          {...own}
          className={cn(box, inline ? "inline" : "block", className)}
          {...props}
        >
          {text}
        </span>
      );
    }
    return (
      <span
        ref={ref}
        {...own}
        className={cn(
          box,
          inline ? "inline-flex items-center gap-1" : "flex items-start justify-between gap-2",
          className,
        )}
        {...props}
      >
        <span data-slot="address-display-text" className="min-w-0">
          {text}
        </span>
        <CopyButton
          value={inline ? single : lines.join("\n")}
          label={copyLabel}
          size={inline ? "xs" : "sm"}
          className={inline ? "" : "-me-1.5 -mt-1"}
        />
      </span>
    );
  },
);

/** The button alone, for the row of buttons on a card. */
function CopyLines({ copyLabel = "Copy address", ...written }: Written) {
  const { lines } = useWritten(written);
  if (lines.length === 0) return null;
  return <CopyButton value={lines.join("\n")} label={copyLabel} size="sm" />;
}

export interface AddressCardLabels {
  /** The name of the button that changes it. Default "Edit Home". */
  edit: (title: string) => string;
  /** The name of the button that takes it away. Default "Remove Home". */
  remove: (title: string) => string;
}

export interface AddressCardOwnProps extends Written {
  /** What the person calls it: "Home". Without one, the buttons are named by the name in the address. */
  title?: string | undefined;
  /** A word beside the title, such as "Default". */
  badge?: string | undefined;
  /** In a RadioGroup: what the card stands for. With it the whole card can be pressed to choose it. */
  value?: string | undefined;
  /** As a choice: takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows a button with a pencil. It never chooses the card. */
  onEdit?: (() => void) | undefined;
  /** Shows a button with a bin. It never chooses the card. */
  onRemove?: (() => void) | undefined;
  /** Links or buttons of your own, before those two. */
  actions?: ReactNode | undefined;
  /** A question about the address, such as "Is the house number missing?". It doesn't stop anybody. */
  warning?: ReactNode | undefined;
  /** The words of the buttons, for another language. */
  labels?: Partial<AddressCardLabels> | undefined;
}

export interface AddressCardProps
  extends AddressCardOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof AddressCardOwnProps | "children"> {}

/**
 * An address in a frame, with its title and what can be done with it. Inside a RadioGroup, `value`
 * makes a choice of it.
 */
export const AddressCard = /* @__PURE__ */ forwardRef<HTMLDivElement, AddressCardProps>(
  function AddressCard(
    {
      title,
      badge,
      value,
      disabled = false,
      onEdit,
      onRemove,
      actions,
      warning,
      labels,
      className,
      style,
      address,
      from,
      hide,
      locale,
      copyable,
      copyLabel,
      fallback,
      emptyLabel,
      size = "md",
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const called = title ?? address?.name ?? address?.line1 ?? "";
    const edit = (labels?.edit ?? ((name: string) => `Edit ${name}`.trim()))(called);
    const remove = (labels?.remove ?? ((name: string) => `Remove ${name}`.trim()))(called);

    const head = (title || badge) && (
      <span
        data-slot="address-card-head"
        className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1"
      >
        {title && (
          <span
            id={titleId}
            data-slot="address-card-title"
            className="min-w-0 font-semibold text-sm/5"
          >
            {title}
          </span>
        )}{" "}
        {badge && <Badge variant="secondary">{badge}</Badge>}
      </span>
    );
    const text = (
      <AddressDisplay {...{ address, from, hide, locale, fallback, emptyLabel, size }} />
    );

    const known = address != null;
    const hasActions = Boolean(actions || onEdit || onRemove || (copyable && known));
    const buttons = hasActions && (
      <span data-slot="address-card-actions" className="-my-1.5 -me-1.5 flex shrink-0 items-center">
        {copyable && known && <CopyLines {...{ address, from, hide, locale, copyLabel }} />}
        {actions}
        {onEdit && (
          <IconButton size="sm" label={edit} onClick={() => onEdit()}>
            <PencilIcon aria-hidden="true" />
          </IconButton>
        )}
        {onRemove && (
          <IconButton size="sm" label={remove} onClick={() => onRemove()}>
            <Trash2Icon aria-hidden="true" />
          </IconButton>
        )}
      </span>
    );
    const question = warning != null && warning !== "" && (
      <InlineMessage tone="warning">{warning}</InlineMessage>
    );

    if (value !== undefined) {
      return (
        <div ref={ref} data-slot="address-card" className="min-w-0" {...props}>
          <RadioCard
            value={value}
            disabled={disabled}
            size={size}
            className={cn("h-full items-start!", className)}
            style={style}
          >
            {/* All of it is the radio button's name: two cards may both be called "Home". */}
            <ChoiceCardTitle className="font-normal">
              {head} {text}
            </ChoiceCardTitle>
            {question && <ChoiceCardDescription className="mt-2">{question}</ChoiceCardDescription>}
            {buttons && <ChoiceCardMeta interactive>{buttons}</ChoiceCardMeta>}
          </RadioCard>
        </div>
      );
    }
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset is for controls
      <div
        ref={ref}
        role="group"
        aria-labelledby={title ? titleId : undefined}
        data-slot="address-card"
        data-size={size}
        className={cn(
          "relative flex min-w-0 flex-col gap-2 rounded-(--glowyx-address-display-card-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground shadow-xs",
          size === "sm"
            ? "p-(--glowyx-address-display-card-pad,--spacing(3))"
            : "p-(--glowyx-address-display-card-pad,--spacing(4))",
          className,
        )}
        style={style}
        {...props}
      >
        <div data-slot="address-card-row" className="flex items-start justify-between gap-3">
          <div data-slot="address-card-text" className="min-w-0 flex-1">
            {head}
            {text}
          </div>
          {buttons}
        </div>
        {question}
      </div>
    );
  },
);
