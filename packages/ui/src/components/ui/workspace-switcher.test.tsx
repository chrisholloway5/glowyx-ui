import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type MouseEvent, type ReactElement, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { hueFor } from "../../lib/text-hue.js";
import {
  WorkspaceSwitcher,
  WorkspaceSwitcherAction,
  WorkspaceSwitcherContent,
  type WorkspaceSwitcherEntry,
  WorkspaceSwitcherItem,
  type WorkspaceSwitcherProps,
  WorkspaceSwitcherTrigger,
  type WorkspaceSwitcherTriggerProps,
} from "./workspace-switcher.js";

const teams: WorkspaceSwitcherEntry[] = [
  { id: "harbour", name: "Harbour Team", detail: "Free plan" },
  { id: "lakeside", name: "Lakeside Clinic", detail: "Team plan" },
  { id: "night", name: "Night Shift" },
];
const many = (count: number): WorkspaceSwitcherEntry[] =>
  Array.from({ length: count }, (_, at) => ({ id: `t${at}`, name: `Team ${at + 1}` }));

interface SwitcherProps extends Partial<WorkspaceSwitcherProps> {
  trigger?: WorkspaceSwitcherTriggerProps;
  actions?: ReactNode;
  renderItem?: (item: WorkspaceSwitcherEntry) => ReactElement;
}
function Switcher({ trigger, actions, renderItem, ...props }: SwitcherProps) {
  return (
    <WorkspaceSwitcher items={teams} defaultValue="harbour" {...props}>
      <WorkspaceSwitcherTrigger {...trigger} />
      <WorkspaceSwitcherContent renderItem={renderItem}>{actions}</WorkspaceSwitcherContent>
    </WorkspaceSwitcher>
  );
}

/** An app that keeps the value, and saves it first. */
function Kept({ send }: { send: () => Promise<void> }) {
  const [value, setValue] = useState("harbour");
  return <Switcher value={value} onValueChange={(id) => send().then(() => setValue(id))} />;
}

interface LinkProps {
  to: string;
  /** What the router does. */
  go: (to: string) => void;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}
function Link({ to, go, onClick, ...props }: LinkProps) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        go(to);
      }}
    />
  );
}

const button = () => screen.getByRole("combobox", { name: "Workspace" });
const field = () => screen.getByPlaceholderText("Search");
const options = () =>
  screen
    .queryAllByRole("option")
    .map((each) =>
      each.querySelector("[data-slot=workspace-switcher-item-text]")?.textContent?.trim(),
    );
const searchRow = () => field().closest("[data-slot=combobox-search-row]");
const isInSight = () => !searchRow()?.className.includes("clip-path");

