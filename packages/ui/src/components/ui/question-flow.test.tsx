import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { referenceTo } from "../../../test/from-server.js";
import { CheckboxGroup } from "./checkbox.js";
import { CheckboxCard, ChoiceCardTitle, RadioCard } from "./choice-card.js";
import { Input } from "./input.js";
import {
  FlowActions,
  FlowProgress,
  FlowQuestion,
  type FlowQuestionProps,
  FlowQuestionTitle,
  QuestionFlow,
  type QuestionFlowProps,
  useQuestionFlow,
} from "./question-flow.js";
import { RadioGroup } from "./radio-group.js";

const Card = ({ value }: { value: string }) => (
  <RadioCard value={value}>
    <ChoiceCardTitle>{value}</ChoiceCardTitle>
  </RadioCard>
);

const Choice = ({ choices, title, ...props }: FlowQuestionProps & { choices: string[] }) => (
  <FlowQuestion {...props}>
    <FlowQuestionTitle>{title}</FlowQuestionTitle>
    <RadioGroup>
      {choices.map((each) => (
        <Card key={each} value={each} />
      ))}
    </RadioGroup>
  </FlowQuestion>
);

const Text = ({ title, children, ...props }: FlowQuestionProps & { children?: ReactNode }) => (
  <FlowQuestion {...props}>
    <FlowQuestionTitle>{title}</FlowQuestionTitle>
    {children ?? <Input />}
  </FlowQuestion>
);

/** Pets lead to their name, none to the end; and only a dog is asked about its walks. */
const Pets = (props: QuestionFlowProps) => (
  <QuestionFlow aria-label="Pets" {...props}>
    <FlowProgress />
    <Choice
      name="pet"
      title="Which pet do you have?"
      required
      choices={["Dog", "Cat", "None"]}
      next={(answer) => (answer === "None" ? "end" : undefined)}
    />
    <Text name="called" title="What is it called?" />
    <Choice
      name="walks"
      title="How many walks?"
      choices={["One", "Two"]}
      when={({ pet }) => pet === "Dog"}
    />
    <FlowQuestion name="food">
      <FlowQuestionTitle>What does it eat?</FlowQuestionTitle>
      <CheckboxGroup>
        {["Meat", "Fish"].map((each) => (
          <CheckboxCard key={each} value={each}>
            <ChoiceCardTitle>{each}</ChoiceCardTitle>
          </CheckboxCard>
        ))}
      </CheckboxGroup>
    </FlowQuestion>
    <FlowActions />
  </QuestionFlow>
);

const current = () =>
  document.querySelector("[data-slot=flow-question][data-current]") as HTMLElement;
const title = () => current().querySelector("h2")?.textContent;
const radio = (name: string) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });
const line = () => Number(screen.getByRole("progressbar").getAttribute("aria-valuenow"));
const press = (name: string) => userEvent.click(button(name));

afterEach(() => {
  vi.useRealTimers();
});

