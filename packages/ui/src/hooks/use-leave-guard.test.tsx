import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type LeaveRouter, type UseLeaveGuardOptions, useLeaveGuard } from "./use-leave-guard.js";

/** What the page would have gone to. jsdom goes nowhere, so the last listener notes it. */
let went: string[] = [];
const note = (event: MouseEvent) => {
  const link = (event.target as Element).closest?.("a");
  if (!link || event.defaultPrevented) return;
  event.preventDefault();
  went.push(link.getAttribute("href") ?? "");
};
beforeEach(() => {
  went = [];
  window.addEventListener("click", note);
});
afterEach(() => {
  window.removeEventListener("click", note);
  vi.restoreAllMocks();
});

interface FormProps extends UseLeaveGuardOptions {
  dirty?: boolean;
  onClick?: () => void;
}

function Form({ dirty = true, onClick, ...options }: FormProps) {
  const [when, setWhen] = useState(dirty);
  const [linked, setLinked] = useState(true);
  const { blocked, proceed, stay } = useLeaveGuard(when, options);
  return (
    <>
      {linked && (
        // biome-ignore lint/a11y/useValidAnchor: a link of a router has a handler of its own
        <a href="/orders?page=2#top" onClick={onClick}>
          <span>Orders</span>
        </a>
      )}
      <output>{blocked ? `Leave for ${blocked.to}?` : "Here"}</output>
      <button type="button" onClick={proceed}>
        Leave
      </button>
      <button type="button" onClick={stay}>
        Stay
      </button>
      <button type="button" onClick={() => setWhen(false)}>
        Save
      </button>
      <button type="button" onClick={() => setLinked(false)}>
        Unlink
      </button>
      <button
        type="button"
        onClick={() => {
          options.router?.push("/orders");
          setWhen(false);
        }}
      >
        Save and go
      </button>
    </>
  );
}

const show = (props: FormProps = {}) =>
  render(
    <StrictMode>
      <Form {...props} />
    </StrictMode>,
  );
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const link = () => screen.getByRole("link");
const says = (text: string) => expect(screen.getByRole("status")).toHaveTextContent(text);
const leaving = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

/** A router that can hold back what it was told to do. */
function blockingRouter() {
  let ask: ((to: string, goOn?: () => void) => boolean) | undefined;
  const visited: string[] = [];
  const go = (to: string, goOn?: () => void) => {
    if (!ask?.(to, goOn)) visited.push(to);
  };
  const router = {
    push: vi.fn((to: string) => go(to)),
    block: vi.fn((callback: NonNullable<typeof ask>) => {
      ask = callback;
      return () => {
        ask = undefined;
      };
    }),
  } satisfies LeaveRouter;
  return { router, visited, go, asked: () => ask !== undefined };
}

describe("a click on a link", () => {
  it("is held, and goes on with proceed as if it were pressed only then", () => {
    const onClick = vi.fn();
    show({ onClick });
    fireEvent.click(screen.getByText("Orders"));
    says("Leave for /orders?page=2#top?");
    expect(onClick).not.toHaveBeenCalled();
    press("Leave");
    says("Here");
    expect(went).toEqual(["/orders?page=2#top"]);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is dropped with stay, and the next one is held again", () => {
    show();
    fireEvent.click(link());
    press("Stay");
    says("Here");
    press("Leave");
    expect(went).toEqual([]);
    fireEvent.click(link());
    says("Leave for");
  });

  it("goes through while nothing would be lost, and with links: false", () => {
    const { unmount } = show({ dirty: false });
    fireEvent.click(link());
    unmount();
    show({ links: false });
    fireEvent.click(link());
    says("Here");
    expect(went).toHaveLength(2);
  });

  it("moves the focus to the link, where a dialog gives it back to", () => {
    show();
    fireEvent.click(link());
    expect(link()).toHaveFocus();
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Cmd", { metaKey: true }],
    ["Shift", { shiftKey: true }],
    ["Alt", { altKey: true }],
    ["the middle button", { button: 1 }],
  ])("isn't held with %s", (_, init) => {
    show();
    fireEvent.click(link(), init);
    says("Here");
  });

  it.each([
    ["to another tab", { href: "/orders", target: "_blank" }],
    ["to a download", { href: "/orders.csv", download: "" }],
    ["to a place on this page", { href: "#total" }],
    ["to the top of this page", { href: "#" }],
    ["to a mail program", { href: "mailto:help@example.com" }],
    ["without an address", {}],
    ["in a text that is being written", { href: "/orders", contenteditable: "true" }],
  ])("isn't held %s", (_, attributes) => {
    show();
    const other = document.body.appendChild(document.createElement("a"));
    for (const [name, value] of Object.entries(attributes)) other.setAttribute(name, value);
    // jsdom doesn't know it.
    Object.assign(other, { isContentEditable: "contenteditable" in attributes });
    fireEvent.click(other);
    other.remove();
    says("Here");
  });

  it("is held to another site too, with its whole address", () => {
    show();
    const other = document.body.appendChild(document.createElement("a"));
    other.href = "https://example.com/help";
    fireEvent.click(other);
    other.remove();
    says("Leave for https://example.com/help?");
  });

  it("isn't held where allow says that the work is kept", () => {
    const allow = vi.fn((to: string) => to.startsWith("/orders"));
    show({ allow });
    fireEvent.click(link());
    says("Here");
    expect(allow).toHaveBeenCalledWith("/orders?page=2#top");
    expect(went).toHaveLength(1);
  });

  it("goes on by the router when the link is gone by then", () => {
    const router = { push: vi.fn() };
    show({ router });
    fireEvent.click(link());
    press("Unlink");
    press("Leave");
    expect(router.push).toHaveBeenCalledWith("/orders?page=2#top");
  });

  it("is asked about once by each of two forms", () => {
    render(
      <>
        <Form />
        <div data-testid="second">
          <Form />
        </div>
      </>,
    );
    const [first, second] = screen.getAllByRole("status");
    const [leaveFirst, leaveSecond] = screen.getAllByRole("button", { name: "Leave" });
    fireEvent.click(screen.getAllByRole("link")[0] as HTMLElement);
    expect(first).toHaveTextContent("Leave for");
    expect(second).toHaveTextContent("Here");
    fireEvent.click(leaveFirst as HTMLElement);
    expect(first).toHaveTextContent("Here");
    expect(second).toHaveTextContent("Leave for");
    fireEvent.click(leaveSecond as HTMLElement);
    expect(went).toHaveLength(1);
  });
});