/** Opens the panel, and waits until the search has the focus. */
async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox"));
  await waitFor(() =>
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the button", () => {
  it("shows the current one, and says what it switches", () => {
    render(<Switcher />);
    expect(button()).toHaveTextContent("Harbour Team Free plan");
    expect(button()).toHaveAttribute("aria-expanded", "false");
  });

  it("shows a hint while none is chosen, which isn't read as the value", () => {
    render(<Switcher defaultValue={null} />);
    expect(button()).toHaveAccessibleDescription("Choose a workspace");
    expect(within(button()).getByText("Choose a workspace")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the same hint for one that isn't among the entries", () => {
    render(<Switcher value="gone" />);
    expect(button()).toHaveTextContent("Choose a workspace");
  });

  it("is plain text when there is one entry and nothing to do", () => {
    render(<Switcher items={teams.slice(0, 1)} />);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    const text = screen.getByRole("group", { name: "Workspace" });
    expect(text).toHaveTextContent("Harbour Team Free plan");
    expect(text.querySelector("[data-slot=workspace-switcher-arrow]")).toBeNull();
  });

  it("stays a button for one entry with an action, and for one that isn't chosen yet", () => {
    const { unmount } = render(
      <Switcher
        items={teams.slice(0, 1)}
        actions={<WorkspaceSwitcherAction>New team</WorkspaceSwitcherAction>}
      />,
    );
    expect(button()).toBeInTheDocument();
    unmount();
    render(<Switcher items={teams.slice(0, 1)} defaultValue={null} />);
    expect(button()).toBeInTheDocument();
  });

  it("counts no action that a condition leaves out", () => {
    render(<Switcher items={teams.slice(0, 1)} actions={false} />);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("shows the picture only when it is folded, and keeps the name for screen readers", async () => {
    const { rerender } = render(<Switcher />);
    const before = button();
    act(() => before.focus());
    rerender(<Switcher collapsed />);
    expect(button()).toBe(before);
    expect(before).toHaveFocus();
    expect(before).toHaveAttribute("data-collapsed", "");
    expect(screen.getByText("Harbour Team").parentElement).toHaveClass("sr-only");
  });

  it("folds with the sidebar around it, unless it is told otherwise", () => {
    const { rerender } = render(
      <NavCollapsedContext.Provider value={true}>
        <Switcher />
      </NavCollapsedContext.Provider>,
    );
    expect(button()).toHaveAttribute("data-collapsed");
    rerender(
      <NavCollapsedContext.Provider value={true}>
        <Switcher collapsed={false} />
      </NavCollapsedContext.Provider>,
    );
    expect(button()).not.toHaveAttribute("data-collapsed");
  });

  it("names the picture in a tooltip when it is folded, and only then", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Switcher />);
    await user.tab();
    expect(button()).toHaveFocus();
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
    await user.tab();
    rerender(<Switcher collapsed />);
    await user.tab({ shift: true });
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).toHaveTextContent(
        "Harbour Team",
      ),
    );
  });

  it("is a skeleton while the entries are on their way, and then a button", () => {
    const { rerender } = render(<Switcher items={[]} value="harbour" loading />);
    const box = screen.getByRole("group", { name: "Workspace" });
    expect(box).toHaveAttribute("aria-busy", "true");
    expect(box).toHaveTextContent("");
    expect(screen.queryByRole("combobox")).toBeNull();
    rerender(<Switcher value="harbour" loading />);
    // Asked for again in the background: what is there stays.
    expect(button()).toHaveTextContent("Harbour Team");
  });

  it("can't be used while it is disabled", async () => {
    const user = userEvent.setup();
    render(<Switcher disabled />);
    await user.click(button());
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(button()).toHaveAttribute("data-disabled");
  });

  it("merges className last, forwards the ref and passes attributes on, as text too", () => {
    const ref = createRef<HTMLButtonElement>();
    const trigger = (
      <WorkspaceSwitcherTrigger ref={ref} className="opacity-50" id="switch" size="lg" />
    );
    const { rerender } = render(<WorkspaceSwitcher items={teams}>{trigger}</WorkspaceSwitcher>);
    expect(ref.current).toBe(button());
    expect(button()).toHaveClass("opacity-50");
    expect(button()).toHaveAttribute("id", "switch");
    expect(button()).toHaveAttribute("data-size", "lg");
    rerender(
      <WorkspaceSwitcher items={teams} loading>
        {trigger}
      </WorkspaceSwitcher>,
    );
    expect(ref.current).toBe(screen.getByRole("group"));
    expect(ref.current).toHaveClass("opacity-50");
    expect(ref.current).toHaveAttribute("id", "switch");
  });
});

describe("pictures", () => {
  const picture = (item: Partial<WorkspaceSwitcherEntry>) => {
    const { unmount } = render(
      <Switcher items={[{ id: "a", name: "A", ...item }, ...teams]} value={item.id ?? "a"} />,
    );
    const fallback = button().querySelector("[data-slot=avatar-fallback]") as HTMLElement;
    const seen = { text: fallback.textContent, classes: fallback.className };
    unmount();
    return seen;
  };

  it("draws whole characters: letters of any script, a flag, a family", () => {
    expect(picture({ name: "Harbour Team" }).text).toBe("HT");
    expect(picture({ name: "🚀 Rocket" }).text).toBe("R");
    expect(picture({ name: "👩‍👩‍👧" }).text).toBe("👩‍👩‍👧");
    expect(picture({ name: "🇦🇹🚀" }).text).toBe("🇦🇹");
    expect(picture({ name: "東京チーム" }).text).toBe("東");
  });

  it("takes the colour from the id, so that a new name keeps it", () => {
    const one = picture({ id: "team-7", name: "Harbour" });
    const two = picture({ id: "team-7", name: "Lakeside" });
    expect(one.classes).toBe(two.classes);
    expect(one.classes).toContain(`--chart-${hueFor("team-7").slice(4)}`);
  });

  it("draws a mark of one's own in place of the letters", () => {
    expect(picture({ image: <span>★</span> }).text).toBe("★");
    // A name without a letter or a picture of any kind.
    expect(picture({ name: "" }).text).toBe("");
  });
});

