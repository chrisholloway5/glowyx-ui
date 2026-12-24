import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HoldNotice, type HoldNoticeProps } from "./hold-notice.js";

const NOW = Date.parse("2026-01-12T14:20:00+01:00");
const MINUTE = 60_000;
const until = "2026-01-12T14:35:00+01:00";

const Notice = (props: Partial<HoldNoticeProps>) => (
  <HoldNotice
    data-testid="notice"
    until={until}
    what="Your 2 seats"
    locale="en-GB"
    timeZone="Europe/Vienna"
    {...props}
  />
);

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const notice = () => screen.getByTestId("notice");
const alert = () => screen.getByRole("alert").textContent;
const status = () => screen.getByRole("status").textContent;
const button = (name = "Give me more time") => screen.queryByRole("button", { name });
const inMinutes = (minutes: number) => new Date(NOW + minutes * MINUTE);

/** A page that keeps the end and the count itself. */
function CountingPage() {
  const [hold, setHold] = useState({ until: inMinutes(1), extended: 8 });
  const onExtend = async () => {
    const next = new Date(Date.now() + 2 * MINUTE);
    setHold((last) => ({ until: next, extended: last.extended + 1 }));
    // The page has drawn it before the answer is here.
    await new Promise((resolve) => setTimeout(resolve, 50));
    return next;
  };
  return <Notice {...hold} onExtend={onExtend} />;
}

