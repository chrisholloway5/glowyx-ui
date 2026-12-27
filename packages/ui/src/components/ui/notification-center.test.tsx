import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  NotificationCenter,
  NotificationCenterBody,
  type NotificationCenterBodyProps,
  NotificationCenterContent,
  type NotificationCenterContentProps,
  NotificationCenterFooter,
  NotificationCenterHeader,
  type NotificationCenterProps,
  NotificationCenterTabs,
  NotificationCenterTrigger,
  type NotificationCenterTriggerProps,
} from "./notification-center.js";
import { NotificationContent, NotificationItem, NotificationList } from "./notification-list.js";

/** The screen: wide or a phone's. */
let isWide = true;
beforeEach(() => {
  isWide = true;
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: query === "all" || (query.includes("min-width") && isWide),
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

type Parts = {
  trigger?: NotificationCenterTriggerProps;
  content?: NotificationCenterContentProps;
  body?: NotificationCenterBodyProps;
};

const list = (names: readonly string[]) => (
  <NotificationList>
    {names.map((name) => (
      <NotificationItem key={name} href={`#${name}`} unread>
        <NotificationContent>{name}</NotificationContent>
      </NotificationItem>
    ))}
  </NotificationList>
);

function Center({
  trigger,
  content,
  body,
  ...props
}: Omit<NotificationCenterProps, "children"> & Parts) {
  return (
    <NotificationCenter {...props}>
      <NotificationCenterTrigger {...trigger} />
      <NotificationCenterContent {...content}>
        <NotificationCenterHeader>
          <button type="button">Mark all as read</button>
        </NotificationCenterHeader>
        <NotificationCenterBody {...body}>
          {body?.children ?? list(["Ana", "Ben"])}
        </NotificationCenterBody>
        <NotificationCenterFooter>
          <a href="#all">All notifications</a>
        </NotificationCenterFooter>
      </NotificationCenterContent>
    </NotificationCenter>
  );
}

/** Its number goes to 0 as it opens. */
function Owner({ onSeen }: { onSeen: () => void }) {
  const [unseen, setUnseen] = useState(3);
  return (
    <Center
      unseen={unseen}
      onSeen={() => {
        onSeen();
        setUnseen(0);
      }}
    />
  );
}

const Tabbed = ({ onValueChange }: { onValueChange?: (value: string) => void }) => (
  <NotificationCenter defaultOpen>
    <NotificationCenterTrigger />
    <NotificationCenterContent>
      <NotificationCenterHeader />
      <NotificationCenterTabs
        tabs={[
          { value: "all", label: "All", count: 4 },
          { value: "mentions", label: "Mentions", count: null },
        ]}
        {...(onValueChange && { onValueChange })}
      >
        {(tab) => (
          <NotificationCenterBody data-testid={tab}>
            {list(tab === "all" ? ["Ana", "Ben"] : ["Cleo"])}
          </NotificationCenterBody>
        )}
      </NotificationCenterTabs>
    </NotificationCenterContent>
  </NotificationCenter>
);

/** Asks for its two rows, and has them once the request is answered. */
function Page({ request }: { request: () => Promise<void> }) {
  const [names, setNames] = useState<string[]>([]);
  return (
    <NotificationCenterBody
      loaded={names.length}
      hasMore={names.length < 2}
      onLoadMore={async () => {
        await request();
        setNames(["Ana", "Ben"]);
      }}
    >
      {list(names)}
    </NotificationCenterBody>
  );
}

const bell = () => screen.getByRole("button", { name: /^Notifications/ });
const dialog = () => screen.findByRole("dialog", { name: "Notifications" });
const mark = () => document.querySelector("[data-slot=indicator-mark]");
const open = async () => {
  await userEvent.click(bell());
  return dialog();
};

describe("NotificationCenter's bell", () => {
  it("holds the number in its name and shows it", () => {
    const { rerender } = render(<Center unseen={3} />);
    expect(bell()).toHaveAccessibleName("Notifications, 3 new");
    expect(bell()).not.toHaveAccessibleDescription();
    expect(mark()).toHaveTextContent("3");
    rerender(<Center unseen={0} />);
    expect(bell()).toHaveAccessibleName("Notifications");
    expect(mark()).toBeNull();
    rerender(<Center unseen={120} />);
    expect(bell()).toHaveAccessibleName("Notifications, 120 new");
    expect(mark()).toHaveTextContent("99+");
  });

  it.each([Number.NaN, -2, 0.4])("shows nothing for %s", (unseen) => {
    render(<Center unseen={unseen} />);
    expect(bell()).toHaveAccessibleName("Notifications");
    expect(mark()).toBeNull();
  });

  it("takes another icon, a dot, a look, a ref and a name of its own", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <NotificationCenter unseen={2} labels={{ trigger: (count) => `Neuigkeiten: ${count}` }}>
        <NotificationCenterTrigger ref={ref} dot variant="outline" size="icon-sm" id="news">
          <svg data-testid="gift" />
        </NotificationCenterTrigger>
      </NotificationCenter>,
    );
    expect(ref.current).toBe(screen.getByRole("button", { name: "Neuigkeiten: 2" }));
    expect(ref.current).toContainElement(screen.getByTestId("gift"));
    expect(ref.current).toHaveAttribute("id", "news");
    expect(mark()).toBeEmptyDOMElement();
  });

  it("is there on a server", () => {
    const html = renderToString(<Center unseen={3} />);
    expect(html).toContain('aria-label="Notifications, 3 new"');
    expect(html).not.toContain("Ana");
  });
});

