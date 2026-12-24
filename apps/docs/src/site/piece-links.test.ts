import { expect, it } from "vitest";
import { hasPage, isDrawn, kinds } from "../content/kinds.ts";
import { items } from "../lists/items.ts";
import { builtWith, moreLike, usedIn } from "./piece-links";

const pieces = items.filter(hasPage);
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);

it("a piece is used in what it is a part of, and in nothing else", () => {
  for (const item of pieces) {
    expect(ids(builtWith(item.id)), item.id).not.toContain(item.id);
    for (const part of builtWith(item.id)) expect(ids(usedIn(part.id)), part.id).toContain(item.id);
    for (const user of usedIn(item.id)) expect(ids(builtWith(user.id)), user.id).toContain(item.id);
  }
});

it("names components before hooks", () => {
  for (const item of pieces) {
    const drawn = builtWith(item.id).map(isDrawn);
    expect(drawn).toEqual([...drawn].sort((a, b) => Number(b) - Number(a)));
  }
});

it("goes round the category from each piece on, so that every page is linked", () => {
  const linked = new Set(pieces.flatMap((item) => ids(moreLike(item, 4))));
  for (const item of pieces) {
    const alone = !pieces.some(
      (other) =>
        other !== item &&
        other.category === item.category &&
        kinds[other.kind].page === kinds[item.kind].page,
    );
    expect(linked.has(item.id), item.id).toBe(!alone);
    expect(ids(moreLike(item, 4))).not.toContain(item.id);
  }
});
