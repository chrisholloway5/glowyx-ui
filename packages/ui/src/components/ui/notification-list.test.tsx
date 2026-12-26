import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, memo, type ReactNode, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { Avatar, AvatarFallback } from "./avatar.js";
import { Button } from "./button.js";
import { MenuItem } from "./menu.js";
import {
  NotificationActions,
  NotificationContent,
  NotificationGroup,
  NotificationItem,
  type NotificationItemProps,
  NotificationList,
  type NotificationListProps,
  NotificationMedia,
  NotificationTime,
} from "./notification-list.js";

const at = "2026-12-24T09:30:00Z";

/** What somebody did, and the parts that a row usually has. */
function Row({
  name,
  actions,
  ...props
}: NotificationItemProps & { name: string; actions?: ReactNode | undefined }) {
  return (
    <NotificationItem {...props}>
      <NotificationMedia>
        <Avatar>
          <AvatarFallback>{name[0]}</AvatarFallback>
        </Avatar>
      </NotificationMedia>
      <NotificationContent>
        <b>{name}</b> wrote to you
      </NotificationContent>
      <NotificationTime value={at} />
      <NotificationActions>{actions}</NotificationActions>
    </NotificationItem>
  );
}

/** A page that takes a row out of its data. */
function Inbox({
  start = ["Ana", "Ben", "Cleo"],
  fails = false,
  ...props
}: NotificationListProps & { start?: string[] | undefined; fails?: boolean | undefined }) {
  const [names, setNames] = useState(start);
  return (
    <NotificationList {...props}>
      {names.map((name) => (
        <Row
          key={name}
          name={name}
          href={`/${name}`}
          onArchive={() => {
            if (fails) return Promise.reject(new Error("offline"));
            setNames((before) => before.filter((each) => each !== name));
          }}
          actions={
            name === "Ben" && (
              <Button onClick={() => setNames((before) => before.filter((each) => each !== name))}>
                Decline
              </Button>
            )
          }
        />
      ))}
    </NotificationList>
  );
}

const link = (name: string) =>
  screen.getByRole("link", { name: new RegExp(`${name} wrote to you`) });
const more = (name: string) =>
  screen.getByRole("button", { name: `More about ${name} wrote to you` });
const choose = async (name: string, item: string) => {
  await userEvent.click(more(name));
  await userEvent.click(await screen.findByRole("menuitem", { name: item }));
};
const noLink = (event: MouseEvent) => event.preventDefault();

function RouterLink({ to, children, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a {...props} href={`/app${to}`} data-router="">
      {children}
    </a>
  );
}

const drawn = vi.fn();
function Drawn() {
  drawn();
  return null;
}
/** As a page with a thousand rows does it. */
const KeptRow = memo(function KeptRow({ name }: { name: string }) {
  drawn();
  return (
    <NotificationItem unread href={`/${name}`} onArchive={() => {}}>
      <NotificationContent>
        <b>{name}</b> wrote to you <Drawn />
      </NotificationContent>
      <NotificationTime value={at} />
      <NotificationActions />
    </NotificationItem>
  );
});

