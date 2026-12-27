// biome-ignore-all lint/a11y/noRedundantRoles: where the cells stand under each other, a browser may forget them
"use client";

import { cn } from "cn";
import {
  CircleAlertIcon,
  CircleDashedIcon,
  CopyIcon,
  EqualNotIcon,
  LoaderCircleIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  Fragment,
  forwardRef,
  memo,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Button } from "./button.js";
import { ConfirmDialog } from "./confirm.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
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
  /** The name of a cell's button. Default "Copy timeout of test to another place". */
  copy: (key: string, place: string) => string;
  /** Default "Copy to Live". */
  copyTo: (place: string) => string;
  /** Said once saved. Default "timeout copied to Live". */
  copied: (key: string, place: string) => string;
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
  question: (key, place) => `Copy ${key} to ${place}?`,
  warning: (to, from) => `${to} is protected. The value from ${from} replaces its value.`,
  confirm: "Copy",
  cancel: "Cancel",
  showAll: "Show all",
  showLess: "Show less",
  only: "Only what differs",
  none: "Nothing differs.",
};

const LONG = 120;

/** For each place what is wrong with its value: missing, differing, or alike with another. */
function compare(setting: ConfigSetting, places: readonly ConfigPlace[], different: boolean) {
  const values = places.map((place) => setting.values[place.id]);
  const mixed = new Set(values.filter((value) => value !== undefined)).size > 1;
  return places.map((_, at) => {
    const value = values[at];
    if (value === undefined) return { missing: true, differs: false, sameAs: undefined };
    const twin = different ? values.findIndex((other, i) => i !== at && other === value) : -1;
    return { missing: false, differs: !different && mixed, sameAs: places[twin]?.label };
  });
}

const attention = (found: ReturnType<typeof compare>) =>
  found.some((cell) => cell.missing || cell.differs || cell.sameAs !== undefined);

/** A save that runs, or one that was refused while the cell had this value. */
interface Save {
  turn: number;
  refused: boolean;
  was: string | null | undefined;
}

const cellName = (key: string, place: string) => JSON.stringify([key, place]);

function Value({ text, words }: { text: string; words: ConfigMatrixLabels }) {
  const [all, setAll] = useState(false);
  const long = text.length > LONG;
  return (
    <>
      <bdi dir="ltr" data-slot="config-matrix-value" className="break-all font-mono">
        {long && !all ? `${text.slice(0, LONG)}…` : text}
      </bdi>
      {long && (
        <Button
          variant="link"
          size="sm"
          data-slot="config-matrix-all"
          className="h-6 px-1"
          aria-expanded={all}
          onClick={() => setAll(!all)}
        >
          {all ? words.showLess : words.showAll}
        </Button>
      )}
    </>
  );
}

interface RowProps {
  setting: ConfigSetting;
  places: readonly ConfigPlace[];
  different: boolean;
  /** One word for each place, so that a row is drawn again only when its own saves change. */
  saves: string;
  copyable: boolean;
  words: ConfigMatrixLabels;
  onCopy: (setting: ConfigSetting, from: ConfigPlace, to: ConfigPlace) => void;
}

const cellClasses =
  "border-border border-t p-2 text-start align-top @max-xl:block @max-xl:border-0 @max-xl:py-1";