describe("QuestionFlow", () => {
  it("shows one question, a group named by its title that says its place", async () => {
    const { container } = render(<Pets />);
    expect(title()).toBe("Which pet do you have?");
    expect(current()).toHaveAccessibleName("Which pet do you have?");
    expect(current()).toHaveAccessibleDescription("Question 1 of about 3");
    expect(document.querySelectorAll("[data-current]")).toHaveLength(1);
    expect(within(current()).getByRole("radiogroup")).toHaveAccessibleName(
      "Which pet do you have?",
    );
    expect(document.body).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("shows the first question in the HTML of a server", () => {
    const html = document.createElement("div");
    html.innerHTML = renderToString(<Pets />);
    const shown = html.querySelectorAll("[data-current]");
    expect(shown).toHaveLength(1);
    expect(shown[0]).toHaveTextContent("Which pet do you have?");
    expect(html.querySelectorAll("fieldset.noscript\\:flex")).toHaveLength(3);
  });

  it("tells the title from the control when a server component hands them over", async () => {
    const Title = referenceTo(FlowQuestionTitle);
    const Field = referenceTo(Input);
    const onAnswersChange = vi.fn();
    render(
      <QuestionFlow onAnswersChange={onAnswersChange}>
        <FlowQuestion name="called">
          <Title>What is it called?</Title>
          <Field />
        </FlowQuestion>
      </QuestionFlow>,
    );
    await userEvent.type(screen.getByRole("textbox", { name: "What is it called?" }), "Rex");
    expect(onAnswersChange).toHaveBeenLastCalledWith({ called: "Rex" });
  });

  it("goes on 300 ms after a press on a choice, and puts the focus on the question", () => {
    vi.useFakeTimers();
    render(<Pets />);
    fireEvent.pointerDown(screen.getByText("Dog"));
    fireEvent.click(screen.getByText("Dog"));
    expect(radio("Dog")).toBeChecked();
    act(() => vi.advanceTimersByTime(290));
    expect(title()).toBe("Which pet do you have?");
    act(() => vi.advanceTimersByTime(20));
    expect(title()).toBe("What is it called?");
    expect(current()).toHaveFocus();
    expect(current()).toHaveAccessibleDescription("Question 2 of about 4");
  });

  it("never goes on by the arrow keys", () => {
    vi.useFakeTimers();
    render(<Pets />);
    act(() => radio("Dog").focus());
    fireEvent.keyDown(radio("Dog"), { key: "ArrowDown" });
    fireEvent.click(radio("Cat"));
    act(() => vi.advanceTimersByTime(1000));
    expect(title()).toBe("Which pet do you have?");
    // Not even when they follow a press.
    fireEvent.pointerDown(radio("Dog"));
    fireEvent.click(radio("Dog"));
    fireEvent.keyDown(radio("Dog"), { key: "ArrowDown" });
    act(() => vi.advanceTimersByTime(1000));
    expect(title()).toBe("Which pet do you have?");
    fireEvent.keyDown(radio("Dog"), { key: "Enter" });
    expect(title()).toBe("What is it called?");
  });

  it("chooses by letters, inside the question alone", () => {
    vi.useFakeTimers();
    render(<Pets />);
    fireEvent.keyDown(document.body, { key: "b" });
    fireEvent.keyDown(radio("Dog"), { key: "z" });
    fireEvent.keyDown(radio("Dog"), { key: "b", ctrlKey: true });
    expect(radio("Cat")).not.toBeChecked();
    fireEvent.keyDown(current(), { key: "и", code: "KeyB" });
    expect(radio("Cat")).toBeChecked();
    act(() => vi.advanceTimersByTime(300));
    expect(title()).toBe("What is it called?");
  });

  it("waits for Next without autoAdvance, and takes no letters without letters", () => {
    vi.useFakeTimers();
    render(<Pets autoAdvance={false} letters={false} />);
    fireEvent.keyDown(current(), { key: "a" });
    expect(radio("Dog")).not.toBeChecked();
    fireEvent.pointerDown(radio("Dog"));
    fireEvent.click(radio("Dog"));
    act(() => vi.advanceTimersByTime(1000));
    expect(title()).toBe("Which pet do you have?");
  });
});

describe("QuestionFlow's path", () => {
  it("leaves what is off the path out of the result, and keeps it for a return", async () => {
    const onComplete = vi.fn();
    const onAnswersChange = vi.fn();
    render(<Pets autoAdvance={false} onComplete={onComplete} onAnswersChange={onAnswersChange} />);
    await userEvent.click(radio("Dog"));
    await press("Next");
    await userEvent.type(screen.getByRole("textbox"), "Rex{Enter}");
    expect(title()).toBe("How many walks?");
    await userEvent.click(radio("Two"));
    await press("Next");
    await userEvent.click(screen.getByRole("checkbox", { name: "Fish" }));
    expect(button("Send")).toBeInTheDocument();
    await press("Back");
    await press("Back");
    await press("Back");
    expect(radio("Dog")).toBeChecked();
    await userEvent.click(radio("Cat"));
    await press("Next");
    expect(screen.getByRole("textbox")).toHaveValue("Rex");
    await press("Next");
    expect(title()).toBe("What does it eat?");
    await press("Send");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({
      pet: "Cat",
      called: "Rex",
      food: ["Fish"],
    });
    expect(onAnswersChange).toHaveBeenLastCalledWith({
      pet: "Cat",
      called: "Rex",
      walks: "Two",
      food: ["Fish"],
    });
  });

  it("stays after going back, and goes on again at a press on the same choice", async () => {
    render(<Pets />);
    await userEvent.click(radio("Dog"));
    await waitFor(() => expect(title()).toBe("What is it called?"));
    await press("Back");
    expect(radio("Dog")).toBeChecked();
    expect(current()).toHaveFocus();
    await new Promise((done) => setTimeout(done, 350));
    expect(title()).toBe("Which pet do you have?");
    await userEvent.click(radio("Dog"));
    await waitFor(() => expect(title()).toBe("What is it called?"));
  });

  it("never moves the line backwards", async () => {
    render(<Pets autoAdvance={false} />);
    const seen = [line()];
    const look = () => seen.push(line());
    await userEvent.click(radio("Cat"));
    look();
    await press("Next");
    look();
    await press("Next");
    look();
    await press("Back");
    look();
    await press("Back");
    look();
    await userEvent.click(radio("Dog"));
    look();
    await press("Next");
    look();
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)).toBeGreaterThan(0);
  });

  it("goes to the question that next names, and ends where it says so", async () => {
    const onComplete = vi.fn();
    render(
      <QuestionFlow onComplete={onComplete}>
        <Text name="a" title="A" next={(answer) => (answer ? "c" : undefined)} />
        <Text name="b" title="B" />
        <Text name="c" title="C" next={() => "end"} />
        <Text name="d" title="D" />
        <FlowActions />
      </QuestionFlow>,
    );
    await userEvent.type(screen.getAllByRole("textbox")[0] as HTMLElement, "x{Enter}");
    expect(title()).toBe("C");
    await press("Next");
    expect(onComplete).toHaveBeenCalledWith({ a: "x" });
  });

  it("goes on where people left it", async () => {
    const onStepChange = vi.fn();
    render(
      <Pets
        defaultAnswers={{ pet: "Dog", called: "Rex" }}
        defaultStep="called"
        onStepChange={onStepChange}
      />,
    );
    expect(title()).toBe("What is it called?");
    expect(within(current()).getByRole("textbox")).toHaveValue("Rex");
    await press("Back");
    expect(onStepChange).toHaveBeenCalledWith("pet");
    expect(radio("Dog")).toBeChecked();
  });

  it("follows answers and a step of its owner", async () => {
    render(<Owned />);
    await userEvent.click(button("Fill in"));
    expect(title()).toBe("B");
    expect(within(current()).getByRole("textbox")).toHaveValue("two");
    await userEvent.type(within(current()).getByRole("textbox"), "!");
    expect(screen.getByTestId("state")).toHaveTextContent('{"a":"one","b":"two!"}');
  });

  it("begins the line anew when its owner begins anew", async () => {
    render(<Owned />);
    await userEvent.click(button("Fill in"));
    expect(line()).toBe(50);
    await press("Back");
    expect(line()).toBe(50);
    await userEvent.click(button("Fill in"));
    await userEvent.click(button("Start again"));
    expect(title()).toBe("A");
    expect(line()).toBe(0);
  });
});

