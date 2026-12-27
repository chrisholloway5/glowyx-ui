// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copiedFile } from "./code/code-file";
import { CodeFiles } from "./code/code-files";
import { CopyButton } from "./copy-button";
import { InstallCommand } from "./install-command";
import { Tabs } from "./tabs";

beforeEach(() => {
  for (const name of ["ResizeObserver", "IntersectionObserver"])
    vi.stubGlobal(
      name,
      class {
        observe() {}
        disconnect() {}
      },
    );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const files = ["dialog.tsx", "button.tsx"].map((name) => ({
  file: copiedFile("dialog", `components/ui/${name}`),
  title: `components/ui/${name}`,
  source: `https://github.com/x/${name}`,
  lines: 12,
}));

const ways = (
  <Tabs
    label="Installation"
    items={[
      { title: "Package", content: <InstallCommand command="npm install a" what="it" choice /> },
      {
        title: "Manual",
        content: (
          <>
            <InstallCommand command="npm install b" what="the npm command" choice />
            <CodeFiles files={files} open="components/ui/dialog.tsx" />
            <CopyButton label="Copy the line" code="line" />
          </>
        ),
      },
    ]}
  />
);
const panel = () => document.querySelector("[data-tab=Manual]") as HTMLElement;

describe("a tab that nobody has opened", () => {
  it("holds the words, the commands and a link to every file, and nothing to press", () => {
    render(ways);
    expect(panel().querySelector("code")?.textContent).toBe("npm install b");
    const links = [...panel().querySelectorAll("a")];
    expect(links.map((link) => [link.textContent, link.href])).toEqual([
      ["components/ui/dialog.tsx on GitHub", "https://github.com/x/dialog.tsx"],
      ["components/ui/button.tsx on GitHub", "https://github.com/x/button.tsx"],
    ]);
    expect(panel().querySelectorAll("button, details, svg")).toHaveLength(0);
    // The one that shows has all of it from the start.
    expect(screen.getByRole("group", { name: "Package manager" })).toBeTruthy();
  });

  it("is drawn whole with the press that opens it, and stays so", () => {
    render(ways);
    fireEvent.click(screen.getByRole("tab", { name: "Manual" }));
    const own = within(panel());
    const all = () => [
      own.getAllByRole("button", { name: "Copy the npm command", hidden: true }).length,
      own.getAllByRole("group", { name: "Package manager", hidden: true }).length,
      own.getAllByRole("button", { name: /^Copy \w+\.tsx$/, hidden: true }).length,
      own.getAllByRole("button", { name: "Copy the line", hidden: true }).length,
      panel().querySelectorAll("details[open]").length,
    ];
    expect(all()).toEqual([1, 1, 2, 1, 1]);
    const [, second] = panel().querySelectorAll("details");
    second?.setAttribute("open", "");
    fireEvent.click(screen.getByRole("tab", { name: "Package" }));
    fireEvent.click(screen.getByRole("tab", { name: "Manual" }));
    expect(all()).toEqual([1, 1, 2, 1, 2]);
  });
});
