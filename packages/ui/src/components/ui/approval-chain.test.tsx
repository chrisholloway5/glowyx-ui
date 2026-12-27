import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { ApprovalPerson, ApprovalStep } from "../../lib/approval-steps.js";
import { ApprovalActions, ApprovalChain } from "./approval-chain.js";

const person = (
  id: string,
  name: string,
  state: ApprovalPerson["state"] = "waiting",
  more = {},
) => ({
  id,
  name,
  state,
  ...more,
});

const steps: ApprovalStep[] = [
  {
    id: "lead",
    title: "Team",
    need: "all",
    people: [person("ana", "Ana", "yes", { at: "2026-05-02T09:00:00Z" })],
  },
  {
    id: "finance",
    title: "Finance",
    need: "one",
    due: "2026-05-04",
    people: [person("ben", "Ben"), person("cleo", "Cleo"), person("dov", "Dov")],
  },
  { id: "board", title: "Board", need: 2, people: [person("eve", "Eve"), person("fay", "Fay")] },
];

const props = { locale: "en-US", timeZone: "UTC", now: "2026-05-03T12:00:00Z" } as const;
const rows = () => screen.getAllByRole("listitem").filter((li) => li.hasAttribute("data-step"));
const sentence = (i: number) =>
  rows()[i]?.querySelector("[data-slot=approval-chain-sentence]")?.textContent;
const status = (i: number) => rows()[i]?.getAttribute("data-status");
const spoken = () =>
  screen
    .getAllByRole("status")
    .map((region) => region.textContent)
    .join("");
/** Longer than an announcement takes. */
const pause = () => new Promise((done) => setTimeout(done, 700));
const approve = () => screen.getByRole("button", { name: "Approve step 2, Finance" });

/** The second step with others in it. */
const withFinance = (...people: ApprovalPerson[]) =>
  steps.map((step) => (step.id === "finance" ? { ...step, people } : step));

/** An app that changes its steps once the decision is in. */
function Live({ send }: { send: (done: () => void) => unknown }) {
  const [shown, setShown] = useState(steps);
  const done = () => setShown(withFinance(person("ben", "Ben", "yes")));
  return (
    <>
      <input aria-label="Other" />
      <ApprovalChain steps={shown} self="ben" onDecide={() => send(done)} {...props} />
    </>
  );
}

/** A step that waits for one more once Ben has decided. */
function Both() {
  const [people, setPeople] = useState([person("ben", "Ben"), person("cleo", "Cleo")]);
  const done = [person("ben", "Ben", "yes"), person("cleo", "Cleo")];
  return (
    <ApprovalChain
      steps={[{ id: "finance", title: "Finance", need: "all", people }]}
      self="ben"
      onDecide={async () => setPeople(done)}
      decisionLabels={{ yes: "OK", decided: (decision, subject) => `${decision}: ${subject}` }}
      {...props}
    />
  );
}

