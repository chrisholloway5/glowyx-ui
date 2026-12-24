import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  LoadState,
  LoadStateEmpty,
  LoadStateError,
  LoadStateLoading,
  type LoadStateProps,
} from "./load-state.js";

const NOW = new Date(2026, 11, 24, 14, 32).getTime();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const area = () => screen.getByRole("group", { name: "Orders" });
const slot = (name: string) => document.querySelector(`[data-slot=load-state-${name}]`);
const retry = () => screen.getByRole("button", { name: "Try again" });

/** What is said, one entry for each time. */
function listen() {
  const said: string[] = [];
  const region = screen.getByRole("status");
  new MutationObserver(() => {
    if (region.textContent) said.push(region.textContent);
  }).observe(region, { childList: true, characterData: true, subtree: true });
  return said;
}

function setup(first: Partial<LoadStateProps> = {}) {
  const ui = (props: Partial<LoadStateProps>) => (
    <StrictMode>
      <LoadState label="Orders" status="pending" locale="en-US" {...props}>
        {"children" in props ? props.children : <p>Order 1042</p>}
      </LoadState>
    </StrictMode>
  );
  const { rerender } = render(ui(first));
  return { show: (props: Partial<LoadStateProps>) => rerender(ui(props)), said: listen() };
}

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Pressed {count}
    </button>
  );
}

