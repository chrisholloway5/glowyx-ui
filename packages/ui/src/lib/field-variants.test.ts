import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { defaultClasses } from "../../test/default-classes.js";
import { fieldClasses } from "./field-styles.js";
import { type FieldVariant, fieldVariants } from "./field-variants.js";

const states = { box: fieldClasses.states, frame: fieldClasses.frameStates };
const looks = ["soft", "plain"] as const;

describe("fieldVariants", () => {
  it("adds nothing to the outline, which is how a field has always looked", () => {
    expect(cn(fieldClasses.box, fieldVariants.outline)).toBe(fieldClasses.box);
  });

  it.each(looks)("replaces the border colour, the fill and the shadow of the box: %s", (look) => {
    const classes = defaultClasses(cn(fieldClasses.box, fieldVariants[look]));
    expect(classes).not.toContain("border-input");
    expect(classes).not.toContain("shadow-xs");
    expect(classes).not.toContain("[--field-bg:var(--background)]");
    expect(classes).toContain("border");
    expect(classes).toContain("bg-(--field-bg)");
  });

  it.each(
    (Object.keys(fieldVariants) as FieldVariant[]).flatMap((look) => [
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
