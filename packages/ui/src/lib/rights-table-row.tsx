import { ArrowDownIcon, CheckIcon, MinusIcon, PencilIcon, UserIcon, XIcon } from "lucide-react";
import { memo } from "react";
import type { GridCellsCellProps } from "../hooks/use-grid-cells.js";
import { type CellText, cellClasses, menuKey } from "./rights-table-rules.js";

const icons = { allow: CheckIcon, own: UserIcon, deny: XIcon };

export interface RightsTableRowProps {
  /** The id of the table: that of a role's words on why it is fixed begins with it. */
  id: string;
  row: number;
  /** The column that Tab reaches, when it is in this row. */
  active: number | null;
  right: string;
  label: string;
  hint: string | undefined;
  /** What is switched on with it. */
  needs: string | null;
  /** The words of a right that can't be given at all. */
  none: string | null;
  cells: readonly CellText[];
  size: "sm" | "md";
  off: boolean;
  dim: boolean;
  cellProps: (cell: { row: number; column: number }) => GridCellsCellProps;
  onPress: (role: string, right: string) => void;
  onAsk: (role: string, right: string, anchor: HTMLElement) => void;
  onStand: (row: number, column: number) => void;
}

/** Whether two rows show the same. The handlers and `cellProps` need no look: `active` stands for them. */
const isSame = (before: RightsTableRowProps, after: RightsTableRowProps) => {
  const keys = ["id", "row", "active", "right", "label", "hint", "needs", "none"] as const;
  const looks = ["size", "off", "dim"] as const;
  return (
    [...keys, ...looks].every((key) => before[key] === after[key]) &&
    before.cells.length === after.cells.length &&
    before.cells.every((cell, at) =>
      (Object.keys(cell) as (keyof CellText)[]).every(
        (key) => cell[key] === after.cells[at]?.[key],
      ),
    )
  );
};

/** One right of a Rights Table. It is drawn again only when something that it shows has changed. */
export const RightsTableRow = memo(function RightsTableRow({
  id,
  row,
  right,
  label,
  hint,
  needs,
  none,
  cells,
  size,
  off,
  dim,
  cellProps,
  onPress,
  onAsk,
  onStand,
}: RightsTableRowProps) {
  return (
    <tr data-slot="rights-table-row">
      <th
        scope="row"
        data-slot="rights-table-right"
        className="sticky start-0 z-1 min-w-[min(7rem,30vw)] max-w-52 bg-card px-2 py-1.5 text-start align-middle font-normal"
      >
        <bdi data-slot="rights-table-label">{label}</bdi>
        {hint !== undefined && (
          <span data-slot="rights-table-hint" className="block text-muted-foreground text-xs">
            {hint}
          </span>
        )}
        {needs !== null && (
          <span data-slot="rights-table-needs" className="block text-muted-foreground text-xs">
            {needs}
          </span>
        )}
      </th>
      {cells.map((cell, column) => (
        <td
          key={cell.role}
          data-slot="rights-table-cell"
          data-state={none === null ? undefined : "none"}
          className="px-1 py-1 text-center"
          onFocus={(event) => {
            onStand(row, column);
            // A browser takes one that lies below the headings that stay for one in view.
            event.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" });
          }}
          {...cellProps({ row, column })}
        >
          {none === null ? (
            <button
              type="button"
              data-slot="rights-table-button"
              data-state={cell.state}
              data-inherited={cell.inherited ? "" : undefined}
              data-changed={cell.changed ? "" : undefined}
              aria-label={cell.name}
              aria-disabled={off || cell.fixed || undefined}
              aria-describedby={cell.fixed ? `${id}fixed-${cell.role}` : undefined}
              onClick={() => onPress(cell.role, right)}
              onKeyDown={(event) => menuKey(event) && onAsk(cell.role, right, event.currentTarget)}
              onContextMenu={(event) => {
                event.preventDefault();
                onAsk(cell.role, right, event.currentTarget);
              }}
              className={cellClasses(cell.inherited, cell.changed, off || cell.fixed, dim)}
            >
              <CellFace cell={cell} size={size} />
            </button>
          ) : (
            <>
              <MinusIcon
                data-slot="rights-table-icon"
                aria-hidden="true"
                className="mx-auto size-4 text-muted-foreground"
              />
              <span data-slot="rights-table-hidden-text" className="sr-only">
                {none}
              </span>
            </>
          )}
        </td>
      ))}
    </tr>
  );
}, isSame);

/** What stands in the button of a cell: the state, where it comes from, and whether it is saved. */
function CellFace({ cell, size }: { cell: CellText; size: "sm" | "md" }) {
  const Icon = icons[cell.state];
  return (
    <>
      <span
        data-slot="rights-table-state"
        className="inline-flex items-center gap-1 whitespace-nowrap"
      >
        <Icon data-slot="rights-table-icon" aria-hidden="true" className="size-4 shrink-0" />
        {size === "md" && cell.text}
      </span>
      {/* So that the two lines are two words also where they are read as one. */}{" "}
      {size === "md" && cell.source !== null && (
        <span data-slot="rights-table-from" className="text-xs">
          {cell.source}
        </span>
      )}
      {size === "sm" && cell.inherited && (
        <ArrowDownIcon
          data-slot="rights-table-above"
          aria-hidden="true"
          className="absolute start-0.5 bottom-0.5 size-3"
        />
      )}
      {cell.changed && (
        <PencilIcon
          data-slot="rights-table-mark"
          aria-hidden="true"
          className="absolute end-0.5 top-0.5 size-3 text-foreground"
        />
      )}
    </>
  );
}