it("goes on by itself once there is nothing to lose any more, and only once", () => {
  show();
  fireEvent.click(link());
  press("Save");
  says("Here");
  expect(went).toHaveLength(1);
  press("Leave");
  expect(went).toHaveLength(1);
});

it("tells of each attempt that is held", () => {
  const onAttempt = vi.fn();
  show({ onAttempt });
  fireEvent.click(link());
  expect(onAttempt).toHaveBeenCalledTimes(1);
  expect(onAttempt).toHaveBeenCalledWith("/orders?page=2#top");
});

describe("closing the tab", () => {
  it("is asked about only while something would be lost", () => {
    const add = vi.spyOn(window, "addEventListener");
    const listens = () => add.mock.calls.some(([type]) => type === "beforeunload");
    const { unmount } = show({ dirty: false });
    expect(listens()).toBe(false);
    unmount();
    show();
    expect(listens()).toBe(true);
    expect(leaving()).toBe(true);
    press("Save");
    expect(leaving()).toBe(false);
  });

  it("isn't asked about with unload: false, or right after proceed", () => {
    const { unmount } = show({ unload: false });
    expect(leaving()).toBe(false);
    unmount();
    vi.useFakeTimers({ toFake: ["performance"] });
    show();
    fireEvent.click(link());
    press("Leave");
    expect(leaving()).toBe(false);
    // Nobody left after all, such as without a network.
    vi.advanceTimersByTime(2000);
    expect(leaving()).toBe(true);
    vi.useRealTimers();
  });
});

describe("a router that can block", () => {
  it("is asked, held back, and let go", () => {
    const { router, visited, go } = blockingRouter();
    show({ router });
    act(() => go("/cart"));
    says("Leave for /cart?");
    press("Leave");
    expect(visited).toEqual(["/cart"]);
  });

  it("goes on in its own way when it has one, such as a step back", () => {
    const { router, go } = blockingRouter();
    const goOn = vi.fn();
    show({ router });
    act(() => go("/cart", goOn));
    press("Leave");
    expect(goOn).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("asks nothing when a handler saves and leaves in one go", () => {
    const { router, visited } = blockingRouter();
    const onAttempt = vi.fn();
    show({ router, onAttempt });
    press("Save and go");
    says("Here");
    expect(visited).toEqual(["/orders"]);
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("is let go when nothing would be lost, and with the component", () => {
    const { router, asked } = blockingRouter();
    const { unmount } = show({ router });
    expect(asked()).toBe(true);
    press("Save");
    expect(asked()).toBe(false);
    unmount();
    const other = blockingRouter();
    const second = show({ router: other.router });
    expect(other.asked()).toBe(true);
    second.unmount();
    expect(other.asked()).toBe(false);
  });
});

it("renders on a server", () => {
  expect(renderToString(<Form />)).toContain("Here");
});
