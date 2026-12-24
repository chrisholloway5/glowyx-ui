import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { triggerIntersection } from "../../../test/observers.js";
import { LoadMore, type LoadMoreProps } from "./load-more.js";

type Fetch = (signal: AbortSignal) => Promise<unknown>;

/** A list that gets `step` more with each answer, up to `total`. */
function List({
  start = 2,
  step = 2,
  total = 6,
  fetch = async () => {},
  ...props
}: Partial<LoadMoreProps> & { start?: number; step?: number; total?: number; fetch?: Fetch }) {
  const [count, setCount] = useState(start);
  return (
    <>
      <ul>
        {Array.from({ length: count }, (_, i) => `Entry ${i + 1}`).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <LoadMore
        data-testid="more"
        onLoadMore={async ({ signal }) => {
          await fetch(signal);
          if (!signal.aborted) setCount((count) => Math.min(total, count + step));
        }}
        hasMore={count < total}
        loaded={count}
        total={total}
        {...props}
      />
    </>
  );
}

const entries = () => screen.queryAllByRole("listitem").length;
const button = () => screen.getByRole("button");
const comeNear = (near = true) => act(() => triggerIntersection(screen.getByTestId("more"), near));
/** Long enough for it to look again by itself. */
const wait = (ms = 120) => act(() => new Promise((done) => setTimeout(done, ms)));

/** A promise that is settled by hand. */
function later() {
  let resolve = () => {};
  let reject = (_error: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

describe("LoadMore", () => {
  it("loads with a press until all is there, and then says so", async () => {
    const user = userEvent.setup();
    render(<List />);
    expect(button()).toHaveAccessibleName("Load more");
    await user.click(button());
    await waitFor(() => expect(entries()).toBe(4));
    await waitFor(() => expect(button()).toHaveAccessibleName("Load more"));
    await user.click(button());
    expect(await screen.findByText("That's everything")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
    expect(entries()).toBe(6);
  });

  it("sends one request however often it is pressed, and keeps the focus meanwhile", async () => {
    const user = userEvent.setup();
    const answer = later();
    const fetch = vi.fn(() => answer.promise);
    render(<List fetch={fetch} />);
    await user.dblClick(button());
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAccessibleName("Loading");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveFocus();
    await act(async () => answer.resolve());
    await waitFor(() => expect(button()).toHaveAccessibleName("Load more"));
    expect(button()).toHaveFocus();
  });

  it("moves the focus to the first new entry after a key, for as long as it stays there", async () => {
    const user = userEvent.setup();
    render(<List />);
    await user.tab();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByText("Entry 3")).toHaveFocus());
    await user.tab();
    expect(screen.getByText("Entry 3")).not.toHaveAttribute("tabindex");
  });

  it("doesn't lose the focus with the button of the last page, nor take it from elsewhere", async () => {
    const user = userEvent.setup();
    const answer = later();
    const { unmount } = render(<List start={4} />);
    await user.click(button());
    await waitFor(() => expect(screen.getByText("Entry 5")).toHaveFocus());
    unmount();

    render(
      <>
        <List start={4} fetch={() => answer.promise} />
        <input aria-label="Search" />
      </>,
    );
    screen.getByRole("button").focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("textbox"));
    await act(async () => answer.resolve());
    await screen.findByText("That's everything");
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("offers another try after an error, and takes the entries as they are", async () => {
    const user = userEvent.setup();
    const fetch = vi.fn<Fetch>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(0);
    render(
      <List fetch={fetch} labels={{ error: (error) => `Failed: ${(error as Error).message}` }} />,
    );
    await user.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed: offline");
    expect(entries()).toBe(2);
    expect(button()).toHaveAccessibleName("Try again");
    await user.click(button());
    await waitFor(() => expect(entries()).toBe(4));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("takes loading and an error from elsewhere", async () => {
    const fetch = vi.fn(async () => {});
    const { rerender } = render(<List loading auto fetch={fetch} />);
    comeNear();
    await wait();
    expect(button()).toHaveAccessibleName("Loading");
    rerender(<List error={new Error("no")} auto fetch={fetch} />);
    await wait();
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't load.");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("tells screen readers how many came", async () => {
    const user = userEvent.setup();
    render(<List />);
    await user.click(button());
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("2 more loaded, 4 of 6"),
    );
  });

  describe("auto", () => {
    it("goes on while the end stays near, one request at a time", async () => {
      const fetch = vi.fn(async () => {});
      render(
        <StrictMode>
          <List auto total={8} fetch={fetch} />
        </StrictMode>,
      );
      await wait();
      expect(fetch).not.toHaveBeenCalled();
      comeNear();
      comeNear(false);
      comeNear();
      await waitFor(() => expect(entries()).toBe(8));
      expect(fetch).toHaveBeenCalledTimes(3);
    });

    it("waits once the end is far away again", async () => {
      const answer = later();
      render(<List auto fetch={() => answer.promise} />);
      comeNear();
      await waitFor(() => expect(button()).toHaveAccessibleName("Loading"));
      comeNear(false);
      await act(async () => answer.resolve());
      await wait();
      expect(entries()).toBe(4);
    });

    it("as a number leaves the rest to the button, and counts anew for another list", async () => {
      const { rerender } = render(<List auto={1} total={20} resetKey="a" />);
      comeNear();
      await waitFor(() => expect(entries()).toBe(4));
      await wait();
      expect(entries()).toBe(4);
      expect(button()).toHaveAccessibleName("Load more");
      rerender(<List auto={1} total={20} resetKey="b" />);
      await waitFor(() => expect(entries()).toBe(6));
    });

    it("stops after an error, until someone presses", async () => {
      const user = userEvent.setup();
      const fetch = vi.fn<Fetch>().mockRejectedValueOnce(new Error("500")).mockResolvedValue(0);
      render(<List auto fetch={fetch} />);
      comeNear();
      await screen.findByRole("alert");
      await wait();
      expect(fetch).toHaveBeenCalledTimes(1);
      await user.click(button());
      await waitFor(() => expect(entries()).toBe(6));
    });

    it("stops after two answers that bring nothing", async () => {
      const fetch = vi.fn(async () => {});
      render(<List auto step={0} fetch={fetch} />);
      comeNear();
      await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2), { timeout: 2000 });
      await wait(500);
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(button()).toHaveAccessibleName("Load more");
    });
  });

  it("aborts and forgets a request of the list before", async () => {
    const user = userEvent.setup();
    const old = later();
    const signals: AbortSignal[] = [];
    const fetch = (signal: AbortSignal) => {
      signals.push(signal);
      // Only the second is answered: the first comes too late, and the third is still under way at the end.
      if (signals.length === 2) return Promise.resolve();
      return signals.length === 1 ? old.promise : later().promise;
    };
    const { rerender, unmount } = render(<List fetch={fetch} resetKey="all" />);
    await user.click(button());
    rerender(<List fetch={fetch} resetKey="open" />);
    expect(signals[0]?.aborted).toBe(true);
    expect(button()).toHaveAccessibleName("Load more");
    await user.click(button());
    await act(async () => old.reject(new Error("late")));
    await waitFor(() => expect(entries()).toBe(4));
    expect(screen.queryByRole("alert")).toBeNull();
    await waitFor(() => expect(button()).toHaveAccessibleName("Load more"));
    await user.click(button());
    unmount();
    expect(signals[2]?.aborted).toBe(true);
  });

  it("gives its props and ref to the root", () => {
    const ref = createRef<HTMLElement>();
    render(<LoadMore ref={ref} onLoadMore={async () => {}} hasMore className="py-0" />);
    expect(ref.current).toHaveClass("py-0");
    expect(ref.current).not.toHaveClass("py-4");
    expect(ref.current).toHaveAttribute("data-state", "default");
  });

  it("draws nothing for an empty list, and no end with null", () => {
    const { container, rerender } = render(
      <LoadMore onLoadMore={async () => {}} hasMore={false} loaded={0} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<LoadMore onLoadMore={async () => {}} hasMore={false} labels={{ end: null }} />);
    expect(container).toHaveTextContent(/^$/);
  });

  it("shows how far it is", async () => {
    const { container, rerender } = render(<List variant="progress" start={3} total={12} />);
    expect(screen.getByText("3 of 12")).toBeVisible();
    expect(container.querySelector("[data-slot=load-more-bar]")).toHaveStyle({ width: "25%" });
    rerender(<LoadMore onLoadMore={async () => {}} hasMore variant="progress" loaded={40} />);
    expect(screen.getByText("40 loaded")).toBeVisible();
    expect(container.querySelector("[data-slot=load-more-track]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("is a link to the next page before the script runs, and a button then", () => {
    const more = <LoadMore onLoadMore={async () => {}} hasMore href="?page=2" />;
    const html = renderToString(more);
    expect(html).toMatch(/<a [^>]*href="\?page=2"/);
    expect(html).not.toContain("<button");
    render(more);
    expect(button()).toHaveAccessibleName("Load more");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
