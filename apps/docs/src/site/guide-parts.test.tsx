// @vitest-environment jsdom
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { describe, expect, it } from "vitest";
import { readSnippet } from "../content/recipes";
import { readRepo } from "../content/repo";
import { GuideLink, Recipe, Snippet, WhenThere } from "./guide-parts";

async function drawn(element: ReactNode): Promise<HTMLElement> {
  const { prelude } = await prerender(element);
  const html = await new Response(prelude).text();
  return new DOMParser().parseFromString(html, "text/html").body;
}
const textOf = (element: Element | null) => element?.textContent.replace(/\s+/g, " ").trim() ?? "";

/** What tells the picture from the page it is of. */
const changes: ((code: string) => string)[] = [
  (code) => code.replaceAll(/(<\/?)main\b/g, "$1div"),
  (code) => code.replaceAll(/(<\/?)h1\b/g, "$1p"),
  (code) => code.replace("min-h-dvh", "min-h-72"),
  (code) => code.replace("<Aurora />", "<Aurora paused />"),
  (code) => code.replace("<GradientText>", "<GradientText paused>"),
  (code) => code.replace("default function App", "function HelloStill"),
];

describe("Recipe", () => {
  it("says the number of a step to a screen reader once", async () => {
    const body = await drawn(<Recipe name="next-package" />);
    expect([...body.querySelectorAll("h3")].map(textOf)).toEqual([
      "Step 1: Create the app",
      "Step 2: Install",
      "Step 3: Replace the stylesheet",
      "Step 4: Use a component",
    ]);
    const steps = [...body.querySelectorAll("ol > li")];
    expect(steps.map((step) => textOf(step.querySelector('[aria-hidden="true"]')))).toEqual([
      "1",
      "2",
      "3",
      "4",
    ]);
  });

  it("shows a picture of the code above it", () => {
    let code = readSnippet("hello.tsx");
    for (const change of changes) {
      const before = code;
      code = change(code);
      expect(code, change.toString()).not.toBe(before);
    }
    const picture = readRepo("apps/docs/src/guides/hello-still.tsx").trimEnd();
    expect(picture).toBe(code);
    expect(picture).not.toMatch(/<(Aurora|GradientText)(?! paused)/);
  });

  it("keeps the picture out of reach and without a heading, and shows it once", async () => {
    const body = await drawn(<Recipe name="next-package" />);
    const picture = body.querySelector("[inert]");
    expect(picture?.getAttribute("aria-hidden")).toBe("true");
    expect(textOf(picture)).toContain("It glows");
    expect(picture?.querySelector("main, h1")).toBeNull();

    const again = await drawn(<Recipe name="next-copy" again />);
    expect(again.querySelector("[inert]")).toBeNull();
    expect(textOf(again)).toMatch(/moving behind them\.$/);
  });

  it("gives a note before the command it is about", async () => {
    const body = await drawn(<Recipe name="next-copy" again />);
    expect(textOf(body.querySelector("li"))).toMatch(
      /^1Step 1: Create the app ?This makes a Next\.js app.*npx shadcn@latest init/,
    );
  });
});

describe("Snippet", () => {
  it("prints a file under the name it has for the reader", async () => {
    const body = await drawn(<Snippet file="next-config.ts" title="next.config.ts" />);
    expect(textOf(body.querySelector("figcaption"))).toBe("next.config.ts");
    expect(body.querySelector("pre")?.textContent).toBe(readSnippet("next-config.ts"));
  });
});

describe("Links", () => {
  it("lead to a guide that there is", async () => {
    const body = await drawn(
      <GuideLink to="nextjs" hash="with-webpack">
        x
      </GuideLink>,
    );
    expect(body.querySelector("a")?.getAttribute("href")).toMatch(
      /^\/docs\/nextjs\/?#with-webpack$/,
    );
    // @ts-expect-error: no guide is called that
    <GuideLink to="theme">x</GuideLink>;
  });

  it("show what a page of the site is good for once it is there", async () => {
    expect(textOf(await drawn(<WhenThere path="/docs/components/">All</WhenThere>))).toBe("All");
  });
});