const Row = memo(function Row({
  setting,
  places,
  different,
  saves,
  copyable,
  words,
  onCopy,
}: RowProps) {
  const found = compare(setting, places, different);
  const phases = saves.split(",");
  return (
    <tr
      role="row"
      data-slot="config-matrix-row"
      data-setting={setting.key}
      className="@max-xl:mb-2 @max-xl:block @max-xl:rounded-lg @max-xl:border @max-xl:border-border @max-xl:py-1"
    >
      <th role="rowheader" scope="row" data-slot="config-matrix-key" className={cellClasses}>
        <bdi dir="ltr" className="break-all font-mono font-medium">
          {setting.key}
        </bdi>
        {setting.description && (
          <span
            data-slot="config-matrix-description"
            className="block font-normal text-muted-foreground"
          >
            {setting.description}
          </span>
        )}
      </th>
      {places.map((place, at) => {
        const value = setting.values[place.id];
        const cell = found[at] as (typeof found)[number];
        const phase = phases[at];
        const state = phase
          ? words[phase as "saving" | "refused"]
          : cell.missing
            ? words.missing
            : cell.sameAs !== undefined
              ? words.sameAs(cell.sameAs)
              : cell.differs
                ? words.differs
                : undefined;
        const Sign =
          phase === "saving"
            ? LoaderCircleIcon
            : phase === "refused"
              ? CircleAlertIcon
              : cell.missing
                ? CircleDashedIcon
                : EqualNotIcon;
        const others = places.filter((other) => other.id !== place.id);
        return (
          <td
            key={place.id}
            role="cell"
            data-slot="config-matrix-cell"
            data-place={place.id}
            data-state={
              phase ||
              (cell.missing ? "missing" : cell.differs || cell.sameAs ? "differs" : undefined)
            }
            aria-busy={phase === "saving" || undefined}
            tabIndex={-1}
            className={cn(cellClasses, (cell.differs || cell.sameAs || cell.missing) && "bg-muted")}
          >
            <span
              aria-hidden="true"
              data-slot="config-matrix-place"
              className="block text-muted-foreground text-xs @xl:hidden"
            >
              {place.label}
            </span>
            <span data-slot="config-matrix-line" className="flex items-start justify-between gap-1">
              <span data-slot="config-matrix-shown" className="min-w-0">
                {value === undefined ? null : value === null ? (
                  <span className="text-muted-foreground italic">{words.notSet}</span>
                ) : setting.secret ? (
                  words.set
                ) : value === "" ? (
                  <span className="text-muted-foreground italic">{words.empty}</span>
                ) : (
                  <Value text={value} words={words} />
                )}
              </span>
              {copyable && !setting.secret && value !== undefined && others.length > 0 && (
                <Menu>
                  <MenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        data-slot="config-matrix-copy"
                        aria-label={words.copy(setting.key, place.id)}
                      />
                    }
                  >
                    <CopyIcon aria-hidden="true" data-slot="config-matrix-copy-icon" />
                  </MenuTrigger>
                  <MenuContent align="end">
                    {others.map((other) => (
                      <MenuItem
                        key={other.id}
                        disabled={
                          phases[places.indexOf(other)] === "saving" ||
                          setting.values[other.id] === value
                        }
                        onClick={() => onCopy(setting, place, other)}
                      >
                        {words.copyTo(other.label)}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              )}
            </span>
            {state && (
              <span data-slot="config-matrix-state" className="flex items-center gap-1 text-xs">
                <Sign
                  aria-hidden="true"
                  data-slot="config-matrix-sign"
                  className={cn(
                    "size-3.5 shrink-0",
                    phase === "saving" && "animate-spin motion-reduce:animate-none",
                  )}
                />
                {state}
              </span>
            )}
          </td>
        );
      })}
    </tr>
  );
});

interface Question {
  setting: ConfigSetting;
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
  const turns = useRef(new Map<string, number>());
  const [asked, setAsked] = useState<Question | null>(null);
  /** The rows that show while only what differs does; `null` shows all. */
  const [kept, setKept] = useState<ReadonlySet<string> | null>(null);

  const differentOf = (setting: ConfigSetting) => expected?.(setting) === "different";
  const needing =
    kept === null
      ? []
      : settings.filter((setting) => attention(compare(setting, places, differentOf(setting))));
  // A row that has begun to differ joins; one that became the same stays until the switch.
  if (kept && needing.some((setting) => !kept.has(setting.key))) {
    setKept(new Set([...kept, ...needing.map((setting) => setting.key)]));
  }
  const rows = kept ? settings.filter((setting) => kept.has(setting.key)) : settings;

  const settle = (name: string, turn: number, save: Save | undefined) => {
    if (turns.current.get(name) !== turn) return false;
    setSaves((last) => {
      const next = new Map(last);
      if (save) next.set(name, save);
      else next.delete(name);
      return next;
    });
    return true;
  };

  const save = useStableCallback((key: string, place: ConfigPlace, value: string | null) => {
    if (!onChange) return;
    const name = cellName(key, place.id);
    const was = settings.find((setting) => setting.key === key)?.values[place.id];
    const turn = (turns.current.get(name) ?? 0) + 1;
    turns.current.set(name, turn);
    settle(name, turn, { turn, refused: false, was });
    new Promise((resolve) => resolve(onChange(key, place.id, value))).then(
      () => {
        if (settle(name, turn, undefined)) announce(words.copied(key, place.label));
      },
      () => {
        if (settle(name, turn, { turn, refused: true, was })) announce(words.refused);
      },
    );
  });

  const onCopy = useStableCallback((setting: ConfigSetting, from: ConfigPlace, to: ConfigPlace) => {
    if (to.protected) setAsked({ setting, from, to });
    else save(setting.key, to, setting.values[from.id] as string | null);
  });

  // The question holds only while what it asks about is as it was.
  const now = asked && settings.find((setting) => setting.key === asked.setting.key);
  const stale =
    asked !== null &&
    (!onChange ||
      !now ||
      now.secret ||
      !places.some((place) => place.id === asked.to.id) ||
      now.values[asked.from.id] !== asked.setting.values[asked.from.id] ||
      now.values[asked.to.id] === now.values[asked.from.id]);
  if (stale) setAsked(null);
  // What was asked about stays for the dialog's way out.
  const [last, setLast] = useState<Question | null>(null);
  if (asked && asked !== last) setLast(asked);

  const cellOf = (key: string, place: string) =>
    Array.from(root.current?.querySelectorAll<HTMLElement>("[data-setting]") ?? [])
      .find((row) => row.dataset.setting === key)
      ?.querySelector<HTMLElement>(`[data-place="${CSS.escape(place)}"]`);

  /** Where the focus was, also in a menu, which stands outside the table. */
  const focused = useRef<{
    element: Element;
    key?: string | undefined;
    place?: string | undefined;
  } | null>(null);
  const noteFocus = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    const target = event.target as HTMLElement;
    if (!root.current?.contains(target)) {
      if (focused.current) focused.current.element = target;
      return;
    }
    focused.current = {
      element: target,
      key: target.closest<HTMLElement>("[data-setting]")?.dataset.setting,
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
    const cell = was.key !== undefined && was.place !== undefined && cellOf(was.key, was.place);
    (cell || root.current)?.focus();
  });

  const finalFocus = () => {
    if (!last) return true;
    const cell = cellOf(last.setting.key, last.from.id);
    return (
      cell?.querySelector<HTMLElement>("[data-slot=config-matrix-copy]") ?? cell ?? root.current
    );
  };

  const savesOf = (setting: ConfigSetting) =>
    places
      .map((place) => {
        const running = saves.get(cellName(setting.key, place.id));
        if (!running) return "";
        if (!running.refused) return "saving";
        return Object.is(running.was, setting.values[place.id]) ? "refused" : "";
      })
      .join(",");

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears where the focus is
    <div
      ref={ref}
      data-slot="config-matrix"
      data-size={size}
      tabIndex={-1}
      className={cn(
        "@container grid min-w-0 gap-3 focus-visible:outline-hidden",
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
          onCheckedChange={(on: boolean) =>
            setKept(
              on
                ? new Set(
                    settings
                      .filter((s) => attention(compare(s, places, differentOf(s))))
                      .map((s) => s.key),
                  )
                : null,
            )
          }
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
              {setting.group !== undefined && setting.group !== rows[at - 1]?.group && (
                <tr role="row" data-slot="config-matrix-group" className="@max-xl:block">
                  {/* biome-ignore lint/a11y/useSemanticElements: it is one, and says so */}
                  <th
                    role="rowheader"
                    colSpan={places.length + 1}
                    scope="colgroup"
                    data-slot="config-matrix-group-name"
                    className="border-border border-t p-2 text-start font-semibold @max-xl:block"
                  >
                    {setting.group}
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
      <ConfirmDialog
        open={asked !== null && !stale}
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
            save(asked.setting.key, asked.to, asked.setting.values[asked.from.id] as string);
        }}
      />
      {region}
    </div>
  );
});
