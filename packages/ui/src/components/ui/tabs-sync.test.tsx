import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { encodeRemembered } from "../../lib/remembered.js";
import { CommandSnippet } from "./command-snippet.js";
import { TabsContent, TabsList, TabsTrigger } from "./tabs.js";
import { TabsSync, type TabsSyncProps } from "./tabs-sync.js";

type RowProps = Omit<TabsSyncProps, "syncKey" | "children"> & { name: string; syncKey?: string };

function Row({ name, ...props }: RowProps) {
  return (
    <TabsSync syncKey={key} {...props}>
      <TabsList aria-label={name}>
        {props.values.map((value) => (
          <TabsTrigger key={value} value={value}>
            {value}
          </TabsTrigger>
        ))}
      </TabsList>
      {props.values.map((value) => (
        <TabsContent key={value} value={value}>
          {`${name} with ${value}`}
        </TabsContent>
      ))}
    </TabsSync>
  );
}

const all = ["React", "Vue", "Svelte"];
const list = (name: string) => screen.getByRole("tablist", { name });
const tab = (name: string, value: string) => within(list(name)).getByRole("tab", { name: value });
const chosen = (name: string) =>
  within(list(name)).getByRole("tab", { selected: true }).textContent;

/** Another key in each test: what one has remembered must not reach the next. */
let key = "";
let count = 0;
beforeEach(() => {
  count += 1;
  key = `framework-${count}`;
});
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

const remember = (value: unknown, store: Storage = localStorage) =>
  store.setItem(`glowyx-${key}`, encodeRemembered(value, undefined));

