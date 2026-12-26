import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AgentQuestion,
  AgentQuestionActions,
  AgentQuestionItem,
  type AgentQuestionItemProps,
  AgentQuestionOption,
  AgentQuestionOther,
  type AgentQuestionProps,
  AgentQuestionReceipt,
} from "./agent-question.js";

type OneProps = AgentQuestionProps & { item?: Partial<AgentQuestionItemProps> };

function One({ item, ...props }: OneProps) {
  return (
    <AgentQuestion {...props}>
      <AgentQuestionItem name="region" title="Where should it run?" {...item}>
        <AgentQuestionOption value="fra" title="Frankfurt" description="Closest" recommended />
        <AgentQuestionOption value="dub" title="Dublin" />
        <AgentQuestionOther />
      </AgentQuestionItem>
      <AgentQuestionActions />
    </AgentQuestion>
  );
}

function Three(props: AgentQuestionProps & { required?: boolean }) {
  const { required = false, ...rest } = props;
  return (
    <AgentQuestion {...rest}>
      {["First", "Second", "Third"].map((title) => (
        <AgentQuestionItem
          key={title}
          name={title.toLowerCase()}
          title={title}
          required={required && title === "Second"}
        >
          <AgentQuestionOption value="a" title={`${title} A`} />
          <AgentQuestionOption value="b" title={`${title} B`} />
        </AgentQuestionItem>
      ))}
      <AgentQuestionActions />
    </AgentQuestion>
  );
}

const radio = (name: string) => screen.getByRole("radio", { name });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const other = () => screen.getByRole("textbox", { name: "Write your answer" });
const root = () => screen.getByRole("group", { name: "Question from the assistant" });

afterEach(() => {
  vi.useRealTimers();
});

