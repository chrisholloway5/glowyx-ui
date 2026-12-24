import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CommandSnippet } from "./command-snippet.js";

const code = (at = 0) =>
  document.querySelectorAll("[data-slot=command-snippet-code]")[at]?.textContent;
const tab = (name: string, at = 0) => screen.getAllByRole("tab", { name })[at] as HTMLElement;
const shown = () =>
  screen.getAllByRole("tab", { selected: true }).map((element) => element.textContent);

/** Another key in each test: what one has remembered must not reach the next. */
let key = "";
let count = 0;
beforeEach(() => {
  count += 1;
  key = `tools-${count}`;
});
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("CommandSnippet", () => {
  it("copies the command without the prompt, and names the button after it", async () => {
    const user = userEvent.setup();
    render(<CommandSnippet command="npm install glowyx-ui" />);
    expect(code()).toBe("npm install glowyx-ui");
    expect(document.querySelector("[data-prompt]")?.getAttribute("data-prompt")).toBe("$");
    await user.click(screen.getByRole("button", { name: "Copy command: npm install glowyx-ui" }));
    expect(await navigator.clipboard.readText()).toBe("npm install glowyx-ui");
    await waitFor(() =>
      expect(screen.getByText("Copied", { selector: "[role=status]" })).toBeTruthy(),
    );
  });

  it("copies several lines, and leaves comments out only when asked", async () => {
    const user = userEvent.setup();
    const lines = ["# Once", "git clone ./garden", "npm ci"];
    const { rerender } = render(<CommandSnippet command={lines} />);
    expect(document.querySelectorAll("[data-prompt]")).toHaveLength(2);
    await user.click(screen.getByRole("button"));
    expect(await navigator.clipboard.readText()).toBe(lines.join("\n"));
    rerender(<CommandSnippet command={lines} skipComments />);
    await user.click(screen.getByRole("button"));
    expect(await navigator.clipboard.readText()).toBe("git clone ./garden\nnpm ci");
  });

  it("writes what each package manager calls it", async () => {
    const { rerender } = render(
      <CommandSnippet packages={["a", "@b/c"]} dev value="npm" syncKey={false} />,
    );
    const all = (props: object) =>
      ["npm", "pnpm", "yarn", "bun"].map((value) => {
        rerender(<CommandSnippet {...props} value={value} syncKey={false} />);
        return code();
      });
    expect(all({ packages: ["a", "@b/c"], dev: true })).toEqual([
      "npm install -D a @b/c",
      "pnpm add -D a @b/c",
      "yarn add -D a @b/c",
      "bun add -d a @b/c",
    ]);
    expect(all({ packages: "a" })).toEqual([
      "npm install a",
      "pnpm add a",
      "yarn add a",
      "bun add a",
    ]);
    expect(all({ run: "a init" })).toEqual([
      "npx a init",
      "pnpm dlx a init",
      "yarn dlx a init",
      "bunx a init",
    ]);
  });

  it("switches all snippets with the same key, and only them", async () => {
    render(
      <>
        <CommandSnippet packages="a" syncKey={key} />
        <CommandSnippet run="b" syncKey={key} />
        <CommandSnippet packages="c" syncKey={false} />
      </>,
    );
    await userEvent.click(tab("pnpm", 1));
    // The panel that leaves is gone a frame later.
    await waitFor(() =>
      expect([code(0), code(1), code(2)]).toEqual(["pnpm add a", "pnpm dlx b", "npm install c"]),
    );
  });

  it("stays as it is when another has a tab that it lacks", async () => {
    render(
      <>
        <CommandSnippet packages="a" syncKey={key} />
        <CommandSnippet commands={{ npm: "npm ci", bun: "bun ci" }} syncKey={key} />
      </>,
    );
    await userEvent.click(tab("bun", 0));
    expect(shown()).toEqual(["bun", "bun"]);
    await userEvent.click(tab("yarn"));
    expect(shown()).toEqual(["yarn", "bun"]);
  });

  it("doesn't mix other tabs up with the package managers", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(<CommandSnippet commands={{ macOS: "brew install a", Windows: "winget install a" }} />);
    await userEvent.click(tab("Windows"));
    expect(code()).toBe("winget install a");
    expect(screen.getByRole("tablist", { name: "Ways to run it" })).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 250));
    // The snippets before this one may still be writing theirs.
    const keys = setItem.mock.calls.map(([name]) => name);
    expect(keys.filter((name) => !name.startsWith("glowyx-tools-"))).toEqual([]);
  });

  it("takes up what was remembered after hydration, without a complaint", async () => {
    localStorage.setItem(`glowyx-${key}`, JSON.stringify({ value: "bun", at: Date.now() }));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const snippet = <CommandSnippet packages="a" syncKey={key} defaultValue="pnpm" />;
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(snippet);
    expect(code()).toBe("pnpm add a");
    const root = await act(async () => hydrateRoot(box, snippet));
    expect(code()).toBe("bun add a");
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });

  it("works where nothing can be stored", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<CommandSnippet packages="a" syncKey={key} />);
    await userEvent.click(tab("yarn"));
    expect(code()).toBe("yarn add a");
  });

  it("asks its owner when it is controlled", async () => {
    const onValueChange = vi.fn();
    render(
      <CommandSnippet packages="a" value="npm" syncKey={false} onValueChange={onValueChange} />,
    );
    await userEvent.click(tab("bun"));
    expect(onValueChange.mock.calls[0]?.[0]).toBe("bun");
    expect(code()).toBe("npm install a");
  });

  it("keeps the room of the longest command", () => {
    render(<CommandSnippet commands={{ a: "one", b: ["one", "two", "three"] }} />);
    const root = document.querySelector<HTMLElement>("[data-slot=command-snippet]");
    expect(root?.style.getPropertyValue("--glowyx-command-snippet-lines")).toBe("3");
  });

  it("shortens a long command in the button's name", () => {
    render(<CommandSnippet command={"x".repeat(200)} />);
    const name = screen.getByRole("button").getAttribute("aria-label") ?? "";
    expect(name.length).toBeLessThan(90);
    expect(name.endsWith("…")).toBe(true);
  });

  it("takes its words in another language, and no button", () => {
    const { rerender } = render(
      <CommandSnippet packages="a" labels={{ copy: () => "Kopieren", tabs: "Werkzeug" }} />,
    );
    expect(screen.getByRole("button", { name: "Kopieren" })).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Werkzeug" })).toBeTruthy();
    rerender(<CommandSnippet command="ls" prompt={false} showCopyButton={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelector("[data-prompt]")).toBeNull();
  });
});
