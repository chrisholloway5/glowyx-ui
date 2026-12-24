import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { ThemeScope, type ThemeScopeProps, useThemeScope } from "./theme-scope.js";

function Classes() {
  return <output>{String(useThemeScope())}</output>;
}
const box = () => document.querySelector("[data-slot=theme-scope]");
const said = () => screen.getByRole("status").textContent;
const show = (props: ComponentProps<typeof ThemeScope>) =>
  render(
    <ThemeScope {...props}>
      <Classes />
    </ThemeScope>,
  );

describe("ThemeScope", () => {
  it("is an element with the classes, the background and the text that go with them", () => {
    const ref = createRef<HTMLDivElement>();
    show({ ref, mode: "dark", theme: "forest", density: "compact", id: "part", className: "p-4" });
    expect(box()).toHaveClass(
      "dark theme-forest density-compact bg-background text-foreground p-4",
      { exact: true },
    );
    expect(box()).toHaveAttribute("id", "part");
    expect(box()).not.toHaveAttribute("theme");
    expect(box()).not.toHaveAttribute("density");
    expect(ref.current).toBe(box());
    expect(said()).toBe("dark theme-forest density-compact");
  });

  it("paints nothing where no colour changes, and stands back for a className", () => {
    const { rerender } = show({ density: "compact", mode: "inherit" });
    expect(box()).toHaveClass("density-compact", { exact: true });
    rerender(<ThemeScope mode="light" className="bg-card" render={<section />} />);
    expect(box()?.tagName).toBe("SECTION");
    expect(box()).toHaveClass("light bg-card text-foreground", { exact: true });
  });

  it("is right from the server", () => {
    expect(renderToString(<ThemeScope mode="dark">Night</ThemeScope>)).toBe(
      '<div data-slot="theme-scope" class="dark bg-background text-foreground">Night</div>',
    );
  });
});

describe("useThemeScope", () => {
  const nested = (outer: ThemeScopeProps, inner: ThemeScopeProps) => {
    render(
      <ThemeScope {...outer}>
        <ThemeScope {...inner}>
          <Classes />
        </ThemeScope>
      </ThemeScope>,
    );
    return said();
  };

  it("has nothing outside a scope", () => {
    render(<Classes />);
    expect(said()).toBe("undefined");
  });

  it.each<[string, ThemeScopeProps, ThemeScopeProps, string]>([
    [
      "adds up",
      { mode: "dark", density: "compact" },
      { theme: "ink" },
      "dark density-compact theme-ink",
    ],
    ["takes the inner one", { mode: "dark", theme: "ink" }, { mode: "light" }, "light theme-ink"],
    [
      "ends a colour of the outer one at a theme",
      { brand: "red", corners: "pill", night: "black" },
      { theme: "ink" },
      "night-black theme-ink",
    ],
    ["stays in a wireframe", { wireframe: true }, { wireframe: false }, "wireframe"],
    ["looks like the page", { mode: "dark", popups: "page" }, { density: "touch" }, "undefined"],
    ["can come back", { mode: "dark", popups: "page" }, { popups: "inherit" }, "dark"],
  ])("%s", (_, outer, inner, classes) => {
    expect(nested(outer, inner)).toBe(classes);
  });
});

describe("popups", () => {
  const portalOf = (element: Element) => element.closest("[data-base-ui-portal]");

  it("carry the classes on their portal, one inside another too", () => {
    render(
      <ThemeScope mode="dark" theme="ink">
        <Dialog open>
          <DialogContent>
            <DialogTitle>Track</DialogTitle>
            <Menu open modal={false}>
              <MenuTrigger>More</MenuTrigger>
              <MenuContent>
                <MenuItem>Delete</MenuItem>
              </MenuContent>
            </Menu>
          </DialogContent>
        </Dialog>
      </ThemeScope>,
    );
    const dialog = portalOf(screen.getByText("Track"));
    const menu = portalOf(screen.getByText("Delete"));
    expect(dialog).toHaveClass("dark theme-ink", { exact: true });
    expect(menu).toHaveClass("dark theme-ink", { exact: true });
    expect(menu).not.toBe(dialog);
  });

  it("have no class without a scope", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Track</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(portalOf(screen.getByText("Track"))).not.toHaveAttribute("class");
  });

  const components = join(import.meta.dirname, "..");
  it.each(
    readdirSync(components, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
      .map((file) => [file, readFileSync(join(components, file), "utf8")] as const)
      .filter(([, code]) => /<\w+\.Portal[\s>]/.test(code)),
  )("%s hands the classes to its portal", (_, code) => {
    // On each: without it, what opens in a dark part is light. By a name where the portal is drawn on a
    // condition, since a hook can't be.
    expect(code).toContain("useThemeScope()");
    for (const [portal] of code.matchAll(/<\w+\.Portal(?=[\s>])[^>]*/g)) {
      expect(portal).toMatch(/className=\{(useThemeScope\(\)|themeScope)\}/);
    }
  });
});
