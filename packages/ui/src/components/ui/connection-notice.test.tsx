import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ConnectionNotice, type ConnectionNoticeProps } from "./connection-notice.js";
import { Toaster, toast } from "./toast.js";

let hasNetwork = true;
let answers = true;
const ping = vi.fn(async () => answers);

beforeEach(() => {
  hasNetwork = true;
  answers = true;
  ping.mockClear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => hasNetwork);
});
afterEach(() => {
  act(() => toast.dismiss());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** In steps, since React draws at the end of each, and what it has drawn may start the next timer. */
async function pass(ms: number) {
  for (let rest = ms; rest > 0; rest -= 200) {
    await act(() => vi.advanceTimersByTimeAsync(Math.min(rest, 200)));
  }
}
const network = (on: boolean) =>
  act(async () => {
    hasNetwork = on;
    window.dispatchEvent(new Event(on ? "online" : "offline"));
  });
const notice = () => screen.queryByRole("region", { name: "Connection" });
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;

/** In a page that has been open for a while. */
async function open(props: ConnectionNoticeProps = {}) {
  const result = render(<ConnectionNotice {...props} />);
  await pass(1000);
  return result;
}

describe("ConnectionNotice", () => {
  it("draws nothing on a server and while all is well", async () => {
    expect(renderToString(<ConnectionNotice />)).not.toContain("section");
    await open({ ping });
    expect(notice()).toBeNull();
    expect(ping).not.toHaveBeenCalled();
  });

  it("passes over an outage of a second, and then says nothing about its end", async () => {
    await open();
    await network(false);
    await pass(1000);
    expect(notice()).toBeNull();
    await network(true);
    await pass(5000);
    expect(notice()).toBeNull();
    expect(said()).toBe("");
  });

  it("says once that it is gone, and once that it is back", async () => {
    await open();
    await network(false);
    await pass(2200);
    expect(notice()).toHaveTextContent("You are offline");
    expect(said()).toBe("You are offline");
    // Without a ping there is nothing to try.
    expect(screen.queryByRole("button")).toBeNull();
    await expectNoA11yViolations(document.body);
    await network(true);
    await pass(200);
    expect(notice()).toHaveTextContent("Back online");
    expect(said()).toBe("Back online");
    await pass(3000);
    expect(notice()).toBeNull();
  });

  it("shows it at once in a page that was loaded without a connection", async () => {
    hasNetwork = false;
    render(<ConnectionNotice />);
    await pass(50);
    expect(notice()).toHaveTextContent("You are offline");
  });

  it("doesn't call the person offline when only the server fails to answer", async () => {
    await open({ ping, interval: [12_000] });
    answers = false;
    await network(true);
    await pass(2200);
    expect(notice()).toHaveTextContent("Can't reach the server");
    expect(notice()).not.toHaveTextContent("offline");
  });

  it("counts down without a word to a screen reader, and tries at once when told to", async () => {
    await open({ ping, interval: [60_000] });
    answers = false;
    await network(true);
    await pass(2200);
    const seconds = document.querySelector("[data-slot=connection-notice-countdown]");
    expect(seconds).toHaveTextContent(/^Trying again in (5\d s|1 min|2 min)$/);
    expect(seconds).toHaveAttribute("aria-live", "off");
    expect(said()).toBe("Can't reach the server");
    ping.mockClear();
    const button = screen.getByRole("button", { name: "Try now" });
    act(() => button.focus());
    fireEvent.click(button);
    await pass(200);
    expect(ping).toHaveBeenCalledTimes(1);
    // The same button, so that the focus stays.
    expect(button).toHaveFocus();
    expect(notice()).toHaveTextContent("Can't reach the server");
  });

  it("gives the focus to the main part when its button goes", async () => {
    render(
      <main>
        <ConnectionNotice ping={ping} />
        <p>Text</p>
      </main>,
    );
    await pass(1000);
    answers = false;
    await network(true);
    await pass(2200);
    const button = screen.getByRole("button", { name: "Try now" });
    act(() => button.focus());
    answers = true;
    fireEvent.click(button);
    await pass(200);
    expect(notice()).toHaveTextContent("Back online");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("shares a connection that your requests report to", async () => {
    const check = vi.fn(async () => false);
    const given = { check, retryAt: null };
    const { rerender } = await open({ connection: { ...given, status: "online" } });
    rerender(<ConnectionNotice connection={{ ...given, status: "offline" }} />);
    await pass(2200);
    expect(notice()).toHaveTextContent("Can't reach the server");
    fireEvent.click(screen.getByRole("button", { name: "Try now" }));
    expect(check).toHaveBeenCalledTimes(1);
  });

  it("follows a status of your own", async () => {
    const onRetry = vi.fn();
    const { rerender } = await open({ status: "online", ping });
    rerender(<ConnectionNotice status="offline" retryAt={Date.now() + 12_000} onRetry={onRetry} />);
    await pass(2200);
    expect(notice()).toHaveTextContent(/Trying again in (9|10) s/);
    fireEvent.click(screen.getByRole("button", { name: "Try now" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<ConnectionNotice status="reconnecting" onRetry={onRetry} />);
    expect(notice()).toHaveTextContent("Reconnecting…");
    expect(screen.getByRole("button", { name: "Try now" })).toHaveAttribute("aria-busy", "true");
    rerender(<ConnectionNotice status="degraded" onRetry={onRetry} />);
    expect(notice()).toHaveTextContent("The connection is weak");
    rerender(<ConnectionNotice status="online" onRetry={onRetry} />);
    expect(notice()).toHaveTextContent("Back online");
    expect(ping).not.toHaveBeenCalled();
  });

  it("doesn't read out each try of a socket", async () => {
    const { rerender } = await open({ status: "online" });
    rerender(<ConnectionNotice status="unreachable" />);
    await pass(2200);
    expect(said()).toBe("Can't reach the server");
    await pass(6000);
    expect(said()).toBe("");
    for (const status of ["reconnecting", "unreachable", "reconnecting"] as const) {
      rerender(<ConnectionNotice status={status} />);
      await pass(300);
      expect(said()).toBe("");
    }
  });

  it("says how much waits to be sent", async () => {
    await open({ status: "offline", pendingChanges: 3 });
    expect(notice()).toHaveTextContent("3 changes will be sent later");
  });

  it("draws once for two of them, and the second when the first goes", async () => {
    const two = (first: boolean) => (
      <>
        {first && <ConnectionNotice status="offline" data-testid="first" />}
        <ConnectionNotice key="second" status="offline" data-testid="second" />
      </>
    );
    const { rerender } = render(two(true));
    await pass(200);
    expect(screen.getByTestId("first")).toBeInTheDocument();
    expect(screen.queryByTestId("second")).toBeNull();
    rerender(two(false));
    await pass(200);
    expect(screen.getByTestId("second")).toBeInTheDocument();
  });

  it("can be a bar", async () => {
    await open({ status: "offline", variant: "bar", position: "bottom", onRetry: () => {} });
    expect(notice()).toHaveAttribute("data-slot", "banner");
    expect(notice()).toHaveAttribute("data-position", "bottom");
    // Once, and not by the Banner as well.
    const announcers = [...document.querySelectorAll("[data-slot=announcer]")];
    expect(announcers.map(({ textContent }) => textContent).join("")).toBe("You are offline");
    await expectNoA11yViolations(document.body);
  });

  it("can be a toast, which stays closed until there is good news", async () => {
    const onRetry = vi.fn();
    const page = (status: "online" | "offline", pendingChanges = 0) => (
      <>
        <ConnectionNotice variant="toast" {...{ status, pendingChanges, onRetry }} />
        <Toaster />
      </>
    );
    const { rerender } = render(page("offline"));
    await pass(200);
    expect(screen.getByRole("dialog", { name: "You are offline" })).toBeInTheDocument();
    expect(notice()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try now" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    // Nothing came of it, so it can be pressed again.
    fireEvent.click(screen.getByRole("button", { name: "Try now" }));
    expect(onRetry).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByLabelText("Close"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    rerender(page("offline", 2));
    await pass(200);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(page("online"));
    await pass(200);
    expect(screen.getByRole("dialog", { name: "Back online" })).toBeInTheDocument();
    await pass(4000);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows the toast again when it was a pill for a while", async () => {
    const page = (variant: "toast" | "pill") => (
      <>
        <ConnectionNotice variant={variant} status="offline" />
        <Toaster />
      </>
    );
    const { rerender } = render(page("toast"));
    await pass(200);
    expect(screen.getByRole("dialog", { name: "You are offline" })).toBeInTheDocument();
    rerender(page("pill"));
    await pass(400);
    expect(notice()).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(page("toast"));
    await pass(200);
    expect(screen.getByRole("dialog", { name: "You are offline" })).toBeInTheDocument();
  });

  it("hands what it knows to a notice of your own", async () => {
    render(
      <ConnectionNotice status="offline" retryAt={Date.now() + 5000} onRetry={() => {}}>
        {({ status, secondsLeft, retry }) => (
          <p>
            {status} {secondsLeft} {typeof retry}
          </p>
        )}
      </ConnectionNotice>,
    );
    await pass(200);
    expect(screen.getByText(/^offline [45] function$/)).toBeInTheDocument();
    expect(notice()).toBeNull();
  });
});
