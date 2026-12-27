// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsShell } from "./settings-shell";
import * as data from "./settings-shell-data";
import { findSettings } from "./settings-shell-search";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const { groups, labels, samplePage, text } = data;
const pages = groups.flatMap((group) => group.pages);
const general = pages.find(({ href }) => href === "/settings/general");

testSectionContract(SettingsShell, {
  landmark: "none",
  level: 1,
  looks: [
    { path: "/settings" },
    { path: "/settings/billing", rights: [], marks: { "/settings/members": "2 wait" } },
    { path: "/settings/profile", loading: true },
  ],
  optional: { leave: null, keeper: null, pageDescription: "" },
  data,
  addresses: (general?.places ?? []).map(({ id }) => id),
  later: [
    text.description,
    data.keeper.name,
    // What the search and the other pages say.
    ...pages.flatMap(({ text, places = [] }) => [
      ...(text === general?.text ? [] : [text]),
      ...places.flatMap(({ label, words = "" }) => [label, words]),
    ]),
    ...groups.map(({ scope }) => scope).filter((scope) => !scope.startsWith("For all")),
  ],
});

const list = () => screen.getByRole("navigation", { name: labels.nav });
const names = (root: HTMLElement) =>
  within(root)
    .getAllByRole("link")
    .map(({ textContent }) => textContent);

