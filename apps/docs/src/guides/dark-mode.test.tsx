// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transformWithOxc } from "vite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readSnippet } from "../content/recipes";
import { ThemeToggle } from "../snippets/theme-toggle";

const snippet = readSnippet("theme-script.html");

/** The code between the two tags, which hold nothing else. */
function inScript(html: string): string {
  expect(html.startsWith("<script>") && html.endsWith("</script>")).toBe(true);
  return html.slice("<script>".length, -"</script>".length);
}

/** Runs the script on a page that has a class already, and says whether it is dark then. */
function turnsDark(source: string, saved: string | null, systemIsDark: boolean): boolean {
  const root = document.createElement("html");
  root.className = "font";
  new Function("localStorage", "matchMedia", "document", source)(
    { getItem: (key: string) => (key === "theme" ? saved : null) },
    (query: string) => ({ matches: query === "(prefers-color-scheme: dark)" && systemIsDark }),
    { documentElement: root },
  );
  expect(root.classList.contains("font")).toBe(true);
  return root.classList.contains("dark");
}

describe("The script", () => {
  // Vite's index.html takes it as HTML, a Next.js layout as JSX. In JSX, the lint of new Next.js apps
  // refuses > " ' and } (react/no-unescaped-entities), and Biome's refuses dangerouslySetInnerHTML.
  // So its strings are in backticks.
  it("follows the system until there is a choice, as HTML and as JSX, and passes the lint there", async () => {
    const script = inScript(snippet);
    expect(script).not.toMatch(/[<>"'{}]/);
    const { code } = await transformWithOxc(`const element = ${snippet}`, "layout.jsx", {
      jsx: { runtime: "classic" },
    });
    const element: ReactElement = new Function("React", `${code}\nreturn element;`)({
      createElement,
    });
    for (const source of [script, inScript(renderToStaticMarkup(element))]) {
      expect([turnsDark(source, null, true), turnsDark(source, null, false)]).toEqual([
        true,
        false,
      ]);
      expect([turnsDark(source, "dark", false), turnsDark(source, "light", true)]).toEqual([
        true,
        false,
      ]);
    }
  });

  it("is the one in the Next.js layout", () => {
    const bare = (text: string) => text.replace(/\s+/g, "");
    expect(bare(readSnippet("next-layout.tsx"))).toContain(bare(snippet));
  });
});

describe("The button", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.documentElement.className = "";
  });

  it("keeps a choice that the script reads, under one name in both", () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      setItem: (key: string, value: string) => kept.set(key, value),
    });
    render(<ThemeToggle />);
    const button = screen.getByRole("button", { name: "Switch between light and dark" });
    for (const dark of [true, false]) {
      fireEvent.click(button);
      expect(document.documentElement.classList.contains("dark")).toBe(dark);
      expect(turnsDark(inScript(snippet), kept.get("theme") ?? null, !dark)).toBe(dark);
      expect(button.getAttribute("aria-label")).toBe("Switch between light and dark");
    }
  });
});
