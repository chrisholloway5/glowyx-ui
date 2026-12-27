// biome-ignore-all lint/a11y/noRedundantRoles: where the cells stand under each other, a browser may forget them
import { cn } from "cn";
import {
  CircleAlertIcon,
  CircleDashedIcon,
  CopyIcon,
  EqualIcon,
  EqualNotIcon,
  LoaderCircleIcon,
} from "lucide-react";
import { memo, useId, useState } from "react";
import { Button } from "../components/ui/button.js";
import type {
  ConfigMatrixLabels,
  ConfigPlace,
  ConfigSetting,
} from "../components/ui/config-matrix.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../components/ui/menu.js";

import { exactText, looksLike } from "./exact-text.js";

const LONG = 120;

/** The value of a place; one can be called as something that every object has. */
export const valueAt = ({ values }: ConfigSetting, place: string): string | null | undefined =>
  Object.hasOwn(values, place) ? values[place] : undefined;

/** For each place what is wrong with its value: missing, differing, or alike with another. */
export function compare(
  setting: ConfigSetting,
  places: readonly ConfigPlace[],
  different: boolean,
) {
  const values = places.map((place) => valueAt(setting, place.id));
  const mixed = new Set(values.filter((value) => value !== undefined)).size > 1;
  return places.map((_, at) => {
    const value = values[at];
    if (value === undefined) return { missing: true, differs: false, sameAs: undefined };
    const twin = different ? values.findIndex((other, i) => i !== at && other === value) : -1;
    return { missing: false, differs: !different && mixed, sameAs: places[twin]?.label };
  });
}

export const attention = (found: ReturnType<typeof compare>) =>
  found.some((cell) => cell.missing || cell.differs || cell.sameAs !== undefined);

function Value({
  text,
  describedBy,
  words,
}: {
  text: string;
  /** The setting and the place, for the button. */
  describedBy: string;
  words: ConfigMatrixLabels;
}) {
  const [all, setAll] = useState(false);
  const long = text.length > LONG;
  return (
    <>
      <bdi
        dir="ltr"
        data-slot="config-matrix-value"
        className="wrap-anywhere whitespace-pre-wrap font-mono"
      >
        {long && !all ? `${text.slice(0, LONG)}…` : text}
      </bdi>
      {long && (
        <Button
          variant="link"
          size="sm"
          data-slot="config-matrix-all"
          className="h-6 scroll-mt-14 px-1"
          aria-expanded={all}
          aria-describedby={describedBy}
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
  // The head stays at the top, and would lie over what gets the focus there.
  "scroll-mt-14 border-border border-t p-2 text-start align-top @max-xl:block @max-xl:border-0 @max-xl:py-1";

export const Row = memo(function Row({
  setting,
  places,
  different,
  saves,
  copyable,
  words,
  onCopy,
}: RowProps) {
  const id = useId();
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
        <bdi
          id={id}
          data-slot="config-matrix-name"
          dir="ltr"
          className="wrap-anywhere font-mono font-medium"
        >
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
        const value = valueAt(setting, place.id);
        const cell = found[at] as (typeof found)[number];
        const phase = phases[at];
        // "30" and "30 " differ, and must not look the same.
        const shown =
          value &&
          exactText(
            value,
            places.some(({ id: other }) => {
              const text = valueAt(setting, other);
              return typeof text === "string" && text !== value && looksLike(text, value);
            }),
          );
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
                : cell.sameAs !== undefined
                  ? EqualIcon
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
              id={`${id}-${at}`}
              aria-hidden="true"
              data-slot="config-matrix-place"
              className="block text-muted-foreground text-xs @xl:hidden"
            >
              {place.label}
            </span>
            <span data-slot="config-matrix-line" className="flex items-start justify-between gap-1">
              <span data-slot="config-matrix-shown" className="min-w-0">
                {value === undefined ? null : value === null ? (
                  <span data-slot="config-matrix-unset" className="text-muted-foreground italic">
                    {words.notSet}
                  </span>
                ) : value === "" ? (
                  <span data-slot="config-matrix-empty" className="text-muted-foreground italic">
                    {words.empty}
                  </span>
                ) : setting.secret ? (
                  words.set
                ) : (
                  <Value text={shown} describedBy={`${id} ${id}-${at}`} words={words} />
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
                        className="scroll-mt-14"
                        aria-label={words.copy(setting.key, place.label)}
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
                          valueAt(setting, other.id) === value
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
