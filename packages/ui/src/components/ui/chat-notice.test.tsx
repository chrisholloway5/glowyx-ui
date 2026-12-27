import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  ChatNotice,
  ChatNoticeActions,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  type ChatNoticeKind,
  type ChatNoticeOpenChangeDetails,
  ChatNoticeTitle,
} from "./chat-notice.js";

const NOW = Date.UTC(2026, 4, 12, 9, 30);
let hasNetwork = true;

beforeEach(() => {
  hasNetwork = true;
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => hasNetwork);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const network = (on: boolean) =>
  act(async () => {
    hasNetwork = on;
    window.dispatchEvent(new Event(on ? "online" : "offline"));
  });
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=chat-notice-${name}]`);
const notice = () => document.querySelector<HTMLElement>("[data-slot=chat-notice]");
const region = () => document.querySelector<HTMLElement>("[data-slot=announcer]");
/** All that is written into the live region from now on. */
function listen() {
  const heard: string[] = [];
  const element = region() as HTMLElement;
  const observer = new MutationObserver(() => {
    if (element.textContent) heard.push(element.textContent);
  });
  observer.observe(element, { childList: true });
  return heard;
}

describe("ChatNotice", () => {
  it("has a title and an icon for each kind", () => {
    const titles: Record<ChatNoticeKind, string> = {
      error: "The answer couldn't be finished",
      stopped: "Answer stopped",
      offline: "You are offline",
      limit: "You have reached the limit",
      declined: "This can't be answered here",
      "cut-off": "The answer was cut off",
      info: "Please note",
    };
    for (const kind of Object.keys(titles) as ChatNoticeKind[]) {
      const { unmount } = render(<ChatNotice kind={kind} open />);
      expect(notice()).toHaveTextContent(titles[kind]);
      expect(notice()).toHaveAttribute("data-kind", kind);
      expect(slot("icon")?.querySelector("svg")).toBeInTheDocument();
      unmount();
    }
    render(<ChatNotice kind={"unknown" as "info"}>From another version</ChatNotice>);
    expect(notice()).toHaveAttribute("data-kind", "info");
    expect(slot("title")).toHaveTextContent("From another version");
  });

  it("takes words, an icon, a class and a ref of your own", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <ChatNotice
        ref={ref}
        kind="limit"
        variant="card"
        className="p-9"
        icon={<svg data-testid="own" />}
        labels={{ title: (kind) => `${kind}!` }}
      >
        <ChatNoticeTitle />
        <ChatNoticeDescription>Ten messages an hour.</ChatNoticeDescription>
        <ChatNoticeActions>
          <Button size="sm">See plans</Button>
        </ChatNoticeActions>
      </ChatNotice>,
    );
    expect(ref.current).toBe(notice());
    expect(ref.current).toHaveClass("p-9");
    expect(slot("title")).toHaveTextContent("limit!");
    expect(screen.getByTestId("own")).toBeInTheDocument();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
    rerender(<ChatNotice icon={null} />);
    expect(slot("icon")).toBeNull();
  });

  it("says what a part misses when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ChatNoticeTitle />)).toThrow(
      "Glowyx UI: ChatNoticeTitle must be used inside a ChatNotice.",
    );
  });

  it("counts the tries in one notice", () => {
    const { rerender } = render(<ChatNotice kind="error" attempt={1} />);
    expect(slot("attempt")).toBeNull();
    const tries = [2, 3, 5, 11, 12, 21, 102, 113];
    const written = tries.map((attempt) => {
      rerender(<ChatNotice kind="error" attempt={attempt} />);
      return slot("attempt")?.textContent;
    });
    expect(written).toEqual([
      "2nd try",
      "3rd try",
      "5th try",
      "11th try",
      "12th try",
      "21st try",
      "102nd try",
      "113th try",
    ]);
  });

  it("shows what a server sent as text, folded away", async () => {
    const details = '<img src="x" onerror="alert(1)"> 503\n  retry-after: 12';
    const { container } = render(<ChatNotice kind="error" details={details} />);
    expect(container).not.toHaveTextContent("503");
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(slot("text")?.textContent).toBe(details);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy the details" })).toBeInTheDocument();
  });

  it("closes with its button, unless that is refused, and the next failure shows again", () => {
    const heard: [boolean, ChatNoticeOpenChangeDetails["reason"]][] = [];
    let refuses = true;
    const onOpenChange = (open: boolean, details: ChatNoticeOpenChangeDetails) => {
      heard.push([open, details.reason]);
      if (refuses) details.cancel();
    };
    const props = { kind: "error", showCloseButton: true, onOpenChange } as const;
    const { rerender } = render(<ChatNotice {...props} />);
    const dismiss = () => fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    dismiss();
    expect(notice()).toBeInTheDocument();
    refuses = false;
    dismiss();
    expect(notice()).toBeNull();
    expect(heard).toEqual([
      [false, "close-press"],
      [false, "close-press"],
    ]);
    rerender(<ChatNotice {...props} attempt={2} />);
    expect(notice()).toHaveTextContent("2nd try");
    rerender(<ChatNotice {...props} attempt={2} open={false} />);
    expect(notice()).toBeNull();
    rerender(<ChatNotice {...props} attempt={2} open />);
    dismiss();
    expect(notice()).toBeInTheDocument();
  });
});

describe("what a ChatNotice says", () => {
  it("tells an error at once, and what somebody did themselves when it is quiet", async () => {
    const { unmount } = render(
      <ChatNotice kind="error" details="503">
        <ChatNoticeTitle />
        <ChatNoticeDescription>The server is busy</ChatNoticeDescription>
        <ChatNoticeActions>
          <Button>Try again</Button>
        </ChatNoticeActions>
      </ChatNotice>,
    );
    await pass(600);
    expect(screen.getByRole("alert")).toHaveTextContent(
      /^The answer couldn't be finished\. The server is busy\.$/,
    );
    unmount();
    render(<ChatNotice kind="stopped" />);
    await pass(600);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Answer stopped.");
  });

  it("tells it again when another try has failed, and not when only the text changes", async () => {
    const { rerender } = render(<ChatNotice kind="error">No answer came!</ChatNotice>);
    const heard = listen();
    await pass(6000);
    rerender(<ChatNotice kind="error">Still no answer</ChatNotice>);
    await pass(6000);
    rerender(
      <ChatNotice kind="error" attempt={2}>
        Still no answer
      </ChatNotice>,
    );
    await pass(6000);
    expect(heard).toEqual(["No answer came!", "Still no answer 2nd try."]);
  });

  it("is plain text in an older conversation", async () => {
    render(<ChatNotice kind="error" live={false} />);
    await pass(1000);
    expect(notice()).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(region()).toBeNull();
  });

  it("isn't read when the server had sent it, but its next try is", async () => {
    const page = document.createElement("div");
    document.body.append(page);
    page.innerHTML = renderToString(<ChatNotice kind="error" />);
    expect(notice()).toHaveTextContent("The answer couldn't be finished");
    const root = await act(async () => hydrateRoot(page, <ChatNotice kind="error" />));
    const heard = listen();
    await pass(2000);
    expect(heard).toEqual([]);
    await act(async () => root.render(<ChatNotice kind="error" attempt={2} />));
    await pass(600);
    expect(heard).toEqual(["The answer couldn't be finished 2nd try."]);
    await act(async () => root.unmount());
    page.remove();
  });
});

describe("ChatNoticeCountdown", () => {
  const shown = () => slot("countdown")?.textContent;

  it("counts to a moment: hours, minutes, and seconds in the last one", async () => {
    render(
      <ChatNotice kind="limit">
        <ChatNoticeCountdown until={NOW + 26.5 * 3_600_000} />
      </ChatNotice>,
    );
    expect(shown()).toBe("Try again in 1 day 3 hr");
    await pass(4 * 3_600_000);
    expect(shown()).toBe("Try again in 22 hr 30 min");
    await pass(22.5 * 3_600_000 - 90_000);
    expect(shown()).toBe("Try again in 2 min");
    await pass(30_000);
    expect(shown()).toBe("Try again in 1 min");
    await pass(1000);
    expect(shown()).toBe("Try again in 59 sec");
    await pass(58_000);
    expect(shown()).toBe("Try again in 1 sec");
    await pass(1000);
    expect(shown()).toBe("You can try again now");
  });

  it("keeps the room of what it has said, so that nothing beside it moves", async () => {
    render(
      <ChatNotice kind="limit">
        <ChatNoticeCountdown until={NOW + 11_000} render={<Button />}>
          Try again
        </ChatNoticeCountdown>
      </ChatNotice>,
    );
    const kept = () =>
      [...document.querySelectorAll("[data-slot$=countdown] [data-text]")].map((el) =>
        el.getAttribute("data-text"),
      );
    expect(kept()).toEqual([]);
    await pass(1000);
    expect(kept()).toEqual([]);
    await pass(1000);
    expect(kept()).toEqual(["Try again in 11 sec"]);
    await pass(9000);
    expect(kept()).toEqual(["Try again in 11 sec", "Try again in 9 sec"]);
    expect(screen.getByRole("button")).toHaveAccessibleName("Try again");
  });

  it("is right after the clock has jumped, and ends once", async () => {
    const onEnd = vi.fn();
    const until = NOW + 60_000;
    const notice = (
      <ChatNotice kind="limit">
        <ChatNoticeTitle />
        <ChatNoticeDescription>
          <ChatNoticeCountdown until={until} onEnd={onEnd} />
        </ChatNoticeDescription>
      </ChatNotice>
    );
    const { rerender } = render(notice);
    vi.setSystemTime(NOW + 41_000);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(shown()).toBe("Try again in 19 sec");
    expect(onEnd).not.toHaveBeenCalled();
    vi.setSystemTime(NOW + 3_600_000);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(shown()).toBe("You can try again now");
    await pass(120_000);
    rerender(notice);
    act(() => void window.dispatchEvent(new Event("focus")));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("is read at its start and its end, and never in between", async () => {
    render(
      <ChatNotice kind="limit">
        <ChatNoticeTitle />
        <ChatNoticeActions>
          <ChatNoticeCountdown until={NOW + 24_000} render={<Button />}>
            Try again
          </ChatNoticeCountdown>
          <Button>See plans</Button>
        </ChatNoticeActions>
      </ChatNotice>,
    );
    const heard = listen();
    expect(slot("countdown")?.closest("[aria-live],[role=alert],[role=status]")).toBeNull();
    await pass(30_000);
    expect(heard).toEqual([
      "You have reached the limit. Try again in 24 sec.",
      "You can try again now",
    ]);
  });

  it("holds a button until then, with the focus on it", async () => {
    const onClick = vi.fn();
    const until = NOW + 2000;
    const notice = (until: number) => (
      <ChatNotice kind="error">
        <ChatNoticeActions>
          <ChatNoticeCountdown until={until} render={<Button onClick={onClick} />}>
            Try again
          </ChatNoticeCountdown>
        </ChatNoticeActions>
      </ChatNotice>
    );
    const { rerender } = render(notice(until));
    const button = screen.getByRole("button");
    act(() => button.focus());
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(onClick).not.toHaveBeenCalled();
    await pass(2000);
    expect(button).toHaveAccessibleName("Try again");
    expect(button).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(notice(Date.now() + 5000));
    expect(button).toHaveAccessibleName("Try again in 5 sec");
    expect(button).toHaveFocus();
  });

  it("is ready at once for a time in the past, and for one that is none", async () => {
    const onEnd = vi.fn();
    const { rerender } = render(
      <ChatNotice>
        <ChatNoticeCountdown until={new Date(NOW - 5000)} onEnd={onEnd} />
      </ChatNotice>,
    );
    const heard = listen();
    expect(shown()).toBe("You can try again now");
    expect(onEnd).toHaveBeenCalledTimes(1);
    await pass(6000);
    expect(heard).toEqual(["You can try again now."]);
    rerender(
      <ChatNotice>
        <ChatNoticeCountdown until={Number.NaN} render={<Button />}>
          Go
        </ChatNoticeCountdown>
      </ChatNotice>,
    );
    expect(screen.getByRole("button", { name: "Go" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("knows nothing of the time on a server, and keeps the button back", () => {
    const html = renderToString(
      <ChatNotice>
        <ChatNoticeCountdown until={NOW + 5000} />
        <ChatNoticeCountdown until={NOW + 5000} render={<Button />}>
          Try again
        </ChatNoticeCountdown>
      </ChatNotice>,
    );
    expect(html).not.toMatch(/\d sec/);
    expect(html).not.toContain("You can try again now");
    expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*>(<span[^>]*>)*Try again/);
  });
});

describe("a ChatNotice for the connection", () => {
  it("passes over a gap of a second", async () => {
    expect(renderToString(<ChatNotice kind="offline" />)).not.toContain('data-slot="chat-notice"');
    render(<ChatNotice kind="offline" />);
    const heard = listen();
    await network(false);
    await pass(1000);
    await network(true);
    await pass(5000);
    expect(notice()).toBeNull();
    expect(heard).toEqual([]);
  });

  it("comes after two seconds, and says for three that it is back", async () => {
    render(
      <ChatNotice kind="offline" details="ping: timeout" showCloseButton>
        <ChatNoticeTitle />
        <ChatNoticeDescription>What you send goes out later.</ChatNoticeDescription>
      </ChatNotice>,
    );
    const heard = listen();
    await network(false);
    await pass(1900);
    expect(notice()).toBeNull();
    await pass(200);
    expect(notice()).toHaveTextContent(/^You are offlineWhat you send goes out later\.Details$/);
    await pass(1000);
    await network(true);
    expect(notice()).toHaveTextContent(/^Back online$/);
    await pass(2900);
    expect(notice()).toBeInTheDocument();
    await pass(200);
    expect(notice()).toBeNull();
    expect(heard).toEqual(["You are offline. What you send goes out later.", "Back online."]);
  });

  it("stays closed until the next time, and goes by what you know yourself", async () => {
    const at = (status: "online" | "offline") => (
      <ChatNotice kind="offline" showCloseButton connection={{ status }} />
    );
    const { rerender } = render(at("online"));
    await network(false);
    await pass(3000);
    expect(notice()).toBeNull();
    rerender(at("offline"));
    await pass(2100);
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    rerender(at("online"));
    await pass(100);
    expect(notice()).toBeNull();
    await pass(3000);
    rerender(at("offline"));
    await pass(2100);
    expect(notice()).toHaveTextContent("You are offline");
  });

  it("is there at once when you say so", () => {
    render(<ChatNotice kind="offline" open />);
    expect(notice()).toHaveTextContent("You are offline");
  });
});
