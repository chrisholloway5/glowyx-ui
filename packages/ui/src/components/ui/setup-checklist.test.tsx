import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment, type Ref, useState } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistDone,
  SetupChecklistHeader,
  SetupChecklistItem,
  type SetupChecklistProps,
} from "./setup-checklist.js";

const steps = [
  { id: "profile", title: "Add your logo" },
  { id: "team", title: "Invite your team" },
  { id: "bank", title: "Connect your bank" },
];

function Step({ id, title, optional }: { id: string; title: string; optional?: boolean }) {
  return (
    <SetupChecklistItem id={id} title={title} optional={optional}>
      <SetupChecklistContent>
        <p>{`About ${id}`}</p>
        <SetupChecklistAction>{`Do ${id}`}</SetupChecklistAction>
      </SetupChecklistContent>
    </SetupChecklistItem>
  );
}

interface ListProps extends SetupChecklistProps {
  rootRef?: Ref<HTMLElement>;
}

function List({ children, rootRef, ...props }: ListProps) {
  return (
    <SetupChecklist {...props} ref={rootRef}>
      <SetupChecklistHeader>First steps</SetupChecklistHeader>
      {steps.map((step) => (
        <Step key={step.id} {...step} />
      ))}
      {children}
      <SetupChecklistDone>That was all</SetupChecklistDone>
    </SetupChecklist>
  );
}

/** An app whose button does the thing itself. */
function Working() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <SetupChecklist value={done}>
      <SetupChecklistItem id="a" title="First">
        <SetupChecklistContent>
          <SetupChecklistAction onClick={() => setDone(["a"])}>Do it</SetupChecklistAction>
        </SetupChecklistContent>
      </SetupChecklistItem>
      <SetupChecklistItem id="b" title="Second">
        <SetupChecklistContent>Text</SetupChecklistContent>
      </SetupChecklistItem>
    </SetupChecklist>
  );
}

const button = (name: RegExp | string) => screen.getByRole("button", { name });
const isOpen = (name: RegExp) => button(name).getAttribute("aria-expanded") === "true";
const bar = () => screen.getByRole("progressbar");
const said = () => screen.getByRole("status").textContent;
const speak = () => act(async () => void (await vi.advanceTimersByTimeAsync(600)));

beforeEach(() => localStorage.clear());

