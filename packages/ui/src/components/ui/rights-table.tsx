"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAttach } from "../../hooks/use-attach.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useEarlyText } from "../../hooks/use-early-text.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useGridCells } from "../../hooks/use-grid-cells.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { observeSize } from "../../lib/observe-size.js";
import type { RightState, RightsGroup, RightsRole, RightsValue } from "../../lib/right-source.js";
import { RightsTableRow } from "../../lib/rights-table-row.js";
import {
  aboveOf,
  backTo,
  cellsOf,
  changesOf,
  choicesOf,
  chosenIn,
  rightsTableLabels as defaultLabels,
  isNarrow,
  mapsOf,
  namesOf,
  nextState,
  picked,
  type RightsTableChange,
  type RightsTableLabels,
  shownRights,
} from "../../lib/rights-table-rules.js";
import { Button } from "./button.js";
import { Field } from "./field.js";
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
  /** Where somebody is: by name, as others may add or take away a role or a right, else by number. */
  const [at, setAt] = useState<{
    row: number;
    column: number;
    role?: string | undefined;
    right?: string | undefined;
    /** While only the changes show, the row somebody stands on stays, changed or not. */
    stays?: boolean | undefined;
  }>({ row: 0, column: 0 });
  const [narrow, setNarrow] = useState(false);
  const [menu, setMenu] = useState<{ role: string; right: string; open: boolean } | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const { announce, region } = useAnnounce();
  /** What is said once it is so: an app may not take a choice. */
  const unsaid = useRef<{ change: RightsTableChange; was: RightsValue; text: string } | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLTableCellElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEarlyText(field, ({ value }) => setQuery(value));
  const ref = useMergedRefs(root, forwardedRef);
  const wide = useRef(0);
  const fit = useCallback(() => setNarrow(isNarrow(wide.current)), []);
  useAttach(
    root,
    useCallback(
      (element: HTMLDivElement) =>
        observeSize(element, ({ width }) => {
          wide.current = width;
          fit();
        }),
      [fit],
    ),
  );
  // A cell that the arrow keys reach isn't left below the headings that stay.
  useAttach(
    corner,
    useCallback(
      (element: HTMLTableCellElement) =>
        observeSize(element, ({ width, height }) => {
          fit();
          if (!box.current) return;
          box.current.style.scrollPaddingBlockStart = `${height}px`;
          box.current.style.scrollPaddingInlineStart = `${width}px`;
        }),
      [fit],
    ),
  );

  const [byId, all] = mapsOf(roles, groups);
  const changes = changesOf(roles, all, value, saved);

  const filtering = onlyChanged && saved !== undefined;
  const only = filtering ? new Set([...changes.rights, at.stays ? at.right : ""]) : null;
  const sections = shownRights(groups, query, only as ReadonlySet<string> | null);
  const shown = sections.flatMap((group) => group.rights);
  // The one that somebody is at, so that a phone that is turned shows no other.
  const shownRole = byId.get(at.role ?? "") ?? roles[0];
  const columns = narrow && shownRole ? [shownRole] : roles;

  const stand = useStableCallback((row: number, column: number) =>
    setAt({ row, column, role: columns[column]?.id, right: shown[row]?.id, stays: true }),
  );
  // By number first: one right may stand in two groups.
  const rowNow =
    shown[at.row]?.id === at.right ? at.row : shown.findIndex((right) => right.id === at.right);
  const columnNow = columns.findIndex((role) => role.id === at.role);
  // It moves the focus, and the cell that gets it says where somebody stands.
  const grid = useGridCells({
    rowCount: shown.length,
    columnCount: columns.length,
    active: {
      row: rowNow < 0 ? at.row : rowNow,
      column: columnNow < 0 ? at.column : columnNow,
    },
  });

  const choose = (role: RightsRole, right: string, state: RightState) => {
    const item = all.get(right);
    if (!item) return;
    const [next, change, text] = picked(words, byId, all, value, role, item, state);
    unsaid.current = { change, was: value, text };
    setValue(next);
    onValueChange?.(next, change);
  };
  useEffect(() => {
    const said = unsaid.current;
    if (!said || said.was === value) return;
    unsaid.current = null;
    if (value[said.change.role]?.[said.change.right] === said.change.state) announce(said.text);
  });

  const off = readOnly || disabled;
  /** The role, if somebody may change it. */
  const open = (id: string | undefined) => {
    const role = columns.find((each) => each.id === id);
    return off || role?.fixed !== undefined ? undefined : role;
  };
  const press = useStableCallback((id: string, right: string) => {
    const role = open(id);
    const item = all.get(right);
    const state = role && item && nextState(value, role, item);
    if (state) choose(role, right, state);
  });
  const ask = useStableCallback((role: string, right: string, button: HTMLElement) => {
    if (!open(role)) return;
    anchor.current = button;
    setMenu({ role, right, open: true });
  });
  // What the menu is about, as it is now. It goes when somebody else has taken it away.
  const asked = menu && {
    role: open(menu.role),
    right: shown.find((right) => right.id === menu.right),
  };
  if (menu?.open && !(asked?.role && asked.right)) setMenu(null);

  // The last cell, the choice of a role and the filter can go while the focus is in them.
  useFocusHandover(
    root,
    `${shown.length > 0 && columns.length > 0} ${narrow} ${saved !== undefined}`,
    () =>
      root.current?.querySelector<HTMLElement>("[data-active] button, input[type=search]") ??
      box.current,
  );

  let row = 0;
  return usePart(
    "div",
    "rights-table",
    "flex w-full min-w-0 flex-col gap-3 text-foreground text-sm wrap-anywhere",
    {
      className,
      ...props,
      children: (
        <>
          <div data-slot="rights-table-tools" className="flex flex-wrap items-center gap-2">
            {/* Each in a field of its own: one round the table would give both its name and its id. */}
            {search && (
              <Field render={<span />} className="contents">
                <Input
                  ref={field}
                  type="search"
                  size="sm"
                  className="min-w-0 max-w-64 flex-1"
                  aria-label={words.search}
                  placeholder={words.search}
                  value={query}
                  onValueChange={setQuery}
                  // It searches as one types. In a form Enter would send all rights away.
                  onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
                />
              </Field>
            )}
            {narrow && roles.length > 1 && (
              <Field render={<span />} className="contents">
                <NativeSelect
                  size="sm"
                  aria-label={words.role}
                  value={shownRole?.id}
                  onValueChange={(role) => setAt({ ...at, role })}
                >
                  {roles.map(({ id, label }) => {
                    const changed = changes.roles.get(id);
                    return (
                      <option key={id} value={id}>
                        {changed ? words.roleChanged(label, changed) : label}
                      </option>
                    );
                  })}
                </NativeSelect>
              </Field>
            )}
            {saved !== undefined && (
              <>
                <span data-slot="rights-table-count" className="ms-auto" suppressHydrationWarning>
                  {words.unsaved(changes.count)}
                </span>
                <Button
                  size="sm"
                  variant={onlyChanged ? "secondary" : "outline"}
                  aria-pressed={onlyChanged}
                  className="h-auto min-h-8 max-w-full whitespace-normal"
                  onClick={() => {
                    setAt({ ...at, stays: false });
                    setOnlyChanged(!onlyChanged);
                  }}
                >
                  {onlyChanged && <CheckIcon data-slot="rights-table-icon" aria-hidden="true" />}
                  {words.onlyChanged}
                </Button>
              </>
            )}
          </div>
          <div
            ref={box}
            data-slot="rights-table-scroll"
            tabIndex={-1}
            className={cn(
              "max-h-[70vh] overflow-auto rounded-md border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              // Beside one role the names go along: they would leave no room for it.
              narrow && "scroll-ps-0! [&_tr>*]:start-auto",
            )}
          >
            <table
              {...grid.gridProps}
              data-slot="rights-table-table"
              aria-label={words.table}
              className="w-full border-separate border-spacing-0 [&_tr>*]:border-border [&_tr>*]:border-b"
            >
              <thead data-slot="rights-table-head">
                <tr data-slot="rights-table-head-row">
                  <th
                    ref={corner}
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
                    const number = row++;
                    const needs = namesOf(all, right.needs);
                    return (
                      <RightsTableRow
                        key={right.id}
                        id={id}
                        row={number}
                        active={grid.active?.row === number ? grid.active.column : null}
                        right={right.id}
                        label={right.label}
                        hint={right.hint}
                        needs={needs.length > 0 ? words.also(needs) : null}
                        none={right.states?.length === 0 ? words.notPossible : null}
                        cells={cellsOf(words, byId, columns, right, value, saved)}
                        size={size}
                        off={off}
                        dim={disabled}
                        cellProps={grid.cellProps}
                        onPress={press}
                        onAsk={ask}
                        onStand={stand}
                      />
                    );
                  })}
                </tbody>
              ))}
            </table>
          </div>
          {sections.length === 0 && (
            <p data-slot="rights-table-empty" className="text-muted-foreground">
              {filtering && changes.count === 0 ? words.nothingChanged : words.nothingFound}
            </p>
          )}
          <Menu
            open={menu?.open ?? false}
            onOpenChange={(open) => menu && setMenu({ ...menu, open })}
          >
            {menu && asked?.role && asked.right && (
              <MenuContent
                anchor={anchor}
                finalFocus={() => backTo(anchor.current, root.current)}
                align="start"
                // The key that opened it lets go here, and the browser's own menu would come on top.
                onContextMenu={(event) => event.preventDefault()}
              >
                <MenuRadioGroup
                  aria-label={`${asked.role.label}, ${asked.right.label}`}
                  value={chosenIn(value, asked.role, menu.right)}
                  onValueChange={(state: RightState) => {
                    if (asked.role) choose(asked.role, menu.right, state);
                    setMenu({ ...menu, open: false });
                  }}
                >
                  {choicesOf(asked.right, asked.role).map((state) => (
                    <MenuRadioItem key={state} value={state}>
                      <span data-slot="rights-table-choice" className="flex flex-col">
                        {words[state]}
                        {state === "inherit" && asked.role && (
                          <span
                            data-slot="rights-table-hint"
                            className="text-muted-foreground text-xs"
                          >
                            {aboveOf(words, byId, asked.role, menu.right, value)}
                          </span>
                        )}
                      </span>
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