describe("TabsSync", () => {
  it("shows the first tab, or the fallback, while nobody has chosen", () => {
    render(
      <>
        <Row name="One" values={all} />
        <Row name="Two" values={all} fallback="Vue" />
        <Row name="Three" values={all} fallback="Angular" />
      </>,
    );
    expect([chosen("One"), chosen("Two"), chosen("Three")]).toEqual(["React", "Vue", "React"]);
  });

  it("changes every set with the key, and tells only the one that was pressed", async () => {
    const user = userEvent.setup();
    const [one, two] = [vi.fn(), vi.fn()];
    render(
      <>
        <Row name="One" values={all} onValueChange={one} />
        <Row name="Two" values={all} onValueChange={two} />
        <Row name="Other" values={all} syncKey="another" />
      </>,
    );
    await user.click(tab("Two", "Svelte"));
    expect([chosen("One"), chosen("Two"), chosen("Other")]).toEqual(["Svelte", "Svelte", "React"]);
    expect(screen.getByText("One with Svelte")).toBeVisible();
    expect(tab("Two", "Svelte")).toHaveFocus();
    expect(two).toHaveBeenCalledTimes(1);
    expect(two.mock.calls[0]?.[0]).toBe("Svelte");
    expect(one).not.toHaveBeenCalled();
    await user.keyboard("{ArrowLeft}");
    expect([chosen("One"), chosen("Two")]).toEqual(["Vue", "Vue"]);
  });

  it("leaves everything as it is when the app says no", async () => {
    render(
      <>
        <Row name="One" values={all} onValueChange={(_, details) => details.cancel()} />
        <Row name="Two" values={all} />
      </>,
    );
    await userEvent.click(tab("One", "Vue"));
    expect([chosen("One"), chosen("Two")]).toEqual(["React", "React"]);
  });

  it("keeps what a set shows that doesn't have the choice, and doesn't store it", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Row name="All" values={all} />
        <Row name="Some" values={["Vue", "React"]} />
      </>,
    );
    await user.click(tab("All", "React"));
    await user.click(tab("All", "Vue"));
    await user.click(tab("All", "Svelte"));
    expect([chosen("All"), chosen("Some")]).toEqual(["Svelte", "Vue"]);
    await waitFor(() => expect(localStorage.getItem(`glowyx-${key}`)).toContain("Svelte"));
    await user.click(tab("All", "React"));
    expect([chosen("All"), chosen("Some")]).toEqual(["React", "React"]);
  });

  it("starts with what was chosen before, also in a set that comes later", async () => {
    remember("Vue");
    const { rerender } = render(<Row name="One" values={all} />);
    expect(chosen("One")).toBe("Vue");
    rerender(
      <>
        <Row name="One" values={all} />
        <Row name="Later" values={all} />
      </>,
    );
    expect(chosen("Later")).toBe("Vue");
  });

  it("ignores what no set knows, or what isn't a name", () => {
    remember("Angular");
    const { unmount } = render(<Row name="One" values={all} fallback="Vue" />);
    expect(chosen("One")).toBe("Vue");
    unmount();
    key += "-b";
    remember({ name: "Vue" });
    render(<Row name="One" values={all} />);
    expect(chosen("One")).toBe("React");
  });

  it("draws the fallback on a server, and takes up the choice after hydration", async () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    remember("Svelte");
    const set = <Row name="One" values={all} fallback="Vue" />;
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(set);
    expect(host.querySelector("[role=tab][aria-selected=true]")).toHaveTextContent("Vue");
    const root = await act(async () => hydrateRoot(host, set));
    expect(chosen("One")).toBe("Svelte");
    expect(complaint).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });

  it("follows another window", async () => {
    render(<Row name="One" values={all} />);
    remember("Vue");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: `glowyx-${key}` }));
    });
    expect(chosen("One")).toBe("Vue");
  });

  it("stays in step for this visit when the storage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Forbidden");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Forbidden");
    });
    render(
      <>
        <Row name="One" values={all} />
        <Row name="Two" values={all} />
      </>,
    );
    await userEvent.click(tab("One", "Vue"));
    expect([chosen("One"), chosen("Two")]).toEqual(["Vue", "Vue"]);
  });

  it("keeps them together without storing anything", async () => {
    const write = vi.spyOn(Storage.prototype, "setItem");
    const sets = (
      <>
        <Row name="One" values={all} store={false} />
        <Row name="Two" values={all} store={false} />
      </>
    );
    const { unmount } = render(sets);
    await userEvent.click(tab("One", "Vue"));
    expect([chosen("One"), chosen("Two")]).toEqual(["Vue", "Vue"]);
    // Whatever has yet to be written is written now.
    window.dispatchEvent(new Event("pagehide"));
    expect(write.mock.calls.filter(([name]) => name.includes(key))).toEqual([]);
    expect(document.cookie).not.toContain(key);
    unmount();
    // Another page of the app, and still the same visit.
    render(<Row name="Three" values={all} store={false} />);
    await waitFor(() => expect(chosen("Three")).toBe("Vue"));
  });

  it("stores it for the tab of the browser, or in a cookie", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Row name="One" values={all} store="session" />);
    await user.click(tab("One", "Vue"));
    await waitFor(() => expect(sessionStorage.getItem(`glowyx-${key}`)).toContain("Vue"));
    expect(localStorage.length).toBe(0);
    unmount();
    render(<Row name="One" values={all} store="cookie" />);
    await user.click(tab("One", "Svelte"));
    await waitFor(() => expect(document.cookie).toContain("Svelte"));
  });

  it("goes together with a Command Snippet under the same key", async () => {
    render(
      <>
        <Row name="One" values={["npm", "pnpm"]} />
        <CommandSnippet packages="a" syncKey={key} labels={{ tabs: "Snippet" }} />
      </>,
    );
    await userEvent.click(tab("Snippet", "pnpm"));
    expect(chosen("One")).toBe("pnpm");
    await userEvent.click(tab("One", "npm"));
    expect(chosen("Snippet")).toBe("npm");
  });

  it("goes back to the fallback when its tab is taken away", async () => {
    const { rerender } = render(<Row name="One" values={all} fallback="Vue" />);
    await userEvent.click(tab("One", "Svelte"));
    rerender(<Row name="One" values={["React", "Vue"]} fallback="Vue" />);
    expect(chosen("One")).toBe("Vue");
    rerender(<Row name="One" values={all} fallback="Vue" />);
    expect(chosen("One")).toBe("Svelte");
  });

  it("says in development that a pressed tab is missing in values", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <TabsSync syncKey={key} values={["React"]}>
        <TabsList aria-label="One">
          <TabsTrigger value="React">React</TabsTrigger>
          <TabsTrigger value="Vue">Vue</TabsTrigger>
        </TabsList>
      </TabsSync>,
    );
    await userEvent.click(tab("One", "Vue"));
    expect(said).toHaveBeenCalledWith(expect.stringContaining('"Vue"'));
  });

  it("passes on its ref, its class and the rest, and has no violations", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <TabsSync ref={ref} syncKey={key} values={["a"]} className="gap-1" id="set" dir="ltr">
        <TabsList aria-label="One">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Text</TabsContent>
      </TabsSync>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toHaveAttribute("id", "set");
    expect(ref.current).toHaveClass("gap-1");
    expect(ref.current).not.toHaveClass("gap-3");
    await expectNoA11yViolations(container);
  });
});
