import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { memo, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { countText } from "../../lib/count-text.js";
import { CharacterCount, type CharacterCountProps } from "./character-count.js";
import { Field, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "./input-group.js";
import { Textarea } from "./textarea.js";

const control = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const shown = () => document.querySelector("[data-slot=character-count-text]");
const root = () => document.querySelector("[data-slot=character-count]");
const spoken = () => screen.getByRole("status");
const type = (value: string) => fireEvent.input(control(), { target: { value } });

const setup = (props: Partial<CharacterCountProps> & { text?: string } = {}) => {
  const { text, ...own } = props;
  return render(
    <form aria-label="Profile">
      <Field>
        <FieldLabel>About you</FieldLabel>
        <Textarea defaultValue={text} />
        <CharacterCount max={10} locale="en-US" {...own} />
      </Field>
    </form>,
  );
};

afterEach(() => vi.useRealTimers());

const Count = memo(() => <CharacterCount max={10} />);
function Controlled({ of: Control }: { of: typeof Input | typeof Textarea }) {
  const [value, setValue] = useState("Hello");
  return (
    <Field>
      <Control aria-label="Name" value={value} onChange={() => {}} />
      <Count />
      <button type="button" onClick={() => setValue("")}>
        Clear
      </button>
    </Field>
  );
}

describe("CharacterCount", () => {
  it("follows an uncontrolled field and says how many are left, or too many", () => {
    setup({ text: "Hello" });
    expect(shown()).toHaveTextContent("5 characters left");
    type("123456789");
    expect(shown()).toHaveTextContent("1 character left");
    expect(root()).toHaveAttribute("data-near");
    type("1234567890");
    expect(shown()).toHaveTextContent("0 characters left");
    expect(root()).not.toHaveAttribute("data-over");
    type("123456789012");
    expect(shown()).toHaveTextContent("2 characters too many");
    expect(root()).toHaveAttribute("data-over");
  });

  it.each([
    ["a family emoji", "👨‍👩‍👧‍👦", "characters", 1],
    ["line breaks", "a\nb", "characters", 3],
    ["Thai words", "สวัสดีชาวโลก", "words", countText("สวัสดีชาวโลก", "words")],
    ["code units", "👍", "code-units", 2],
  ] as const)("counts %s as countText does", (_, text, unit, count) => {
    expect(countText(text, unit)).toBe(count);
    setup({ text, unit, format: ({ count }) => `${count} so far` });
    expect(shown()).toHaveTextContent(`${count} so far`);
  });

  it("never cuts a paste", async () => {
    setup();
    await userEvent.click(control());
    await userEvent.paste("far too long for this");
    expect(control()).toHaveValue("far too long for this");
    expect(shown()).toHaveTextContent("11 characters too many");
  });

  it("follows a reset", async () => {
    setup({ text: "Hello" });
    type("Hello you");
    screen.getByRole<HTMLFormElement>("form").reset();
    await vi.waitFor(() => expect(shown()).toHaveTextContent("5 characters left"));
  });

  it("follows a value that its owner sets, also when it isn't drawn again itself", async () => {
    for (const Control of [Input, Textarea]) {
      const { unmount } = render(<Controlled of={Control} />);
      expect(shown()).toHaveTextContent("5 characters left");
      await userEvent.click(screen.getByRole("button"));
      await vi.waitFor(() => expect(shown()).toHaveTextContent("10 characters left"));
      unmount();
    }
  });

  it("speaks after a pause, and only near the limit", () => {
    vi.useFakeTimers();
    setup();
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    type("Hello");
    wait(1000);
    expect(spoken()).toBeEmptyDOMElement();
    type("12345678");
    wait(300);
    type("123456789");
    wait(300);
    expect(spoken()).toBeEmptyDOMElement();
    wait(300);
    expect(spoken()).toHaveTextContent("1 character left");
  });

  it("keeps its place free below the threshold", () => {
    setup({ threshold: 0.5 });
    type("1234");
    expect(shown()).toHaveClass("invisible");
    type("12345");
    expect(shown()).not.toHaveClass("invisible");
  });

  it("counts a very long text only after a pause", () => {
    vi.useFakeTimers();
    setup({ max: 100_000, text: "Hello" });
    type("é".repeat(20_000));
    expect(shown()).toHaveTextContent("99,995 characters left");
    act(() => void vi.advanceTimersByTime(400));
    expect(shown()).toHaveTextContent("80,000 characters left");
  });

  it("tells the limit with the field, also from a bar in an Input Group", () => {
    const { unmount } = setup();
    expect(control()).toHaveAccessibleDescription("Up to 10 characters");
    unmount();
    render(
      <InputGroup>
        <InputGroupTextarea aria-label="Post" defaultValue="Hello" />
        <InputGroupAddon align="bottom">
          <CharacterCount max={10} />
        </InputGroupAddon>
      </InputGroup>,
    );
    expect(control()).toHaveAccessibleDescription("Up to 10 characters");
    expect(shown()).toHaveTextContent("5 characters left");
  });

  it("takes the text itself, and shows the plain limit before a script runs", () => {
    render(<CharacterCount max={1} unit="words" value="two words" />);
    expect(shown()).toHaveTextContent("1 word too many");
    const html = renderToString(
      <Field>
        <Input defaultValue="Hello" />
        <CharacterCount max={1200} />
      </Field>,
    );
    expect(html).toContain("Up to 1,200 characters");
    expect(html).not.toContain("left");
  });

  it("draws a ring with the number near the limit, and a line", async () => {
    const { container, unmount } = setup({ variant: "ring", text: "12345678" });
    expect(document.querySelector("[data-slot=character-count-number]")).toBeNull();
    type("12345678901");
    expect(screen.getByText("-1")).toBeInTheDocument();
    await expectNoA11yViolations(container);
    unmount();
    setup({ variant: "bar", text: "12345" });
    expect(document.querySelector("[data-slot=character-count-fill]")).toHaveStyle({
      width: "50%",
    });
    // Two system colours beside each other can look alike, so the line has an edge.
    expect(document.querySelector("[data-slot=character-count-bar]")).toHaveClass(
      "forced-colors:border",
    );
  });
});
