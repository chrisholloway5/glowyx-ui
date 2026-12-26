/**
 * What becomes of the focus when the row of a table that holds it goes. Kept free of "use client" so any
 * module can import it, but `settle` needs a page: call it once the rows have changed.
 */
import { tabbableIn } from "./tabbable.js";

interface Place {
  row: HTMLElement;
  body: Element;
  /** Which row of its body it is. */
  at: number;
  /** Which of the row's cells the focus is in. */
  cell: number;
}

export interface RowFocus {
  /** For the element around the table. React sends them the events of a row's menu, too. */
  handlers: {
    onFocus: (event: { target: EventTarget; currentTarget: Element }) => void;
    onBlur: (event: { target: EventTarget }) => void;
  };
  /** Call it after each change of the rows, with the element around the table. */
  settle: (root: Element) => void;
}

/** The row of the table itself, and not of one that stands in a cell. */
function rowIn(root: Element, target: Element, rows: string): HTMLElement | undefined {
  let row: HTMLElement | undefined;
  for (let at: Element | null = target; at && at !== root; at = at.parentElement) {
    if (at.matches(rows)) row = at as HTMLElement;
  }
  return row;
}

/**
 * Keeps the focus in a table when its row is deleted, moves to another page or no longer matches. Left
 * alone it would fall to the page, and the next Tab would start at the top. It goes to the same cell of
 * the row that has taken the place, else to the row before, else to the first button of the table. It
 * holds for a row's menu as well, which goes together with the row. Where somebody has left the table,
 * nothing happens. `rows` finds the rows in CSS, where they aren't those of a table.
 *
 * ```ts
 * const [focus] = useState(rowFocus);
 * useLayoutEffect(() => focus.settle(root));
 * <div {...focus.handlers}>
 * ```
 */
export function rowFocus(rows = "tbody>tr"): RowFocus {
  let place: Place | undefined;
  let isHere = false;
  return {
    handlers: {
      onFocus({ target, currentTarget: root }) {
        const element = target as Element;
        isHere = true;
        // In a menu or a dialog that a row has opened. The row stays the one that the focus belongs to.
        if (!root.contains(element)) return;
        const row = rowIn(root, element, rows);
        const body = row?.parentElement;
        place = undefined;
        if (!row || !body) return;
        const cell = [...row.children].findIndex((each) => each.contains(element));
        place = { row, body, at: [...body.children].indexOf(row), cell };
      },
      onBlur({ target }) {
        // A window that is left keeps its focus for later.
        isHere = (target as Element).ownerDocument.activeElement === target;
      },
    },
    settle(root) {
      if (!place) return;
      const { row, body, cell } = place;
      if (row.isConnected) {
        place.at = [...body.children].indexOf(row);
        return;
      }
      const { at } = place;
      place = undefined;
      if (!isHere) return;
      const page = root.ownerDocument;
      // What else goes in the same moment, and who takes the focus then, is known only after it.
      queueMicrotask(() => {
        if (page.activeElement !== page.body) return;
        const near = [body.children[at], body.children[at - 1]];
        for (const box of [...near.flatMap((next) => [next?.children[cell], next]), root]) {
          const next = box && tabbableIn(box)[0];
          if (next) return next.focus();
        }
      });
    },
  };
}