describe("NotificationCenter, opened", () => {
  it("tells that they were seen, once each time, and leaves the rows unread", async () => {
    const onSeen = vi.fn();
    render(<Owner onSeen={onSeen} />);
    expect(onSeen).not.toHaveBeenCalled();
    const window = await open();
    expect(onSeen).toHaveBeenCalledTimes(1);
    expect(mark()).toBeNull();
    expect(window.querySelectorAll("[data-unread]")).toHaveLength(2);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    expect(onSeen).toHaveBeenCalledTimes(2);
  });

  it("tells so too when it begins open, and only once in strict mode", () => {
    const onSeen = vi.fn();
    render(<Center defaultOpen unseen={1} onSeen={onSeen} />, { wrapper: StrictMode });
    expect(onSeen).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["popover", "auto", true],
    ["sheet", "auto", false],
    ["popover", "popover", false],
    ["drawer", "drawer", true],
  ] as const)("is a %s with form %s", async (kind, form, wide) => {
    isWide = wide;
    render(<Center form={form} />);
    const window = await open();
    expect(window).toHaveAttribute("data-slot", "notification-center-content");
    if (kind === "drawer") {
      expect(within(window).getByRole("button", { name: "Close" })).toBeVisible();
    } else {
      expect(window).toHaveAttribute("data-mode", kind);
    }
    // To the title, and not to what marks all as read.
    await waitFor(() =>
      expect(within(window).getByRole("heading", { name: "Notifications" })).toHaveFocus(),
    );
    await expectNoA11yViolations(document.body);
  });

  it("can be kept by its owner", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Center open={false} onOpenChange={onOpenChange} />);
    await userEvent.click(bell());
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Center open onOpenChange={onOpenChange} />);
    expect(await dialog()).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("closes once a link in it is followed", async () => {
    const onOpenChange = vi.fn();
    const onClick = vi.fn();
    render(<Center onOpenChange={onOpenChange} content={{ onClick }} />);
    await open();
    await userEvent.click(screen.getByRole("link", { name: /Ana/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(false));
  });

  it("stays for a link that opens elsewhere, and for a button", async () => {
    const onOpenChange = vi.fn();
    render(<Center onOpenChange={onOpenChange} />);
    await open();
    const link = screen.getByRole("link", { name: "All notifications" });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link, { ctrlKey: true });
    fireEvent.click(link, { metaKey: true });
    link.setAttribute("target", "_blank");
    fireEvent.click(link);
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it("has the words of another language", async () => {
    render(
      <Center
        form="drawer"
        labels={{ title: "Mitteilungen", trigger: () => "Notifications?", close: "Schließen" }}
      />,
    );
    await userEvent.click(bell());
    const window = await screen.findByRole("dialog", { name: "Mitteilungen" });
    expect(within(window).getByRole("button", { name: "Schließen" })).toBeVisible();
  });
});

describe("What NotificationCenter says", () => {
  const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
  const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("tells ten that come in a second as one, and the next only after ten seconds", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Center unseen={2} />);
    pass(5000);
    expect(said()).toBe("");
    for (let unseen = 3; unseen <= 12; unseen++) {
      rerender(<Center unseen={unseen} />);
      pass(90);
    }
    expect(said()).toBe("");
    pass(1000);
    expect(said()).toBe("12 new notifications");
    rerender(<Center unseen={13} />);
    pass(6000);
    expect(said()).toBe("");
    pass(4500);
    expect(said()).toBe("13 new notifications");
  });

  it("says nothing of those that were seen meanwhile, or while it is open", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Center unseen={0} open={false} />);
    rerender(<Center unseen={1} open={false} />);
    rerender(<Center unseen={0} open={false} />);
    pass(2000);
    expect(said()).toBe("");
    rerender(<Center unseen={0} open />);
    rerender(<Center unseen={1} open />);
    pass(2000);
    expect(document.body).not.toHaveTextContent("1 new notification");
  });
});

