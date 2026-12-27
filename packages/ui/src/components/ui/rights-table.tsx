"use client";

import { cn } from "cn";
import { CheckIcon, MinusIcon, PencilIcon, UserIcon, XIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, memo, useCallback, useId, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAttach } from "../../hooks/use-attach.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type GridCellsCellProps, useGridCells } from "../../hooks/use-grid-cells.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { observeSize } from "../../lib/observe-size.js";
import {
  effectiveRight,
  type Right,
  type RightState,
  type RightsGroup,
  type RightsRole,
  type RightsValue,
} from "../../lib/right-source.js";
import {
  type CellData,
  cellClasses,
  cellsOf,
  changesOf,
  choicesOf,
  chooseRight,
  chosenIn,
  rightsTableLabels as defaultLabels,
  fromOf,
  namesOf,
  nextState,
  type RightsTableChange,
  type RightsTableLabels,
  said,
  shownRights,
} from "../../lib/rights-table-rules.js";
import { Button } from "./button.js";
import { Input } from "./input.js";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem } from "./menu.js";
import { NativeSelect } from "./native-select.js";

export interface RightsTableOwnProps {
  /** The columns. Default none. */
  roles?: readonly RightsRole[] | undefined;
  /** The rows, by group. Default none. */
  groups?: readonly RightsGroup[] | undefined;
  /** What is chosen, when you keep it yourself. */
  value?: RightsValue | undefined;
  /** What is chosen at first. Default nothing. */
  defaultValue?: RightsValue | undefined;
  /** Runs when somebody chooses. Saving is yours. */
  onValueChange?: ((value: RightsValue, change: RightsTableChange) => void) | undefined;
  /** What is stored. Differences from it are marked and counted. Default: nothing is marked. */
  saved?: RightsValue | undefined;
  /** A field that searches the rights. Default `true`. */
  search?: boolean | undefined;
  /** Icons alone, or with a word. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Shows the rights without changing them. Default `false`. */
  readOnly?: boolean | undefined;
  /** Takes the cells out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<RightsTableLabels> | undefined;
}

export type RightsTableProps = Omit<PartProps<"div">, keyof RightsTableOwnProps | "children"> &
  RightsTableOwnProps;

const icons = { allow: CheckIcon, own: UserIcon, deny: XIcon };

interface RowProps {
  /** All that the row shows, as a text: a row is drawn again only when this changes. */
  signature: string;
  words: Partial<RightsTableLabels> | undefined;
  right: Right;
  row: number;
  roles: readonly RightsRole[];
  cells: readonly CellData[];
  needs: string;
  size: "sm" | "md";
  off: boolean;
  dim: boolean;
  id: string;
  cellProps: (cell: { row: number; column: number }) => GridCellsCellProps;
  onPress: (role: RightsRole, right: Right) => void;
  onAsk: (role: RightsRole, right: Right, anchor: HTMLElement) => void;
  onStand: (right: string) => void;
}

const RightsRow = memo(
  function RightsRow({
    words: labels,
    right,
    row,
    roles,
    cells,
    needs,
    size,
    off,
    dim,
    id,
    cellProps,
    onPress,
    onAsk,
    onStand,
  }: RowProps) {
    const words = { ...defaultLabels, ...labels };
    return (
      <tr data-slot="rights-table-row" className="border-border border-t">
        <th
          scope="row"
          data-slot="rights-table-right"
          className="sticky start-0 z-1 min-w-28 max-w-52 bg-card px-2 py-1.5 text-start align-middle font-normal"
        >
          <bdi data-slot="rights-table-label">{right.label}</bdi>
          {right.hint !== undefined && (
            <span data-slot="rights-table-hint" className="block text-muted-foreground text-xs">
              {right.hint}
            </span>
          )}
          {needs !== "" && (
            <span data-slot="rights-table-needs" className="block text-muted-foreground text-xs">
              {words.also(needs)}
            </span>
          )}
        </th>
        {roles.map((role, column) => {
          const { chosen, got, changed } = cells[column] as CellData;
          if (right.states?.length === 0) {
            return (
              <td
                key={role.id}
                data-slot="rights-table-cell"
                data-state="none"
                className="px-1 text-center"
                {...cellProps({ row, column })}
              >
                <MinusIcon
                  data-slot="rights-table-icon"
                  aria-hidden="true"
                  className="mx-auto size-4 text-muted-foreground"
                />
                <span data-slot="rights-table-hidden-text" className="sr-only">
                  {words.notPossible}
                </span>
              </td>
            );
          }
          const Icon = icons[got.state];
          const from = fromOf(got);
          const fixed = role.fixed !== undefined;
          const name = words.cell(role.label, right.label, got.state, from);
          return (
            <td
              key={role.id}
              data-slot="rights-table-cell"
              className="px-1 py-1 text-center"
              {...cellProps({ row, column })}
            >
              <button
                type="button"
                data-slot="rights-table-button"
                data-state={got.state}
                data-inherited={chosen === "inherit" ? "" : undefined}
                data-changed={changed ? "" : undefined}
                aria-label={changed ? `${name}, ${words.changed}` : name}
                aria-disabled={off || fixed || undefined}
                aria-describedby={fixed ? `${id}fixed-${role.id}` : undefined}
                onClick={() => onPress(role, right)}
                onFocus={() => onStand(right.id)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  onAsk(role, right, event.currentTarget);
                }}
                className={cellClasses(chosen === "inherit", changed, off || fixed, dim)}
              >
                <span
                  data-slot="rights-table-state"
                  className="inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Icon
                    data-slot="rights-table-icon"
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  {size === "md" && words[got.state]}
                </span>
                {/* So that the two lines are two words also where they are read as one. */}{" "}
                {size === "md" && from !== null && (
                  <span data-slot="rights-table-from" className="text-xs">
                    {words.from(from)}
                  </span>
                )}
                {changed && (
                  <PencilIcon
                    data-slot="rights-table-mark"
                    aria-hidden="true"
                    className="absolute end-0.5 top-0.5 size-3 text-foreground"
                  />
                )}
              </button>
            </td>
          );
        })}
      </tr>
    );
  },
  (before, after) => before.signature === after.signature && before.words === after.words,
);