const Owned = () => {
  const [step, setStep] = useState("a");
  const [answers, setAnswers] = useState<NonNullable<QuestionFlowProps["answers"]>>({});
  return (
    <>
      <QuestionFlow
        step={step}
        onStepChange={setStep}
        answers={answers}
        onAnswersChange={setAnswers}
      >
        <FlowProgress />
        <Text name="a" title="A" />
        <Text name="b" title="B" />
        <FlowActions />
      </QuestionFlow>
      <button
        type="button"
        onClick={() => {
          setAnswers({});
          setStep("a");
        }}
      >
        Start again
      </button>
      <button
        type="button"
        onClick={() => {
          setAnswers({ a: "one", b: "two" });
          setStep("b");
        }}
      >
        Fill in
      </button>
      <output data-testid="state">{JSON.stringify(answers)}</output>
    </>
  );
};

describe("QuestionFlow's checks", () => {
  it("stops at a question without its answer and takes the focus there", async () => {
    render(<Pets />);
    await press("Next");
    expect(title()).toBe("Which pet do you have?");
    expect(radio("Dog")).toHaveFocus();
    expect(within(current()).getByRole("radiogroup")).toHaveAccessibleDescription(
      "Answer this question to go on.",
    );
    await userEvent.click(radio("Dog"));
    expect(screen.queryByText("Answer this question to go on.")).not.toBeInTheDocument();
  });

  it("reads an error that people have the focus in, and takes the browser's checks too", async () => {
    render(
      <QuestionFlow>
        <Text name="mail" title="Mail" validate={(mail) => (mail === "a@b" ? "Taken." : undefined)}>
          <Input type="email" />
        </Text>
        <Text name="b" title="B" />
        <FlowActions />
      </QuestionFlow>,
    );
    const input = within(current()).getByRole("textbox");
    await userEvent.type(input, "a{Enter}");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(input, "@b{Enter}");
    expect(within(current()).getByText("Taken.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Taken."));
    await userEvent.type(input, "c{Enter}");
    expect(title()).toBe("B");
  });
});