describe("switching", () => {
  it("opens at the current one, marks it, and gives the chosen one with its entry", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Switcher onValueChange={onValueChange} />);
    await openPanel(user);
    const listbox = screen.getByRole("listbox", { name: "Workspace" });
    expect(options()).toEqual([
      "Harbour Team Free plan",
      "Lakeside Clinic Team plan",
      "Night Shift",
    ]);
    const current = within(listbox).getByRole("option", { selected: true });
    expect(current).toHaveTextContent("Harbour Team");
    await waitFor(() => expect(current).toHaveAttribute("data-highlighted"));

    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe("lakeside");
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({
      item: teams[1],
      reason: "item-press",
    });
    expect(button()).toHaveTextContent("Lakeside Clinic");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(button()).toHaveFocus();
  });

  it("stays with the app's value until the app changes it", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Switcher value="harbour" onValueChange={() => {}} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(button()).toHaveTextContent("Harbour Team");
    expect(button()).not.toHaveAttribute("aria-busy");
    rerender(<Switcher value="night" onValueChange={() => {}} />);
    expect(button()).toHaveTextContent("Night Shift");
  });

  it("only closes when the current one is chosen again", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Switcher onValueChange={onValueChange} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Harbour/ }));
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("can be told to stay", async () => {
    const user = userEvent.setup();
    render(<Switcher onValueChange={(_, details) => details.cancel()} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(button()).toHaveTextContent("Harbour Team");
  });

  it("shows the new name while the change is on its way, and stays with it", async () => {
    const user = userEvent.setup();
    let done = () => {};
    const send = () =>
      new Promise<void>((resolve) => {
        done = resolve;
      });
    render(<Kept send={send} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(button()).toHaveTextContent("Lakeside Clinic");
    expect(button()).toHaveAttribute("aria-busy", "true");
    await waitFor(() =>
      expect(button().querySelector("[data-slot=spinner-icon],.animate-spin")).not.toBeNull(),
    );
    await act(async () => done());
    expect(button()).toHaveTextContent("Lakeside Clinic");
    expect(button()).not.toHaveAttribute("aria-busy");
  });

  it("goes back to the former name when the change fails, and hands the error on", async () => {
    const user = userEvent.setup();
    const onError = vi.fn();
    const why = new Error("offline");
    let fail = (_: unknown) => {};
    render(
      <Switcher
        onError={onError}
        onValueChange={() =>
          new Promise<void>((_, reject) => {
            fail = reject;
          })
        }
      />,
    );
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Night/ }));
    expect(button()).toHaveTextContent("Night Shift");
    await act(async () => fail(why));
    expect(button()).toHaveTextContent("Harbour Team");
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(onError).toHaveBeenCalledExactlyOnceWith(why);
  });

  it("writes the error to the console when nobody takes it", async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Switcher onValueChange={() => Promise.reject(new Error("offline"))} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Night/ }));
    await waitFor(() => expect(error).toHaveBeenCalledTimes(1));
    expect(button()).toHaveTextContent("Harbour Team");
  });

  it("shows the one that was chosen while the app is on its way there", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Switcher value="harbour" />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    rerender(<Switcher value="harbour" switching />);
    expect(button()).toHaveTextContent("Lakeside Clinic");
    expect(button()).toHaveAttribute("aria-busy", "true");
    // It didn't get there.
    rerender(<Switcher value="harbour" />);
    expect(button()).toHaveTextContent("Harbour Team");
    // On the way again, and nobody has chosen anything here: the one that failed is forgotten.
    rerender(<Switcher value="harbour" switching />);
    expect(button()).toHaveTextContent("Harbour Team");
    expect(button()).toHaveAttribute("aria-busy", "true");
  });

  it.each([
    ["failed", () => Promise.reject(new Error("offline"))],
    ["was cancelled", (_: string, details: { cancel: () => void }) => details.cancel()],
  ])("forgets a change that %s, also when the app goes somewhere later", async (_, change) => {
    const user = userEvent.setup();
    const props = { value: "harbour", onValueChange: change, onError: () => {} };
    const { rerender } = render(<Switcher {...props} />);
    await openPanel(user);
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    await waitFor(() => expect(button()).toHaveTextContent("Harbour Team"));
    rerender(<Switcher {...props} switching />);
    expect(button()).toHaveTextContent("Harbour Team");
  });

  it("leaves out what can't be chosen", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Switcher
        items={[...teams, { id: "old", name: "Old Team", disabled: true, href: "/old" }]}
        onValueChange={onValueChange}
      />,
    );
    await openPanel(user);
    const old = screen.getByRole("option", { name: "Old Team" });
    expect(old).toHaveAttribute("aria-disabled", "true");
    expect(old).not.toHaveAttribute("href");
    act(() => old.click());
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("the search", () => {
  it("appears at eight entries", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Switcher items={many(7)} />);
    await openPanel(user);
    expect(isInSight()).toBe(false);
    unmount();
    render(<Switcher items={many(8)} />);
    await openPanel(user);
    expect(isInSight()).toBe(true);
  });

  it("comes up for few entries too when somebody types, and goes away with the panel", async () => {
    const user = userEvent.setup();
    render(<Switcher />);
    act(() => button().focus());
    await user.keyboard("n");
    await screen.findByRole("listbox");
    expect(isInSight()).toBe(true);
    expect(field()).toHaveValue("n");
    await user.keyboard("ig");
    expect(options()).toEqual(["Night Shift"]);
    await user.keyboard("{Enter}");
    expect(button()).toHaveTextContent("Night Shift");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    await openPanel(user);
    expect(isInSight()).toBe(false);
    expect(options()).toHaveLength(3);
  });

  it("finds words of the second line too", async () => {
    const user = userEvent.setup();
    render(<Switcher search />);
    await openPanel(user);
    expect(isInSight()).toBe(true);
    await user.type(field(), "free");
    expect(options()).toEqual(["Harbour Team Free plan"]);
  });

  it("can be left out for good", async () => {
    const user = userEvent.setup();
    render(<Switcher items={many(20)} search={false} />);
    await openPanel(user);
    await user.keyboard("zzz");
    expect(isInSight()).toBe(false);
    expect(options()).toHaveLength(20);
  });

  it("says that nothing was found, and still shows what can be done", async () => {
    const user = userEvent.setup();
    render(
      <Switcher
        search
        actions={<WorkspaceSwitcherAction>New team</WorkspaceSwitcherAction>}
        labels={{ empty: "No team has this name" }}
      />,
    );
    await openPanel(user);
    await user.type(field(), "xyz");
    expect(options()).toEqual([]);
    expect(screen.getByText("No team has this name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New team" })).toBeInTheDocument();
  });

  it("takes its words from labels", async () => {
    const user = userEvent.setup();
    render(
      <Switcher
        defaultValue={null}
        search
        labels={{ trigger: "Team", placeholder: "Pick a team", search: "Find a team" }}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "Team" });
    expect(trigger).toHaveTextContent("Pick a team");
    await openPanel(user);
    expect(screen.getByPlaceholderText("Find a team")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Team" })).toBeInTheDocument();
  });
});