describe("ApprovalChain", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime("2026-05-03T12:00:00Z");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists the steps in order, each beginning with a sentence", () => {
    render(<ApprovalChain steps={steps} {...props} />);
    expect(screen.getByRole("list", { name: "Approval steps" }).tagName).toBe("OL");
    expect(sentence(0)).toBe("Step 1, Team, one person, done");
    expect(sentence(1)).toBe("Step 2, Finance, one of 3, waiting since May 2, due May 4");
    expect(sentence(2)).toBe("Step 3, Board, 2 of 2, not started yet");
    expect(rows()[1]).toHaveAttribute("aria-current", "step");
  });

  it("counts need 2 with three who said yes, and one with one", () => {
    render(
      <ApprovalChain
        steps={[
          {
            id: "a",
            need: 2,
            people: [person("a", "A", "yes"), person("b", "B", "yes"), person("c", "C", "yes")],
          },
          { id: "b", need: "one", people: [person("a", "A"), person("b", "B", "yes")] },
          { id: "c", need: "all", people: [person("a", "A", "yes"), person("b", "B")] },
        ]}
        {...props}
      />,
    );
    expect([status(0), status(1), status(2)]).toEqual(["done", "done", "open"]);
    expect(sentence(0)).toBe("Step 1, 2 of 3, done");
    expect(sentence(1)).toBe("Step 2, one of 2, done");
  });

  it("stops at a refusal and shows its reason", () => {
    render(
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", "no", { note: "No budget" }))}
        {...props}
      />,
    );
    expect([status(1), status(2)]).toEqual(["refused", "skipped"]);
    expect(screen.getByText("No budget")).toBeVisible();
    expect(sentence(2)).toBe("Step 3, Board, 2 of 2, not needed");
  });

  it("says that somebody waits only in a step that still needs them", () => {
    const { rerender } = render(<ApprovalChain steps={steps} {...props} />);
    expect(rows()[1]).toHaveTextContent("Cleo, waiting");
    expect(rows()[2]).toHaveTextContent("Eve, waiting");
    const refused = withFinance(person("ben", "Ben", "no"), person("cleo", "Cleo"));
    rerender(<ApprovalChain steps={refused} {...props} />);
    expect(rows()[1]).toHaveTextContent("Cleo");
    for (const row of rows()) expect(row).not.toHaveTextContent("waiting");
  });

  it("goes back to the start after a send back, with the note", () => {
    render(
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", "back", { note: "Which account?" }))}
        {...props}
      />,
    );
    expect([status(1), status(2)]).toEqual(["back", "skipped"]);
    expect(screen.getByText("Which account?")).toBeVisible();
  });

  it("shows who stands in for someone away, and says when all are away", () => {
    render(
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", "away", { standIn: "Gil" }))}
        {...props}
      />,
    );
    expect(rows()[1]).toHaveTextContent("Ben, away, Gil stands in");
    expect(screen.queryByText("Everyone in this step is away")).not.toBeInTheDocument();
  });

  it("warns when nobody is set, or everyone is away", () => {
    render(
      <ApprovalChain
        steps={[
          { id: "a", need: "all", people: [] },
          { id: "b", need: "all", people: [person("a", "A", "away")] },
        ]}
        {...props}
      />,
    );
    expect(screen.getByText("Nobody is set for this step")).toBeVisible();
    expect(screen.getByText("Everyone in this step is away")).toBeVisible();
  });

  it("marks the open step with a word from the day after it was due, and no later step", () => {
    const due = steps.map((step) => ({ ...step, due: "2026-05-04" }));
    vi.setSystemTime("2026-05-04T23:59:00Z");
    const { rerender } = render(<ApprovalChain steps={due} {...props} />);
    expect(screen.queryByText("overdue")).not.toBeInTheDocument();
    vi.setSystemTime("2026-05-05T00:00:00Z");
    rerender(<ApprovalChain key="later" steps={due} {...props} />);
    expect(screen.getByText("overdue")).toBeVisible();
    expect(rows().map((row) => row.hasAttribute("data-overdue"))).toEqual([false, true, false]);
  });

  it("shows the decision box only for self in the open step", () => {
    const { rerender } = render(<ApprovalChain steps={steps} self="eve" onDecide={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /^Approve/ })).not.toBeInTheDocument();
    rerender(<ApprovalChain steps={steps} self="ben" onDecide={vi.fn()} />);
    expect(approve()).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Decision on step 2, Finance" })).toBeInTheDocument();
    rerender(<ApprovalChain steps={steps} self="ben" />);
    expect(screen.queryByRole("button", { name: /^Approve/ })).not.toBeInTheDocument();
  });

  it("sends one decision for two presses, with the step", async () => {
    const onDecide = vi.fn(() => new Promise<void>(() => {}));
    render(<ApprovalChain steps={steps} self="ben" onDecide={onDecide} {...props} />);
    await userEvent.click(approve());
    await userEvent.click(approve());
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith("yes", { note: "", step: steps[1] });
  });

  it("shows the words of a refused promise and gives the buttons back", async () => {
    const onDecide = () => Promise.reject(new Error("Too late."));
    render(<ApprovalChain steps={steps} self="ben" onDecide={onDecide} {...props} />);
    await userEvent.click(approve());
    expect(screen.getByRole("alert")).toHaveTextContent("Too late.");
    expect(approve()).not.toHaveAttribute("aria-disabled", "true");
  });

  it("says the result and moves the focus to the step that comes next", async () => {
    render(<Live send={async (done) => done()} />);
    await userEvent.click(approve());
    expect(rows()[2]).toHaveFocus();
    await vi.waitFor(() => expect(spoken()).toBe("You approved step 2, Finance"));
  });

  it("says what you did, not that the step is done while it waits for others", async () => {
    render(<Both />);
    await userEvent.click(screen.getByRole("button", { name: "OK step 1, Finance" }));
    expect(rows()[0]).toHaveFocus();
    await vi.waitFor(() => expect(spoken()).toBe("yes: step 1, Finance"));
  });

  it("says a decision once when the app changes the steps later", async () => {
    const { rerender } = render(
      <ApprovalChain steps={steps} self="ben" onDecide={async () => {}} {...props} />,
    );
    await userEvent.click(approve());
    expect(screen.getByText("You approved step 2, Finance").closest("p")).toHaveFocus();
    rerender(
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", "yes"))}
        self="ben"
        onDecide={async () => {}}
        {...props}
      />,
    );
    expect(rows()[2]).toHaveFocus();
    await pause();
    expect(spoken()).toBe("");
  });

  it("keeps the focus on the last step once there is none after it", async () => {
    const chain = (ben: ApprovalPerson["state"]) => (
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", ben)).slice(0, 2)}
        self="ben"
        onDecide={async () => {}}
        {...props}
      />
    );
    const { rerender } = render(chain("waiting"));
    await userEvent.click(approve());
    rerender(chain("yes"));
    expect(rows()[1]).toHaveFocus();
  });

  it("keeps the focus when somebody else decides while you write", async () => {
    const chain = (cleo: ApprovalPerson["state"]) => (
      <ApprovalChain
        steps={withFinance(person("ben", "Ben"), person("cleo", "Cleo", cleo))}
        self="ben"
        onDecide={vi.fn()}
        {...props}
      />
    );
    const { rerender } = render(chain("waiting"));
    await userEvent.click(screen.getByRole("button", { name: "Refuse step 2, Finance" }));
    rerender(chain("yes"));
    expect(rows()[2]).toHaveFocus();
  });

  it("leaves the focus on another button of the chain", async () => {
    let finish!: () => void;
    const chain = (ben: ApprovalPerson["state"]) => (
      <ApprovalChain
        steps={steps.map((step) =>
          step.id === "finance"
            ? { ...step, need: "all", people: [person("ben", "Ben", ben), person("cleo", "Cleo")] }
            : step,
        )}
        self="ben"
        onRemind={vi.fn()}
        onDecide={() =>
          new Promise<void>((resolve) => {
            finish = resolve;
          })
        }
        {...props}
      />
    );
    const { rerender } = render(chain("waiting"));
    await userEvent.click(approve());
    const remind = screen.getByRole("button", { name: "Remind Cleo" });
    act(() => remind.focus());
    await act(async () => finish());
    rerender(chain("yes"));
    expect(remind).toHaveFocus();
  });

  it("leaves the focus alone when somebody has gone on meanwhile", async () => {
    let finish!: () => void;
    const send = (done: () => void) =>
      new Promise<void>((resolve) => {
        finish = () => {
          done();
          resolve();
        };
      });
    render(<Live send={send} />);
    await userEvent.click(approve());
    await userEvent.click(screen.getByRole("textbox", { name: "Other" }));
    await act(async () => finish());
    expect(screen.getByRole("textbox", { name: "Other" })).toHaveFocus();
  });

  it("reminds those who wait, once, and says whom", async () => {
    const onRemind = vi.fn(() => Promise.resolve());
    render(<ApprovalChain steps={steps} self="ben" onRemind={onRemind} {...props} />);
    const remind = screen.getByRole("button", { name: "Remind Cleo and Dov" });
    await userEvent.click(remind);
    await userEvent.click(remind);
    expect(onRemind).toHaveBeenCalledTimes(1);
    expect(onRemind).toHaveBeenCalledWith(steps[1], ["cleo", "dov"]);
    expect(within(rows()[1] as HTMLElement).getByText("Reminded Cleo and Dov")).toBeVisible();
    expect(remind).toHaveFocus();
    await vi.waitFor(() => expect(spoken()).toBe("Reminded Cleo and Dov"));
  });

  it("can remind somebody who came later, and doesn't say that it has", async () => {
    const onRemind = vi.fn(async () => {});
    const chain = (...people: ApprovalPerson[]) => (
      <ApprovalChain steps={withFinance(...people)} onRemind={onRemind} {...props} />
    );
    const { rerender } = render(chain(person("cleo", "Cleo")));
    await userEvent.click(screen.getByRole("button", { name: "Remind Cleo" }));
    rerender(chain(person("cleo", "Cleo"), person("dov", "Dov")));
    expect(screen.getByText("Reminded Cleo", { selector: "span" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Remind Cleo and Dov" }));
    expect(onRemind).toHaveBeenCalledTimes(2);
  });

  it("shows the words of a reminder that failed, and lets you try again", async () => {
    const onRemind = vi.fn(() => Promise.reject(new Error("No mail today.")));
    render(<ApprovalChain steps={steps} onRemind={onRemind} {...props} />);
    const remind = screen.getByRole("button", { name: "Remind Ben, Cleo, and Dov" });
    await userEvent.click(remind);
    expect(screen.getByRole("alert")).toHaveTextContent("No mail today.");
    await userEvent.click(remind);
    expect(onRemind).toHaveBeenCalledTimes(2);
  });

  it("has words of its own for a reminder that failed without a reason", async () => {
    const onRemind = () => Promise.reject();
    render(<ApprovalChain steps={steps} onRemind={onRemind} {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Remind Ben, Cleo, and Dov" }));
    expect(screen.getByRole("alert")).toHaveTextContent("That didn’t work. Try again.");
  });

  it("gives the focus of Remind to the next step when nobody is awaited any more", async () => {
    const chain = (ben: ApprovalPerson["state"]) => (
      <ApprovalChain
        steps={withFinance(person("ben", "Ben", ben))}
        onRemind={async () => {}}
        {...props}
      />
    );
    const { rerender } = render(chain("waiting"));
    await userEvent.click(screen.getByRole("button", { name: "Remind Ben" }));
    rerender(chain("yes"));
    expect(rows()[2]).toHaveFocus();
  });

  it("has the state of the whole for styles", () => {
    const { container, rerender } = render(<ApprovalChain steps={steps} {...props} />);
    expect(container.firstElementChild).toHaveAttribute("data-state", "running");
    rerender(<ApprovalChain steps={steps} self="ben" {...props} />);
    expect(container.firstElementChild).toHaveAttribute("data-state", "mine");
  });

  it("says why earlier approvals don't count", () => {
    render(<ApprovalChain steps={steps} takenBack="Prices changed on 3 May." />);
    expect(screen.getByText("Prices changed on 3 May.")).toBeVisible();
  });

  it("draws the box alone for the foot of a page, and nothing out of turn", () => {
    const { container, rerender } = render(
      <ApprovalActions steps={steps} self="eve" onDecide={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<ApprovalActions steps={steps} self="ben" onDecide={vi.fn()} />);
    expect(approve()).toBeInTheDocument();
  });

  it("alone, keeps saying what you decided until it is your turn again", async () => {
    const box = (ben: ApprovalPerson["state"]) => (
      <ApprovalActions
        steps={withFinance(person("ben", "Ben", ben))}
        self="ben"
        onDecide={async () => {}}
      />
    );
    const { container, rerender } = render(box("waiting"));
    await userEvent.click(approve());
    rerender(box("yes"));
    expect(screen.getByText("You approved step 2, Finance").closest("p")).toHaveFocus();
    rerender(box("waiting"));
    expect(approve()).toBeVisible();
    // Taken away by somebody else: there is nothing of yours to say.
    rerender(box("yes"));
    expect(container).toBeEmptyDOMElement();
  });

  it("alone, says nothing of a decision that failed", async () => {
    const box = (ben: ApprovalPerson["state"]) => (
      <ApprovalActions
        steps={withFinance(person("ben", "Ben", ben))}
        self="ben"
        onDecide={() => Promise.reject(new Error("Too late."))}
      />
    );
    const { container, rerender } = render(box("waiting"));
    await userEvent.click(approve());
    expect(screen.getByRole("alert")).toHaveTextContent("Too late.");
    rerender(box("away"));
    expect(container).toBeEmptyDOMElement();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<ApprovalChain ref={ref} steps={steps} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server, with the words about time", () => {
    expect(renderToString(<ApprovalChain steps={steps} {...props} />)).toContain("waiting since");
  });

  it("has no axe violations", async () => {
    render(<ApprovalChain steps={steps} self="ben" onDecide={vi.fn()} {...props} />);
    await expectNoA11yViolations(document.body);
  });
});