describe("AgentQuestion", () => {
  it("names the choices by the question, and tags what is recommended without choosing it", () => {
    render(<One item={{ description: "It can't be moved later.", required: true }} />);
    const group = screen.getByRole("radiogroup", { name: "Where should it run?" });
    expect(group).toHaveAccessibleDescription("It can't be moved later.");
    expect(group).toBeRequired();
    expect(radio("Frankfurt Recommended")).not.toBeChecked();
    expect(radio("Frankfurt Recommended")).toHaveAccessibleDescription("Closest");
  });

  it("sends with Send, not with the choice or the arrow keys", async () => {
    const onAnswer = vi.fn();
    render(<One onAnswer={onAnswer} />);
    await userEvent.click(radio("Dublin"));
    await userEvent.keyboard("{ArrowUp}{ArrowDown}");
    expect(radio("Dublin")).toBeChecked();
    expect(onAnswer).not.toHaveBeenCalled();
    await press("Send");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ region: { values: ["dub"], other: null } });
  });

  it("with sendOnSelect sends at a press, but still not at an arrow key", async () => {
    const onAnswer = vi.fn(() => false);
    render(<One sendOnSelect onAnswer={onAnswer} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Dublin")).toBeChecked();
    expect(onAnswer).not.toHaveBeenCalled();
    await userEvent.click(radio("Frankfurt Recommended"));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ region: { values: ["fra"], other: null } });
  });

  it("chooses Something else at the first letter and keeps the words", async () => {
    const onAnswer = vi.fn();
    render(<One onAnswer={onAnswer} />);
    await userEvent.type(other(), "In Porto");
    expect(radio("Something else")).toBeChecked();
    // At its end an arrow key would go on to the next option.
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
    expect(radio("Something else")).toBeChecked();
    await userEvent.click(radio("Dublin"));
    expect(other()).toHaveValue("In Porto");
    await userEvent.click(radio("Something else"));
    await userEvent.type(other(), "{Shift>}{Enter}{/Shift} {Enter}", {
      initialSelectionStart: 8,
    });
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      region: { values: [], other: "In Porto" },
    });
    expect(screen.getByText("In Porto")).toBeVisible();
  });

  it("keeps own words that it began with when another option is chosen", async () => {
    render(<One defaultValue={{ region: { values: [], other: "In Porto" } }} />);
    await userEvent.click(radio("Dublin"));
    expect(other()).toHaveValue("In Porto");
  });

  it("doesn't send another option from a field with words in it", async () => {
    const onAnswer = vi.fn();
    render(<One onAnswer={onAnswer} />);
    await userEvent.type(other(), "In Porto");
    await userEvent.click(radio("Dublin"));
    act(() => other().focus());
    await userEvent.keyboard("{Enter}");
    expect(onAnswer).not.toHaveBeenCalled();
    expect(radio("Something else")).toBeChecked();
    await userEvent.click(radio("Dublin"));
    // A press into the field means it, as a press beside it does.
    await userEvent.click(other());
    expect(radio("Something else")).toBeChecked();
    await userEvent.keyboard("{Enter}");
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
      region: { values: [], other: "In Porto" },
    });
  });

  it("doesn't submit a form that its dialog was opened from", async () => {
    const onSubmit = vi.fn();
    const onAnswer = vi.fn();
    render(
      <form onSubmit={onSubmit}>{createPortal(<One onAnswer={onAnswer} />, document.body)}</form>,
    );
    await userEvent.click(radio("Dublin"));
    await press("Send");
    expect(onAnswer).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("says what is missing and goes there", async () => {
    const onAnswer = vi.fn();
    render(<One onAnswer={onAnswer} />);
    await press("Send");
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAccessibleDescription("Choose an answer.");
    expect(group).toBeInvalid();
    expect(radio("Frankfurt Recommended")).toHaveFocus();
    await userEvent.click(radio("Something else"));
    expect(group).toBeValid();
    await press("Send");
    expect(other()).toHaveFocus();
    expect(other()).toHaveAccessibleDescription("Write your answer, or choose another.");
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("takes several answers, with own words among them", async () => {
    const onAnswer = vi.fn();
    render(<One onAnswer={onAnswer} item={{ multiple: true, required: true }} />);
    // A group has no such state: ARIA knows it for a radio group only.
    expect(screen.getByRole("group", { name: "Where should it run?" })).not.toHaveAttribute(
      "aria-required",
    );
    await userEvent.click(screen.getByRole("checkbox", { name: "Dublin" }));
    await userEvent.type(other(), "Porto");
    await userEvent.click(screen.getByRole("checkbox", { name: /Frankfurt/ }));
    await press("Send");
    expect(onAnswer).toHaveBeenCalledWith({ region: { values: ["dub", "fra"], other: "Porto" } });
    const receipt = screen.getByRole("definition");
    expect([...receipt.children].map((line) => line.textContent)).toEqual([
      "Frankfurt",
      "Dublin",
      "Porto",
    ]);
  });

  it("shows several one at a time, moves the focus along and keeps all answers", async () => {
    const onAnswer = vi.fn();
    const onStepChange = vi.fn();
    render(<Three onAnswer={onAnswer} onStepChange={onStepChange} />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await userEvent.click(radio("First B"));
    await press("Next");
    expect(screen.getByRole("radiogroup", { name: "Question 2 of 3 Second" })).toBeVisible();
    expect(document.activeElement).toHaveTextContent("Question 2 of 3 Second");
    expect(screen.queryByRole("radio", { name: "First B" })).toBeNull();
    await press("Next");
    await userEvent.click(radio("Third A"));
    await press("Back");
    await press("Back");
    expect(document.activeElement).toHaveTextContent("Question 1 of 3 First");
    expect(radio("First B")).toBeChecked();
    expect(onStepChange.mock.calls.flat()).toEqual([1, 2, 1, 0]);
    await press("Next");
    await press("Next");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledWith({
      first: { values: ["b"], other: null },
      second: { values: [], other: null },
      third: { values: ["a"], other: null },
    });
    expect(screen.getAllByRole("definition").map((line) => line.textContent)).toEqual([
      "First B",
      "No answer",
      "Third A",
    ]);
  });

  it("goes back to a required question that was jumped over", async () => {
    const onAnswer = vi.fn();
    render(<Three required defaultStep={2} onSkip={vi.fn()} onAnswer={onAnswer} />);
    expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();
    await userEvent.click(radio("Third A"));
    await press("Send");
    expect(radio("Second A")).toHaveFocus();
    expect(screen.getByText("Choose an answer.")).toBeVisible();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it("follows its owner's step and value", async () => {
    const onStepChange = vi.fn();
    const onValueChange = vi.fn();
    const value = { first: { values: ["a"], other: null } };
    const props = { value, onStepChange, onValueChange };
    const { rerender } = render(<Three step={0} {...props} />);
    await userEvent.click(radio("First B"));
    expect(radio("First A")).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith({ first: { values: ["b"], other: null } });
    await press("Next");
    expect(onStepChange).toHaveBeenCalledWith(1);
    expect(radio("First A")).toBeVisible();
    // More than there are is the last one.
    rerender(<Three step={9} {...props} />);
    expect(radio("Third A")).toBeVisible();
  });

  it("waits for the answer to arrive, once, and hands the focus to the receipt", async () => {
    let arrive = () => {};
    const onAnswer = vi.fn(() => new Promise<void>((resolve) => (arrive = resolve)));
    render(<One onAnswer={onAnswer} onSkip={vi.fn()} />);
    await userEvent.click(radio("Dublin"));
    await userEvent.dblClick(screen.getByRole("button", { name: "Send" }));
    expect(onAnswer).toHaveBeenCalledOnce();
    expect(root()).toHaveAttribute("aria-busy", "true");
    await userEvent.click(radio("Frankfurt Recommended"));
    expect(radio("Dublin")).toBeChecked();
    await press("Skip");
    await act(async () => arrive());
    expect(within(root()).queryAllByRole("button")).toEqual([]);
    expect(within(root()).queryAllByRole("radio")).toEqual([]);
    expect(within(root()).getByRole("term")).toHaveTextContent("Where should it run?");
    expect(within(root()).getByRole("definition")).toHaveTextContent("Dublin");
    expect(root()).toHaveFocus();
  });

  it("keeps the answers when they couldn't be sent", async () => {
    const onAnswer = vi.fn(async () => false);
    const { rerender } = render(<One onAnswer={onAnswer} />);
    await userEvent.type(other(), "Porto");
    await press("Send");
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't be sent");
    expect(other()).toHaveValue("Porto");
    expect(radio("Something else")).toBeChecked();
    rerender(<One onAnswer={onAnswer} error="You are offline." />);
    expect(screen.getByRole("alert")).toHaveTextContent("You are offline.");
    await press("Send");
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });

  it("skips, and says so in the receipt", async () => {
    const onSkip = vi.fn();
    render(<One onSkip={onSkip} />);
    await press("Skip");
    expect(onSkip).toHaveBeenCalledOnce();
    expect(root()).toHaveTextContent(/^Where should it run\?Skipped$/);
    expect(root()).toHaveFocus();
  });

  it("closes when its owner says so, with a word why, and leaves the focus where it is", () => {
    const reason = "No answer for an hour, so it runs in Frankfurt.";
    const { rerender } = render(<One status="open" />);
    rerender(<One status="skipped" skippedLabel={reason} />);
    expect(within(root()).queryByRole("radio")).toBeNull();
    expect(screen.getByText(reason)).toBeVisible();
    expect(document.body).toHaveFocus();
  });

  it("stays open after an answer while its owner says open", async () => {
    render(<One status="open" onAnswer={vi.fn()} />);
    await userEvent.click(radio("Dublin"));
    await press("Send");
    expect(radio("Dublin")).toBeChecked();
  });

  it("is a receipt from the start with an old answer, and then says nothing", () => {
    vi.useFakeTimers();
    render(<One status="answered" defaultValue={{ region: { values: ["fra"], other: null } }} />);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("definition")).toHaveTextContent(/^Frankfurt$/);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("says that there is a question, without taking the focus", () => {
    vi.useFakeTimers();
    render(<One labels={{ appeared: "Eine Frage", send: "Senden" }} />);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Eine Frage");
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("button", { name: "Senden" })).toBeVisible();
  });

  it("gives each part's ref and props to its element", () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    render(
      <AgentQuestion ref={refs[0] ?? null} id="q" className="p-9">
        <AgentQuestionItem ref={refs[1] ?? null} name="a" title="A" data-x="1">
          <AgentQuestionOption ref={refs[2] ?? null} value="1" title="One" preview={<b>1</b>} />
        </AgentQuestionItem>
      </AgentQuestion>,
    );
    expect(refs[0]?.current).toHaveClass("p-9");
    expect(refs[0]?.current).toHaveAttribute("id", "q");
    expect(refs[1]?.current).toHaveAttribute("data-x", "1");
    expect(refs[2]?.current).toHaveAttribute("role", "radio");
  });

  it("draws the first of several on a server, and only that", () => {
    const html = renderToString(<Three />);
    expect(html.match(/hidden=""/g)).toHaveLength(2);
    expect(html).toContain("Next");
  });
});

describe("AgentQuestionReceipt", () => {
  it("lists questions with one answer, several or none", () => {
    render(
      <AgentQuestionReceipt
        items={[
          { question: "Where?", answer: "Dublin" },
          { question: "Which days?", answer: ["Monday", "Friday"] },
          { question: "Budget?", answer: null },
        ]}
      />,
    );
    expect(screen.getAllByRole("term")).toHaveLength(3);
    expect(screen.getAllByRole("definition").map((one) => one.textContent)).toEqual([
      "Dublin",
      "Monday",
      "Friday",
      "No answer",
    ]);
    // Without Tailwind's reset a browser would push each answer in.
    for (const one of screen.getAllByRole("definition")) expect(one).toHaveClass("m-0");
  });
});
