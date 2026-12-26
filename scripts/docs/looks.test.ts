import { createElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { classesOf, looksCss } from "./looks.ts";

/** A library whose parts are drawn only where they belong, as Base UI's are. */
const library = {
  Button: ({ variant, className, render }: Drawn) =>
    render({
      className: ["glowyx", "group/button", "[&>svg]:size-4", variant, className].join(" "),
    }),
  Tabs: ({ children }: Drawn) => createElement("div", null, children),
  TabsList: ({ children }: Drawn) => createElement("div", null, children),
  TabsTrigger: ({ value, render }: Drawn) => render({ className: `tab-${value}` }),
  Kbd: ({ render }: Drawn) => render({ className: "" }),
};
interface Drawn {
  variant?: string;
  value?: number;
  className?: string;
  children?: ReactNode;
  render: (given: { className: string }) => ReactElement;
}

describe("classesOf", () => {
  it("gives what the part is drawn with, for the caller's look", () => {
    expect(classesOf(library, { part: "Button", variant: "ghost", className: "size-8" })).toEqual([
      "glowyx",
      "group/button",
      "[&>svg]:size-4",
      "ghost",
      "size-8",
    ]);
    expect(classesOf(library, { part: "TabsTrigger" })).toEqual(["tab-0"]);
  });

  it("stops at a part without any, rather than write a look of nothing", () => {
    expect(() => classesOf(library, { part: "Kbd" })).toThrow("Kbd has no classes");
  });
});

it("looksCss writes a utility for each look, without the names that are no classes", () => {
  const looks = {
    "look-one": { part: "Button", variant: "ghost", className: "size-8" },
    "look-two": { part: "TabsTrigger" },
  } as const;
  expect(looksCss(library, looks)).toBe(
    "@utility look-one {\n  @apply [&>svg]:size-4 ghost size-8;\n}\n\n@utility look-two {\n  @apply tab-0;\n}\n",
  );
});