describe("the list of pages", () => {
  it("marks the open page and the one above it, and says whom a change is for", () => {
    const { rerender } = render(<SettingsShell path="/settings/members/new?from=mail" />);
    expect(list().querySelector("[aria-current]")).toHaveTextContent("Members");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Members");
    expect(screen.getByText("For all 9 people in Harbour Studio")).toBeInTheDocument();
    rerender(<SettingsShell path="/settings/profile" pageTitle="You, as others see you" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("You, as others see you");
    expect(screen.getByText("Only for you")).toBeInTheDocument();
  });

  it("leaves out what isn't somebody's to open, and a group with nothing left", () => {
    render(<SettingsShell path="/settings/profile" rights={[]} />);
    expect(names(list())).toEqual([
      ...["Profile", "Account", "Appearance", "Notifications", "Assistant", "Security"],
      ...["Members", "Plan", "Billing"].map((name) => `${name}, ${labels.closed}`),
    ]);
    expect(screen.queryByText("Developers")).not.toBeInTheDocument();
  });

  it("closes a page that isn't theirs, and says whom to ask in place of what is on it", () => {
    render(
      <SettingsShell
        path="/settings/billing"
        rights={["manage"]}
        actions={<button type="button">Pay</button>}
      >
        <p>The card ends in 4242</p>
      </SettingsShell>,
    );
    expect(screen.getByRole("heading", { name: labels.noRight("Billing") })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: labels.askKeeper("Ada Berg") })).toHaveAttribute(
      "href",
      "mailto:ada.berg@example.com",
    );
    expect(screen.queryByText(/4242/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pay" })).not.toBeInTheDocument();
  });

  it("says beside the open page how much of it isn't saved", async () => {
    render(<SettingsShell />);
    const current = () => list().querySelector("[aria-current]");
    expect(current()).toHaveAccessibleName("General");
    await userEvent.setup().type(screen.getByLabelText(labels.sample.workspaceName), "s");
    await waitFor(() => expect(current()).toHaveAccessibleName(`General, ${labels.unsaved(1)}`));
  });

  it("is a page of its own at the address of the settings, with what each page is for", () => {
    render(<SettingsShell path="/settings/" marks={{ "/settings/billing": "Card refused" }} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(text.title);
    expect(names(list())).toEqual(pages.map(({ label }) => label));
    expect(within(list()).getByRole("link", { name: "Billing" })).toHaveAccessibleDescription(
      "Card refused. The card, the address on the bill, and all bills.",
    );
  });
});

describe("the line below the title", () => {
  it("is left out with null, and tells nothing of a page that is closed", () => {
    const { rerender } = render(<SettingsShell pageDescription={null} />);
    expect(screen.queryByText(general?.text ?? "")).not.toBeInTheDocument();
    const billing = pages.find(({ href }) => href === "/settings/billing");
    rerender(
      <SettingsShell path="/settings/billing" rights={[]} pageDescription="It ends in 4242." />,
    );
    expect(screen.queryByText("It ends in 4242.")).not.toBeInTheDocument();
    expect(screen.getByText(billing?.text ?? "")).toBeInTheDocument();
  });

  it("says nothing in either list about what waits on a page that is closed", () => {
    const { rerender } = render(
      <SettingsShell rights={[]} marks={{ "/settings/billing": "Refused" }} />,
    );
    expect(screen.queryByText("Refused")).not.toBeInTheDocument();
    rerender(
      <SettingsShell path="/settings" rights={[]} marks={{ "/settings/billing": "Refused" }} />,
    );
    expect(screen.queryByText(/Refused/)).not.toBeInTheDocument();
  });
});

describe("the search", () => {
  const field = () => screen.getByRole("searchbox", { name: labels.search });
  const hits = () => names(screen.getByRole("navigation", { name: labels.search }));

  it("finds a setting by what people call it, and Enter opens the first", async () => {
    render(<SettingsShell />);
    const user = userEvent.setup();
    const went = vi.fn((event: Event) => {
      event.preventDefault();
      return (event.target as Element).closest("a")?.getAttribute("href");
    });
    window.addEventListener("click", went);
    await user.type(field(), "2fa");
    expect(hits()).toEqual(["Second stepSecurity"]);
    expect(screen.queryByRole("navigation", { name: labels.nav })).not.toBeInTheDocument();
    await user.type(field(), "{Enter}");
    expect(went).toHaveReturnedWith("/settings/security#second-step");
    window.removeEventListener("click", went);
    expect(field()).toHaveValue("");
    expect(list()).toBeInTheDocument();
  });

  it("says that nothing was found, and brings the pages back with Escape", async () => {
    render(<SettingsShell path="/settings" />);
    const user = userEvent.setup();
    await user.type(field(), "zebra crossing");
    expect(screen.getByText(labels.none("zebra crossing"))).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(names(list())).toHaveLength(pages.length);
  });

  it("knows nothing of what is on a page that is closed", () => {
    const open = findSettings(groups, "seats", () => true).map(({ href }) => href);
    expect(open).toContain("/settings/plan#seats");
    const closed = findSettings(groups, "seats", (href) => href !== "/settings/plan");
    expect(closed.map(({ href }) => href)).not.toContain("/settings/plan#seats");
  });

  it("leads to places that are there, on the page that is", () => {
    render(<SettingsShell />);
    for (const { id } of general?.places ?? []) {
      expect(document.getElementById(id), id).toBeInTheDocument();
    }
  });
});

describe("arriving at a panel", () => {
  it("puts the focus on the one that the address names, and lights it for a moment", () => {
    vi.useFakeTimers();
    window.history.replaceState(null, "", "/settings/general#end");
    render(<SettingsShell />);
    const panel = screen.getByRole("region", { name: samplePage.end });
    expect(panel).toHaveFocus();
    expect(panel).toHaveAttribute("data-found");
    act(() => vi.advanceTimersByTime(3000));
    expect(panel).not.toHaveAttribute("data-found");
  });

  it("does so again from the search, though the address stays the same", async () => {
    window.history.replaceState(null, "", "/settings/general#end");
    render(<SettingsShell />);
    const user = userEvent.setup();
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "delete{Enter}");
    // Two pages can be closed. This is the workspace's.
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "close the workspace");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("region", { name: samplePage.end })).toHaveFocus();
  });

  it("waits for a page that is still on its way, and arrives once", async () => {
    window.history.replaceState(null, "", "/settings/general#end");
    const { rerender } = render(<SettingsShell loading />);
    expect(document.body).toHaveFocus();
    rerender(<SettingsShell />);
    const panel = () => screen.getByRole("region", { name: samplePage.end });
    await waitFor(() => expect(panel()).toHaveFocus());
    // Loading anew brings nobody back from where they are by now.
    act(() => screen.getByLabelText(labels.sample.workspaceName).focus());
    rerender(<SettingsShell loading />);
    rerender(<SettingsShell />);
    await act(async () => {});
    expect(panel()).not.toHaveFocus();
  });

  it("leaves whoever does something else meanwhile where they are", async () => {
    window.history.replaceState(null, "", "/settings/general#end");
    const { rerender } = render(<SettingsShell loading />);
    await userEvent.setup().click(screen.getByRole("searchbox", { name: labels.search }));
    rerender(<SettingsShell />);
    await act(async () => {});
    expect(screen.getByRole("searchbox", { name: labels.search })).toHaveFocus();
  });

  it("lets an address be that names nothing, or is broken", () => {
    for (const hash of ["#nothing", "#%E0%A4%A"]) {
      window.history.replaceState(null, "", `/settings/general${hash}`);
      render(<SettingsShell />);
      expect(document.body).toHaveFocus();
      cleanup();
    }
  });
});
