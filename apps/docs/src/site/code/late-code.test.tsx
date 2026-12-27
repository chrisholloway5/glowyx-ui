// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { codeFile, copiedFile } from "./code-file";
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
    const names = ["a.tsx", "b.tsx", "c.tsx", "d.tsx"];
    return answers
      ? Response.json(
          Object.fromEntries(names.map((name) => [name, pack([["k", `code of ${name}`]])])),
        )
      : new Response("", { status: 404 });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const file = (name: string, piece = name.slice(0, 1)) => ({
  file: codeFile(piece, `apps/docs/src/examples/${name}`),
  title: `components/ui/${name}`,
  source: `https://github.com/x/${name}`,
  lines: 12,
});

it("links to the file on GitHub until the code is there, and fetches it when it shows, once", async () => {
  const { unmount } = render(<LateCode {...file("a.tsx")} />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("https://github.com/x/a.tsx");
  expect(fetched).toEqual([]);
  show();
  await screen.findByText("code of a.tsx");
  expect(screen.queryByRole("link")).toBeNull();
  unmount();
  render(<LateCode {...file("a.tsx")} />);
  show();
  await screen.findByText("code of a.tsx");
  expect(fetched).toEqual(["/code/ours/a.json"]);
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
  const code = await screen.findByText("code of b.tsx");
  expect(document.activeElement?.contains(code)).toBe(true);
});

describe("a copied file", () => {
  const text = 'import { a } from "@/registry/glowyx/lib/a";\n';
  /** What the site has: the text in the registry, the colours beside it. */
  const holds = (id: string, inks: string) =>
    vi.stubGlobal("fetch", async (address: string) => {
      fetched.push(address);
      return Response.json(
        address.startsWith("/r/")
          ? {
              name: id,
              files: [
                { path: `registry/glowyx/ui/${id}.tsx`, content: text },
                { path: `registry/glowyx/lib/${id}.ts`, content: `// ${text}` },
              ],
            }
          : { [`components/ui/${id}.tsx`]: inks, [`lib/${id}.ts`]: "m31" },
      );
    });
  const copied = (id: string, path: string) => ({
    file: copiedFile(id, path),
    title: path,
    source: `https://github.com/x/${path}`,
  });

  it("is the registry's text with the paths of an app, in our colours, and both come once", async () => {
    holds("e", "k6f12s9p1");
    render(<LateCode {...copied("e", "components/ui/e.tsx")} />);
    render(<LateCode {...copied("e", "lib/e.ts")} />);
    show();
    await waitFor(() => expect(document.querySelectorAll("pre")).toHaveLength(2));
    const [first, second] = document.querySelectorAll("pre");
    expect(first?.textContent).toBe('import { a } from "@/lib/a";');
    expect([...(first?.querySelectorAll("span") ?? [])].map((run) => run.textContent)).toEqual([
      "import",
      '"@/lib/a"',
      ";",
    ]);
    expect(second?.querySelector(".m")?.textContent).toBe('// import { a } from "@/lib/a";');
    expect(fetched.sort()).toEqual(["/code/copied/e.json", "/r/e.json"]);
  });

  it.each([
    ["f", "k6f2"],
    ["g", "k6f200"],
  ])("is whole and without colours when they are of another version: %s, %s", async (id, inks) => {
    holds(id, inks);
    render(<LateCode {...copied(id, `components/ui/${id}.tsx`)} />);
    show();
    await waitFor(() => expect(document.querySelector("pre")).not.toBeNull());
    expect(document.querySelector("pre")?.textContent).toBe('import { a } from "@/lib/a";');
    expect(document.querySelector("pre span")).toBeNull();
  });
});

it("copies a file of a list without opening it", async () => {
  const written: string[] = [];
  vi.stubGlobal("navigator", {
    clipboard: { writeText: async (text: string) => written.push(text) },
  });
  render(<CodeFiles files={[file("c.tsx", "c"), file("d.tsx", "c")]} />);
  fireEvent.click(screen.getByRole("button", { name: "Copy d.tsx" }));
  await waitFor(() => expect(written).toEqual(["code of d.tsx\n"]));
  expect(document.querySelector("details[open]")).toBeNull();
});
