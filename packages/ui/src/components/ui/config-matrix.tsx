// biome-ignore-all lint/a11y/noRedundantRoles: where the cells stand under each other, a browser may forget them
"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  Fragment,
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { attention, compare, Row, valueAt } from "../../lib/config-matrix-row.js";
import { ConfirmDialog } from "./confirm.js";
import { Switch } from "./switch.js";

export interface ConfigPlace {
  id: string;
  label: string;
  /** Copying into it asks first. */
  protected?: boolean | undefined;
}

export interface ConfigSetting {
  key: string;
  /** Settings of a group stand under its name. */
  group?: string | undefined;
  /** Its values are fingerprints of the secret: they are compared and never written. */
  secret?: boolean | undefined;
  description?: string | undefined;
  /** By the id of the place. `null` is set to nothing, and a place that isn't there has no value. */
  values: Record<string, string | null | undefined>;
}

export interface ConfigMatrixLabels {
  /** The name of the table. Default "Settings by place". */
  table: string;
  /** Default "Setting". */
  setting: string;
  /** Default "Missing". */
  missing: string;
  /** For `null`. Default "Not set". */
  notSet: string;
  /** Default "Empty text". */
  empty: string;
  /** For a secret. Default "Set". */
  set: string;
  /** Default "Differs". */
  differs: string;
  /** Where values should differ. Default "Same as Test". */
  sameAs: (place: string) => string;
  /** Default "Saving". */
  saving: string;
  /** Default "Not saved". */
  refused: string;
  /** The name of a cell's button. Default "Copy timeout of Test to another place". */
  copy: (key: string, place: string) => string;
  /** Default "Copy to Live". */
  copyTo: (place: string) => string;
  /** Said once saved. Default "timeout copied to Live". */
  copied: (key: string, place: string) => string;
  /** Said when it was refused. Default "timeout not copied to Live". */
  notCopied: (key: string, place: string) => string;
  /**
   * When the question went because the values are others now. Default "timeout has changed meanwhile.
   * Nothing was copied."
   */
  outdated: (key: string) => string;
  /** Default "Copy timeout to Live?". */
  question: (key: string, place: string) => string;
  /** Default "Live is protected. The value from Test replaces its value." */
  warning: (to: string, from: string) => string;
  /** The button that goes ahead. Default "Copy". */
  confirm: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Show all". */
  showAll: string;
  /** Default "Show less". */
  showLess: string;
  /** Default "Only what differs". */
  only: string;
  /** Default "Nothing differs." */
  none: string;
  /** Over settings without a group that stand below a group. Default "Other". */
  other: string;
}

export interface ConfigMatrixOwnProps {
  /** The columns, such as test, staging and live. */
  places: readonly ConfigPlace[];
  /** The rows. */
  settings: readonly ConfigSetting[];
  /** Saves one value; a promise shows as saving. Without it nothing can be copied. Default: none. */
  onChange?: ((key: string, place: string, value: string | null) => unknown) | undefined;
  /** Whether the values of a setting should be alike or not. Default: all `"same"`. */
  expected?: ((setting: ConfigSetting) => "same" | "different") | undefined;
  /** The text and the space. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. Default: English. */
  labels?: Partial<ConfigMatrixLabels> | undefined;
}

export type ConfigMatrixProps = ConfigMatrixOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof ConfigMatrixOwnProps>;

const defaultLabels: ConfigMatrixLabels = {
  table: "Settings by place",
  setting: "Setting",
  missing: "Missing",
  notSet: "Not set",
  empty: "Empty text",
  set: "Set",
  differs: "Differs",
  sameAs: (place) => `Same as ${place}`,
  saving: "Saving",
  refused: "Not saved",
  copy: (key, place) => `Copy ${key} of ${place} to another place`,
  copyTo: (place) => `Copy to ${place}`,
  copied: (key, place) => `${key} copied to ${place}`,
  notCopied: (key, place) => `${key} not copied to ${place}`,
  outdated: (key) => `${key} has changed meanwhile. Nothing was copied.`,
  question: (key, place) => `Copy ${key} to ${place}?`,
  warning: (to, from) => `${to} is protected. The value from ${from} replaces its value.`,
  confirm: "Copy",
  cancel: "Cancel",
  showAll: "Show all",
  showLess: "Show less",
  only: "Only what differs",
  none: "Nothing differs.",
  other: "Other",
};

/** A save that runs, or one that was refused while the cell had this value. */
interface Save {
  refused: boolean;
  was: string | null | undefined;
}

const cellName = (key: string, place: string) => JSON.stringify([key, place]);