describe("groups", () => {
  const groups = [
    { label: "Personal", items: teams.slice(2) },
    { label: "Teams", items: teams.slice(0, 2) },
  ];

  it("names them, and leaves out those without a hit", async () => {
    const user = userEvent.setup();
    render(<Switcher items={groups} />);
    expect(button()).toHaveTextContent("Harbour Team");
    await openPanel(user);
    expect(
      within(screen.getByRole("group", { name: "Personal" })).getAllByRole("option"),
    ).toHaveLength(1);
    expect(
      within(screen.getByRole("group", { name: "Teams" })).getAllByRole("option"),
    ).toHaveLength(2);
    await user.keyboard("lake");
    expect(screen.queryByRole("group", { name: "Personal" })).toBeNull();
    expect(options()).toEqual(["Lakeside Clinic Team plan"]);
  });
});

describe("links", () => {
  const linked = teams.map((team) => ({ ...team, href: `/t/${team.id}` }));
  // jsdom goes nowhere, and says so.
  const stay = (event: Event) => event.preventDefault();
  beforeEach(() => document.addEventListener("click", stay));
  afterEach(() => document.removeEventListener("click", stay));

  const open = async (props: SwitcherProps) => {
    const user = userEvent.setup();
    render(<Switcher items={linked} {...props} />);
    await openPanel(user);
    return user;
  };

  it("are what the entries are when they have an address", async () => {
    await open({});
    const lakeside = screen.getByRole("option", { name: /Lakeside/ });
    expect(lakeside.tagName).toBe("A");
    expect(lakeside).toHaveAttribute("href", "/t/lakeside");
    expect(lakeside).toHaveAttribute("tabindex", "-1");
  });

  it("tell what was chosen and close the panel", async () => {
    const onValueChange = vi.fn();
    const user = await open({ onValueChange });
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe("lakeside");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(button()).toHaveTextContent("Lakeside Clinic");
  });

  it("follow Enter", async () => {
    const onValueChange = vi.fn();
    const user = await open({ onValueChange });
    const followed = vi.fn();
    screen.getByRole("option", { name: /Lakeside/ }).addEventListener("click", followed);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(followed).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[0]).toBe("lakeside");
  });

  it("open in a new tab with the key for it, and leave this page as it is", async () => {
    const onValueChange = vi.fn();
    const user = await open({ onValueChange });
    const link = screen.getByRole("option", { name: /Lakeside/ });
    await user.keyboard("{Control>}");
    await user.click(link);
    await user.keyboard("{/Control}");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("go nowhere when they are told to stay", async () => {
    const followed = vi.fn((event: Event) => event.defaultPrevented);
    const user = await open({ onValueChange: (_, details) => details.cancel() });
    document.removeEventListener("click", stay);
    document.addEventListener("click", followed, { once: true });
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(followed).toHaveReturnedWith(true);
    expect(button()).toHaveTextContent("Harbour Team");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("close the panel once, also those within the page", async () => {
    const onOpenChange = vi.fn();
    const user = await open({
      items: teams.map((team) => ({ ...team, href: `#${team.id}` })),
      onOpenChange,
    });
    onOpenChange.mockClear();
    await user.click(screen.getByRole("option", { name: /Lakeside/ }));
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
  });

  it("are none while an entry is out of use, a router's neither", async () => {
    const went = vi.fn();
    const user = await open({
      items: [...teams.slice(0, 1), { id: "old", name: "Old Team", disabled: true }],
      renderItem: (item) => (
        <WorkspaceSwitcherItem item={item} render={<Link to={`/t/${item.id}`} go={went} />} />
      ),
    });
    expect(screen.getByRole("option", { name: "Old Team" })).not.toHaveAttribute("href");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(went).not.toHaveBeenCalled();
  });

  it("are none where a router's has an address that runs a script: the entry is only chosen", async () => {
    const went = vi.fn();
    const onValueChange = vi.fn();
    const user = await open({
      items: teams,
      onValueChange,
      renderItem: (item) => (
        <WorkspaceSwitcherItem
          item={item}
          render={<Link to={item.id === "night" ? " javascript:void 0" : "/t"} go={went} />}
        />
      ),
    });
    const night = screen.getByRole("option", { name: "Night Shift" });
    expect(night).not.toHaveAttribute("href");
    await user.click(night);
    expect(went).not.toHaveBeenCalled();
    expect(onValueChange.mock.calls[0]?.[0]).toBe("night");
  });

  it("can be a router's, with something at the end of the row", async () => {
    const went = vi.fn();
    const onValueChange = vi.fn();
    const user = await open({
      items: teams,
      onValueChange,
      renderItem: (item) => (
        <WorkspaceSwitcherItem item={item} render={<Link to={`/t/${item.id}`} go={went} />}>
          <span>3 new</span>
        </WorkspaceSwitcherItem>
      ),
    });
    await user.click(screen.getByRole("option", { name: /^Night Shift.*3 new$/ }));
    expect(went).toHaveBeenCalledExactlyOnceWith("/t/night");
    expect(onValueChange.mock.calls[0]?.[0]).toBe("night");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("actions", () => {
  it("are reached by Tab and the arrow key, and are no options", async () => {
    const user = userEvent.setup();
    render(
      <Switcher
        actions={
          <>
            <WorkspaceSwitcherAction>New team</WorkspaceSwitcherAction>
            <WorkspaceSwitcherAction href="#/teams">All teams</WorkspaceSwitcherAction>
          </>
        }
      />,
    );
    await openPanel(user);
    expect(options()).toHaveLength(3);
    const make = screen.getByRole("button", { name: "New team" });
    await user.tab();
    expect(make).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "All teams" })).toHaveFocus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(field()).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(make).toHaveFocus();
  });

  it("run, close the panel and give the focus back", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Switcher
        onOpenChange={onOpenChange}
        actions={<WorkspaceSwitcherAction onClick={onClick}>New team</WorkspaceSwitcherAction>}
      />,
    );
    await openPanel(user);
    await user.click(screen.getByRole("button", { name: "New team" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "close-press" }),
    );
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
    expect(button()).toHaveFocus();
  });

  it("can leave the panel open", async () => {
    const user = userEvent.setup();
    render(
      <Switcher
        actions={
          <WorkspaceSwitcherAction closeOnClick={false} icon={null}>
            Reload
          </WorkspaceSwitcherAction>
        }
      />,
    );
    await openPanel(user);
    const action = screen.getByRole("button", { name: "Reload" });
    expect(action.querySelector("[data-slot=workspace-switcher-action-icon]")).toBeNull();
    await user.click(action);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });
});

describe("a thousand entries", () => {
  it("aren't drawn again by an arrow key, the mouse or a letter", async () => {
    const user = userEvent.setup();
    const renderItem = vi.fn((item: WorkspaceSwitcherEntry) => (
      <WorkspaceSwitcherItem item={item} />
    ));
    render(<Switcher items={many(1000)} defaultValue="t0" renderItem={renderItem} />);
    await openPanel(user);
    const first = renderItem.mock.calls.length;
    expect(first).toBeGreaterThanOrEqual(1000);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.hover(screen.getByRole("option", { name: "Team 5" }));
    await user.keyboard("9");
    expect(options().length).toBeLessThan(400);
    expect(renderItem.mock.calls.length).toBe(first);
  }, 60_000);
});

describe("the page around it", () => {
  it("can hold the open state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Switcher open={false} onOpenChange={onOpenChange} />);
    await user.click(button());
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
    expect(screen.queryByRole("listbox")).toBeNull();
    rerender(<Switcher open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
  });

  it("renders on a server, with the name in it", () => {
    const html = renderToString(<Switcher />);
    expect(html).toContain("Harbour Team");
    // The field that holds the value has the id, and not all there is to know of the entry.
    expect(html).toContain('value="harbour"');
    expect(html).not.toContain("Free plan&quot;");
    expect(renderToString(<Switcher items={[]} loading />)).toContain("aria-busy");
  });

  it("says where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<WorkspaceSwitcherTrigger />)).toThrow("inside a <WorkspaceSwitcher>");
  });

  it("has no axe violations, closed, open, folded and as text", async () => {
    const user = userEvent.setup();
    const actions = <WorkspaceSwitcherAction>New team</WorkspaceSwitcherAction>;
    const { rerender } = render(<Switcher actions={actions} />);
    await expectNoA11yViolations(document.body);
    await openPanel(user);
    await expectNoA11yViolations(document.body);
    await user.keyboard("{Escape}");
    rerender(<Switcher collapsed />);
    await expectNoA11yViolations(document.body);
    rerender(<Switcher items={teams.slice(0, 1)} />);
    await expectNoA11yViolations(document.body);
  });
});
