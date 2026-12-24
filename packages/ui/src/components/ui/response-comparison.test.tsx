import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ResponseComparison,
  ResponseComparisonChoice,
  ResponseComparisonItem,
  type ResponseComparisonProps,
} from "./response-comparison.js";

type Status = "running" | "done" | "error" | "stopped" | "waiting";

function Two({
  a = "done",
  b = "done",
  ...props
}: ResponseComparisonProps & { a?: Status; b?: Status }) {
  return (
    <ResponseComparison {...props}>
      <ResponseComparisonItem
        value="nova-3"
        label="Nova 3"
        mark={<i data-testid="mark">N3</i>}
        status={a}
        meta="1.2s, 310 tokens"
      >
        Take the early train.
      </ResponseComparisonItem>
      <ResponseComparisonItem value="atlas" label="Atlas Mini" status={b} meta="0.4s, 90 tokens">
        Go by car.
      </ResponseComparisonItem>
    </ResponseComparison>
  );
}

function Count() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      Read {count} times
    </button>
  );
}

const Mine = ({ name }: { name: string }) => (
  <ResponseComparisonItem value={name} label={name}>
    Yes.
  </ResponseComparisonItem>
);

const radio = (name: string) => screen.getByRole("radio", { name });
const regions = () => screen.getAllByRole("region").map((el) => el.getAttribute("aria-labelledby"));

afterEach(() => vi.useRealTimers());

