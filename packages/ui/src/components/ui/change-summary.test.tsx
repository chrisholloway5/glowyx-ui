import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ChangeSummary, ChangeSummaryDialog, type SummaryChange } from "./change-summary.js";

const three: SummaryChange[] = [
  { name: "price", label: "Price", before: "9 €", after: "11 €", tone: "warning" },
  { name: "name", label: "Name", before: "", after: "Basic" },
  { name: "tax", label: "Tax", before: "7 %", after: "19 %" },
];

function Held({ start = three, onSave }: { start?: SummaryChange[]; onSave?: () => unknown }) {
  const [changes, setChanges] = useState(start);
  const back = (name: string) => setChanges((all) => all.filter((c) => c.name !== name));
  return onSave ? (
    <ChangeSummaryDialog
      defaultOpen
      changes={changes}
      onTakeBack={back}
      onSave={() => {
        setChanges([]);
        return onSave();
      }}
    />
  ) : (
    <ChangeSummary changes={changes} onTakeBack={back} />
  );
}

/** What closes stays in the page, as in the middle of its animation. */
function fadeForever() {
  const running = { finished: new Promise(() => {}), playState: "running" };
  HTMLElement.prototype.getAnimations = () => [running as unknown as Animation];
  return () => delete (HTMLElement.prototype as Partial<HTMLElement>).getAnimations;
}

const button = (label: string) =>
  screen.getByRole("button", { name: `Take back the change of ${label}` });

