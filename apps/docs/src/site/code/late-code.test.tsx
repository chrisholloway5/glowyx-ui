// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { codeFile } from "./code-file";
import { CodeFiles } from "./code-files";
import { LateCode } from "./late-code";
import { pack } from "./runs";

/** Brings what is watched into view. */
let show: () => void;
let fetched: string[];
let answers: boolean;

beforeEach(() => {
  const watched = new Set<(entries: { isIntersecting: boolean }[]) => void>();
  show = () => act(() => watched.forEach((seen) => void seen([{ isIntersecting: true }])));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      readonly seen: (entries: { isIntersecting: boolean }[]) => void;
      constructor(seen: (entries: { isIntersecting: boolean }[]) => void) {
        this.seen = seen;
      }
      observe() {
        watched.add(this.seen);
      }
      disconnect() {
        watched.delete(this.seen);
      }
    },
  );
  fetched = [];
  answers = true;
  vi.stubGlobal("fetch", async (address: string) => {
    fetched.push(address);
    return answers
      ? Response.json(pack([["k", `code of ${address.split("/").at(-1)}`]]))
      : new Response("", { status: 404 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const file = (name: string) => ({
  file: codeFile(`components/ui/${name}`, "copied"),
  title: `components/ui/${name}`,
  source: `https://github.com/x/${name}`,
  lines: 12,
});

it("links to the file on GitHub until the code is there, and fetches it when it shows, once", async () => {
  const { unmount } = render(<LateCode {...file("a.tsx")} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("https://github.com/x/a.tsx");
  expect(fetched).toEqual([]);
  show();
  await screen.findByText("code of a.tsx.json");
  expect(screen.queryByRole("link")).toBeNull();
  unmount();
  render(<LateCode {...file("a.tsx")} />);
  show();
  await screen.findByText("code of a.tsx.json");
  expect(fetched).toEqual(["/code/copied/components/ui/a.tsx.json"]);
});

it("says when it couldn't load, keeps the link, and tries again", async () => {
  answers = false;
  render(<LateCode {...file("b.tsx")} />);
  show();
  await screen.findByRole("alert");
  expect(screen.getByRole("link").getAttribute("href")).toBe("https://github.com/x/b.tsx");
  answers = true;
  const again = screen.getByRole("button", { name: "Try again" });
  again.focus();
  fireEvent.click(again);
  const code = await screen.findByText("code of b.tsx.json");
  expect(document.activeElement?.contains(code)).toBe(true);
});

it("copies a file of a list without opening it", async () => {
  const written: string[] = [];
  vi.stubGlobal("navigator", {
    clipboard: { writeText: async (text: string) => written.push(text) },
  });
  render(<CodeFiles files={[file("c.tsx"), file("d.tsx")]} />);
  fireEvent.click(screen.getByRole("button", { name: "Copy d.tsx" }));
  await waitFor(() => expect(written).toEqual(["code of d.tsx.json\n"]));
  expect(document.querySelector("details[open]")).toBeNull();
});
