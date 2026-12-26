/** What the names in apps/docs/src/site/looks.ts stand for, asked of the library itself. */
import { type ComponentType, createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Look } from "../../apps/docs/src/site/looks.ts";

/** The library, from its source or as built. */
export type Library = Readonly<Record<string, unknown>>;

/** What a part stands in, from the inside out. Without it Base UI doesn't draw the part. */
const around: Partial<Record<Look["part"], readonly string[]>> = {
  CollapsibleTrigger: ["Collapsible"],
  TabsList: ["Tabs"],
  TabsTrigger: ["TabsList", "Tabs"],
  TabsContent: ["Tabs"],
};

/** The classes that the library gives a part with this look. */
export function classesOf(library: Library, { part, ...props }: Look): string[] {
  let classes = "";
  const draw = (name: string, given: object, inside: ReactNode = null) =>
    createElement(library[name] as ComponentType<object>, given, inside);
  const drawn = draw(part, {
    ...props,
    ...(part.startsWith("Tabs") && part !== "TabsList" && { value: 0 }),
    render: (given: { className: string }) => {
      classes = given.className;
      return createElement("i");
    },
  });
  renderToStaticMarkup(
    (around[part] ?? []).reduce(
      (inside, name) => draw(name, name === "Tabs" ? { defaultValue: 0 } : {}, inside),
      drawn,
    ),
  );
  if (!classes) throw new Error(`${part} has no classes`);
  return classes.split(" ");
}

/** Names for others to look for, which say nothing themselves. Nothing here looks for `glowyx`. */
const MARK = /^(?:glowyx|(?:group|peer)(?:\/.+)?)$/;

/** A utility of Tailwind's for each look, so that it stands where its classes would. */
export function looksCss(library: Library, looks: Readonly<Record<string, Look>>): string {
  return Object.entries(looks)
    .map(([name, look]) => {
      const classes = classesOf(library, look).filter((each) => !MARK.test(each));
      return `@utility ${name} {\n  @apply ${classes.join(" ")};\n}\n`;
    })
    .join("\n");
}
