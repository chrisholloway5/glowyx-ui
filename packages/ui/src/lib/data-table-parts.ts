import type { TableSnapshot } from "./table-model.js";

/*
 * What the parts around a data table share: how many rows are selected and where those are, and which
 * table on the page a part belongs to.
 */

/** A table as far as its selection goes. `DataTableModel` is one. */
export interface SelectableTable<Row> extends TableSnapshot<Row> {
  mode: "client" | "server";
  rowCount: number | undefined;
  getRowId: (row: Row) => string;
  isSelected: (row: Row) => boolean;
}

export interface SelectedCounts {
  /** `undefined` when all that match are selected, and only the server knows how many those are. */
  count: number | undefined;
  /** How many of them stand on this page. */
  onPage: number;
  /** How many stand on other pages. A server's table doesn't know, and says `elsewhere`. */
  otherPages: number;
  /** How many a filter or the search hides. */
  hidden: number;
  /** How many aren't on this page, wherever they are: a server's table knows no more. */
  elsewhere: number;
}

/** Where the selected rows are. People who only see this page would act on the others unawares. */
export function countSelected<Row>(table: SelectableTable<Row>): SelectedCounts {
  const { state, mode, rowCount, matchingRows, pageRows, getRowId, isSelected } = table;
  const onPage = pageRows.filter(isSelected).length;
  if (mode === "server") {
    const count = state.allMatching ? rowCount : state.selected.length;
    const elsewhere = count === undefined ? 0 : Math.max(0, count - onPage);
    return { count, onPage, otherPages: 0, hidden: 0, elsewhere };
  }
  const count = state.selected.length;
  if (count === 0) return { count, onPage: 0, otherPages: 0, hidden: 0, elsewhere: 0 };
  const chosen = new Set(state.selected);
  const matching = matchingRows.filter((row) => chosen.has(getRowId(row))).length;
  return { count, onPage, otherPages: matching - onPage, hidden: count - matching, elsewhere: 0 };
}

/**
 * The first element that fits `selector` outwards from `element`: in the smallest box around both, the
 * last one before it, or else the first one after it.
 */
export function nearestTo(element: Element, selector: string): HTMLElement | null {
  for (let box = element.parentElement; box; box = box.parentElement) {
    const found = [...box.querySelectorAll<HTMLElement>(selector)].filter(
      (each) => !element.contains(each) && !each.contains(element),
    );
    const before = found.filter(
      (each) => element.compareDocumentPosition(each) & Node.DOCUMENT_POSITION_PRECEDING,
    );
    const nearest = before.at(-1) ?? found[0];
    if (nearest) return nearest;
  }
  return null;
}

/** The box of the table that a part stands beside, or of the cards. A table's scrolls, and has its name. */
export function tableBeside(element: Element): HTMLElement | null {
  const table = nearestTo(
    element,
    "table,[role=grid],[role=treegrid],[data-slot=data-table-cards]",
  );
  // A table may stand in a card, and is then none of the ones that are paged.
  return (
    table?.closest<HTMLElement>("[data-slot=data-table-cards]") ??
    table?.closest<HTMLElement>("[data-slot=table-container]") ??
    table
  );
}
