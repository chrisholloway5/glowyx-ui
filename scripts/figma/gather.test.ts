import { describe, expect, it } from "vitest";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import type { KitVariable } from "../../apps/figma/src/kit.ts";
import { loadItems } from "../items/load.ts";
import { gather } from "./gather.ts";
import { icon, smallKit } from "./small-kit.ts";
import type { Kept } from "./store.ts";

const items = (await loadItems()).filter(
  (item): item is DrawnItem & typeof item =>
    isDrawn(item) && ["button", "badge", "line-chart"].includes(item.id),
);
const grey: KitVariable = {
  name: "mixed-808080-808080",
  path: "mixed/808080-808080",
  collection: "Colours",
  type: "COLOR",
  light: [0.5, 0.5, 0.5, 1],
  dark: [0.5, 0.5, 0.5, 1],
  description: "A mix of others.",
  scopes: ["ALL_SCOPES"],
  made: true,
};
const { variables, textStyles, effectStyles } = smallKit();
const readAs = (id: string, more: Partial<Kept> = {}): Kept => ({
  hash: "1",
  component: { id, title: id, category: "actions", sets: [] },
  ...{ made: [grey], pictures: {}, odd: {}, gave: {}, spots: [] },
  ...more,
});
const gathered = (kept: (id: string) => Kept | undefined) =>
  gather({
    ...{ items, version: "1.2.3", kept },
    variables: {
      ...{ hash: "1", variables: [...variables], made: [] },
      ...{ textStyles: [...textStyles], effectStyles: [...effectStyles] },
    },
    icons: [{ id: "shapes", title: "Shapes", icons: [icon("square"), icon("box")] }],
  });

describe("the kit", () => {
  it("has a colour that two components mixed only once", () => {
    const { kit } = gathered((id) => readAs(id));
    expect(kit.variables.filter(({ name }) => name === grey.name)).toEqual([grey]);
    expect(kit.variables).toHaveLength(variables.length + 1);
  });

  it("names what isn't in it, with the reason, and lists only what is", () => {
    const { kit, left } = gathered((id) =>
      id === "button" ? readAs(id) : id === "badge" ? readAs(id, { left: "a canvas" }) : undefined,
    );
    expect(left).toEqual({ badge: "a canvas", "line-chart": "it could not be read" });
    expect(Object.keys(kit.parts)).toEqual(["button"]);
    expect(kit.categories.flatMap(({ components }) => components)).toEqual(["button"]);
  });

  it("says which part of a component is missing", () => {
    const without = { "button/list": "a mask" };
    const { kit, left } = gathered((id) => readAs(id, { without }));
    expect(kit.parts.button).toBeDefined();
    expect(left).toEqual(without);
  });

  it("counts the icons of a category, whose drawings come later", () => {
    const { kit } = gathered((id) => readAs(id));
    expect(kit.icons).toEqual([{ id: "shapes", title: "Shapes", count: 2 }]);
    expect(kit.iconSets.shapes?.map(({ id }) => id)).toEqual(["square", "box"]);
  });
});