describe("SetupChecklist", () => {
  it("is a named section with a list of headings", async () => {
    const { container } = render(<List value={["profile"]} />);
    const section = screen.getByRole("region", { name: "First steps" });
    expect(section).toHaveAttribute("data-slot", "setup-checklist");
    expect(within(section).getByRole("heading", { level: 2 })).toHaveTextContent("First steps");
    expect(within(section).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("heading", { level: 3, name: "Add your logo, Done" })).toBeVisible();
    expect(bar()).toHaveAttribute("aria-valuetext", "1 of 3 done");
    await expectNoA11yViolations(container);
  });

  it("opens the first that isn't done", () => {
    render(<List value={["profile"]} />);
    expect(isOpen(/Invite/)).toBe(true);
    expect(isOpen(/logo/)).toBe(false);
  });

  it("goes on to the next when the open one gets done", () => {
    const onItemChange = vi.fn();
    const { rerender } = render(<List onItemChange={onItemChange} />);
    rerender(<List value={["profile"]} onItemChange={onItemChange} />);
    expect(isOpen(/Invite/)).toBe(true);
    expect(onItemChange).toHaveBeenCalledExactlyOnceWith("team", {
      reason: "item-done",
      event: undefined,
    });
  });

  it("stays where somebody reads when another one gets done", async () => {
    const { rerender } = render(<List />);
    await userEvent.click(button(/Connect/));
    rerender(<List value={["profile"]} />);
    expect(isOpen(/Connect/)).toBe(true);
    expect(isOpen(/Invite/)).toBe(false);
  });

  it("stays closed when somebody has closed the open one", async () => {
    const { rerender } = render(<List />);
    await userEvent.click(button(/logo/));
    rerender(<List value={["profile"]} />);
    expect(isOpen(/Invite/)).toBe(false);
  });

  it("goes back to one that was left out, and then opens none", () => {
    const { rerender } = render(<List value={["team"]} defaultItem="bank" />);
    rerender(<List value={["team", "bank"]} />);
    expect(isOpen(/logo/)).toBe(true);
    rerender(<List value={["team", "bank", "profile"]} />);
    expect(isOpen(/logo/)).toBe(false);
  });

  it("asks the owner of `item`", async () => {
    const onItemChange = vi.fn();
    render(<List item="bank" onItemChange={onItemChange} />);
    expect(isOpen(/Connect/)).toBe(true);
    await userEvent.click(button(/logo/));
    expect(isOpen(/Connect/)).toBe(true);
    expect(onItemChange).toHaveBeenCalledWith(
      "profile",
      expect.objectContaining({ reason: "trigger-press" }),
    );
  });

  it("keeps the focus when the button that had it is hidden", async () => {
    render(<Working />);
    await userEvent.click(button("Do it"));
    expect(button(/First/)).toHaveFocus();
    expect(isOpen(/Second/)).toBe(true);
  });

  it("doesn't count optional ones, nor wait for them", () => {
    render(
      <List value={["profile", "team", "bank"]}>
        <Step id="app" title="Get the app" optional />
      </List>,
    );
    expect(bar()).toHaveAttribute("aria-valuetext", "3 of 3 done");
    expect(button(/^Get the app ?, ?Optional$/)).toBeInTheDocument();
    expect(screen.getByText("That was all")).toBeVisible();
  });

  it("shows its end only when all are done", () => {
    render(<List value={["profile", "team"]} />);
    expect(screen.queryByText("That was all")).toBeNull();
  });

  it("says what got done, once, and nothing at first", async () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<List value={[]} />);
      await speak();
      expect(said()).toBe("");
      rerender(<List value={["profile"]} />);
      await speak();
      expect(said()).toBe("Add your logo: done. 1 of 3 done");
      rerender(<List value={["profile", "team", "bank"]} />);
      await speak();
      expect(said()).toBe("All done");
    } finally {
      vi.useRealTimers();
    }
  });

  it("opens the first of items that come later, and says nothing of what was done before", async () => {
    vi.useFakeTimers();
    try {
      const list = (loaded: typeof steps) => (
        <SetupChecklist value={["profile"]}>
          {loaded.map((step) => (
            <Step key={step.id} {...step} />
          ))}
        </SetupChecklist>
      );
      const { rerender } = render(list([]));
      rerender(list(steps));
      expect(isOpen(/Invite/)).toBe(true);
      await speak();
      expect(said()).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("locks later items of a sequential one, and says why", () => {
    const { rerender } = render(<List sequential />);
    expect(button(/logo/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Invite/ })).toBeNull();
    const [, second, third] = screen.getAllByRole("listitem");
    expect(second).toHaveTextContent("Comes after “Add your logo”");
    expect(third).toHaveTextContent("Comes after “Add your logo”");
    rerender(<List sequential value={["profile"]} />);
    expect(isOpen(/Invite/)).toBe(true);
    expect(third).toHaveTextContent("Comes after “Invite your team”");
  });

  it("takes a reason of one's own", () => {
    render(
      <SetupChecklist>
        <SetupChecklistItem id="a" title="Publish" disabledReason="Only an owner can do this">
          <SetupChecklistContent>Text</SetupChecklistContent>
        </SetupChecklistItem>
      </SetupChecklist>,
    );
    expect(screen.getByRole("listitem")).toHaveTextContent("Only an owner can do this");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has a checkbox beside the button, for what a person ticks", async () => {
    const onDoneChange = vi.fn();
    const { container } = render(
      <SetupChecklist>
        <SetupChecklistItem id="a" title="Read the guide" onDoneChange={onDoneChange}>
          <SetupChecklistContent>Text</SetupChecklistContent>
        </SetupChecklistItem>
      </SetupChecklist>,
    );
    const box = screen.getByRole("checkbox", { name: "Mark “Read the guide” as done" });
    expect(box.closest("button[aria-expanded]")).toBeNull();
    await userEvent.click(box);
    expect(onDoneChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(isOpen(/^Read/)).toBe(true);
    expect(box).not.toBeChecked();
    await expectNoA11yViolations(container);
  });

  it("reads fragments, and components that take an item's props", () => {
    render(
      <SetupChecklist value={["a"]}>
        <Fragment key="one">
          <Step id="a" title="One" />
          <SetupChecklistItem id="b" title="Two" />
        </Fragment>
        {false}
        <Step id="c" title="Three" />
        <p>Need help?</p>
      </SetupChecklist>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    // The second has nothing to open.
    expect(isOpen(/Three/)).toBe(true);
    expect(screen.getByText("Need help?").closest("ol")).toBeNull();
  });

  it("folds, and remembers it", async () => {
    const onExpandedChange = vi.fn();
    const { unmount } = render(<List rememberAs="steps" onExpandedChange={onExpandedChange} />);
    const fold = button("Steps");
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(fold);
    expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(bar()).toBeVisible();
    unmount();
    render(<List rememberAs="steps" />);
    expect(button("Steps")).toHaveAttribute("aria-expanded", "false");
  });

  it("can be taken away, and says where to find it", async () => {
    const onOpenChange = vi.fn();
    render(<List closable onOpenChange={onOpenChange} restoreHint="You find it under Help." />);
    await userEvent.click(button("Close"));
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "close-press" }),
    );
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByText("You find it under Help.")).toHaveFocus();
  });

  it("leaves no hint on the next visit", () => {
    const { container } = render(<List open={false} restoreHint="You find it under Help." />);
    expect(container).toBeEmptyDOMElement();
  });

  it("floats as a button that opens the list", async () => {
    render(<List variant="floating" value={["profile"]} />);
    const pill = button(/First steps/);
    expect(pill).toHaveTextContent("1 of 3 done");
    expect(screen.queryByRole("list")).toBeNull();
    await userEvent.click(pill);
    const popup = await screen.findByRole("dialog", { name: "First steps" });
    expect(within(popup).getAllByRole("listitem")).toHaveLength(3);
    expect(within(popup).queryByRole("button", { name: "Steps" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(pill).toHaveAttribute("aria-expanded", "false");
  });

  it("draws a ring with the same value, or only the count", () => {
    const { rerender } = render(<List value={["team"]} progress="ring" />);
    expect(bar()).toHaveAttribute("aria-valuetext", "1 of 3 done");
    expect(bar()).toHaveTextContent("1/3");
    rerender(<List value={["team"]} progress="count" />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByText("1 of 3 done")).not.toHaveAttribute("aria-hidden");
  });

  it("has an action that is a link or a button, and steps back when done", () => {
    render(
      <SetupChecklist value={["a"]} defaultItem="a">
        <SetupChecklistItem id="a" title="One">
          <SetupChecklistContent>
            <SetupChecklistAction href="/team">Open the team</SetupChecklistAction>
            <SetupChecklistAction>Import</SetupChecklistAction>
          </SetupChecklistContent>
        </SetupChecklistItem>
      </SetupChecklist>,
    );
    const link = screen.getByRole("link", { name: "Open the team" });
    expect(link).toHaveAttribute("href", "/team");
    expect(link).toHaveAttribute("data-variant", "outline");
    expect(button("Import")).toHaveAttribute("data-variant", "outline");
  });

  it("takes words, a ref, a className and a style", () => {
    const ref = createRef<HTMLElement>();
    render(
      <List
        rootRef={ref}
        className="mt-8"
        style={{ order: 2 }}
        value={["team"]}
        labels={{ count: (done, total) => `${done} von ${total}`, done: "Erledigt" }}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("region", { name: "First steps" }));
    expect(ref.current).toHaveClass("mt-8");
    expect(ref.current).toHaveStyle({ order: "2" });
    expect(bar()).toHaveAttribute("aria-valuetext", "1 von 3");
    expect(button("Invite your team, Erledigt")).toBeInTheDocument();
  });

  it("is whole on a server, and holds with nothing in it", () => {
    expect(renderToString(<List value={["profile"]} />)).toContain("About team");
    render(<SetupChecklist aria-label="Nothing yet" />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
