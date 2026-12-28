// @vitest-environment jsdom
import * as library from "glowyx-ui";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { classesOf } from "../../../../scripts/docs/looks.ts";
import { codeFile } from "./code/code-file";
import { CodeFiles } from "./code/code-files";
import { CopyButton } from "./copy-button";
import { FontTester } from "./fonts/font-tester";
import { UseFonts } from "./fonts/pairing-card";
import { StyleSwitch } from "./icons/look-settings";
import { InstallCommand } from "./install-command";
import type * as LooksFile from "./looks";
import { Menu } from "./menu";
import { NavGroups } from "./nav-groups";
import type { Control } from "./panel/control.ts";
import { Panel } from "./panel/panel";
import { KeyboardTable } from "./props-table";
import { SearchButton } from "./search/search-button";
import { Tabs } from "./tabs";
import { ThemeToggle } from "./theme-toggle";
import { UseTheme } from "./themes/use-theme";
import { VariantsTable } from "./variants-table";

/** Set, the frame is drawn with all the classes that the library gives it, and says each look's name. */
let isBare = false;
vi.mock("./looks", async (actual) => {
  const file = await actual<typeof LooksFile>();
  const wear = (name: LooksFile.LookName) => {
    const { part: _, ...props } = file.looks[name];
    return isBare ? { ...props, "data-look": name } : file.wear(name);
  };
  return { ...file, wear };
});
const { looks, wear } = await vi.importActual<typeof LooksFile>("./looks");

afterEach(() => {
  isBare = false;
});

const file = codeFile("one", "lib/one.ts");

const controls: readonly Control[] = [
  { part: "Button", prop: "children", kind: "text", start: "Save" },
  { part: "Button", prop: "size", kind: "chips", options: ["sm", "md"], start: "md" },
  { part: "Button", prop: "loading", kind: "switch", start: false },
  { part: "Button", prop: "disabled", kind: "switch", start: false, folded: true },
];

/** Every part of the frame that wears a look, as the site draws it. */
function Frame() {
  return (
    <>
      <SearchButton />
      <Menu />
      <ThemeToggle />
      <NavGroups guides={[["", "Start"]]} doors={[]} categories={[]} pathname="/docs/" />
      <KeyboardTable keys={[{ keys: "Enter", action: "Opens it." }]} />
      <Tabs
        label="Ways"
        items={[
          {
            title: "One",
            content: <InstallCommand command="npm i one" what="the npm command" choice />,
          },
          { title: "Two", content: "Second" },
        ]}
      />
      <CodeFiles files={[{ file, title: "lib/one.ts", source: "https://example.com", lines: 2 }]} />
      <CopyButton code="one" label="Copy one" />
      <FontTester
        id="font-lora"
        title="Lora"
        stack="Lora, serif"
        variable="--font-serif"
        axesFamily="Lora Axes"
        weights={[400, 700]}
        italicKb={20}
        axes={[]}
        own={{ text: "One" }}
      />
      <UseFonts id="font-lora" title="Lora" />
      <StyleSwitch value="outline" onValueChange={() => {}} arts={undefined} />
      <UseTheme id="theme-forest" title="Forest" />
      <Panel
        title="Button"
        stage="center"
        controls={controls}
        moves={{ how: "always" }}
        template={{ pieces: [["f", "one\n".repeat(20)]], head: 1 }}
      >
        Save
      </Panel>
      <VariantsTable
        variants={{ axes: { size: ["sm", "md"] } }}
        load={async () => ({ default: () => null })}
      />
    </>
  );
}

const draw = () => {
  document.body.innerHTML = renderToStaticMarkup(<Frame />);
};

it("each part that wears a look would have the classes that the look is made of", () => {
  isBare = true;
  draw();
  const seen = new Set<string>();
  for (const part of document.querySelectorAll<HTMLElement>("[data-look]")) {
    const name = part.dataset.look as LooksFile.LookName;
    seen.add(name);
    expect(part.className.split(" "), name).toEqual(classesOf(library, looks[name]));
  }
  // Links wear these by their class alone (app/not-found.tsx).
  for (const name of ["look-door", "look-other-door"] as const) seen.add(name);
  // One that nothing wears any more is to go.
  expect([...seen].sort()).toEqual(Object.keys(looks).sort());
});

it("a part has the look's name in place of them, and all else as before", () => {
  draw();
  const tab = document.querySelectorAll<HTMLElement>("[role=tab]")[1] as HTMLElement;
  expect(tab.className).toBe("look-tab");
  expect(tab).toHaveProperty("type", "button");
  expect(tab.dataset.slot).toBe("tabs-trigger");
  expect(document.querySelector("[role=tabpanel]")?.className).toBe("look-tab-panel");
});

it("keeps the classes that others look for, and all of them while it loads", () => {
  const className = "glowyx peer bg-muted size-8 disabled:not-aria-busy:opacity-50";
  const drawn = (given: object) =>
    (wear("look-copy").render({ className, ...given }).props as { className: string }).className;
  expect(drawn({})).toBe("look-copy peer bg-muted");
  expect(drawn({ "aria-disabled": "false" })).toBe("look-copy peer bg-muted");
  for (const given of [{ disabled: true }, { "aria-disabled": "true" }])
    expect(drawn(given)).toBe("look-copy peer bg-muted is-disabled:not-aria-busy:opacity-50");
  expect(drawn({ disabled: true, "aria-busy": true })).toBe(className);
});
