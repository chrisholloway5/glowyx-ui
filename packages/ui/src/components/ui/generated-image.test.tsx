import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GeneratedImage, GeneratedImageActions, GeneratedImageGroup } from "./generated-image.js";

/** The pictures the browser was asked to decode, by address. */
let asked: Map<string, { ready: () => void; fail: () => void }>;

beforeEach(() => {
  asked = new Map();
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      decode() {
        return new Promise<void>((resolve, reject) => {
          asked.set(this.src, { ready: resolve, fail: () => reject(new Error("broken")) });
        });
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const arrive = (src: string) => act(async () => asked.get(src)?.ready());
const break_ = (src: string) => act(async () => asked.get(src)?.fail());
const slot = (name: string) => document.querySelector(`[data-slot=generated-image${name}]`);
const drawn = () => [...document.querySelectorAll("img")].map((image) => image.getAttribute("src"));
const alt = "A paper boat on a lake";
const spoken = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((one) => one.textContent).join("");

describe("GeneratedImage", () => {
  it("is finished in the server's HTML, without an entrance", () => {
    const html = renderToString(<GeneratedImage src="/boat.png" alt={alt} />);
    expect(html).toContain('src="/boat.png"');
    expect(html).not.toContain('data-enter="');
    expect(html).not.toContain('data-slot="generated-image-waiting"');
  });

  it("keeps the shape that was promised from waiting to finished", async () => {
    const { rerender } = render(<GeneratedImage status="pending" alt={alt} ratio={1.5} />);
    const tile = slot("") as HTMLElement;
    const shape = () => tile.style.getPropertyValue("--glowyx-generated-image-ratio");
    expect(shape()).toBe("1.5");
    expect(tile).toHaveClass("aspect-(--glowyx-generated-image-ratio)");
    rerender(<GeneratedImage status="done" src="/boat.png" alt={alt} ratio={1.5} />);
    await arrive("/boat.png");
    expect(shape()).toBe("1.5");
    expect(screen.getByRole("img", { name: alt })).toHaveClass("object-contain", "absolute");
  });

  it("shows the last one when it can be drawn, and takes the wait away over it", async () => {
    const { rerender } = render(<GeneratedImage status="running" alt={alt} />);
    expect(slot("-status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Making a picture")).toBeInTheDocument();
    rerender(<GeneratedImage status="done" src="/boat.png" alt={alt} />);
    // Its address is known, and nothing of it is there.
    expect(drawn()).toEqual([]);
    expect(slot("-status")).toHaveAttribute("aria-busy", "true");
    await arrive("/boat.png");
    expect(drawn()).toEqual(["/boat.png"]);
    expect(screen.getByRole("img", { name: alt })).toHaveAttribute("data-enter", "final");
    expect(slot("-waiting")).toHaveAttribute("data-leaving");
    await waitFor(() => expect(slot("-waiting")).toBeNull());
  });

  it("keeps the old version until the new one is decoded, and under it while that comes in", async () => {
    const { rerender } = render(<GeneratedImage status="running" previewSrc="/1.png" alt={alt} />);
    expect(drawn()).toEqual(["/1.png"]);
    rerender(<GeneratedImage status="running" previewSrc="/2.png" alt={alt} />);
    expect(drawn()).toEqual(["/1.png"]);
    await arrive("/2.png");
    expect(drawn()).toEqual(["/1.png", "/2.png"]);
    // Only one of them is there for a screen reader.
    expect(screen.getAllByRole("img")).toHaveLength(1);
    await waitFor(() => expect(drawn()).toEqual(["/2.png"]));
  });

  it("drops a version that a newer one has overtaken", async () => {
    const { rerender } = render(<GeneratedImage status="running" previewSrc="/1.png" alt={alt} />);
    rerender(<GeneratedImage status="running" previewSrc="/2.png" alt={alt} />);
    rerender(<GeneratedImage status="done" src="/3.png" alt={alt} />);
    await arrive("/3.png");
    await arrive("/2.png");
    await waitFor(() => expect(drawn()).toEqual(["/3.png"]));
  });

  it("says once that it is made and once that it is there", async () => {
    const { rerender } = render(<GeneratedImage status="pending" alt={alt} />);
    rerender(<GeneratedImage status="running" progress={10} alt={alt} />);
    await waitFor(() => expect(spoken()).not.toBe(""));
    // A screen reader keeps quiet about what is said inside something busy.
    expect(document.querySelector("[data-slot=announcer]")?.closest("[aria-busy=true]")).toBeNull();
    rerender(<GeneratedImage status="done" src="/boat.png" alt={alt} />);
    await arrive("/boat.png");
    await waitFor(() => expect(spoken()).toBe("The picture is ready"));
  });

  it("shows how far it is", () => {
    const { rerender } = render(
      <GeneratedImage status="running" progress={42.4} alt={alt} locale="en-US" />,
    );
    const bar = screen.getByRole("progressbar", { name: "Making a picture" });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(screen.getByText("42%")).toBeInTheDocument();
    rerender(<GeneratedImage status="running" alt={alt} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("says why there is none, and keeps the focus when it is tried again", async () => {
    const retry = vi.fn();
    render(<GeneratedImage status="error" alt={alt} error="Too many at once." onRetry={retry} />);
    expect(screen.getByText("Too many at once.")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(slot("")).toHaveFocus();
  });

  it("shows no broken picture", async () => {
    const { rerender } = render(<GeneratedImage src="/gone.png" alt={alt} />);
    fireEvent.error(screen.getByRole("img", { name: alt }));
    expect(screen.getByText("The picture couldn’t be loaded.")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
    rerender(<GeneratedImage src="/new.png" alt={alt} />);
    await arrive("/new.png");
    expect(drawn()).toEqual(["/new.png"]);
    rerender(<GeneratedImage status="running" previewSrc="/bad.png" alt={alt} />);
    await break_("/bad.png");
    // A rough one that is broken is no failure: the last one is still to come.
    expect(screen.getByText("Making a picture")).toBeInTheDocument();
  });

  it("shows a picture that couldn't be loaded once it can, under the same address", async () => {
    const { rerender } = render(<GeneratedImage src="/late.png" alt={alt} />);
    fireEvent.error(screen.getByRole("img", { name: alt }));
    rerender(<GeneratedImage status="running" src="/late.png" alt={alt} />);
    rerender(<GeneratedImage src="/late.png" alt={alt} />);
    expect(screen.queryByText("The picture couldn’t be loaded.")).toBeNull();
    await arrive("/late.png");
    expect(screen.getByRole("img", { name: alt })).toHaveAttribute("src", "/late.png");
  });

  it("is no link while there is nothing to open", async () => {
    const { rerender } = render(<GeneratedImage status="running" alt={alt} href="/large" />);
    expect(screen.queryByRole("link")).toBeNull();
    rerender(<GeneratedImage status="running" previewSrc="/1.png" alt={alt} href="/large" />);
    await arrive("/1.png");
    expect(screen.getByRole("link", { name: alt })).toBeInTheDocument();
  });

  it("offers the prompt as a description and opens large", () => {
    const { rerender } = render(
      <GeneratedImage src="/boat.png" alt={alt} prompt="boat, dawn" href="/large" />,
    );
    expect(screen.getByRole("img", { name: alt })).toHaveAccessibleDescription("boat, dawn");
    expect(screen.getByRole("link", { name: alt })).toHaveAttribute("href", "/large");
    const open = vi.fn();
    rerender(
      <GeneratedImage src="/boat.png" alt={alt} render={<button type="button" onClick={open} />} />,
    );
    fireEvent.click(screen.getByRole("button", { name: alt }));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe("GeneratedImageActions", () => {
  it("shows once the picture is there, and downloads it by way of a blob", async () => {
    const clicked: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(`${this.download} ${this.href}`);
    });
    const png = new Blob(["x"], { type: "image/png" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, blob: async () => png })),
    );
    URL.createObjectURL = () => "blob:made";
    const use = vi.fn();
    const actions = <GeneratedImageActions fileName="boat" onUse={use} />;
    const { rerender } = render(
      <GeneratedImage status="running" alt={alt}>
        {actions}
      </GeneratedImage>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    rerender(
      <GeneratedImage src="/boat.png" alt={alt}>
        {actions}
      </GeneratedImage>,
    );
    await arrive("/boat.png");
    const group = screen.getByRole("group", { name: alt });
    await userEvent.click(within(group).getByRole("button", { name: "Download" }));
    expect(clicked).toEqual(["boat.png blob:made"]);
    await userEvent.click(within(group).getByRole("button", { name: "Use as a start" }));
    expect(use).toHaveBeenCalledTimes(1);

    // Another site may keep it to itself.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("blocked");
      }),
    );
    await userEvent.click(within(group).getByRole("button", { name: "Download" }));
    expect(clicked[1]).toMatch(/^boat .*\/boat\.png$/);
  });

  it("downloads nothing from an address that runs a script", async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("blocked")));
    const src = "java\nscript:alert(1)";
    render(
      <GeneratedImage src={src} alt={alt}>
        <GeneratedImageActions fileName="boat" />
      </GeneratedImage>,
    );
    await arrive(src);
    await userEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(click).not.toHaveBeenCalled();
  });
});

it("keeps the focus with the picture when another one is made in its place", async () => {
  const tile = (status: "done" | "running") => (
    <GeneratedImage status={status} src="/boat.png" alt={alt}>
      <GeneratedImageActions onRegenerate={() => rerender(tile("running"))} />
    </GeneratedImage>
  );
  const { rerender } = render(tile("done"));
  await userEvent.click(screen.getByRole("button", { name: "Make another" }));
  expect(screen.queryByRole("button")).toBeNull();
  expect(slot("")).toHaveFocus();
});

describe("GeneratedImageGroup", () => {
  it("keeps a place for each that was asked for", () => {
    render(
      <GeneratedImageGroup count={4}>
        <GeneratedImage src="/1.png" alt="One" />
      </GeneratedImageGroup>,
    );
    expect(screen.getByRole("group", { name: "Pictures" })).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot=generated-image]")).toHaveLength(4);
  });

  it("lets one be chosen of those that are there", async () => {
    const change = vi.fn();
    render(
      <GeneratedImageGroup onValueChange={change} label="Versions">
        <GeneratedImage src="/1.png" alt="One" value="1" />
        <GeneratedImage src="/2.png" alt="Two" value="2" />
        <GeneratedImage status="error" alt="Three" value="3" onRetry={() => {}} />
        <GeneratedImage status="running" alt="Four" value="4" />
      </GeneratedImageGroup>,
    );
    const group = screen.getByRole("radiogroup", { name: "Versions" });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((radio) => radio.getAttribute("aria-label"))).toEqual(["One", "Two"]);
    // One that failed keeps its place, and the way to try again.
    expect(within(group).getByRole("button", { name: "Try again" })).toBeInTheDocument();
    await userEvent.click(radios[1] as HTMLElement);
    expect(change).toHaveBeenLastCalledWith("2");
    expect(radios[1]).toBeChecked();
    await userEvent.keyboard("{ArrowUp}");
    expect(change).toHaveBeenLastCalledWith("1");
  });

  it("chooses nothing with the arrow keys on a button over a picture", async () => {
    const change = vi.fn();
    render(
      <GeneratedImageGroup defaultValue="1" onValueChange={change}>
        <GeneratedImage src="/1.png" alt="One" value="1">
          <GeneratedImageActions onUse={() => {}} />
        </GeneratedImage>
        <GeneratedImage src="/2.png" alt="Two" value="2" />
      </GeneratedImageGroup>,
    );
    const button = screen.getByRole("button", { name: "Download" });
    act(() => button.focus());
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(button).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
  });

  it("says once for all that they are ready", async () => {
    const group = (first: "running" | "done", second: "running" | "error") => (
      <GeneratedImageGroup>
        <GeneratedImage status={first} src="/1.png" alt="One" />
        <GeneratedImage status={second} alt="Two" />
      </GeneratedImageGroup>
    );
    const { rerender } = render(group("running", "running"));
    await waitFor(() => expect(spoken()).toBe("Making 2 pictures"));
    rerender(group("done", "running"));
    await arrive("/1.png");
    expect(spoken()).toBe("Making 2 pictures");
    rerender(group("done", "error"));
    await waitFor(() => expect(spoken()).toBe("1 of 2 pictures are ready"));
  });
});