interface Question {
  setting: ConfigSetting;
  /** The place of its row. */
  at: number;
  from: ConfigPlace;
  to: ConfigPlace;
}

const sizeClasses = { sm: "text-xs", md: "text-sm", lg: "text-base" };

/**
 * The same settings in several places side by side, with what differs and what is missing, and a menu
 * that copies a value from one to another.
 */
export const ConfigMatrix = forwardRef<HTMLDivElement, ConfigMatrixProps>(function ConfigMatrix(
  {
    places,
    settings,
    onChange,
    expected,
    size = "md",
    labels,
    className,
    onFocus,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const { announce, region } = useAnnounce({ delay: 100 });
  const [saves, setSaves] = useState<ReadonlyMap<string, Save>>(new Map());
  const [asked, setAsked] = useState<Question | null>(null);
  /** Why a question went by itself, until somebody goes on. */
  const [note, setNote] = useState("");
  /** The rows that show while only what differs does; `null` shows all. */
  const [kept, setKept] = useState<ReadonlySet<string> | null>(null);

  const differentOf = (setting: ConfigSetting) => expected?.(setting) === "different";
  const needs = (setting: ConfigSetting) =>
    attention(compare(setting, places, differentOf(setting)));
  const needing = kept === null ? [] : settings.filter(needs);
  // A row that has begun to differ joins; one that became the same stays until the switch.
  if (kept && needing.some((setting) => !kept.has(setting.key))) {
    setKept(new Set([...kept, ...needing.map((setting) => setting.key)]));
  }
  const rows = kept ? settings.filter((setting) => kept.has(setting.key)) : settings;

  const settle = (name: string, save: Save | undefined) =>
    setSaves((last) => {
      const next = new Map(last);
      if (save) next.set(name, save);
      else next.delete(name);
      return next;
    });

  // A cell that is saving can't be copied into, so no two answers are ever about one cell.
  const save = useStableCallback((key: string, place: ConfigPlace, value: string | null) => {
    if (!onChange) return;
    const name = cellName(key, place.id);
    const now = settings.find((setting) => setting.key === key);
    const was = now && valueAt(now, place.id);
    setNote("");
    settle(name, { refused: false, was });
    new Promise((resolve) => resolve(onChange(key, place.id, value))).then(
      () => {
        settle(name, undefined);
        announce(words.copied(key, place.label));
      },
      () => {
        settle(name, { refused: true, was });
        announce(words.notCopied(key, place.label));
      },
    );
  });

  const onCopy = useStableCallback((setting: ConfigSetting, from: ConfigPlace, to: ConfigPlace) => {
    setNote("");
    if (to.protected) setAsked({ setting, from, to, at: rows.indexOf(setting) });
    else save(setting.key, to, valueAt(setting, from.id) as string | null);
  });

  // The question holds only while what it asks about is as it was.
  const now = asked && settings.find((setting) => setting.key === asked.setting.key);
  const stale =
    asked !== null &&
    (!onChange ||
      !now ||
      now.secret ||
      [asked.from, asked.to].some(
        ({ id }) =>
          !places.some((place) => place.id === id) ||
          valueAt(now, id) !== valueAt(asked.setting, id),
      ));
  if (stale) {
    setAsked(null);
    setNote(words.outdated(asked.setting.key));
  }
  useEffect(() => {
    if (note) announce(note);
  }, [note, announce]);
  // What was asked about stays for the dialog's way out.
  const [last, setLast] = useState<Question | null>(null);
  if (asked && asked !== last) setLast(asked);

  /** The cell of a setting and a place, or what has taken its place; at last the switch. */
  const landing = (key: string | undefined, place: string | undefined, at: number) => {
    const lines = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-setting]") ?? []);
    const line =
      lines.find((row) => row.dataset.setting === key) ?? lines[Math.min(at, lines.length - 1)];
    const cells = Array.from(line?.querySelectorAll<HTMLElement>("[data-place]") ?? []);
    return (
      cells.find((cell) => cell.dataset.place === place) ??
      cells[0] ??
      root.current?.querySelector<HTMLElement>("[role=switch]")
    );
  };

  /** Where the focus was, also in a menu, which stands outside the table. */
  const focused = useRef<{
    element: Element;
    key?: string | undefined;
    place?: string | undefined;
    at: number;
  } | null>(null);
  const noteFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    const target = event.target as HTMLElement;
    if (!root.current?.contains(target)) {
      if (focused.current) focused.current.element = target;
      return;
    }
    const line = target.closest<HTMLElement>("[data-setting]");
    const lines = Array.from(root.current.querySelectorAll("[data-setting]"));
    focused.current = {
      element: target,
      key: line?.dataset.setting,
      at: line ? lines.indexOf(line) : 0,
      place: target.closest<HTMLElement>("[data-place]")?.dataset.place,
    };
  };
  const noteBlur = (event: FocusEvent<HTMLDivElement>) => {
    onBlur?.(event);
    const target = event.target as Element;
    // Later: some browsers also send this for an element that is just being taken away.
    queueMicrotask(() => {
      const gone = !target.isConnected || target.ownerDocument.activeElement === target;
      if (!gone && focused.current?.element === target) focused.current = null;
    });
  };
  useIsomorphicLayoutEffect(() => {
    const was = focused.current;
    if (!was || was.element.isConnected) return;
    const { activeElement, body } = was.element.ownerDocument;
    if (activeElement && activeElement !== body) return;
    focused.current = null;
    landing(was.key, was.place, was.at)?.focus();
  });

  const finalFocus = () => {
    if (!last) return true;
    const cell = landing(last.setting.key, last.from.id, last.at);
    return cell?.querySelector<HTMLElement>("[data-slot=config-matrix-copy]") ?? cell;
  };

  const savesOf = (setting: ConfigSetting) =>
    places
      .map((place) => {
        const running = saves.get(cellName(setting.key, place.id));
        if (!running) return "";
        if (!running.refused) return "saving";
        return running.was === valueAt(setting, place.id) ? "refused" : "";
      })
      .join(",");

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears where the focus is
    <div
      ref={ref}
      data-slot="config-matrix"
      data-size={size}
      className={cn(
        "@container grid w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)] gap-3",
        sizeClasses[size],
        className,
      )}
      onFocus={noteFocus}
      onBlur={noteBlur}
      {...props}
    >
      <label data-slot="config-matrix-only" className="flex min-h-6 items-center gap-2">
        <Switch
          checked={kept !== null}
          // The rows that differ join at once.
          onCheckedChange={(on: boolean) => {
            setKept(on ? new Set() : null);
            if (on && !settings.some(needs)) announce(words.none);
          }}
        />
        {words.only}
      </label>
      {/* The roles are named: where the cells stand under each other, a browser may forget them. */}
      <table
        role="table"
        data-slot="config-matrix-table"
        className="w-full border-collapse @max-xl:block"
      >
        <caption data-slot="config-matrix-caption" className="sr-only">
          {words.table}
        </caption>
        <thead
          data-slot="config-matrix-head"
          className="sticky top-0 z-10 bg-background @max-xl:sr-only"
        >
          <tr role="row" data-slot="config-matrix-head-row">
            {[words.setting, ...places.map((place) => place.label)].map((heading, at) => (
              <th
                // biome-ignore lint/suspicious/noArrayIndexKey: two places may have one label
                key={at}
                role="columnheader"
                scope="col"
                data-slot="config-matrix-column"
                className="p-2 text-start font-medium text-muted-foreground"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody data-slot="config-matrix-body" className="@max-xl:block">
          {rows.map((setting, at) => (
            <Fragment key={setting.key}>
              {/* One without a group must not look like a part of the group above it. */}
              {setting.group !== (at ? rows[at - 1]?.group : undefined) && (
                <tr role="row" data-slot="config-matrix-group" className="@max-xl:block">
                  {/* biome-ignore lint/a11y/useSemanticElements: it is one, and says so */}
                  <th
                    role="rowheader"
                    colSpan={places.length + 1}
                    scope="colgroup"
                    data-slot="config-matrix-group-name"
                    className="border-border border-t p-2 text-start font-semibold @max-xl:block"
                  >
                    {setting.group ?? words.other}
                  </th>
                </tr>
              )}
              <Row
                setting={setting}
                places={places}
                different={differentOf(setting)}
                saves={savesOf(setting)}
                copyable={onChange !== undefined}
                words={words}
                onCopy={onCopy}
              />
            </Fragment>
          ))}
        </tbody>
      </table>
      {kept !== null && rows.length === 0 && <p data-slot="config-matrix-none">{words.none}</p>}
      {note && <p data-slot="config-matrix-note">{note}</p>}
      <ConfirmDialog
        open={asked !== null}
        onOpenChange={(next) => {
          if (!next) setAsked(null);
        }}
        title={last && words.question(last.setting.key, last.to.label)}
        description={last && words.warning(last.to.label, last.from.label)}
        action={words.confirm}
        cancel={words.cancel}
        finalFocus={finalFocus}
        onConfirm={() => {
          if (asked)
            save(asked.setting.key, asked.to, valueAt(asked.setting, asked.from.id) as string);
        }}
      />
      {region}
    </div>
  );
});