beforeEach(() => {
  // Only the date: what waits for a timer goes on.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-24T12:30:00Z") });
});
afterEach(() => {
  document.removeEventListener("click", noLink);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NotificationList", () => {
  it("is a list of rows, in groups with a heading", () => {
    render(
      <NotificationList>
        <NotificationGroup heading="Today">
          <Row name="Ana" />
          <Row name="Ben" />
        </NotificationGroup>
        <NotificationGroup heading="Earlier" headingLevel={4}>
          <Row name="Cleo" />
        </NotificationGroup>
      </NotificationList>,
    );
    expect(screen.getByRole("list", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Today", level: 3 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Earlier", level: 4 })).toBeInTheDocument();
    const today = screen.getByRole("list", { name: "Today" });
    expect(within(today).getAllByRole("listitem")).toHaveLength(2);
    // Nothing happens when these are pressed, so they are no links.
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says in words that nobody has opened one", () => {
    render(
      <NotificationList>
        <Row name="Ana" href="/a" unread />
        <Row name="Ben" href="/b" />
      </NotificationList>,
    );
    expect(link("Ana")).toHaveAccessibleName("Unread Ana wrote to you");
    expect(link("Ben")).toHaveAccessibleName("Ben wrote to you");
  });

  it("has a stop of the Tab key for the link and for each button", async () => {
    render(
      <NotificationList>
        <Row
          name="Ana"
          href="/a"
          onArchive={() => {}}
          actions={
            <>
              <Button>Accept</Button>
              <Button>Decline</Button>
            </>
          }
        />
      </NotificationList>,
    );
    const stops: (string | null | undefined)[] = [];
    for (let stop = 0; stop < 4; stop += 1) {
      await userEvent.tab();
      const { activeElement } = document;
      stops.push(activeElement?.getAttribute("aria-label") ?? activeElement?.textContent);
    }
    expect(stops).toEqual(["Ana wrote to you", "Accept", "Decline", "More about"]);
    // Whose they are is said once more before the buttons.
    expect(screen.getByRole("group", { name: "Ana wrote to you" })).toContainElement(
      screen.getByRole("button", { name: "Accept" }),
    );
  });

  it("is read once it is opened, in another tab too, and not by a pointer over it", async () => {
    document.addEventListener("click", noLink);
    const onOpen = vi.fn();
    const onUnreadChange = vi.fn();
    render(
      <NotificationList>
        <Row name="Ana" href="/a" unread onOpen={onOpen} onUnreadChange={onUnreadChange} />
      </NotificationList>,
    );
    await userEvent.hover(link("Ana"));
    expect(onUnreadChange).not.toHaveBeenCalled();
    await userEvent.click(link("Ana"));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onUnreadChange).toHaveBeenCalledExactlyOnceWith(false, { reason: "open" });

    fireEvent(link("Ana"), new MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(onUnreadChange).toHaveBeenCalledTimes(2);
    // The right button opens the browser's own menu.
    fireEvent(link("Ana"), new MouseEvent("auxclick", { bubbles: true, button: 2 }));
    expect(onUnreadChange).toHaveBeenCalledTimes(2);
    // The page goes nowhere else then.
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("is a button without an address, and says nothing of one that was read", async () => {
    const onOpen = vi.fn();
    const onUnreadChange = vi.fn();
    render(
      <NotificationList>
        <Row name="Ana" onOpen={onOpen} onUnreadChange={onUnreadChange} selected />
      </NotificationList>,
    );
    const button = screen.getByRole("button", { name: "Ana wrote to you" });
    expect(button).toHaveAttribute("aria-current", "true");
    await userEvent.click(button);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onUnreadChange).not.toHaveBeenCalled();
  });

  it("opens by a press on the time, with the keys that were held", () => {
    const onOpen = vi.fn((event: React.MouseEvent) => event.preventDefault());
    // Without a language of its own it writes the date as the machine does that runs this.
    render(
      <DateSettingsProvider locale="en-GB">
        <NotificationList>
          <Row name="Ana" href="/a" onOpen={onOpen} />
        </NotificationList>
      </DateSettingsProvider>,
    );
    const time = screen.getByText("3 hours ago");
    expect(time).toHaveAttribute("title", expect.stringContaining("24 December 2026"));
    fireEvent.click(time, { ctrlKey: true });
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onOpen.mock.calls[0]?.[0].ctrlKey).toBe(true);
  });

  it("doesn't open by a press on its buttons and its menu", async () => {
    const onOpen = vi.fn();
    const onAccept = vi.fn();
    const onUnreadChange = vi.fn();
    render(
      <NotificationList>
        <Row
          name="Ana"
          onOpen={onOpen}
          onUnreadChange={onUnreadChange}
          actions={<Button onClick={onAccept}>Accept</Button>}
        />
      </NotificationList>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onAccept).toHaveBeenCalledOnce();
    await choose("Ana", "Mark as unread");
    expect(onUnreadChange).toHaveBeenCalledExactlyOnceWith(true, { reason: "menu" });
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("puts entries of your own before its own, or draws no menu", async () => {
    render(
      <NotificationList>
        <NotificationItem unread onUnreadChange={() => {}} onArchive={() => {}}>
          <NotificationContent>One</NotificationContent>
          <NotificationActions menu={<MenuItem>Mute</MenuItem>} />
        </NotificationItem>
        <NotificationItem onArchive={() => {}}>
          <NotificationContent>Two</NotificationContent>
          <NotificationActions menu={false} />
        </NotificationItem>
      </NotificationList>,
    );
    await userEvent.click(screen.getByRole("button"));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Mute", "Mark as read", "Archive"]);
  });

  it("gives the focus to the next row when one is archived, or to the one before the last", async () => {
    render(<Inbox />);
    await choose("Ana", "Archive");
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    await waitFor(() => expect(link("Ben")).toHaveFocus());
    await choose("Cleo", "Archive");
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
    await waitFor(() => expect(link("Ben")).toHaveFocus());
    await choose("Ben", "Archive");
    const empty = await screen.findByText("Nothing new");
    await waitFor(() => expect(empty).toHaveFocus());
    await userEvent.tab();
    expect(empty).not.toHaveAttribute("tabindex");
  });

  it("keeps the focus in the list when the page takes a row away", async () => {
    render(<Inbox />);
    screen.getByRole("button", { name: "Decline" }).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(link("Cleo")).toHaveFocus());
  });

  it("leaves the focus alone that is somewhere else", async () => {
    const { rerender } = render(
      <NotificationList>
        <Row key="a" name="Ana" href="/a" />
        <Row key="b" name="Ben" href="/b" />
      </NotificationList>,
    );
    link("Ana").focus();
    act(() => link("Ana").blur());
    await act(async () => {});
    rerender(
      <NotificationList>
        <Row key="b" name="Ben" href="/b" />
      </NotificationList>,
    );
    await act(async () => {});
    expect(document.body).toHaveFocus();
  });

  it("brings the row back when it can't be archived, and leaves the error to the page", async () => {
    const heard = vi.fn((event: Event) => event.preventDefault());
    const caught: unknown[] = [];
    const listen = (error: unknown) => caught.push(error);
    const before = process.listeners("unhandledRejection");
    process.removeAllListeners("unhandledRejection");
    process.on("unhandledRejection", listen);
    window.addEventListener("unhandledrejection", heard);
    try {
      render(<Inbox start={["Ana"]} fails />);
      await choose("Ana", "Archive");
      await waitFor(() => expect(caught).toEqual([new Error("offline")]));
      expect(link("Ana")).toBeInTheDocument();
    } finally {
      window.removeEventListener("unhandledrejection", heard);
      process.off("unhandledRejection", listen);
      for (const each of before) process.on("unhandledRejection", each);
    }
  });

  it("offers what is new at the top, and leads to it once it is there", async () => {
    const onShowNew = vi.fn();
    const rows = (names: string[], newCount: number) => (
      <NotificationList newCount={newCount} onShowNew={onShowNew}>
        {names.map((name) => (
          <Row key={name} name={name} href={`/${name}`} />
        ))}
      </NotificationList>
    );
    const { rerender } = render(rows(["Ana"], 0));
    expect(screen.queryByRole("button")).toBeNull();
    rerender(rows(["Ana"], 2));
    await userEvent.click(screen.getByRole("button", { name: "Show 2 new" }));
    expect(onShowNew).toHaveBeenCalledOnce();
    rerender(rows(["Ben", "Cleo", "Ana"], 0));
    expect(screen.queryByRole("button")).toBeNull();
    expect(link("Ben")).toHaveFocus();
  });

  it("leaves the focus where somebody has gone while the new ones were on their way", async () => {
    const list = (names: string[], newCount: number) => (
      <>
        <input aria-label="Search" />
        <NotificationList newCount={newCount}>
          {names.map((name) => (
            <Row key={name} name={name} href="/a" />
          ))}
        </NotificationList>
      </>
    );
    const { rerender } = render(list(["Ana"], 1));
    await userEvent.click(screen.getByRole("button", { name: "Show 1 new" }));
    await userEvent.click(screen.getByRole("textbox", { name: "Search" }));
    rerender(list(["Ben", "Ana"], 0));
    expect(screen.getByRole("textbox", { name: "Search" })).toHaveFocus();
  });

  it("shows grey rows while the first are on their way, and says when there is nothing", () => {
    const { rerender } = render(<NotificationList loading />);
    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<NotificationList>{[]}</NotificationList>);
    expect(screen.queryByText("Loading")).toBeNull();
    expect(screen.getByText("Nothing new")).toBeInTheDocument();
    rerender(<NotificationList empty={<p>All read</p>} />);
    expect(screen.getByText("All read")).toBeInTheDocument();
    rerender(<NotificationList empty={null} />);
    expect(screen.queryByText("Nothing new")).toBeNull();
    rerender(
      <NotificationList loading>
        <Row name="Ana" />
      </NotificationList>,
    );
    expect(screen.getByText("Loading").parentElement).toHaveClass("hidden");
  });

  it("follows no address that would run in the page, and draws links as the page does", () => {
    render(
      <NotificationList renderLink={({ href }) => <RouterLink to={href} />}>
        {/* biome-ignore lint/security/noScriptUrl: this is what must not get through */}
        <Row name="Ana" href="javascript:alert(1)" />
        <Row name="Ben" href="/b" />
      </NotificationList>,
    );
    expect(screen.getAllByRole("link")).toEqual([link("Ben")]);
    expect(link("Ben")).toHaveAttribute("href", "/app/b");
    expect(link("Ben")).toHaveAttribute("data-router");
  });

  it("draws no row again for a new count, words of its own or a menu that opens", async () => {
    const list = (newCount: number) => (
      <NotificationList newCount={newCount} labels={{ unread: "New" }}>
        <KeptRow name="Ana" />
        <KeptRow name="Ben" />
      </NotificationList>
    );
    const { rerender } = render(list(0));
    const before = drawn.mock.calls.length;
    rerender(list(3));
    await userEvent.click(more("Ana"));
    await screen.findByRole("menu");
    expect(drawn).toHaveBeenCalledTimes(before);
  });

  it("speaks another language", async () => {
    render(
      <NotificationList
        label="Nachrichten"
        newCount={3}
        labels={{
          unread: "Ungelesen:",
          more: "Mehr zu",
          markRead: "Als gelesen markieren",
          archive: "Archivieren",
          showNew: (count) => `${count} neue zeigen`,
        }}
      >
        <Row name="Ana" href="/a" unread onUnreadChange={() => {}} onArchive={() => {}} />
      </NotificationList>,
    );
    expect(screen.getByRole("list", { name: "Nachrichten" })).toBeInTheDocument();
    expect(link("Ana")).toHaveAccessibleName("Ungelesen: Ana wrote to you");
    expect(screen.getByRole("button", { name: "3 neue zeigen" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mehr zu Ana wrote to you" }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(["Als gelesen markieren", "Archivieren"]);
  });

  it("hands refs, classes and the other props to its parts", () => {
    const list = createRef<HTMLElement>();
    const item = createRef<HTMLElement>();
    const time = createRef<HTMLTimeElement>();
    const onFocus = vi.fn();
    render(
      <NotificationList ref={list} className="mt-9" data-testid="list" density="compact">
        <NotificationItem ref={item} className="mb-9" href="/a" onFocus={onFocus}>
          <NotificationContent quote="Good" className="ps-9">
            Ana
          </NotificationContent>
          <NotificationTime ref={time} value={at} className="italic" />
        </NotificationItem>
      </NotificationList>,
    );
    expect(list.current).toBe(screen.getByTestId("list"));
    expect(list.current).toHaveClass("mt-9");
    expect(list.current).toHaveAttribute("data-density", "compact");
    expect(item.current).toHaveClass("mb-9");
    expect(time.current).toHaveClass("italic");
    act(() => screen.getByRole("link").focus());
    expect(onFocus).toHaveBeenCalledOnce();
  });

  it("hydrates without a word, with the time that the server wrote", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <StrictMode>
        <DateSettingsProvider now="2026-12-24T12:30:00Z">
          <NotificationList>
            <Row name="Ana" href="/a" unread onArchive={() => {}} />
          </NotificationList>
        </DateSettingsProvider>
      </StrictMode>
    );
    const holder = document.createElement("div");
    document.body.append(holder);
    holder.innerHTML = renderToString(page);
    expect(holder.querySelector("time")).toHaveTextContent("3 hours ago");
    const before = holder.querySelector("time")?.textContent;
    const root = await act(async () => hydrateRoot(holder, page));
    expect(holder.querySelector("time")?.textContent).toBe(before);
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
    holder.remove();
  });

  it("passes axe with all it can show", async () => {
    const { container } = render(
      <NotificationList newCount={2}>
        <NotificationGroup heading="Today">
          <NotificationItem unread href="/a" onArchive={() => {}} selected>
            <NotificationMedia badge={<svg />} tone="success">
              <Avatar>
                <AvatarFallback>AS</AvatarFallback>
              </Avatar>
            </NotificationMedia>
            <NotificationContent quote="Looks good to me">
              <b>Ana Silva</b> commented on <b>Plan</b>
            </NotificationContent>
            <NotificationTime value={at} tooltip />
            <NotificationActions>
              <Button>Accept</Button>
            </NotificationActions>
          </NotificationItem>
          <NotificationItem onOpen={() => {}}>
            <NotificationMedia tone="error">
              <svg />
            </NotificationMedia>
            <NotificationContent>The build has failed</NotificationContent>
          </NotificationItem>
        </NotificationGroup>
      </NotificationList>,
    );
    await expectNoA11yViolations(container);
  });
});
