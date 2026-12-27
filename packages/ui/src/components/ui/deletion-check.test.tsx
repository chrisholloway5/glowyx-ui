import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, type Mock, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import {
  DeletionCheck,
  type DeletionCheckOwnProps,
  type DeletionReport,
} from "./deletion-check.js";

const report: DeletionReport = {
  blockers: [],
  links: [
    {
      kind: "invoice",
      label: "invoices",
      count: 234,
      examples: [{ id: "1", title: "R-1" }],
      ways: ["delete", "move"],
    },
  ],
};
const empty: DeletionReport = { blockers: [], links: [] };
const thing = { name: "Nordwind", kind: "customer" };

const view = (props: Partial<DeletionCheckOwnProps>) => (
  <DeletionCheck
    defaultOpen
    thing={thing}
    locale="en-US"
    timeZone="UTC"
    check={async () => report}
    onDelete={() => {}}
    {...props}
  />
);
const del = () => screen.findByRole("button", { name: "Delete" });

function Picker({ choose }: { choose: (id: string) => void }) {
  const [chosen, setChosen] = useState("nobody");
  return (
    <button
      type="button"
      onClick={() => {
        setChosen("Ben");
        choose("ben");
      }}
    >
      {chosen}
    </button>
  );
}

function Telling({ choose, drawn }: { choose: (id: string) => void; drawn: () => void }) {
  drawn();
  useEffect(() => {
    // So that a fault ends the test and not the browser.
    if ((drawn as Mock).mock.calls.length < 50) choose("ben");
  });
  return null;
}

/** What closes stays in the page, as in the middle of its animation. */
function fadeForever() {
  const running = { finished: new Promise(() => {}), playState: "running" };
  HTMLElement.prototype.getAnimations = () => [running as unknown as Animation];
  return () => delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
}
const announced = () => document.querySelector("[data-slot=announcer]")?.textContent;