/**
 * Roles across, rights down: allowed, denied, from above or only for one's own, with what changed
 * before it is saved. It shows and collects: the server has to refuse as well.
 */
export const RightsTable = forwardRef<HTMLDivElement, RightsTableProps>(function RightsTable(
  {
    roles = [],
    groups = [],
    value: valueProp,
    defaultValue = {},
    onValueChange,
    saved,
    search = true,
    size = "md",
    readOnly = false,
    disabled = false,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const id = useId();
  const [value, setValue] = useControllableState<RightsValue>({
    value: valueProp,
    defaultValue,
    name: "value",
  });
  const [query, setQuery] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  // While only the changes show, the row somebody stands on stays, changed or not.
  const [stand, setStand] = useState<string | null>(null);
  const [oneRole, setOneRole] = useState<string | undefined>(undefined);
  const [narrow, setNarrow] = useState(false);
  const [menu, setMenu] = useState<{ role: RightsRole; right: Right; open: boolean } | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const { announce, region } = useAnnounce();

  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  useAttach(
    root,
    useCallback(
      (element: HTMLDivElement) =>
        observeSize(element, ({ width }) => setNarrow(width > 0 && width < 576)),
      [],
    ),
  );

  const byId = new Map(roles.map((role) => [role.id, role]));
  const all = new Map(groups.flatMap((group) => group.rights).map((right) => [right.id, right]));
  const changes = changesOf(roles, all, value, saved);
  const count = changes.count;

  const filtering = onlyChanged && saved !== undefined;
  const only = filtering ? new Set([...changes.rights, stand ?? ""]) : null;
  const sections = shownRights(groups, query, only);
  const shownRole = byId.get(oneRole ?? "") ?? roles[0];
  const columns = narrow && shownRole ? [shownRole] : roles;

  const grid = useGridCells({
    rowCount: sections.reduce((sum, group) => sum + group.rights.length, 0),
    columnCount: columns.length,
  });

  const choose = (role: RightsRole, right: Right, state: RightState) => {
    const { next, also } = chooseRight(byId, all, value, role, right, state);
    setValue(next);
    onValueChange?.(next, { role: role.id, right: right.id, state, also });
    announce(said(words, all, role, right, effectiveRight(byId, role.id, right.id, next), also));
  };

  const off = readOnly || disabled;
  const press = useStableCallback((role: RightsRole, right: Right) => {
    if (off || role.fixed !== undefined) return;
    const state = nextState(value, role, right);
    if (state) choose(role, right, state);
  });
  const ask = useStableCallback((role: RightsRole, right: Right, button: HTMLElement) => {
    if (off || role.fixed !== undefined) return;
    anchor.current = button;
    setMenu({ role, right, open: true });
  });
  const standOn = useStableCallback((right: string) => {
    if (filtering) setStand(right);
  });

  let row = 0;
  return usePart(
    "div",
    "rights-table",
    cn("flex w-full min-w-0 flex-col gap-3 text-foreground text-sm wrap-anywhere"),
    {
      className,
      ...props,
      children: (
        <>
          <div data-slot="rights-table-tools" className="flex flex-wrap items-center gap-2">
            {search && (
              <Input
                type="search"
                size="sm"
                className="min-w-0 max-w-64 flex-1"
                aria-label={words.search}
                placeholder={words.search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            {narrow && roles.length > 1 && (
              <NativeSelect
                size="sm"
                aria-label={words.role}
                value={shownRole?.id}
                onValueChange={setOneRole}
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.label}
                  </option>
                ))}
              </NativeSelect>
            )}
            {saved !== undefined && (
              <>
                <span data-slot="rights-table-count" className="ms-auto">
                  {words.unsaved(count)}
                </span>
                <Button
                  size="sm"
                  variant={onlyChanged ? "secondary" : "outline"}
                  aria-pressed={onlyChanged}
                  onClick={() => {
                    setStand(null);
                    setOnlyChanged(!onlyChanged);
                  }}
                >
                  {onlyChanged && <CheckIcon data-slot="rights-table-icon" aria-hidden="true" />}
                  {words.onlyChanged}
                </Button>
              </>
            )}
          </div>
          <div data-slot="rights-table-scroll" className="max-h-[70vh] overflow-auto">
            <table
              {...grid.gridProps}
              data-slot="rights-table-table"
              aria-label={words.table}
              className="w-full border-separate border-spacing-0 [&_tr>*]:border-border [&_tr>*]:border-b"
            >
              <thead data-slot="rights-table-head">
                <tr data-slot="rights-table-head-row">
                  <th
                    scope="col"
                    data-slot="rights-table-corner"
                    className="sticky start-0 top-0 z-3 bg-card px-2 py-1.5 text-start font-medium"
                  >
                    {words.right}
                  </th>
                  {columns.map((role) => (
                    <th
                      key={role.id}
                      scope="col"
                      data-slot="rights-table-role"
                      className="sticky top-0 z-2 min-w-20 bg-card px-1 py-1.5 align-bottom font-medium"
                    >
                      <bdi data-slot="rights-table-label">{role.label}</bdi>
                      {role.detail !== undefined && (
                        <span
                          data-slot="rights-table-hint"
                          className="block font-normal text-muted-foreground text-xs"
                        >
                          {role.detail}
                        </span>
                      )}
                      {role.fixed !== undefined && (
                        <span
                          id={`${id}fixed-${role.id}`}
                          data-slot="rights-table-fixed"
                          className="block font-normal text-muted-foreground text-xs"
                        >
                          {role.fixed}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              {sections.map((group) => (
                <tbody key={group.id} data-slot="rights-table-group">
                  <tr data-slot="rights-table-group-row">
                    <th
                      scope="rowgroup"
                      colSpan={columns.length + 1}
                      data-slot="rights-table-group-label"
                      className="px-2 pt-4 pb-1 text-start font-semibold text-xs"
                    >
                      <span data-slot="rights-table-group-name" className="sticky start-2">
                        {group.label}
                      </span>
                    </th>
                  </tr>
                  {group.rights.map((right) => {
                    const at = row++;
                    const cells = cellsOf(byId, columns, right.id, value, saved);
                    const needs = namesOf(all, right.needs);
                    const active = grid.active?.row === at ? grid.active.column : null;
                    return (
                      <RightsRow
                        key={right.id}
                        signature={JSON.stringify([
                          at,
                          active,
                          right,
                          columns,
                          cells,
                          needs,
                          size,
                          off,
                          disabled,
                        ])}
                        words={labels}
                        right={right}
                        row={at}
                        roles={columns}
                        cells={cells}
                        needs={needs}
                        size={size}
                        off={off}
                        dim={disabled}
                        id={id}
                        cellProps={grid.cellProps}
                        onPress={press}
                        onAsk={ask}
                        onStand={standOn}
                      />
                    );
                  })}
                </tbody>
              ))}
            </table>
          </div>
          {sections.length === 0 && (
            <p data-slot="rights-table-empty" className="text-muted-foreground">
              {filtering && count === 0 ? words.nothingChanged : words.nothingFound}
            </p>
          )}
          <Menu
            open={menu?.open ?? false}
            onOpenChange={(open) => menu && setMenu({ ...menu, open })}
          >
            {menu && (
              <MenuContent anchor={anchor} finalFocus={anchor} align="start">
                <MenuRadioGroup
                  aria-label={`${menu.role.label}, ${menu.right.label}`}
                  value={chosenIn(value, menu.role, menu.right.id)}
                  onValueChange={(state: RightState) => {
                    choose(menu.role, menu.right, state);
                    setMenu({ ...menu, open: false });
                  }}
                >
                  {choicesOf(menu.right, menu.role).map((state) => (
                    <MenuRadioItem key={state} value={state}>
                      {words[state]}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            )}
          </Menu>
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