describe("HoldNotice", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("says the time of day first, then the minutes, and asks nothing yet", () => {
    render(<Notice onExtend={async () => until} />);
    expect(notice()).toHaveTextContent(
      "Your 2 seats: kept for you until 14:35About 15 minutes left",
    );
    expect(button()).toBeNull();
    expect(alert()).toBe("");
  });

  it("changes nothing between two minutes, and counts seconds only at the end", async () => {
    render(<Notice />);
    await pass(100);
    const before = notice().innerHTML;
    await pass(50_000);
    expect(notice().innerHTML).toBe(before);
    await pass(11.5 * MINUTE);
    expect(notice()).toHaveTextContent("About 3 minutes left");
    await pass(55_000);
    const clock = screen.getByText("1:45 left");
    expect(clock).toHaveAttribute("aria-hidden", "true");
    expect(notice()).toHaveTextContent("About 2 minutes left");
  });

  it("asks once at the warning and not every second", async () => {
    render(<Notice onExtend={async () => until} />);
    const said: string[] = [];
    const region = screen.getByRole("alert");
    new MutationObserver(() => {
      if (region.textContent) said.push(region.textContent);
    }).observe(region, { childList: true, characterData: true, subtree: true });
    await pass(13 * MINUTE);
    expect(button()).toBeVisible();
    expect(notice()).toHaveAttribute("data-warning");
    for (let i = 0; i < 10; i += 1) await pass(10_000);
    expect(said).toEqual(["About 2 minutes left. Need longer?"]);
  });

  it("asks earlier when it is told to, and offers no time that can't be had", async () => {
    const { rerender } = render(<Notice until={inMinutes(5)} warnAt={5 * MINUTE} />);
    expect(notice()).toHaveAttribute("data-warning");
    expect(button()).toBeNull();
    expect(notice()).not.toHaveTextContent("Need longer?");
    await pass(200);
    expect(alert()).toBe("About 5 minutes left.");

    rerender(
      <Notice until={inMinutes(5)} warnAt={5 * MINUTE} onExtend={async () => 0} extended={10} />,
    );
    expect(button()).toBeNull();
    expect(notice()).toHaveTextContent("No more time can be added.");
  });

  it("moves the end, says so, and keeps the focus in the notice", async () => {
    const onExtend = vi.fn(async () => inMinutes(15));
    render(<Notice until={inMinutes(2)} onExtend={onExtend} />);
    button()?.focus();
    fireEvent.click(button() as HTMLElement);
    fireEvent.click(button() as HTMLElement);
    await pass(0);
    await pass(600);
    expect(onExtend).toHaveBeenCalledTimes(1);
    expect(notice()).toHaveTextContent("kept for you until 14:35");
    expect(status()).toBe("You have until 14:35 now.");
    expect(button()).toBeNull();
    expect(notice()).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toHaveTextContent("kept for you until 14:35");
  });

  it("can be extended ten times", async () => {
    const onExtend = vi.fn(async () => Date.now() + 2 * MINUTE);
    render(<Notice until={inMinutes(1)} onExtend={onExtend} />);
    for (let i = 0; i < 10; i += 1) {
      fireEvent.click(button() as HTMLElement);
      await pass(1000);
    }
    expect(onExtend).toHaveBeenCalledTimes(10);
    expect(button()).toBeNull();
    expect(notice()).toHaveTextContent("No more time can be added.");
  });

  it("counts an extension once when the page counts it too", async () => {
    render(<CountingPage />);
    fireEvent.click(button() as HTMLElement);
    await pass(1000);
    expect(button()).toBeVisible();
    fireEvent.click(button() as HTMLElement);
    await pass(1000);
    expect(button()).toBeNull();
  });

  it.each([
    ["after one that is over", inMinutes(1)],
    ["after nothing was held", null],
  ])("begins to count again for a new hold %s", async (_, between) => {
    const props = { onExtend: async () => Date.now() + 2 * MINUTE, maxExtends: 1 };
    const { rerender } = render(<Notice {...props} until={inMinutes(1)} />);
    fireEvent.click(button() as HTMLElement);
    await pass(0);
    rerender(<Notice {...props} until={between} />);
    await pass(3 * MINUTE);
    rerender(<Notice {...props} until={inMinutes(5)} />);
    await pass(600);
    expect(button()).toBeVisible();
    // Not "more time": these are other seats.
    expect(status()).toBe("Your 2 seats: kept for you until 14:25");
  });

  it("keeps the old end and says why, when there is no more time", async () => {
    const onError = vi.fn();
    const failure = new Error("503");
    const onExtend = vi
      .fn()
      .mockResolvedValueOnce({ error: "Somebody is waiting for this table." })
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce(inMinutes(1));
    render(<Notice until={inMinutes(2)} onExtend={onExtend} onError={onError} />);
    fireEvent.click(button() as HTMLElement);
    await pass(200);
    expect(notice()).toHaveTextContent("until 14:22");
    expect(alert()).toBe("Somebody is waiting for this table.");
    expect(onError).not.toHaveBeenCalled();

    fireEvent.click(button() as HTMLElement);
    await pass(200);
    expect(alert()).toBe("We couldn't give you more time. It stays at 14:22.");
    expect(onError).toHaveBeenCalledWith(failure);

    // An end that is no later isn't more time.
    fireEvent.click(button() as HTMLElement);
    await pass(200);
    expect(notice()).toHaveTextContent("until 14:22");
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it("waits for the answer when the time runs out meanwhile", async () => {
    const onExpire = vi.fn();
    let answer: (end: Date) => void = () => {};
    const onExtend = () => new Promise<Date>((resolve) => (answer = resolve));
    render(<Notice until={inMinutes(1)} onExtend={onExtend} onExpire={onExpire} />);
    fireEvent.click(button() as HTMLElement);
    await pass(MINUTE + 5000);
    expect(notice()).not.toHaveAttribute("data-expired");
    await act(async () => answer(inMinutes(20)));
    expect(notice()).toHaveTextContent("until 14:40");
    expect(onExpire).not.toHaveBeenCalled();
  });

  it("keeps the fields around it when the time is over, and hands the focus on", async () => {
    const onExpire = vi.fn();
    const onRetry = vi.fn();
    render(
      <StrictMode>
        <input aria-label="Name" />
        <Notice
          until={inMinutes(1)}
          onExtend={async () => until}
          onExpire={onExpire}
          onRetry={onRetry}
          back={<a href="/seats">Choose other seats</a>}
        />
      </StrictMode>,
    );
    const field = screen.getByRole("textbox", { name: "Name" });
    fireEvent.change(field, { target: { value: "Ada" } });
    button()?.focus();
    // In two steps: React 18 renders at the end of one, and what is said then comes a moment later.
    await pass(MINUTE);
    await pass(200);
    expect(field).toHaveValue("Ada");
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(alert()).toBe(
      "Your 2 seats: no longer kept for you. The time ended at 14:21. What you have typed is still here.",
    );
    expect(button("See what is still free")).toHaveFocus();
    expect(screen.getByRole("link", { name: "Choose other seats" })).toHaveAttribute(
      "href",
      "/seats",
    );
    fireEvent.click(button("See what is still free") as HTMLElement);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("leaves the focus in a field where it is", async () => {
    render(
      <>
        <input aria-label="Name" />
        <Notice until={inMinutes(3)} onExtend={async () => until} onRetry={() => {}} />
      </>,
    );
    const field = screen.getByRole("textbox", { name: "Name" });
    field.focus();
    await pass(4 * MINUTE);
    expect(notice()).toHaveAttribute("data-expired");
    expect(field).toHaveFocus();
  });

  it("shows the truth when a sleeping computer wakes", () => {
    render(<Notice />);
    vi.setSystemTime(NOW + 20 * MINUTE);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(notice()).toHaveAttribute("data-expired");
  });

  it("takes no room while nothing is held, and says when something is", async () => {
    const { rerender } = render(<Notice until={null} />);
    expect(notice()).toHaveTextContent("");
    rerender(<Notice />);
    await pass(600);
    expect(status()).toBe("Your 2 seats: kept for you until 14:35");
    // The server's own word counts again.
    rerender(<Notice until={inMinutes(30)} />);
    expect(notice()).toHaveTextContent("until 14:50");
  });

  it("writes the day when it isn't today's hour, and other words", () => {
    render(
      <Notice
        until={inMinutes(24 * 60)}
        labels={{ held: (what, time) => `${what} – reserviert bis ${time}` }}
        locale="de-AT"
        what="Ihr Tisch"
      />,
    );
    expect(notice()).toHaveTextContent(/^Ihr Tisch – reserviert bis Dienstag(,| um)? 14:20$/);
  });

  it("shows a time of day on the server without a mismatch", async () => {
    const complaints = vi.spyOn(console, "error").mockImplementation(() => {});
    const ui = <HoldNotice until={until} what="Your 2 seats" />;
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(ui);
    // It says whose clock it is, as long as it can't know the reader's.
    expect(host).toHaveTextContent("Your 2 seats: kept for you until 1:35 PM UTC");
    const root = await act(async () => hydrateRoot(host, ui));
    expect(host).toHaveTextContent("About 15 minutes left");
    expect(complaints).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });
});
