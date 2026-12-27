import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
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

describe("DeletionCheck", () => {
  it("merges className last and forwards ref", async () => {
    const ref = createRef<HTMLDivElement>();
    render(view({ ref, className: "opacity-50" } as never));
    const dialog = await screen.findByRole("alertdialog");
    expect(ref.current).toBe(dialog);
    expect(dialog).toHaveClass("opacity-50");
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
    render(view({ check: async () => empty, onDelete }));
    expect(await screen.findByText("Nothing else hangs on this customer.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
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
    const onDelete = vi.fn();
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
    await user.click(screen.getByRole("radio", { name: "Move to another" }));
    await user.click(await del());
    expect(screen.getByRole("alert")).toHaveTextContent("Choose where the invoices go");
    expect(screen.getByRole("button", { name: "Pick" })).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Pick" }));
    await user.click(await del());
    expect(onDelete).toHaveBeenCalledWith({ invoice: { way: "move", to: "c2" } });
  });

  it("asks for the name", async () => {
    const onDelete = vi.fn();
    render(view({ check: async () => empty, onDelete, confirmText: "Nordwind" }));
    const user = userEvent.setup();
    await user.click(await del());
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox"), "Nordwind ");
    await user.click(await del());
    expect(onDelete).toHaveBeenCalled();
  });

  it("has no Delete when blocked, and offers to archive", async () => {
    const onArchive = vi.fn();
    render(
      view({
        check: async () => ({ ...report, blockers: [{ id: "h", text: "A bill is open" }] }),
        onArchive,
      }),
    );
    expect(await screen.findByText("A bill is open")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Archive instead" }));
    expect(onArchive).toHaveBeenCalled();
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

  it("says what came of the look", async () => {
    render(
      <DeletionCheck
        defaultOpen
        thing={{ name: "N", kind: "customer" }}
        check={async () => ({ blockers: [{ id: "a", text: "An open bill" }], links: [] })}
        onDelete={() => {}}
      />,
    );
    await screen.findByText("An open bill");
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .map((el) => el.textContent)
          .join(),
      ).toContain("deleted yet"),
    );
  });

  it("lets a late answer close nothing that was opened again", async () => {
    let end = () => {};
    const onOpenChange = vi.fn();
    const at = (open: boolean) => (
      <DeletionCheck
        open={open}
        onOpenChange={onOpenChange}
        thing={{ name: "N", kind: "customer" }}
        check={async () => ({ blockers: [], links: [] })}
        onDelete={() =>
          new Promise<void>((done) => {
            end = done;
          })
        }
      />
    );
    const { rerender } = render(at(true));
    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    rerender(at(false));
    rerender(at(true));
    await act(async () => end());
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalled();
  });
});