describe("DeletionCheck", () => {
  it("merges className last and forwards ref", async () => {
    const ref = createRef<HTMLDivElement>();
    render(view({ ref, className: "opacity-50" } as never));
    const dialog = await screen.findByRole("alertdialog");
    expect(ref.current).toBe(dialog);
    expect(dialog).toHaveClass("opacity-50");
  });

  it("takes a className that goes by the state", async () => {
    render(
      view({ className: ({ open }: { open: boolean }) => (open ? "opacity-50" : "") } as never),
    );
    expect(await screen.findByRole("alertdialog")).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(() => renderToString(view({}))).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(
      view({ confirmText: "Nordwind", movePicker: () => <button type="button">Pick</button> }),
    );
    await del();
    await expectNoA11yViolations(document.body);
  });

  it("starts on Cancel and deletes a thing on which nothing hangs", async () => {
    const onDelete = vi.fn();
    const { container } = render(view({ check: async () => empty, onDelete }));
    // Without a button of the page's own there is none.
    expect(container.querySelector("button")).toBeNull();
    expect(await screen.findByText("Nothing else hangs on this customer.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus());
    await userEvent.click(await del());
    expect(onDelete).toHaveBeenCalledWith({});
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("ignores an answer after closing", async () => {
    let answer: (value: DeletionReport) => void = () => {};
    let signal: AbortSignal | undefined;
    const check = (given: AbortSignal) => {
      signal = given;
      return new Promise<DeletionReport>((done) => (answer = done));
    };
    render(view({ check }));
    await waitFor(() => expect(signal).toBeDefined());
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(signal?.aborted).toBe(true);
    answer(empty);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("stays open when the page says no to closing", async () => {
    render(view({ onOpenChange: (_, details) => details.cancel() }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await del()).toBeVisible();
    expect(screen.getByRole("alertdialog")).not.toHaveAttribute("data-closed");
  });

  it("looks again when reopened", async () => {
    const check = vi.fn(async () => empty);
    render(
      view({ check, defaultOpen: false, children: <button type="button">Remove</button> } as never),
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await del();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await del();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("refuses a move without a target and focuses it", async () => {
    const onDelete = vi.fn(() => new Promise(() => {}));
    render(
      view({
        onDelete,
        movePicker: (_, onChoose) => (
          <button type="button" onClick={() => onChoose("c2")}>
            Pick
          </button>
        ),
      }),
    );
    const user = userEvent.setup();
    await user.click(await del());
    expect(screen.getByRole("alert")).toHaveTextContent("Choose what happens to the invoices");
    expect(screen.getByRole("radiogroup")).toHaveAccessibleName("234 invoices");
    expect(screen.queryByRole("button", { name: "Pick" })).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Move to another" }));
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(await del());
    expect(screen.getByRole("alert")).toHaveTextContent("Choose where the invoices go");
    expect(screen.getByRole("button", { name: "Pick" })).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Pick" }));
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(await del());
    expect(onDelete).toHaveBeenCalledWith({ invoice: { way: "move", to: "c2" } });
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-disabled", "true");
    }
  });

  it("asks for the name", async () => {
    const onDelete = vi.fn(() => new Promise(() => {}));
    render(view({ check: async () => empty, onDelete, confirmText: "Nordwind" }));
    const user = userEvent.setup();
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(await del());
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("This doesn’t match Nordwind");
    expect(onDelete).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox"), "Nordwind ");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(await del());
    expect(onDelete).toHaveBeenCalled();
    // While it is being deleted nothing here can be changed or closed.
    expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("aria-disabled", "true");
  });

  it("has no Delete when blocked, and offers to archive", async () => {
    const onArchive = vi.fn();
    render(
      view({
        check: async () => ({
          ...report,
          blockers: [
            { id: "h", text: "A bill is open" },
            { id: "i", text: "A contract", href: "#contract" },
          ],
        }),
        onArchive,
        confirmText: "Nordwind",
      }),
    );
    expect(await screen.findByText("A bill is open")).toBeInTheDocument();
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["A contract"]);
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Archive instead" }));
    expect(onArchive).toHaveBeenCalled();
  });

  it("makes no link of an address that runs a script", async () => {
    const href = "javascript:alert(1)";
    const blockers = [{ id: "a", text: "An open bill", href }];
    const links = [{ ...report.links[0], examples: [{ id: "1", title: "R-1", href }] }];
    render(view({ check: async () => ({ blockers, links }) as DeletionReport }));
    expect(await screen.findByText("An open bill")).toBeVisible();
    for (const button of screen.getAllByRole("button")) fireEvent.click(button);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps its form from the one around it, and sends nothing that may not go", async () => {
    const outer = vi.fn();
    const onDelete = vi.fn();
    const check = async () => ({ ...empty, blockers: [{ id: "a", text: "An open bill" }] });
    render(<form onSubmit={outer}>{view({ check, onDelete })}</form>);
    await screen.findByText("An open bill");
    const form = screen.getByRole("alertdialog").querySelector("form") as HTMLFormElement;
    // `false` says that the browser is kept from sending it.
    expect(fireEvent.submit(form)).toBe(false);
    expect(outer).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("is described by what was found, and shows nothing of the rest", async () => {
    const texts = () => screen.getByRole("alertdialog").textContent;
    const at = (name: string, found?: DeletionReport, onArchive?: () => void) =>
      view({
        thing: { name, kind: "list" },
        check: async () => found as DeletionReport,
        onArchive,
      });
    const archive = () => screen.queryByRole("button", { name: "Archive instead" });
    const link = { kind: "a", label: "notes", count: 3, ways: ["keep"] as const };
    const { rerender } = render(at("A", { ...empty, links: [link] }));
    const dialog = screen.getByRole("alertdialog");
    await waitFor(() => expect(dialog).toHaveAccessibleDescription("What belongs to it"));
    expect(texts()).toBe("Delete A?What belongs to it3 notesKeepCancelDelete");
    expect(screen.queryByRole("list")).toBeNull();
    // With one way there is nothing to choose.
    expect(screen.queryByRole("radio")).toBeNull();
    rerender(at("B", empty, () => {}));
    expect(archive()).toBeNull();
    await waitFor(() =>
      expect(dialog).toHaveAccessibleDescription("Nothing else hangs on this list."),
    );
    expect(archive()).toBeNull();
    rerender(at("C", { ...empty, blockers: [{ id: "a", text: "An open bill" }] }));
    await waitFor(() => expect(dialog).toHaveAccessibleDescription("It can’t be deleted yet"));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "An open bill",
    ]);
    expect(archive()).toBeNull();
    rerender(at("D", undefined, () => {}));
    await screen.findByRole("button", { name: "Try again" });
    expect(dialog).not.toHaveTextContent("Looking");
    expect(archive()).toBeNull();
  });

  it("waits for the day it may go", async () => {
    render(
      view({
        check: async () => ({ ...empty, allowedFrom: "2031-05-03T12:00:00Z" }),
        now: new Date("2030-01-01"),
      }),
    );
    expect(await screen.findByText("It may be deleted from May 3, 2031")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });

  it("gives no Delete after a failed look, and looks again", async () => {
    let failed = false;
    render(
      view({
        check: async () => {
          if (failed) return empty;
          failed = true;
          throw new Error("x");
        },
      }),
    );
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await del()).toBeInTheDocument();
  });

  it("shows a refusal and stays", async () => {
    render(view({ check: async () => empty, onDelete: () => Promise.reject(new Error("Held.")) }));
    await userEvent.click(await del());
    expect(await screen.findByText("Held.")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it.each([undefined, "a text", new Error("")])(
    "has its own words when %o refuses",
    async (error) => {
      const check = async () => ({ ...empty, blockers: [{ id: "a", text: "An open bill" }] });
      const onArchive = () => Promise.reject(error);
      render(view({ check, onArchive, labels: { failed: "Nicht gelöscht" } }));
      await userEvent.click(await screen.findByRole("button", { name: "Archive instead" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Nicht gelöscht");
    },
  );

  const linked = {
    blockers: [],
    links: [{ kind: "inv", label: "invoices", count: 1234, ways: ["delete", "move"] as const }],
  };

  it("writes numbers as the date settings around it say", async () => {
    render(
      <DateSettingsProvider locale="de-DE">
        <DeletionCheck
          defaultOpen
          thing={{ name: "N", kind: "customer" }}
          check={async () => linked}
          onDelete={() => {}}
        />
      </DateSettingsProvider>,
    );
    expect(await screen.findByText(/1\.234/)).toBeInTheDocument();
  });

  it("keeps the focus in the dialog when it looks again", async () => {
    render(
      <DeletionCheck
        defaultOpen
        thing={{ name: "N", kind: "customer" }}
        check={() => Promise.reject(new Error("x"))}
        onDelete={() => {}}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(document.body).not.toHaveFocus();
  });

  it("forgets whom to move to when the picker goes", async () => {
    const onDelete = vi.fn();
    render(
      <DeletionCheck
        defaultOpen
        thing={{ name: "N", kind: "customer" }}
        check={async () => linked}
        onDelete={onDelete}
        movePicker={(_, choose) => <Picker choose={choose} />}
      />,
    );
    await userEvent.click(await screen.findByRole("radio", { name: "Move to another" }));
    await userEvent.click(screen.getByRole("button", { name: "nobody" }));
    await userEvent.click(screen.getByRole("radio", { name: "Delete along" }));
    await userEvent.click(screen.getByRole("radio", { name: "Move to another" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("says what came of the look, and that it looks only when it looks again", async () => {
    let answer: (found: DeletionReport | Error) => void = () => {};
    const check = () =>
      new Promise<DeletionReport>((done, no) => {
        answer = (found) => (found instanceof Error ? no(found) : done(found));
      });
    const at = (thing: DeletionCheckOwnProps["thing"]) => view({ check, thing });
    const { rerender } = render(at(thing));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveAccessibleDescription("Looking for what belongs to it");
    await act(async () => void (await new Promise((done) => setTimeout(done, 200))));
    // Read out with the dialog already.
    expect(announced()).toBe("");
    await act(async () => answer(new Error("x")));
    await waitFor(() => expect(announced()).toBe("Couldn’t look for what belongs to it"));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(announced()).toBe("Looking for what belongs to it"));
    await act(async () => answer(report));
    await waitFor(() => expect(announced()).toBe("What belongs to it, 234 invoices"));
    rerender(at({ name: "Harbour", kind: "ship" }));
    await waitFor(() => expect(dialog).toHaveAccessibleDescription(/^Looking/));
    await act(async () => answer(empty));
    await waitFor(() => expect(announced()).toBe("Nothing else hangs on this ship."));
    rerender(at({ name: "Nordwind", kind: "ship" }));
    await waitFor(() => expect(dialog).toHaveAccessibleDescription(/^Looking/));
    await act(async () => answer({ ...empty, blockers: [{ id: "a", text: "An open bill" }] }));
    await waitFor(() => expect(announced()).toBe("It can’t be deleted yet"));
  });

  it("looks anew when another thing takes the place of the first, and keeps the focus", async () => {
    const onDelete = vi.fn();
    const { rerender } = render(view({ check: async () => empty, onDelete }));
    (await del()).focus();
    const other = { name: "Harbour", kind: "customer" };
    const look = {
      check: async () => report,
      movePicker: (_: string, choose: (id: string | null) => void) => <Picker choose={choose} />,
      onDelete,
    };
    rerender(view({ ...look, thing: other }));
    // Nothing of the first look is left to delete the second thing by.
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(await screen.findByText("234 invoices")).toBeInTheDocument();
    // The same thing in a new object is the same thing.
    await userEvent.click(screen.getByRole("radio", { name: "Delete along" }));
    rerender(view({ ...look, thing: { ...other } }));
    expect(screen.getByRole("radio", { name: "Delete along" })).toBeChecked();
  });

  it("gives no Delete for an answer that is empty or a day it can't read", async () => {
    const { rerender } = render(view({ check: async () => undefined as never }));
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    const check = async () => ({
      blockers: [{ id: "a", text: "On hold", until: "later" }],
      links: [],
      allowedFrom: "soon",
    });
    rerender(view({ check, thing: { name: "Other", kind: "list" } }));
    expect(await screen.findByText("It may be deleted from soon")).toBeInTheDocument();
    expect(screen.getByText("Until later")).toBeInTheDocument();
  });

  it("writes a day as that day in every zone", async () => {
    const check = async () => ({
      blockers: [{ id: "a", text: "On hold", until: "2031-04-01" }],
      links: [],
      allowedFrom: "2031-05-03",
    });
    // Where the reader is, it is still the second.
    render(view({ check, timeZone: "America/New_York", now: new Date("2031-05-03T02:00:00Z") }));
    expect(await screen.findByText("It may be deleted from May 3, 2031")).toBeInTheDocument();
    expect(screen.getByText("Until April 1, 2031")).toBeInTheDocument();
  });

  it("goes by the reader's clock, not by the time the page was made", async () => {
    const check = async () => ({ ...empty, allowedFrom: "2024-01-01" });
    render(
      <DateSettingsProvider now={new Date("2020-01-01")}>{view({ check })}</DateSettingsProvider>,
    );
    expect(await del()).toBeInTheDocument();
  });

  it("takes a kind with no way at all for something in the way", async () => {
    const link = { ...report.links[0], ways: ["move"] } as DeletionReport["links"][number];
    render(view({ check: async () => ({ ...empty, links: [link] }) }));
    expect(await screen.findByText("234 invoices")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription("It can’t be deleted yet");
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });

  it("deletes and archives nothing more while it fades", async () => {
    const onDelete = vi.fn();
    const onArchive = vi.fn();
    const end = fadeForever();
    const at = (open: boolean, found: DeletionReport) =>
      view({ open, check: async () => found, onDelete, onArchive });
    const first = render(at(true, empty));
    const button = await del();
    first.rerender(at(false, empty));
    expect(button).toBeVisible();
    fireEvent.click(button);
    first.unmount();
    const blockers = [{ id: "a", text: "An open bill" }];
    const second = render(at(true, { ...empty, blockers }));
    const archive = await screen.findByRole("button", { name: "Archive instead" });
    second.rerender(at(false, { ...empty, blockers }));
    expect(archive).toBeVisible();
    fireEvent.click(archive);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onArchive).not.toHaveBeenCalled();
    end();
  });

  it("isn't drawn again and again by a picker that tells its choice at each draw", async () => {
    const drawn = vi.fn();
    const movePicker: DeletionCheckOwnProps["movePicker"] = (_, choose) => (
      <Telling choose={choose} drawn={drawn} />
    );
    render(view({ movePicker }));
    await userEvent.click(await screen.findByRole("radio", { name: "Move to another" }));
    await act(async () => {});
    expect(drawn.mock.calls.length).toBeLessThan(6);
  });

  it("names whose examples a button opens, and says how many more there are", async () => {
    render(view({}));
    const button = await screen.findByRole("button", { name: "Show examples" });
    expect(button).toHaveAccessibleDescription("234 invoices");
    await userEvent.click(button);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "R-1",
      "and 233 more",
    ]);
  });

  it("doesn't speak of more examples when all are shown, nor of any when there are none", async () => {
    const [link] = report.links as [DeletionReport["links"][number]];
    const links = [
      { ...link, count: 1 },
      { ...link, kind: "b", examples: [] },
    ];
    render(view({ check: async () => ({ ...empty, links }) }));
    await userEvent.click(await screen.findByRole("button", { name: "Show examples" }));
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["R-1"]);
  });

  it("can't be closed while it deletes, and not deleted twice", async () => {
    let fail = (_: Error) => {};
    const onDelete = vi.fn(() => new Promise((_, no) => (fail = no)));
    const onOpenChange = vi.fn();
    render(view({ check: async () => empty, onDelete, onOpenChange, confirmText: "Nordwind" }));
    await userEvent.type(await screen.findByRole("textbox"), "Nordwind{Enter}{Enter}{Escape}");
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => fail(new Error("x")));
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("lets a late answer close nothing that was opened again", async () => {
    const ends: (() => void)[] = [];
    const onOpenChange = vi.fn();
    const at = (open: boolean) => (
      <DeletionCheck
        open={open}
        onOpenChange={onOpenChange}
        thing={{ name: "N", kind: "customer" }}
        check={async () => ({ blockers: [], links: [] })}
        onDelete={() => new Promise<void>((done) => ends.push(done))}
      />
    );
    const { rerender } = render(at(true));
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    rerender(at(false));
    rerender(at(true));
    await userEvent.click(await del());
    await act(async () => ends[0]?.());
    // The second is still being deleted, and holds the dialog.
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(async () => ends[1]?.());
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });
});
