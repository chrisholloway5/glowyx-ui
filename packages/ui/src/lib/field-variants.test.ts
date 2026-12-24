import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { fieldClasses } from "./field-styles.js";
import { type FieldLook, fieldVariants } from "./field-variants.js";

const states = { box: fieldClasses.states, frame: fieldClasses.frameStates };
const looks = ["soft", "plain"] as const;

describe("fieldVariants", () => {
  it("adds nothing where nobody asked for a look", () => {
    expect(cn(fieldClasses.box, fieldVariants.page)).toBe(fieldClasses.box);
  });

  it("makes an outline of its own out of whatever the page says, variable by variable", () => {
    const names = [...fieldClasses.box.matchAll(/--glowyx-fields-[\w-]+/g)].map(([name]) => name);
    expect(names.length).toBeGreaterThan(5);
    for (const name of names) expect(fieldVariants.outline).toContain(`[${name}:initial]`);
    expect(cn(fieldClasses.box, fieldVariants.outline)).toContain(fieldClasses.box);
  });

  it.each(looks)("replaces the border colour, the fill and the shadow of the box: %s", (look) => {
    const classes = defaultClasses(cn(fieldClasses.box, fieldVariants[look]));
    expect(classes).not.toContain("border-(color:--field-line)");
    expect(classes.filter((name) => /^shadow-/.test(name))).toEqual(["shadow-none"]);
    expect(classes).not.toContain("[--field-bg:var(--background)]");
    expect(classes).toContain("border");
    expect(classes).toContain("bg-(--field-bg)");
  });

  it.each(
    (Object.keys(fieldVariants) as FieldLook[]).flatMap((look) => [
      [look, "box"] as const,
      [look, "frame"] as const,
    ]),
  )("keeps every state: %s %s", (look, kind) => {
    const classes = cn(fieldClasses.box, states[kind], fieldVariants[look]).split(" ");
    expect(classes).toEqual(expect.arrayContaining(states[kind].split(" ")));
  });

  // A border class with a variant would win over that of an error, which has no more weight.
  it.each(looks)("changes the edge at rest through its variable only: %s", (look) => {
    const edges = fieldVariants[look].split(" ").filter((name) => /:border-/.test(name));
    expect(edges.filter((name) => !name.endsWith(":border-dashed"))).toEqual([]);
  });
});
