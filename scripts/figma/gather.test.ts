import { describe, expect, it } from "vitest";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import type { KitVariable, Rgba } from "../../apps/figma/src/kit.ts";
import { loadItems } from "../items/load.ts";
import { gather } from "./gather.ts";
import type { ReadSet } from "./piece.ts";
import { button, icon, smallKit, variant, words } from "./small-kit.ts";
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
const gathered = (kept: (id: string) => Kept | undefined, layers?: number) =>
  gather({
    ...{ items, version: "1.2.3", kept, ...(layers && { layers }) },
    variables: {
      ...{ hash: "1", variables: [...variables], made: [] },
      ...{ textStyles: [...textStyles], effectStyles: [...effectStyles] },
    },
    icons: [{ id: "shapes", title: "Shapes", icons: [icon("square"), icon("box")] }],
  });

describe("the kit", () => {
  it("has a colour that two components mixed only once, and only one that is there to be seen", () => {
    const fills = [{ kind: "solid" as const, color: grey.light as Rgba, variable: grey.name }];
    const node = button([words('"glow"'), button([], { fills })]);
    const set: ReadSet = {
      ...{ id: "button", name: "Button", link: "https://example.com/", texts: {}, about: [] },
      ...{ alone: [], variants: [variant({}, node)] },
    };
    const component = { id: "button", title: "Button", category: "actions", sets: [set] };
    const other = { ...grey, name: "mixed-101010-101010" };
    const { kit } = gathered((id) => readAs(id, { component, made: [grey, other] }));
    expect(kit.variables.filter(({ made }) => made)).toEqual([grey]);
    expect(kit.variables).toHaveLength(variables.length + 1);
    expect(() => gathered((id) => readAs(id, { component, made: [] }))).toThrow(
      /the variable "mixed-808080-808080"/,
    );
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

  describe("a component with many layers", () => {
    // Three layers in each of six variants.
    const read: ReadSet = {
      ...{ id: "button", name: "Button", link: "https://example.com/", texts: {} },
      about: ["Starts something.", "press, action"],
      alone: [],
      variants: ["plain", "soft", "strong"].flatMap((tone) =>
        ["md", "sm"].map((size) =>
          variant({ tone, size }, button([words("Save"), words("Ctrl S")], { name: tone + size })),
        ),
      ),
    };
    const setOf = (layers: number, more: Partial<ReadSet> = {}) => {
      const component = { id: "button", title: "Button", category: "actions" };
      const sets = [{ ...read, ...more }];
      const { kit } = gathered((id) => readAs(id, { component: { ...component, sets } }), layers);
      return kit.parts.button?.component.sets[0];
    };

    it("has all its variants while there is room for them", () => {
      expect(setOf(18)?.variants).toEqual(read.variants);
      expect(setOf(18)?.description).toBe("Starts something.\n\npress, action");
    });

    it("has each value of its longest property only once when there isn't, and says so", () => {
      const set = setOf(17);
      expect(set?.variants.map(({ values }) => `${values.tone} ${values.size}`)).toEqual([
        "plain md",
        "plain sm",
        "soft md",
        "strong md",
      ]);
      expect(set?.description).toBe(
        "Starts something.\n\nEach value of tone is here once, and not with all the others.\n\npress, action",
      );
    });

    it("has some to spare for a file that has each of them twice", () => {
      const { kit } = gather({
        ...{ items, version: "1.2.3", layers: 18, few: 17, icons: [] },
        kept: (id) =>
          readAs(id, {
            component: { id: "button", title: "Button", category: "actions", sets: [read] },
          }),
        variables: {
          ...{ hash: "1", variables: [...variables], made: [] },
          ...{ textStyles: [...textStyles], effectStyles: [...effectStyles] },
        },
      });
      const set = kit.parts.button?.component.sets[0];
      expect(set?.variants.map(({ spare }) => spare === true)).toEqual([
        ...[false, false, false],
        ...[true, false, true],
      ]);
      expect(set?.description).not.toMatch(/Each value/);
      expect(set?.brief).toMatch(/Each value of tone is here once/);
      expect(setOf(18)?.brief).toBeUndefined();
    });

    it("has only its first variants when each value once is far too much, and says so", () => {
      const set = setOf(2);
      expect(set?.variants.map(({ values }) => values.tone)).toEqual(["plain", "plain"]);
      expect(set?.description).toMatch(/Only some of its variants are here/);
      expect(setOf(0.5)?.variants).toHaveLength(1);
    });

    it("names what was thinned before together with it", () => {
      expect(setOf(17, { alone: ["size"] })?.description).toMatch(/value of size and tone is/);
      expect(setOf(17, { alone: ["tone"] })?.description).toMatch(/value of tone is/);
    });
  });

  it("counts the icons of a category, whose drawings come later", () => {
    const { kit } = gathered((id) => readAs(id));
    expect(kit.icons).toEqual([{ id: "shapes", title: "Shapes", count: 2 }]);
    expect(kit.iconSets.shapes?.map(({ id }) => id)).toEqual(["square", "box"]);
  });
});