describe("NotificationCenterTabs", () => {
  it("shows one list at a time, and keeps the place of each", async () => {
    const onValueChange = vi.fn();
    render(<Tabbed onValueChange={onValueChange} />);
    await dialog();
    expect(screen.getByRole("tab", { name: "All, 4" })).toHaveAttribute("aria-selected", "true");
    const all = screen.getByTestId("all");
    all.scrollTop = 120;
    fireEvent.scroll(all);
    await userEvent.click(screen.getByRole("tab", { name: "Mentions" }));
    expect(onValueChange).toHaveBeenLastCalledWith("mentions");
    // The other list goes with the page's next frame, which can be a moment away.
    await waitFor(() => expect(screen.queryByTestId("all")).toBeNull());
    expect(screen.getByRole("link", { name: /Cleo/ })).toBeVisible();
    expect(screen.getByTestId("mentions").scrollTop).toBe(0);
    await userEvent.click(screen.getByRole("tab", { name: /All/ }));
    expect(screen.getByTestId("all").scrollTop).toBe(120);
    await expectNoA11yViolations(document.body);
  });
});

describe("NotificationCenterBody", () => {
  /** Whoever watches for the end is told that it is there. */
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        call: IntersectionObserverCallback;
        constructor(call: IntersectionObserverCallback) {
          this.call = call;
        }
        observe(target: Element) {
          const entry = { isIntersecting: true, intersectionRatio: 1, target };
          queueMicrotask(() => this.call([entry as never], this as never));
        }
        unobserve() {}
        disconnect() {}
      },
    );
  });
  const rows = () => screen.queryAllByRole("link").map((link) => link.textContent);
  const body = () => document.querySelector("[data-slot=notification-center-body]");

  it("fetches the first ones, shows grey rows meanwhile, and offers another try", async () => {
    const answers: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const request = () =>
      new Promise<void>((resolve, reject) => {
        answers.push({ resolve, reject });
      });
    render(<Page request={request} />);
    // From the first picture on nothing says that there are none.
    expect(body()).toHaveAttribute("data-state", "loading");
    const waiting = () => body()?.querySelector("[data-slot=notification-center-waiting]");
    expect(waiting()).toBeInTheDocument();
    await waitFor(() => expect(answers).toHaveLength(1));
    await act(async () => answers[0]?.reject(new Error("offline")));
    expect(body()).toHaveAttribute("data-state", "error");
    expect(waiting()).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't load.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(answers).toHaveLength(2));
    await act(async () => answers[1]?.resolve());
    await waitFor(() => expect(rows()).toHaveLength(2));
    await waitFor(() => expect(body()).toHaveAttribute("data-state", "default"));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a request that is kept elsewhere", () => {
    const onLoadMore = vi.fn(async () => {});
    const { rerender } = render(
      <NotificationCenterBody loading onLoadMore={onLoadMore}>
        {list([])}
      </NotificationCenterBody>,
    );
    expect(body()).toHaveAttribute("data-state", "loading");
    rerender(
      <NotificationCenterBody error="offline" onLoadMore={onLoadMore}>
        {list([])}
      </NotificationCenterBody>,
    );
    expect(body()).toHaveAttribute("data-state", "error");
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    // Without a way to try again it says so all the same, and never that there are none.
    rerender(
      <NotificationCenterBody error="offline" labels={{ error: (why) => `Failed: ${why}` }}>
        {list([])}
      </NotificationCenterBody>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Failed: offline");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("makes a page together with a header, without a window", () => {
    render(
      <main>
        <NotificationCenterHeader title="Inbox" headingLevel={1} />
        <NotificationCenterBody>{list(["Ana"])}</NotificationCenterBody>
      </main>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Inbox" })).not.toHaveAttribute(
      "tabindex",
    );
    expect(body()).not.toHaveClass("overflow-y-auto");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("names the part that stands without its NotificationCenter", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<NotificationCenterTrigger />)).toThrow(
      "NotificationCenterTrigger must be used inside NotificationCenter",
    );
    vi.restoreAllMocks();
  });
});