describe("QuestionFlow's end", () => {
  it("keeps the button busy, shows what went wrong there, and what stands at the end", async () => {
    let answer: { reject: (why: unknown) => void; resolve: () => void } | undefined;
    const onComplete = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          answer = { resolve, reject };
        }),
    );
    render(
      <QuestionFlow onComplete={onComplete} done={<h2>Thank you</h2>}>
        <FlowProgress variant="line" />
        <Text name="a" title="A" />
        <FlowActions />
      </QuestionFlow>,
    );
    await press("Send");
    expect(button("Send")).toHaveAttribute("aria-busy", "true");
    await press("Send");
    expect(onComplete).toHaveBeenCalledTimes(1);
    await act(async () => answer?.reject(new Error("503")));
    expect(within(current()).getByText("That didn't get through. Try again.")).toBeInTheDocument();
    await press("Send");
    await act(async () => answer?.resolve());
    expect(screen.getByRole("heading", { name: "Thank you" }).parentElement).toHaveFocus();
    expect(document.querySelector("[data-current]")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(line()).toBe(100);
  });

  it("never finishes by a choice alone", () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    render(
      <QuestionFlow onComplete={onComplete}>
        <Choice name="a" title="A" choices={["Yes", "No"]} />
        <FlowActions />
      </QuestionFlow>,
    );
    fireEvent.pointerDown(radio("Yes"));
    fireEvent.click(radio("Yes"));
    act(() => vi.advanceTimersByTime(1000));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("sends the form with the path alone where nothing takes the answers", async () => {
    const sent: string[] = [];
    render(
      <Pets
        defaultAnswers={{ pet: "None", called: "Rex" }}
        onSubmit={(event) => {
          sent.push(...new FormData(event.currentTarget).keys());
          event.preventDefault();
        }}
      />,
    );
    await press("Send");
    expect(sent).toEqual(["pet"]);
  });
});

const Own = () => {
  const { answers, setAnswer, step } = useQuestionFlow();
  return (
    <button type="button" onClick={() => setAnswer(step, Number(answers[step] ?? 0) + 1)}>
      {`${answers[step] ?? 0} times`}
    </button>
  );
};

describe("useQuestionFlow", () => {
  it("links a control of one's own", async () => {
    const onComplete = vi.fn();
    render(
      <QuestionFlow onComplete={onComplete}>
        <FlowQuestion name="a" required>
          <FlowQuestionTitle>A</FlowQuestionTitle>
          <div>
            <Own />
          </div>
        </FlowQuestion>
        <FlowActions />
      </QuestionFlow>,
    );
    await press("0 times");
    await press("1 times");
    await press("Send");
    expect(onComplete).toHaveBeenCalledWith({ a: 2 });
  });
});

describe("QuestionFlow's history", () => {
  it("goes one question back with the browser", async () => {
    window.history.replaceState({ router: 1 }, "");
    render(<Pets history autoAdvance={false} defaultAnswers={{ pet: "Cat" }} />);
    await press("Next");
    expect(window.history.state).toEqual({ router: 1, glowyxQuestion: "called" });
    await press("Next");
    act(() => window.history.back());
    await waitFor(() => expect(title()).toBe("What is it called?"));
    await press("Back");
    await waitFor(() => expect(title()).toBe("Which pet do you have?"));
    expect(window.history.state).toEqual({ router: 1 });
  });
});