describe("LoadState", () => {
  it("shows no skeleton for a fast answer, and says nothing", async () => {
    const { show, said } = setup();
    expect(area()).toHaveAttribute("aria-busy", "true");
    // Its room is there already.
    expect(slot("loading")).toHaveClass("invisible");
    await wait(150);
    show({ status: "success" });
    expect(screen.getByText("Order 1042")).toBeInTheDocument();
    expect(area()).not.toHaveAttribute("aria-busy");
    await wait(3000);
    expect(said).toEqual([]);
  });

  it("shows a skeleton for a slow one, keeps it a moment, and says once that it is there", async () => {
    const { show, said } = setup();
    await wait(250);
    expect(slot("loading")).not.toHaveClass("invisible");
    expect(document.querySelectorAll("[data-slot=skeleton-row]")).toHaveLength(5);
    show({ status: "success" });
    expect(screen.queryByText("Order 1042")).toBeNull();
    await wait(400);
    expect(screen.getByText("Order 1042")).toBeInTheDocument();
    await wait(6000);
    show({ status: "success" });
    await wait(6000);
    expect(said).toEqual(["Orders loaded"]);
  });

  it.each([
    ["text", "skeleton-line", 5],
    ["rows", "skeleton-row", 5],
    ["cards", "skeleton-card", 3],
  ] as const)("draws %s, as many as asked for", (skeleton, part, usual) => {
    const { show } = setup({ skeleton });
    const count = () => document.querySelectorAll(`[data-slot=${part}]`).length;
    expect(count()).toBe(usual);
    show({ skeleton, rows: 2 });
    expect(count()).toBe(2);
  });

  it("keeps the content while it is loaded again, and says nothing about the next page", async () => {
    const { show, said } = setup({ status: "success" });
    const content = screen.getByText("Order 1042");
    show({ status: "success", refetching: true });
    expect(slot("bar")).toBeNull();
    await wait(250);
    expect(slot("bar")).toBeInTheDocument();
    expect(area()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Order 1042")).toBe(content);
    show({ status: "success", children: <p>Order 1043</p> });
    await wait(6000);
    expect(slot("bar")).toBeNull();
    expect(screen.getByText("Order 1043")).toBe(content);
    expect(said).toEqual([]);
  });

  it("keeps what was drawn last while there is no data, and doesn't ask for it", async () => {
    let data: string[] | undefined = ["Order 1042"];
    const children = () => (data as string[]).map((name) => <p key={name}>{name}</p>);
    const { show } = setup({ status: "success", children });
    data = undefined;
    show({ status: "pending", children });
    expect(screen.getByText("Order 1042")).toBeInTheDocument();
    show({ status: "error", isEmpty: true, children });
    expect(screen.getByText("Order 1042")).toBeInTheDocument();
    data = ["Order 7"];
    show({ status: "success", children });
    expect(screen.queryByText("Order 1042")).toBeNull();
    expect(screen.getByText("Order 7")).toBeInTheDocument();
  });

  it("goes back to the skeleton with keepContent={false}", async () => {
    const { show } = setup({ status: "success", keepContent: false });
    show({ status: "pending", keepContent: false });
    await wait(250);
    expect(slot("loading")).toBeInTheDocument();
    expect(screen.queryByText("Order 1042")).toBeNull();
    show({ status: "error", keepContent: false });
    await wait(400);
    expect(slot("error")).toBeInTheDocument();
  });

  it("goes back to the skeleton for a refetch too with keepContent={false}", async () => {
    const { show } = setup({ status: "success", keepContent: false });
    show({ status: "success", refetching: true, keepContent: false });
    await wait(250);
    expect(slot("loading")).toBeInTheDocument();
    expect(slot("bar")).toBeNull();
    show({ status: "success", keepContent: false });
    await wait(400);
    expect(screen.getByText("Order 1042")).toBeInTheDocument();
  });

  it("shows the error when there was nothing before, and no old content over a gap", async () => {
    const { show } = setup({ status: "success", isEmpty: true, updatedAt: NOW });
    show({ status: "error", isEmpty: true, updatedAt: NOW });
    expect(slot("stale")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent("Orders could not be loaded");
  });

  it("says that there is nothing", async () => {
    const { show, said } = setup();
    await wait(250);
    show({ status: "success", isEmpty: true });
    await wait(1000);
    expect(screen.getByRole("heading", { name: "No orders" })).toBeInTheDocument();
    // The first one was added, or came with a filter that is gone.
    show({ status: "success" });
    await wait(1000);
    show({ status: "success", isEmpty: true });
    await wait(1000);
    expect(said).toEqual(["No orders", "No orders"]);
  });

  it("says what went wrong, or that something did", async () => {
    const { show, said } = setup();
    show({ status: "error" });
    await wait(1000);
    expect(screen.getByRole("heading")).toHaveTextContent("Orders could not be loaded");
    expect(screen.getByText("Something went wrong.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    show({ status: "error", error: new Error("The server is busy.") });
    expect(screen.getByText("The server is busy.")).toBeInTheDocument();
    show({ status: "error", error: "Too many requests." });
    expect(screen.getByText("Too many requests.")).toBeInTheDocument();
    await wait(1000);
    // Also after a fast answer: it isn't what anybody expects.
    expect(said).toEqual(["Orders could not be loaded"]);
  });

  it("says nothing of what was there from the start", async () => {
    const { said } = setup({ status: "error" });
    await wait(3000);
    expect(said).toEqual([]);
  });

  it("shows a new try on the button, keeps the error, and says it again when it fails again", async () => {
    const onRetry = vi.fn();
    const { show, said } = setup({ status: "error", onRetry });
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
    show({ status: "pending", onRetry });
    expect(retry()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("heading")).toHaveTextContent("Orders could not be loaded");
    await wait(1000);
    show({ status: "error", onRetry });
    expect(retry()).not.toHaveAttribute("aria-busy");
    await wait(1000);
    expect(said).toEqual(["Orders could not be loaded"]);
  });

  it("works until the promise of onRetry is settled", async () => {
    let done = () => {};
    const onRetry = () =>
      new Promise<void>((resolve) => {
        done = resolve;
      });
    setup({ status: "error", onRetry });
    fireEvent.click(retry());
    expect(retry()).toHaveAttribute("aria-busy", "true");
    await act(async () => done());
    expect(retry()).not.toHaveAttribute("aria-busy");
  });

  it("moves the focus to the area when the button goes", async () => {
    const { show } = setup({ status: "error", onRetry: () => {} });
    retry().focus();
    show({ status: "pending", onRetry: () => {} });
    expect(retry()).toHaveFocus();
    show({ status: "success" });
    expect(area()).toHaveFocus();
    act(() => area().blur());
    // A press on a text in it would focus it otherwise.
    expect(area()).not.toHaveAttribute("tabindex");
  });

  it("leaves the focus alone where it isn't in what goes, also in StrictMode", async () => {
    // biome-ignore lint/a11y/noAutofocus: it has the focus from the start
    const field = <input autoFocus aria-label="Name" />;
    const { show } = setup({ status: "success", children: field });
    expect(screen.getByRole("textbox")).toHaveFocus();
    show({ status: "error", updatedAt: NOW, children: field });
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("keeps the content when a refetch fails, and says how old it is", async () => {
    const children = <Counter />;
    const { show, said } = setup({ status: "success", children });
    fireEvent.click(screen.getByRole("button"));
    await wait(60_000);
    show({ status: "error", children, onRetry: () => {} });
    expect(screen.getByRole("button", { name: "Pressed 1" })).toBeInTheDocument();
    const text = /^Could not be refreshed\. Last updated: 2:32.PM\.$/;
    await wait(1000);
    expect(said).toEqual([expect.stringMatching(text)]);
    expect(slot("stale")).toHaveTextContent(/2:32.PM\. Try again$/);

    show({ status: "success", children });
    await wait(1000);
    expect(slot("stale")).toBeNull();
    expect(screen.getByRole("button", { name: "Pressed 1" })).toBeInTheDocument();
    expect(said[1]).toBe("Orders loaded");
  });

  it("names the day of older content", () => {
    setup({ status: "error", updatedAt: NOW - 86_400_000 });
    expect(slot("stale")).toHaveTextContent(/Last updated: Dec 23, 2026, 2:32.PM/);
  });

  it("takes parts of the caller's own, and hands the error on", async () => {
    const onRetry = vi.fn();
    const error = new Error("402");
    const children = [
      <LoadStateLoading key="1">Counting</LoadStateLoading>,
      <LoadStateEmpty key="2">All done</LoadStateEmpty>,
      <LoadStateError key="3">
        {(failure) => (
          <button type="button" onClick={failure.retry}>
            {(failure.error as Error).message} at {failure.retryAt}
          </button>
        )}
      </LoadStateError>,
      () => <p key="4">Order 1042</p>,
    ];
    const { show } = setup({ children });
    expect(slot("loading")).toHaveTextContent(/^Counting$/);
    expect(screen.queryByText("Order 1042")).toBeNull();
    show({ status: "error", error, onRetry, retryAt: 5, children });
    fireEvent.click(screen.getByRole("button", { name: "402 at 5" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    show({ status: "success", isEmpty: true, children });
    expect(slot("empty")).toHaveTextContent(/^All done$/);
    show({ status: "success", children });
    expect(slot("content")).toHaveTextContent(/^Order 1042$/);
  });

  it("speaks another language, and leaves short names alone", () => {
    const { show } = setup({
      status: "error",
      onRetry: () => {},
      labels: {
        error: (name) => `${name} konnten nicht geladen werden`,
        reason: "Etwas ist schiefgegangen.",
        retry: "Nochmal versuchen",
      },
    });
    expect(area()).toHaveTextContent(
      "Orders konnten nicht geladen werdenEtwas ist schiefgegangen.Nochmal versuchen",
    );
    show({ status: "success", isEmpty: true, label: "VAT returns" });
    expect(screen.getByRole("heading")).toHaveTextContent("No VAT returns");
  });

  it("renders on a server, also with a skeleton at once", () => {
    const html = (props: Partial<LoadStateProps>) =>
      renderToString(<LoadState status="pending" label="Orders" {...props} />);
    expect(html({})).toContain("invisible");
    expect(html({ delay: 0 })).not.toContain("invisible");
    // The server's clock is in another time zone.
    expect(html({ status: "error", updatedAt: NOW })).toContain("Could not be refreshed.");
    expect(html({ status: "error", updatedAt: NOW })).not.toContain("Last updated");
  });

  it("passes its ref, class and props on, and has no violations in any state", async () => {
    vi.useRealTimers();
    const ref = createRef<HTMLElement>();
    const { container, rerender } = render(
      <LoadState ref={ref} label="Orders" status="error" className="mt-4" id="orders" />,
    );
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("id", "orders");
    await expectNoA11yViolations(container);
    rerender(<LoadState label="Orders" status="success" refetching updatedAt={1} />);
    await expectNoA11yViolations(container);
  });

  it("says so when a part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<LoadStateEmpty />)).toThrow("LoadStateEmpty must be inside a LoadState");
  });
});
