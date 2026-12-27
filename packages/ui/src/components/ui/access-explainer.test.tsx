import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AccessExplainer, type AccessExplainerProps, type AccessStep } from "./access-explainer.js";

const steps: AccessStep[] = [
  {
    id: "group",
    text: "Mara is a member of Finance",
    source: { kind: "group", label: "Finance", href: "/groups/finance" },
    effect: "allow",
    until: "2027-05-03",
  },
  {
    id: "rule",
    text: "Only from the office",
    source: { kind: "rule", label: "Network rule" },
    effect: "deny",
    decides: true,
  },
  {
    id: "second",
    text: "Payroll is closed at night",
    source: { kind: "rule", label: "Hours" },
    effect: "deny",
    decides: true,
  },
  {
    id: "other",
    text: "No rule for guests",
    source: { kind: "rule", label: "Guests" },
    effect: "none",
  },
];

const explainer = (props: Partial<AccessExplainerProps> = {}) => (
  <AccessExplainer
    person={{ id: "m", name: "Mara Lund" }}
    thing={{ name: "Payroll" }}
    right="open"
    result="denied"
    steps={steps}
    locale="en-US"
    {...props}
  />
);
const sentence = () => screen.getByRole("heading").textContent;

describe("AccessExplainer", () => {
  it("says the result as a heading, one sentence for each result", () => {
    const { rerender } = render(explainer());
    expect(sentence()).toBe("Mara Lund can't open Payroll");
    rerender(explainer({ result: "allowed" }));
    expect(sentence()).toBe("Mara Lund can open Payroll");
    rerender(explainer({ result: "own" }));
    expect(sentence()).toBe("Mara Lund can open Payroll, but only what is their own");
    rerender(explainer({ result: "unknown" }));
    expect(sentence()).toBe("It couldn't be worked out whether Mara Lund can open Payroll");
  });

  it("marks exactly one deciding step, the first of two that claim it", () => {
    render(explainer());
    const marked = screen.getAllByText("This decides");
    expect(marked).toHaveLength(1);
    expect(marked[0]?.closest("li")).toHaveTextContent("Only from the office");
  });

  it("keeps the steps that do not decide in a disclosure that counts them", async () => {
    render(explainer());
    expect(screen.queryByText("No rule for guests")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "1 more was looked at" }));
    expect(screen.getByText("No rule for guests")).toBeInTheDocument();
  });

  it("says until when an allow holds, and links where it is changed", () => {
    render(explainer({ result: "allowed", timeZone: "Pacific/Auckland" }));
    expect(screen.getByText(", until May 3, 2027")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Finance" })).toHaveAttribute(
      "href",
      "/groups/finance",
    );
  });

  it("draws no link to an address that runs a script, and keeps its words", () => {
    const [group] = steps as [AccessStep];
    const href = " java\tscript:alert(1)";
    render(
      explainer({
        thing: { name: "Payroll", href },
        steps: [{ ...group, source: { ...group.source, href } }],
      }),
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(document.querySelector("a")).toBeNull();
    expect(sentence()).toBe("Mara Lund can't open Payroll");
    expect(screen.getByText("Finance", { exact: false, selector: "p" })).toBeInTheDocument();
  });

  it("writes the day for a German reader without the server and the browser telling apart", async () => {
    const Real = Intl.DateTimeFormat;
    const page = explainer({ locale: undefined, result: "allowed" });
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(page);
    expect(host).toHaveTextContent("until May 3, 2027");
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(function german(
      locale?: Intl.LocalesArgument,
      options?: Intl.DateTimeFormatOptions,
    ) {
      return new Real(locale ?? "de-DE", options);
    } as never);
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(host).toHaveTextContent("until 3. Mai 2027");
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  it("keeps a written day in every zone, moves a moment to the reader's, and leaves what is no day", () => {
    const until = (value: string, timeZone: string) => {
      const step = { ...(steps[0] as AccessStep), until: value };
      const view = render(explainer({ steps: [step], timeZone }));
      const text = view.container.querySelector("[data-slot=access-explainer-until]")?.textContent;
      view.unmount();
      return text;
    };
    expect(until("2027-05-03", "America/Anchorage")).toBe(", until May 3, 2027");
    expect(until("2027-05-03T23:00:00Z", "Pacific/Auckland")).toBe(", until May 4, 2027");
    expect(until("the audit", "UTC")).toBe(", until the audit");
  });

  it("draws the initials, and counts more than one", () => {
    const none = steps.map((step) => ({ ...step, effect: "none" as const, decides: false }));
    render(explainer({ steps: none }));
    expect(screen.getByText("ML")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "4 more were looked at" })).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("says the answer once it has arrived after a wait, and at no other time", async () => {
    vi.useFakeTimers();
    const { rerender, container } = render(explainer({ status: "loading" }));
    const said = async () => {
      await act(async () => vi.advanceTimersByTime(700));
      return container.querySelector("[data-slot=announcer]")?.textContent;
    };
    rerender(explainer({ status: "loading" }));
    expect(await said()).toBe("");
    rerender(explainer());
    expect(await said()).toBe("Mara Lund can't open Payroll");
    await act(async () => vi.advanceTimersByTime(6000));
    rerender(explainer({ result: "allowed" }));
    expect(await said()).toBe("");
    vi.useRealTimers();
  });

  it("says of each step what it does, links only what has an address, and marks the one", async () => {
    render(explainer());
    await userEvent.click(screen.getByRole("button", { name: "1 more was looked at" }));
    const [group, rule, second, other] = screen.getAllByRole("listitem") as HTMLElement[];
    expect(group).toHaveTextContent("Allows. Group: Finance");
    expect(rule).toHaveTextContent("Refuses. Rule: Network rule");
    expect(other).toHaveTextContent("Changes nothing. Rule: Guests");
    expect(rule).toHaveAttribute("data-decides", "");
    expect(second).not.toHaveAttribute("data-decides");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(rule?.querySelector("[data-slot=access-explainer-until]")).toBeNull();
    // A line leads from each step to the next of its list, and none from the last.
    const lines = (step?: HTMLElement) =>
      step?.querySelectorAll("[data-slot=access-explainer-line]").length;
    expect([lines(group), lines(second), lines(other)]).toEqual([1, 0, 0]);
  });

  it("links the thing where it has an address, and offers only what there is to offer", () => {
    const { rerender } = render(explainer({ thing: { name: "Payroll", href: "/payroll" } }));
    expect(screen.getByRole("link", { name: "Payroll" })).toHaveAttribute("href", "/payroll");
    expect(screen.queryByRole("button", { name: "Ask for access" })).not.toBeInTheDocument();
    rerender(explainer({ result: "allowed", onAsk: () => {}, steps: [] }));
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    rerender(explainer({ status: "error" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("asks anew for another thing, and has words for a refusal without any", async () => {
    let refuse = false;
    const onAsk = async () => {
      if (refuse) throw new Error("");
    };
    const { rerender, container } = render(explainer({ onAsk }));
    const ask = () => screen.getByRole("button", { name: "Ask for access" });
    await userEvent.click(ask());
    await vi.waitFor(() =>
      expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent(
        "Access was asked for",
      ),
    );
    expect(ask()).toHaveAttribute("aria-disabled", "true");
    rerender(explainer({ onAsk, thing: { name: "Budgets" } }));
    expect(ask()).not.toHaveAttribute("aria-disabled", "true");
    refuse = true;
    await userEvent.click(ask());
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't work");
    rerender(explainer({ onAsk, status: "loading" }));
    expect(container.firstElementChild).not.toHaveAttribute("data-result");
  });

  it("asks for access once, and says a refusal", async () => {
    let answer: (error?: Error) => void = () => {};
    const onAsk = vi.fn(
      () =>
        new Promise<void>((done, fail) => {
          answer = (error) => (error ? fail(error) : done());
        }),
    );
    render(explainer({ onAsk }));
    const button = screen.getByRole("button", { name: "Ask for access" });
    await userEvent.click(button);
    await userEvent.click(button);
    expect(onAsk).toHaveBeenCalledTimes(1);
    await act(async () => answer(new Error("Nobody is there to ask")));
    expect(screen.getByRole("alert")).toHaveTextContent("Nobody is there to ask");
    await userEvent.click(button);
    await act(async () => answer());
    expect(
      screen.getByText("Access was asked for", { selector: "[data-slot=access-explainer-asked]" }),
    ).toBeInTheDocument();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(onAsk).toHaveBeenCalledTimes(2);
  });

  it("shows loading and error, with a way to try again", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(explainer({ status: "loading" }));
    expect(screen.getByText("Working out who can do what")).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    rerender(explainer({ status: "error", onRetry }));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps the focus when the button that was pressed goes", async () => {
    const onRetry = vi.fn();
    const { rerender, container } = render(explainer({ status: "error", onRetry }));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    rerender(explainer({ status: "loading", onRetry }));
    expect(container.firstElementChild).toHaveFocus();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    expect(renderToString(explainer())).toContain("Payroll");
    const ref = createRef<HTMLDivElement>();
    const { container } = render(explainer({ ref, className: "opacity-90" } as never));
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  /** Questions that the test answers. */
  function waiting() {
    const answers: { yes: () => void; no: () => void }[] = [];
    const ask = vi.fn(
      () =>
        new Promise<void>((yes, no) => {
          answers.push({ yes, no: () => no(new Error("down")) });
        }),
    );
    return { ask, answers };
  }

  it("says nothing of a late answer to a question about something else", async () => {
    const { ask, answers } = waiting();
    const { rerender } = render(explainer({ onAsk: ask }));
    const press = () => userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    await press();
    rerender(explainer({ onAsk: ask, thing: { name: "Reports" } }));
    await press();
    expect(ask).toHaveBeenCalledTimes(2);
    await act(async () => answers[0]?.no());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => answers[1]?.no());
    expect(screen.getByRole("alert")).toHaveTextContent("down");
    rerender(explainer({ onAsk: ask, thing: { name: "Budgets" } }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the focus when somebody else allows it, or a step goes", () => {
    const { rerender, container } = render(explainer({ onAsk: () => {} }));
    screen.getByRole("button", { name: "Ask for access" }).focus();
    rerender(explainer({ onAsk: () => {}, result: "allowed" }));
    expect(container.firstElementChild).toHaveFocus();
    screen.getByRole("link", { name: "Finance" }).focus();
    rerender(explainer({ result: "allowed", steps: steps.slice(1) }));
    expect(container.firstElementChild).toHaveFocus();
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      explainer({ onFocus, onKeyDown, onKeyDownCapture, "aria-label": "Ours" }),
    );
    const part = container.querySelector("[data-slot=access-explainer]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  it("keeps the focus when the way to ask goes, or a link", () => {
    const { rerender, container } = render(explainer({ onAsk: () => {} }));
    screen.getByRole("button", { name: "Ask for access" }).focus();
    rerender(explainer());
    expect(container.firstElementChild).toHaveFocus();
    screen.getByRole("link", { name: "Finance" }).focus();
    rerender(
      explainer({
        steps: steps.map((s) => ({ ...s, source: { kind: s.source.kind, label: s.source.label } })),
      }),
    );
    expect(container.firstElementChild).toHaveFocus();
  });

  it("asks anew for another thing of the same words", async () => {
    const { rerender } = render(
      explainer({ onAsk: () => {}, thing: { id: "1", name: "a folder you can't see" } }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    rerender(explainer({ onAsk: () => {}, thing: { id: "2", name: "a folder you can't see" } }));
    expect(screen.getByRole("button", { name: "Ask for access" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows the kind of the thing, and of each source", () => {
    const { container } = render(explainer({ thing: { name: "Payroll", kind: "folder" } }));
    expect(container).toHaveTextContent(/folder/);
    expect(container).toHaveTextContent(/Group/);
    expect(container).toHaveTextContent(/Rule/);
  });

  it("says of no step that it decides while the answer isn't known", () => {
    render(explainer({ result: "unknown" }));
    expect(screen.queryByText("This decides")).toBeNull();
  });

  it.each([[undefined], ["Nobody there"]])("has words for a refusal: %s", async (why) => {
    render(explainer({ onAsk: () => Promise.reject(why) }));
    await userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(why ?? "That didn't work");
  });

  it("says of a right that is over that it has ended", () => {
    const step = { ...(steps[0] as AccessStep), until: "2020-05-03" };
    render(explainer({ steps: [step] }));
    expect(screen.getByText(", ended on May 3, 2020")).toBeInTheDocument();
  });

  it("puts the kind and the name of a source in the order of another language", () => {
    const source = (kind: string, name: ReactNode) => (
      <>
        {name} ({kind === "rule" ? "Regel" : "Gruppe"})
      </>
    );
    render(explainer({ labels: { source } }));
    expect(screen.getByText("Network rule").parentElement).toHaveTextContent(
      "Network rule (Regel)",
    );
  });
});
