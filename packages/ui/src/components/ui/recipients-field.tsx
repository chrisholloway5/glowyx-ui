"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { isEmail } from "../../lib/email-field-suggest.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { RecipientsLineField, type RecipientsLineHandle } from "../../lib/recipients-field-line.js";
import {
  parseRecipients,
  type Recipient,
  type Recipients,
  type RecipientsFieldLabels,
  type RecipientsLine,
  recipientsFieldLabels,
  writeRecipient,
} from "../../lib/recipients-field-text.js";
import { Button } from "./button.js";

export type {
  Recipient,
  Recipients,
  RecipientsFieldLabels,
  RecipientsLine,
} from "../../lib/recipients-field-text.js";

export interface RecipientsFieldDetails {
  reason: "add" | "remove" | "move" | "expand" | "paste";
}

export interface RecipientsFieldOwnProps {
  /** Who the mail goes to, line by line. Default nobody. */
  value?: Partial<Recipients> | undefined;
  /** Who is there to begin with, and after a reset of the form. Default nobody. */
  defaultValue?: Partial<Recipients> | undefined;
  onValueChange?: ((value: Recipients, details: RecipientsFieldDetails) => void) | undefined;
  /** Suggests people and groups for what is typed. Default none. */
  load?:
    | ((request: { query: string; signal: AbortSignal }) => Promise<{ items: Recipient[] }>)
    | undefined;
  /** The domains that are your own, or whether somebody is. Others are marked. Default none. */
  inside?: readonly string[] | ((recipient: Recipient) => boolean) | undefined;
  /** How many chips there can be on all lines together. Default no limit. */
  max?: number | undefined;
  /** Whether the line Copy shows. Default `false`, or while it holds somebody. */
  showCc?: boolean | undefined;
  /** Whether it shows to begin with. Default `false`. */
  defaultShowCc?: boolean | undefined;
  /** Whether the line Hidden copy shows. Default `false`, or while it holds somebody. */
  showBcc?: boolean | undefined;
  /** Whether it shows to begin with. Default `false`. */
  defaultShowBcc?: boolean | undefined;
  /** The names in a form, which gets one entry for each address of a line. Default none. */
  name?: { to?: string; cc?: string; bcc?: string } | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The height of the text. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether the recipients are fixed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, in English unless you give others. Default English. */
  labels?: Partial<RecipientsFieldLabels> | undefined;
}

export type RecipientsFieldProps = RecipientsFieldOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof RecipientsFieldOwnProps | "children">;

const lines = ["to", "cc", "bcc"] as const;
const whole = (value: Partial<Recipients> | undefined): Recipients => ({
  to: value?.to ?? [],
  cc: value?.cc ?? [],
  bcc: value?.bcc ?? [],
});
const isSame = (a: Partial<Recipients>, b: Partial<Recipients>) =>
  JSON.stringify(whole(a)) === JSON.stringify(whole(b));
const keyOf = ({ address }: Recipient) => address.toLowerCase();
const empty: Partial<Recipients> = {};

/**
 * The lines To, Copy and Hidden copy of a mail, with addresses as chips. `className` and every other
 * prop go to the root, and `ref` too.
 */