describe("ResponseComparison", () => {
  it("has a region with a heading for each answer, and one named question after both", () => {
    const { container } = render(<Two />);
    const one = screen.getByRole("region", { name: "Nova 3" });
    expect(within(one).getByRole("heading", { level: 3, name: "Nova 3" })).toBeInTheDocument();
    expect(one).toHaveTextContent("1.2s, 310 tokens");
    expect(new Set(regions()).size).toBe(2);
    const group = screen.getByRole("radiogroup", { name: "Which answer is better?" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((el) => el.textContent),
    ).toEqual(["Nova 3 is better", "Atlas Mini is better", "About the same", "Neither is good"]);
    expect(one.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector("[data-chosen]")).toBeNull();
  });

  it("says what was chosen, marks it and lets it be changed", async () => {
    const onValueChange = vi.fn();
    render(<Two onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.click(radio("Atlas Mini is better"));
    expect(onValueChange).toHaveBeenLastCalledWith("atlas", expect.anything());
    expect(radio("Atlas Mini is better")).toBeChecked();
    expect(screen.getByRole("region", { name: "Atlas Mini" })).toHaveTextContent("Chosen");
    expect(screen.getByRole("region", { name: "Nova 3" })).not.toHaveTextContent("Chosen");
    await user.click(radio("About the same"));
    expect(onValueChange).toHaveBeenLastCalledWith("same", expect.anything());
    expect(screen.queryByText("Chosen")).toBeNull();
  });

  it("goes by its owner's value, and by a refusal", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Two value={null} />);
    await user.click(radio("Nova 3 is better"));
    expect(radio("Nova 3 is better")).not.toBeChecked();
    rerender(<Two value="nova-3" disabled />);
    expect(radio("Nova 3 is better")).toBeChecked();
    expect(radio("Atlas Mini is better")).toHaveAttribute("aria-disabled", "true");
  });

  it("can be refused without an owner too", async () => {
    render(<Two onValueChange={(_, details) => details.cancel()} />);
    await userEvent.setup().click(radio("Nova 3 is better"));
    expect(radio("Nova 3 is better")).not.toBeChecked();
  });

  it("waits with the choice until all have finished, and says why and when", () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    const { rerender } = render(<Two b="running" onValueChange={onValueChange} />);
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAccessibleDescription("You can choose when all of them are finished.");
    fireEvent.click(radio("Nova 3 is better"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("region", { name: "Atlas Mini" })).toHaveTextContent("Running");
    rerender(<Two b="stopped" onValueChange={onValueChange} />);
    expect(group).not.toHaveAccessibleDescription();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("You can choose now.");
    fireEvent.click(radio("Nova 3 is better"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("doesn't let a failed answer be chosen, nor chooses the other", () => {
    const onValueChange = vi.fn();
    render(<Two b="error" onValueChange={onValueChange} />);
    fireEvent.click(radio("Atlas Mini is better"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(radio("Atlas Mini is better")).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryAllByRole("radio", { checked: true })).toHaveLength(0);
    expect(screen.getByRole("region", { name: "Atlas Mini" })).toHaveTextContent("Failed");
    expect(radio("Neither is good")).not.toHaveAttribute("aria-disabled", "true");
  });

  it.each(["columns", "tabs"] as const)("gives nothing away while blind, in %s", (layout) => {
    vi.useFakeTimers();
    const { container } = render(<Two blind layout={layout} />);
    expect(container.innerHTML).not.toMatch(/nova|atlas|tokens|N3|1\.2s|0\.4s/i);
    if (layout === "columns") {
      expect(screen.getByRole("region", { name: "Answer A" })).toBeInTheDocument();
    } else expect(screen.getByRole("tab", { name: "Answer B" })).toBeInTheDocument();
    fireEvent.click(radio("A is better"));
    expect(screen.getAllByText("Nova 3").length).toBeGreaterThan(0);
    expect(container).toHaveTextContent("310 tokens");
    expect(screen.getByTestId("mark")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Answer A is Nova 3. Answer B is Atlas Mini.",
    );
  });

  it("gives nothing away in what a server sends", () => {
    const html = renderToString(<Two blind />);
    expect(html).not.toMatch(/nova|atlas|tokens/i);
    expect(html).toContain("Answer A");
    expect(html).toContain("B is better");
  });

  it("doesn't choose with the arrow keys, which would end a blind reading", async () => {
    const onValueChange = vi.fn();
    render(<Two blind onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.tab();
    expect(radio("A is better")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(radio("B is better")).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("same", expect.anything());
    await user.keyboard("{ArrowRight} ");
    expect(onValueChange).toHaveBeenLastCalledWith("neither", expect.anything());
  });

  it("leaves the chosen one alone, with a way back that keeps the focus", async () => {
    render(<Two collapseAfterChoice />);
    const user = userEvent.setup();
    await user.click(radio("Nova 3 is better"));
    expect(screen.queryByRole("region", { name: "Atlas Mini" })).toBeNull();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    const back = screen.getByRole("button", { name: "Show all answers" });
    expect(back).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("region", { name: "Atlas Mini" })).toBeInTheDocument();
    expect(radio("Nova 3 is better")).toHaveFocus();
    await user.click(radio("About the same"));
    expect(screen.getAllByRole("region")).toHaveLength(2);
  });

  it("doesn't take the focus when its owner sets the value", () => {
    const { rerender } = render(<Two collapseAfterChoice value={null} />);
    rerender(<Two collapseAfterChoice value="atlas" />);
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(document.body).toHaveFocus();
  });

  it("shows one at a time in tabs, and keeps what is in the others", async () => {
    const inside = (layout: "tabs" | "columns") => (
      <ResponseComparison layout={layout} choice={null}>
        <ResponseComparisonItem value="a" label="Nova 3">
          <Count />
        </ResponseComparisonItem>
        <ResponseComparisonItem value="b" label="Atlas Mini" status="running">
          Go by car.
        </ResponseComparisonItem>
      </ResponseComparison>
    );
    const { rerender } = render(inside("columns"));
    const user = userEvent.setup();
    expect(screen.queryByRole("tablist")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Read 0 times" }));
    rerender(inside("tabs"));
    expect(screen.getByRole("tabpanel", { name: "Nova 3" })).toHaveTextContent("Read 1 times");
    expect(screen.queryByText("Go by car.")).not.toBeVisible();
    const other = screen.getByRole("tab", { name: /^Atlas Mini\s*Running$/ });
    await user.click(other);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Go by car.");
    expect(other).toHaveAttribute("aria-controls", screen.getByRole("tabpanel").id);
    rerender(inside("columns"));
    expect(screen.getByRole("button", { name: "Read 1 times" })).toBeVisible();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  it("knows answers that a component of the app wraps, in their order", () => {
    const { rerender } = render(
      <ResponseComparison>
        <Mine key="b" name="B" />
        <Mine key="c" name="C" />
      </ResponseComparison>,
    );
    rerender(
      <ResponseComparison>
        <Mine key="a" name="A" />
        <Mine key="b" name="B" />
        <Mine key="c" name="C" />
      </ResponseComparison>,
    );
    expect(screen.getAllByRole("radio").map((el) => el.textContent)).toEqual([
      "A is best",
      "B is best",
      "C is best",
      "About the same",
      "None is good",
    ]);
  });

  it("takes options, words and states of the app's own", () => {
    render(
      <Two
        a="running"
        blind
        labels={{ answer: (letter) => `Antwort ${letter}`, question: () => "Welche ist besser?" }}
        statusLabels={{ running: "Schreibt" }}
        choice={
          <ResponseComparisonChoice
            options={[
              { value: "nova-3", label: "Links" },
              { value: "atlas", label: "Rechts" },
            ]}
          />
        }
      />,
    );
    expect(screen.getByRole("region", { name: "Antwort A" })).toHaveTextContent("Schreibt");
    expect(screen.getByRole("radiogroup", { name: "Welche ist besser?" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
  });

  it("scrolls by share when told to, and answers no scrolling of its own", () => {
    const boxes = { "Nova 3": 1100, "Atlas Mini": 300 };
    render(<Two syncScroll />);
    const [a, b] = Object.entries(boxes).map(([name, height]) => {
      const body = screen
        .getByRole("region", { name })
        .querySelector("[data-slot=response-comparison-body]") as HTMLElement;
      Object.defineProperties(body, {
        scrollHeight: { value: height },
        clientHeight: { value: 100 },
      });
      return body;
    }) as [HTMLElement, HTMLElement];
    a.scrollTop = 500;
    fireEvent.scroll(a);
    expect(b.scrollTop).toBe(100);
    // The event of what we moved. Rounded, it would send the first one back.
    fireEvent.scroll(b);
    expect(a.scrollTop).toBe(500);
    b.scrollTop = 200;
    fireEvent.scroll(b);
    expect(a.scrollTop).toBe(1000);
  });

  it("scrolls each by itself otherwise", () => {
    render(<Two />);
    const [a, b] = [...document.querySelectorAll("[data-slot=response-comparison-body]")] as [
      HTMLElement,
      HTMLElement,
    ];
    for (const body of [a, b]) {
      Object.defineProperties(body, { scrollHeight: { value: 500 }, clientHeight: { value: 100 } });
    }
    a.scrollTop = 50;
    fireEvent.scroll(a);
    expect(b.scrollTop).toBe(0);
  });

  it("says where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ResponseComparisonChoice />)).toThrow(/belongs in a ResponseComparison/);
  });
});
