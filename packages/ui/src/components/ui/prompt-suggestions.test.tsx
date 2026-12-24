import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  PromptSuggestion,
  PromptSuggestions,
  type PromptSuggestionsProps,
} from "./prompt-suggestions.js";

const first = ["What is on tonight?", "Where can I park?"];

function Questions({
  questions = first,
  ...props
}: PromptSuggestionsProps & { questions?: string[] }) {
  return (
    <PromptSuggestions {...props}>
      {questions.map((question) => (
        <PromptSuggestion key={question} value={question} />
      ))}
    </PromptSuggestions>
  );
}

/** Asks for the next questions, as an answer brings them. */
function Chat({ layout }: Pick<PromptSuggestionsProps, "layout">) {
  const [step, setStep] = useState(0);
  return (
    <>
      <Questions
        layout={layout}
        loading={step === 1}
        questions={step === 0 ? first : ["And tomorrow?", "How late is it open?"]}
        onSuggestionClick={() => setStep(1)}
      />
      <button type="button" onClick={() => setStep(2)}>
        Arrive
      </button>
    </>
  );
}

const list = () => screen.getByRole("list", { name: "Suggestions" });
const button = (name: string) => screen.getByRole("button", { name });

describe("PromptSuggestions", () => {
  it("is a named list of buttons named after what they ask", () => {
    render(<Questions />);
    expect(list()).not.toHaveAttribute("aria-busy");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(button("What is on tonight?")).toHaveAttribute("type", "button");
  });

  it("takes its name from a heading", () => {
    render(
      <>
        <h2 id="ask">Ask about</h2>
        <Questions aria-labelledby="ask" />
      </>,
    );
    expect(screen.getByRole("list", { name: "Ask about" })).toBeInTheDocument();
  });

  it("calls onSuggestionClick with the value once, also after the button's own onClick", async () => {
    const calls: string[] = [];
    render(
      <PromptSuggestions onSuggestionClick={(value) => calls.push(value)}>
        <PromptSuggestion value="Plan three days in Lisbon" onClick={() => calls.push("own")}>
          Plan a trip
        </PromptSuggestion>
      </PromptSuggestions>,
    );
    await userEvent.click(button("Plan a trip"));
    expect(calls).toEqual(["own", "Plan three days in Lisbon"]);
  });

  it("counts a double click once, and two presses with the keyboard twice", async () => {
    const onSuggestionClick = vi.fn();
    render(<Questions onSuggestionClick={onSuggestionClick} />);
    await userEvent.dblClick(button("Where can I park?"));
    expect(onSuggestionClick).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Enter} ");
    expect(onSuggestionClick).toHaveBeenCalledTimes(3);
  });

  it("doesn't submit the form around it", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Questions />
      </form>,
    );
    await userEvent.click(button("Where can I park?"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("draws nothing without suggestions", () => {
    const { container, rerender } = render(<Questions questions={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<PromptSuggestions>{false}</PromptSuggestions>);
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ["wrap", 3],
    ["scroll", 3],
    ["grid", 4],
  ] as const)("shows placeholders while loading in %s", (layout, count) => {
    const { container } = render(<Questions layout={layout} loading />);
    expect(list()).toHaveAttribute("aria-busy", "true");
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(count);
  });

  it("shows as many placeholders as asked for, before there is any suggestion", () => {
    const { container } = render(<PromptSuggestions loading loadingCount={2} />);
    expect(container.querySelectorAll("[data-slot=skeleton]")).toHaveLength(2);
  });

  it.each(["wrap", "scroll"] as const)(
    "keeps the focus in the list when others come in %s",
    async (layout) => {
      render(<Chat layout={layout} />);
      await userEvent.tab();
      expect(button("What is on tonight?")).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      expect(list()).toHaveFocus();
      // It isn't a stop of its own.
      await userEvent.tab();
      expect(button("Arrive")).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      // Somebody who has gone on isn't called back.
      expect(button("Arrive")).toHaveFocus();
      await userEvent.tab({ shift: true });
      expect(button("How late is it open?")).toHaveFocus();
    },
  );

  it("keeps the focus where the first suggestions came later", async () => {
    const { rerender } = render(<Questions questions={[]} />);
    rerender(<Questions />);
    await userEvent.tab();
    rerender(<Questions questions={["And tomorrow?"]} />);
    expect(list()).toHaveFocus();
  });

  it("stays in place with the focus while all are out of use", async () => {
    const onSuggestionClick = vi.fn();
    const { rerender } = render(<Questions onSuggestionClick={onSuggestionClick} />);
    await userEvent.tab();
    rerender(<Questions disabled onSuggestionClick={onSuggestionClick} />);
    expect(button("What is on tonight?")).toHaveFocus();
    expect(button("What is on tonight?")).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}");
    await userEvent.click(button("Where can I park?"));
    expect(onSuggestionClick).not.toHaveBeenCalled();
  });

  it("takes a single one out of use", () => {
    render(
      <PromptSuggestions>
        <PromptSuggestion value="Draw a map" disabled />
      </PromptSuggestions>,
    );
    expect(button("Draw a map")).toBeDisabled();
  });

  it("names a card by both of its lines, and hides the icon", () => {
    const card = (layout: PromptSuggestionsProps["layout"]) => (
      <PromptSuggestions layout={layout}>
        <PromptSuggestion value="Plan a trip" description="Three days" icon={<svg role="img" />} />
      </PromptSuggestions>
    );
    const { rerender } = render(card("grid"));
    expect(button("Plan a trip Three days")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    rerender(card("wrap"));
    expect(screen.queryByText("Three days")).not.toBeInTheDocument();
    expect(button("Plan a trip")).toBeInTheDocument();
  });

  it.each(["wrap", "scroll"] as const)("hands on ref, className and attributes in %s", (layout) => {
    const ref = vi.fn();
    render(
      <PromptSuggestions ref={ref} layout={layout} className="mt-8" id="ideas">
        <PromptSuggestion value="Draw a map" />
      </PromptSuggestions>,
    );
    expect(ref).toHaveBeenCalledWith(list());
    expect(list().tagName).toBe("UL");
    expect(list()).toHaveClass("mt-8");
    expect(list()).toHaveAttribute("id", "ideas");
    expect(list()).toHaveAttribute("data-slot", "prompt-suggestions");
  });

  it("scrolls to a chip that takes the focus, and calls an onFocus of the page's too", async () => {
    const onFocus = vi.fn();
    render(<Questions layout="scroll" onFocus={onFocus} />);
    const scrollIntoView = vi.fn();
    button("What is on tonight?").scrollIntoView = scrollIntoView;
    await userEvent.tab();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
  });

  it("says where a suggestion belongs", () => {
    const silence = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PromptSuggestion value="Alone" />)).toThrow("inside PromptSuggestions");
    silence.mockRestore();
  });
});