export const RecipientsField = forwardRef<HTMLDivElement, RecipientsFieldProps>(
  function RecipientsField(
    {
      value: valueProp,
      defaultValue = empty,
      onValueChange,
      load,
      inside,
      max,
      showCc,
      defaultShowCc = false,
      showBcc,
      defaultShowBcc = false,
      name,
      form,
      size = "md",
      disabled = false,
      readOnly = false,
      labels,
      className,
      id,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...recipientsFieldLabels, ...labels };
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(forwardedRef, root);
    const { key, ref: anchor } = useFormReset<HTMLInputElement>(undefined);
    const [held, setHeld] = useResetValue<Partial<Recipients>>(
      key,
      valueProp,
      defaultValue,
      isSame,
    );
    // The same lists as long as nothing changes, so that the chips aren't drawn again.
    const value = useMemo(() => whole(held), [held]);
    const [ownCc, setOwnCc] = useState(defaultShowCc);
    const [ownBcc, setOwnBcc] = useState(defaultShowBcc);
    const shows = {
      to: true,
      cc: showCc ?? (ownCc || value.cc.length > 0),
      bcc: showBcc ?? (ownBcc || value.bcc.length > 0),
    };
    const [flashing, setFlashing] = useState<readonly string[]>([]);
    const { announce, region } = useAnnounce();
    const boxes = useRef<Partial<Record<RecipientsLine, RecipientsLineHandle | null>>>({});
    const canChange = !disabled && !readOnly;

    useEffect(() => {
      if (flashing.length === 0) return;
      const timer = setTimeout(() => setFlashing([]), 900);
      return () => clearTimeout(timer);
    }, [flashing]);

    // A chip can go from outside too, while it has the focus. `goTo` below says better where to.
    useFocusHandover(root, value, () =>
      root.current?.querySelector<HTMLElement>("[data-slot=recipients-field-input]"),
    );

    /** Where the focus goes once the chips are drawn: a chip, or the box of a line. */
    const goTo = useRef<{ line: RecipientsLine; address: string | undefined }>(undefined);
    useEffect(() => {
      const target = goTo.current;
      if (!target) return;
      goTo.current = undefined;
      const line = root.current?.querySelector(`[data-line=${target.line}]`);
      const chip = [...(line?.querySelectorAll<HTMLElement>("[data-address]") ?? [])].find(
        (one) => one.dataset.address === target.address,
      );
      (chip ?? line)?.querySelector<HTMLElement>(chip ? "[data-chip-stop]" : "input")?.focus();
    });

    const change = (next: Recipients, reason: RecipientsFieldDetails["reason"]) => {
      setHeld(next);
      onValueChange?.(next, { reason });
    };
    const nameOf = (one: Recipient) => one.name || one.address;
    const lineOf = (all: Recipients, one: Recipient) =>
      lines.find((line) => all[line].some((other) => keyOf(other) === keyOf(one)));
    const total = () => lines.reduce((sum, line) => sum + value[line].length, 0);

    /** Puts them into a line at a place, leaving out who is there already. */
    const put = (
      all: Recipients,
      line: RecipientsLine,
      at: number,
      given: readonly Recipient[],
      room: number,
    ) => {
      const next = { ...all, [line]: [...all[line]] };
      const added: Recipient[] = [];
      const twice: Recipient[] = [];
      let over = 0;
      for (const one of given) {
        if (!one.address) continue;
        if (lineOf(next, one)) twice.push(one);
        else if (added.length >= room) over += 1;
        else {
          next[line].splice(at + added.length, 0, one);
          added.push(one);
        }
      }
      return { next, added, twice, over };
    };

    const said = (
      { next, added, twice, over }: ReturnType<typeof put>,
      start: string | undefined = undefined,
    ) => {
      const [first] = twice;
      const where = first && lineOf(next, first);
      if (first && where)
        setFlashing(
          twice
            .map((one) => keyOf(one))
            .flatMap((k) =>
              lines.flatMap((line) =>
                next[line].filter((o) => keyOf(o) === k).map((o) => o.address),
              ),
            ),
        );
      const wrong = added.filter((one) => !one.members && !isEmail(one.address)).length;
      announce(
        [
          start ?? (added.length > 0 && words.added(added.length, wrong)),
          first && where && words.duplicate(nameOf(first), words[where]),
          over > 0 && max !== undefined && words.full(max),
        ]
          .filter(Boolean)
          .join(". "),
      );
    };

    const onAdd = (line: RecipientsLine, from: string | Recipient, pasted: boolean) => {
      const given = typeof from === "string" ? parseRecipients(from) : [from];
      const room = max === undefined ? Number.POSITIVE_INFINITY : max - total();
      const result = put(value, line, value[line].length, given, room);
      if (result.added.length > 0) change(result.next, pasted ? "paste" : "add");
      said(result);
    };
    const without = (line: RecipientsLine, at: number): Recipients => ({
      ...value,
      [line]: value[line].filter((_, i) => i !== at),
    });
    const onRemove = (line: RecipientsLine, at: number, fromMenu = false) => {
      // Whoever calls these has found the chip, and offers nothing while it can't change.
      const one = value[line][at] as Recipient;
      const near = value[line][at + 1] ?? value[line][at - 1];
      const hadFocus = root.current
        ?.querySelector(`[data-line=${line}] [data-slot=recipients-field-frame]`)
        ?.contains(document.activeElement);
      if (fromMenu || (hadFocus && document.activeElement?.tagName !== "INPUT")) {
        goTo.current = { line, address: near?.address };
      }
      change(without(line, at), "remove");
      announce(words.removed(nameOf(one)));
    };
    const onEdit = (line: RecipientsLine, at: number) => {
      const one = value[line][at] as Recipient;
      // A group has no text of its own to put right.
      if (one.members) return;
      change(without(line, at), "remove");
      boxes.current[line]?.write(writeRecipient(one));
    };
    const onMove = (from: RecipientsLine, address: string, to: RecipientsLine) => {
      const one = value[from].find((other) => other.address === address);
      // A chip can be dropped on its own line, or come from another field.
      if (!one || from === to) return;
      if (to === "cc") setOwnCc(true);
      if (to === "bcc") setOwnBcc(true);
      goTo.current = { line: to, address };
      change(
        {
          ...value,
          [from]: value[from].filter((other) => other !== one),
          [to]: [...value[to], one],
        },
        "move",
      );
      announce(words.moved(nameOf(one), words[to]));
    };
    const onExpand = (line: RecipientsLine, at: number) => {
      // The group makes room for one more than there is.
      const room = max === undefined ? Number.POSITIVE_INFINITY : max - total() + 1;
      const members = (value[line][at] as Recipient).members ?? [];
      const result = put(without(line, at), line, at, members, room);
      goTo.current = { line, address: result.added[0]?.address };
      change(result.next, "expand");
      said(result);
    };

    const domains = typeof inside === "function" ? undefined : inside?.map((d) => d.toLowerCase());
    const isOutside = (one: Recipient): boolean => {
      if (typeof inside === "function") return !inside(one);
      if (!domains) return false;
      return !domains.includes(one.address.slice(one.address.lastIndexOf("@") + 1).toLowerCase());
    };
    const outsiders = new Set(
      lines
        .flatMap((line) => value[line])
        .flatMap((one) => one.members ?? [one])
        .filter((one) => isEmail(one.address) && isOutside(one))
        .map(keyOf),
    ).size;

    return (
      <div
        {...props}
        ref={ref}
        id={id}
        data-slot="recipients-field"
        data-disabled={disabled || undefined}
        className={cn("flex min-w-0 flex-col gap-2", className)}
      >
        {lines.map(
          (line) =>
            shows[line] && (
              <RecipientsLineField
                key={`${line}${key}`}
                ref={(box: RecipientsLineHandle | null) => {
                  boxes.current[line] = box;
                }}
                line={line}
                list={value[line]}
                labels={words}
                isOutside={isOutside}
                flashing={flashing}
                load={load}
                size={size}
                disabled={disabled}
                readOnly={readOnly}
                onAdd={onAdd}
                onRemove={onRemove}
                onEdit={onEdit}
                onMove={onMove}
                onExpand={onExpand}
              />
            ),
        )}
        {canChange &&
          ((!shows.cc && showCc === undefined) || (!shows.bcc && showBcc === undefined)) && (
            <div data-slot="recipients-field-more-lines" className="flex flex-wrap gap-1">
              {(["cc", "bcc"] as const).map(
                (line) =>
                  !shows[line] && (
                    <Button
                      key={line}
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        (line === "cc" ? setOwnCc : setOwnBcc)(true);
                        goTo.current = { line, address: undefined };
                      }}
                    >
                      {words[line]}
                    </Button>
                  ),
              )}
            </div>
          )}
        {outsiders > 0 && (
          <p data-slot="recipients-field-outsiders" className="text-muted-foreground text-sm">
            <bdi>{words.outsiders(outsiders, domains?.join(", "))}</bdi>
          </p>
        )}
        <input ref={anchor as Ref<HTMLInputElement>} type="hidden" form={form} />
        {lines.map((line) =>
          value[line].flatMap((one) => {
            const field = name?.[line];
            if (field === undefined || (!one.members && !isEmail(one.address))) return [];
            return (
              <input
                key={`${line}:${one.address}`}
                type="hidden"
                name={field}
                form={form}
                disabled={disabled}
                value={one.address}
                readOnly
              />
            );
          }),
        )}
        {region}
      </div>
    );
  },
);