describe("ChangeSummary", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<ChangeSummary ref={ref} className="opacity-50" changes={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<ChangeSummary changes={three} />)).toContain("Price");
  });

  it("has no axe violations", async () => {
    render(<Held />);
    await expectNoA11yViolations(document.body);
  });

  it("reads one change with old and new in words", () => {
    render(<ChangeSummary changes={[three[1] as SummaryChange]} />);
    expect(screen.getByRole("term")).toHaveTextContent(/^Name$/);
    expect(screen.getByRole("definition")).toHaveTextContent("Before: emptyNow: Basic");
    expect(screen.queryByRole("button", { name: /Take back/ })).toBeNull();
    expect(document.querySelector("[data-slot=change-summary-effect]")).toBeNull();
    expect(document.querySelector("dl")).not.toHaveAttribute("aria-labelledby");
  });

  it.each([null, undefined, false, ""])(
    "says that %o is empty, and of 0 that it is 0",
    (before) => {
      render(<ChangeSummary changes={[{ name: "a", label: "A", before, after: 0 }]} />);
      expect(screen.getByRole("definition")).toHaveTextContent("Before: emptyNow: 0");
    },
  );

  it.each([
    ["Price", "Name"],
    ["Name", "Tax"],
    ["Tax", "Name"],
  ])("after taking back %s the focus is on %s", async (taken, next) => {
    render(<Held />);
    await userEvent.click(button(taken));
    await waitFor(() => expect(button(next)).toHaveFocus());
  });

  it("goes to the empty words after the only one", async () => {
    render(<Held start={three.slice(0, 1)} />);
    await userEvent.click(button("Price"));
    await waitFor(() => expect(screen.getByText("Nothing to save")).toHaveFocus());
  });

  it("goes to Save, which closes, after the only one in the dialog", async () => {
    const onSave = vi.fn();
    render(<Held start={three.slice(0, 1)} onSave={onSave} />);
    await userEvent.click(await screen.findByRole("button", { name: /Take back/ }));
    await waitFor(() => expect(document.activeElement).toHaveTextContent("Close"));
    await userEvent.click(document.activeElement as Element);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the list while saving, although the page empties changes", async () => {
    let finish = () => {};
    render(<Held onSave={() => new Promise<void>((done) => (finish = done))} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toHaveTextContent("Price");
    finish();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows a refusal and stays", async () => {
    render(
      <ChangeSummaryDialog
        defaultOpen
        changes={three}
        onSave={() => Promise.reject(new Error("Too late."))}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Too late.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it.each([undefined, "a text", new Error("")])(
    "has its own words when %o refuses",
    async (error) => {
      render(
        <ChangeSummaryDialog
          defaultOpen
          changes={three}
          onSave={() => Promise.reject(error)}
          labels={{ failed: "Nicht gespeichert" }}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Nicht gespeichert");
    },
  );

  it("opens by its button, reads its description and closes by Cancel", async () => {
    const onOpenChange = vi.fn();
    render(
      <ChangeSummaryDialog
        changes={three}
        onSave={() => {}}
        onOpenChange={onOpenChange}
        title="Look again"
        description="Three things change."
      >
        <button type="button">Review</button>
      </ChangeSummaryDialog>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Review" }));
    const dialog = screen.getByRole("dialog", { name: "Look again" });
    expect(dialog).toHaveAccessibleDescription("Three things change.");
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });

  it("can't be closed while it saves, and can again once that failed", async () => {
    let fail = (_: Error) => {};
    const onOpenChange = vi.fn();
    render(
      <ChangeSummaryDialog
        defaultOpen
        changes={three}
        onOpenChange={onOpenChange}
        onSave={() => new Promise((_, no) => (fail = no))}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("aria-disabled", "true");
    await act(async () => fail(new Error("x")));
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("shows what the page gives again after a refusal and in a new opening", async () => {
    let answer: () => Promise<void> = () => Promise.reject(new Error("Too late."));
    const at = (changes: SummaryChange[], open = true) => (
      <ChangeSummaryDialog
        open={open}
        changes={changes}
        onSave={() => answer()}
        onOpenChange={() => {}}
      />
    );
    const names = () => screen.getAllByRole("term").map((term) => term.textContent);
    const { rerender } = render(at(three));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByRole("alert");
    rerender(at(three.slice(1)));
    expect(names()).toEqual(["Name", "Tax"]);
    expect(screen.queryByRole("button", { name: /Take back/ })).toBeNull();
    // Closed with the refusal in it, and opened again.
    rerender(at(three.slice(1), false));
    rerender(at(three.slice(1)));
    expect(screen.queryByRole("alert")).toBeNull();
    answer = () => Promise.resolve();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    rerender(at([], false));
    rerender(at(three.slice(0, 1)));
    expect(names()).toEqual(["Warning: Price"]);
  });

  it("keeps what was saved in view while it fades, although the page has emptied changes", async () => {
    const end = fadeForever();
    const { container } = render(<Held onSave={() => {}} />);
    // Without a button of the page's own there is none.
    expect(container.querySelector("button")).toBeNull();
    const dialog = screen.getByRole("dialog", { name: "Check your changes" });
    expect(dialog).not.toHaveAttribute("aria-describedby");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(dialog).toHaveAttribute("data-closed");
    expect(dialog).toHaveTextContent("Price");
    end();
  });

  it("takes nothing back while it fades", async () => {
    const onTakeBack = vi.fn();
    const at = (open: boolean) => (
      <ChangeSummaryDialog open={open} changes={three} onSave={() => {}} onTakeBack={onTakeBack} />
    );
    const { rerender } = render(at(true));
    const end = fadeForever();
    rerender(at(false));
    fireEvent.click(button("Tax"));
    expect(onTakeBack).not.toHaveBeenCalled();
    end();
  });

  it("stays open when the page says no to closing", async () => {
    render(
      <ChangeSummaryDialog
        defaultOpen
        changes={three}
        onSave={() => {}}
        onOpenChange={(_, details) => details.cancel()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("forgets the refusal once something of what was refused is taken back", async () => {
    const view = (changes: SummaryChange[]) => (
      <ChangeSummaryDialog
        defaultOpen
        changes={changes}
        onTakeBack={() => {}}
        onSave={() => Promise.reject(new Error("The price is locked."))}
      />
    );
    const { rerender } = render(view(three));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The price is locked.");
    // The same in a new array is the same.
    rerender(view([...three]));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(button("Price"));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the focus in its place when somebody else takes a change back", () => {
    const { rerender } = render(<ChangeSummary changes={three} onTakeBack={() => {}} />);
    button("Tax").focus();
    rerender(<ChangeSummary changes={three.slice(0, 2)} onTakeBack={() => {}} />);
    expect(button("Name")).toHaveFocus();
    // Without a button of its own the list takes it.
    rerender(<ChangeSummary changes={three.slice(0, 2)} data-testid="list" />);
    rerender(<ChangeSummary changes={three.slice(0, 1)} data-testid="list" />);
    expect(screen.getByTestId("list")).toHaveFocus();
  });

  it("puts changes of one section together, under a heading of the level it is given", () => {
    const at = (name: string, section?: string) => ({
      name,
      label: name,
      section,
      before: 1,
      after: 2,
    });
    render(
      <ChangeSummary
        headingLevel={4}
        changes={[at("Street", "Address"), at("Note"), at("City", "Address")]}
      />,
    );
    expect(screen.getAllByRole("heading", { level: 4 })).toHaveLength(1);
    expect(document.querySelector("dl")).toHaveAccessibleName("Address");
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
      "Street",
      "City",
      "Note",
    ]);
  });

  it("says a warning in words, what it leads to, and of which value a button is", () => {
    render(
      <ChangeSummary
        changes={[{ ...three[0], effect: "From 1 June" } as SummaryChange]}
        labels={{ ofValue: (label, when) => `(${label}, ${when})` }}
      />,
    );
    expect(screen.getByRole("term")).toHaveTextContent("Warning: Price");
    expect(screen.getByRole("definition")).toHaveTextContent("From 1 June");
    expect(document.body).toHaveTextContent("More (Price, before)");
    expect(document.body).toHaveTextContent("More (Price, after)");
  });

  it("leaves the buttons in their place while it saves, and takes nothing back", async () => {
    const onTakeBack = vi.fn();
    render(
      <ChangeSummaryDialog
        defaultOpen
        changes={three}
        onTakeBack={onTakeBack}
        onSave={() => new Promise(() => {})}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    await userEvent.click(button("Tax"));
    expect(onTakeBack).not.toHaveBeenCalled();
  });

  it("puts the focus on Close when Cancel goes, and says Close as it is told", async () => {
    const at = (changes: SummaryChange[]) => (
      <ChangeSummaryDialog
        defaultOpen
        changes={changes}
        onSave={() => {}}
        labels={{ close: "Schließen" }}
      />
    );
    const { rerender } = render(at(three));
    (await screen.findByRole("button", { name: "Cancel" })).focus();
    rerender(at([]));
    expect(document.activeElement).toHaveAttribute("data-slot", "button");
    expect(document.activeElement).toHaveTextContent("Schließen");
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("saves nothing more while it fades", async () => {
    const onSave = vi.fn();
    const at = (open: boolean) => (
      <ChangeSummaryDialog open={open} changes={three} onSave={onSave} />
    );
    const { rerender } = render(at(true));
    const save = await screen.findByRole("button", { name: "Save" });
    const end = fadeForever();
    rerender(at(false));
    fireEvent.click(save);
    expect(onSave).not.toHaveBeenCalled();
    end();
  });

  it("can save in a new opening though the last answer never comes or is a late no", async () => {
    const fails: ((error: Error) => void)[] = [];
    const onSave = vi.fn(() => new Promise<void>((_, no) => fails.push(no)));
    const onOpenChange = vi.fn();
    const at = (open: boolean) => (
      <ChangeSummaryDialog
        open={open}
        changes={three}
        onSave={onSave}
        onOpenChange={onOpenChange}
      />
    );
    const { rerender } = render(at(true));
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    rerender(at(false));
    rerender(at(true));
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledTimes(2);
    await act(async () => fails[0]?.(new Error("Too late.")));
    expect(screen.queryByText("Too late.")).toBeNull();
    // The second is still being saved, and holds the dialog.
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("lets a late save close nothing that was opened again", async () => {
    let end = () => {};
    const onOpenChange = vi.fn();
    const at = (open: boolean) => (
      <ChangeSummaryDialog
        open={open}
        onOpenChange={onOpenChange}
        changes={[{ name: "a", label: "A", before: "1", after: "2" }]}
        onSave={() =>
          new Promise<void>((done) => {
            end = done;
          })
        }
      />
    );
    const { rerender } = render(at(true));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    rerender(at(false));
    rerender(at(true));
    await act(async () => end());
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalled();
  });
});
