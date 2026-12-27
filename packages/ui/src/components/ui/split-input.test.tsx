import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel, Fieldset } from "./field.js";
import { Form } from "./form.js";
import { SplitInput, type SplitInputProps } from "./split-input.js";

const items = [
  { value: "design", label: "Design" },
  { value: "build", label: "Build" },
  { value: "test", label: "Test" },
];
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
// Base UI hides a thumb until it has measured it, which never happens here, and what is hidden has no name.
const slider = (name: string) => {
  const isNamed = (thumb: HTMLElement) =>
    document.getElementById(thumb.getAttribute("aria-labelledby") ?? "")?.textContent === name;
  const found = screen.getAllByRole<HTMLInputElement>("slider", { hidden: true }).find(isNamed);
  if (!found) throw new Error(`No slider is named ${name}.`);
  return found;
};
const shown = () => screen.getAllByRole<HTMLInputElement>("textbox").map(({ value }) => value);
const status = () => document.querySelector("[data-slot=split-input-status]")?.textContent;
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;
const slide = (name: string, value: number) =>
  fireEvent.change(slider(name), { target: { value } });
const type = async (name: string, text: string) => {
  await userEvent.clear(field(name));
  await userEvent.type(field(name), text);
};

function draw(props: Partial<SplitInputProps> = {}) {
  const onValueChange = vi.fn();
  render(
    <SplitInput
      aria-label="Hours"
      locale="en-US"
      items={items}
      onValueChange={onValueChange}
      {...props}
    />,
  );
  return { last: () => onValueChange.mock.calls.at(-1), onValueChange };
}

/** Its owner takes every change but those of one line. */
function Owned() {
  const [value, setValue] = useState<Readonly<Record<string, number>>>({ design: 10 });
  return (
    <SplitInput
      aria-label="Hours"
      items={items}
      value={value}
      locale="en-US"
      onValueChange={(next, { item }) => item !== "test" && setValue(next)}
    />
  );
}

/** In a form, with what it sends. */
function InForm({
  onSend,
  field: fieldProps,
  ...props
}: Partial<SplitInputProps> & {
  onSend?: (sent: [string, FormDataEntryValue][]) => void;
  field?: ComponentProps<typeof Field>;
}) {
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        onSend?.([...new FormData(event.currentTarget)]);
      }}
    >
      <Field name="hours" {...fieldProps}>
        <FieldLabel>Hours</FieldLabel>
        <SplitInput locale="en-US" items={items} name="hours" {...props} />
        <FieldError />
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Reset</button>
    </Form>
  );
}
const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));

afterEach(() => vi.useRealTimers());

describe("SplitInput, free", () => {
  it("says what is left and what is too much, and changes no other line", async () => {
    const { last } = draw({ defaultValue: { design: 50 } });
    expect(status()).toBe("50% left");
    await type("Build", "30");
    expect(status()).toBe("20% left");
    expect(last()?.[0]).toEqual({ design: 50, build: 30 });
    expect(last()?.[1]).toMatchObject({ reason: "input", item: "build" });
    await type("Test", "25");
    expect(status()).toBe("5% over");
    await type("Test", "20");
    expect(status()).toBe("Nothing left");
    expect(screen.getByRole("group", { name: "Hours" })).toHaveAccessibleDescription(
      "Nothing left",
    );
  });

  it("leaves a line empty that was emptied", async () => {
    const { last } = draw({ defaultValue: { design: 50, build: 50 } });
    await userEvent.clear(field("Build"));
    await userEvent.tab();
    expect(last()?.[0]).toEqual({ design: 50 });
    expect(field("Build")).toHaveValue("");
  });

  it("shares the rest between the empty lines only, and keeps the focus", async () => {
    const { last } = draw({ defaultValue: { design: 45 } });
    const button = screen.getByRole("button", { name: "Share the rest" });
    await userEvent.click(button);
    expect(last()?.[0]).toEqual({ design: 45, build: 28, test: 27 });
    expect(last()?.[1]).toMatchObject({ reason: "share", item: null });
    expect(button).toHaveFocus();
    await userEvent.tab();
    expect(button).not.toBeInTheDocument();
  });

  it("has nothing to share when no line is empty", () => {
    draw({ defaultValue: { design: 20, build: 20, test: 20 } });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps a number within the limits of its line, once it is finished", async () => {
    const { last, onValueChange } = draw({
      items: [{ value: "design", label: "Design", min: 10, max: 40 }, ...items.slice(1)],
      control: "field",
    });
    await userEvent.type(field("Design"), "1");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(field("Design"), "5");
    expect(last()?.[0]).toEqual({ design: 15 });
    await type("Design", "5");
    await userEvent.tab();
    expect(field("Design")).toHaveValue("10%");
    await type("Design", "90");
    await userEvent.tab();
    expect(field("Design")).toHaveValue("40%");
  });

  it("rounds to whole steps", async () => {
    const { last } = draw({ step: 5, control: "field" });
    await type("Design", "33");
    await userEvent.tab();
    expect(field("Design")).toHaveValue("35%");
    expect(last()?.[0]).toEqual({ design: 35 });
    await userEvent.click(field("Design"));
    await userEvent.keyboard("{ArrowUp}");
    expect(field("Design")).toHaveValue("40%");
  });

  it("counts cents without a rest", async () => {
    const { last } = draw({
      total: 0.3,
      step: 0.01,
      format: { style: "currency", currency: "EUR" },
      defaultValue: { design: 0.1 },
    });
    await type("Build", "0.2");
    expect(status()).toBe("Nothing left");
    expect(last()?.[0]).toEqual({ design: 0.1, build: 0.2 });
  });

  it("says what is left after a pause, and only the newest", () => {
    vi.useFakeTimers();
    draw({ defaultValue: { design: 50 } });
    slide("Build", 10);
    act(() => vi.advanceTimersByTime(400));
    slide("Build", 30);
    act(() => vi.advanceTimersByTime(900));
    expect(spoken()).toBe("");
    act(() => vi.advanceTimersByTime(200));
    expect(spoken()).toBe("20% left");
  });

  it("does what its owner says", async () => {
    render(<Owned />);
    slide("Build", 40);
    slide("Test", 40);
    expect(shown()).toEqual(["10%", "40%", ""]);
  });
});

describe("SplitInput, linked", () => {
  const linked = {
    mode: "linked",
    defaultValue: { design: 20, build: 60, test: 20 },
  } as const;

  it("begins with even parts, and gives a line that is new nothing", () => {
    const { rerender } = render(<SplitInput mode="linked" items={items} locale="en-US" />);
    expect(shown()).toEqual(["34%", "33%", "33%"]);
    slide("Design", 40);
    rerender(
      <SplitInput
        mode="linked"
        items={[...items, { value: "print", label: "Print" }]}
        locale="en-US"
      />,
    );
    expect(shown()).toEqual(["40%", "30%", "30%", "0%"]);
  });

  it("takes from the others what one line gets, and gives it back on the way back", () => {
    const { last } = draw(linked);
    slide("Design", 60);
    expect(last()?.[0]).toEqual({ design: 60, build: 30, test: 10 });
    slide("Design", 100);
    expect(shown()).toEqual(["100%", "0%", "0%"]);
    slide("Design", 20);
    expect(shown()).toEqual(["20%", "60%", "20%"]);
  });

  it("leaves a locked line and a least alone", async () => {
    const onLockedChange = vi.fn();
    draw({
      ...linked,
      items: [items[0], items[1], { ...items[2], min: 15 }] as typeof items,
      onLockedChange,
    });
    const lock = screen.getByRole("button", { name: "Keep Build at 60%" });
    await userEvent.click(lock);
    expect(lock).toHaveAttribute("aria-pressed", "true");
    expect(onLockedChange).toHaveBeenCalledWith(["build"]);
    expect(field("Build")).toHaveAttribute("readonly");
    await type("Design", "90");
    await userEvent.tab();
    expect(shown()).toEqual(["25%", "60%", "15%"]);
  });

  it("ignores an emptied field, and shows its number again", async () => {
    const { onValueChange } = draw({ ...linked, control: "field" });
    await userEvent.clear(field("Design"));
    await userEvent.tab();
    expect(shown()).toEqual(["20%", "60%", "20%"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says once that the other lines changed", () => {
    vi.useFakeTimers();
    draw(linked);
    slide("Design", 30);
    act(() => vi.advanceTimersByTime(1100));
    expect(spoken()).toBe("The other lines changed too");
    act(() => vi.advanceTimersByTime(5000));
    slide("Design", 40);
    act(() => vi.advanceTimersByTime(1100));
    expect(spoken()).toBe("");
  });

  it("mends a value that doesn't add up", () => {
    draw({ mode: "linked", defaultValue: { design: 10, build: 30, test: 10 } });
    expect(shown()).toEqual(["20%", "60%", "20%"]);
  });
});

describe("SplitInput, in general", () => {
  it("names each control by its line, and says the percent in words", () => {
    draw({
      defaultValue: { design: 35 },
      items: [{ ...items[0], description: "Until June" }, ...items.slice(1)] as typeof items,
    });
    expect(slider("Design")).toHaveAttribute("aria-valuetext", "35 percent");
    expect(slider("Design")).toHaveAccessibleDescription("Until June");
    expect(field("Design")).toHaveAccessibleDescription("Until June");
  });

  it("has nothing to choose with one line, and nothing to share with a total of 0", () => {
    const { rerender } = render(<SplitInput items={items.slice(0, 1)} locale="en-US" />);
    expect(field("Design")).toHaveValue("100%");
    expect(field("Design")).toHaveAttribute("readonly");
    rerender(<SplitInput items={items} total={0} locale="en-US" />);
    expect(field("Design")).toBeDisabled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws a line that can only have one amount", () => {
    const said = ["error", "warn"].map((each) =>
      vi.spyOn(console, each as "error").mockImplementation(() => {}),
    );
    render(
      <SplitInput
        aria-label="Budget"
        locale="en-US"
        items={[{ value: "fixed", label: "Fixed", min: 10, max: 10 }, ...items]}
      />,
    );
    expect(slider("Fixed")).toBeDisabled();
    expect(field("Fixed")).not.toHaveAttribute("readonly");
    expect(slider("Design")).toBeEnabled();
    for (const each of said) {
      expect(each).not.toHaveBeenCalled();
      each.mockRestore();
    }
  });

  it("can be read but not changed", () => {
    draw({ readOnly: true, mode: "linked" });
    expect(field("Design")).toHaveAttribute("readonly");
    expect(slider("Design")).toBeDisabled();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("commits once at the end", async () => {
    const onValueCommitted = vi.fn();
    draw({ control: "field", onValueCommitted });
    await userEvent.type(field("Design"), "25");
    expect(onValueCommitted).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onValueCommitted).toHaveBeenCalledOnce();
    expect(onValueCommitted.mock.calls[0]?.[0]).toEqual({ design: 25 });
  });

  it("draws its numbers on the server", () => {
    const html = renderToString(<SplitInput items={items} mode="linked" />);
    expect(html).toContain('value="34%"');
  });

  it("has no accessibility problems", async () => {
    const { container } = render(
      <>
        <InForm defaultValue={{ design: 20 }} />
        <SplitInput aria-label="Mix" mode="linked" items={items} control="slider" />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("SplitInput in a form", () => {
  it("is named by its Field, and wrong only once it is sent", async () => {
    const onSend = vi.fn();
    render(<InForm onSend={onSend} defaultValue={{ design: 80 }} />);
    expect(screen.getByRole("group", { name: "Hours" })).toBeInTheDocument();
    await type("Build", "5");
    await userEvent.tab();
    expect(field("Build")).toBeValid();
    await send();
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByText("This has to add up to 100%. It is 85% now.")).toBeInTheDocument();
    // The first empty line is where it can be mended.
    await vi.waitFor(() => expect(field("Test")).toHaveFocus());
    await type("Test", "15");
    // It is right at once, and leaves the page a frame later.
    await vi.waitFor(() => expect(screen.queryByText(/has to add up/)).toBeNull());
    await send();
    expect(onSend).toHaveBeenCalledWith([
      ["hours.design", "80"],
      ["hours.build", "5"],
      ["hours.test", "15"],
    ]);
  });

  it("sends an empty line as 0, and nothing when all are empty", async () => {
    const onSend = vi.fn();
    const { rerender } = render(<InForm key="a" onSend={onSend} defaultValue={{ design: 100 }} />);
    await send();
    expect(onSend.mock.lastCall?.[0].map(([, value]: [string, string]) => value)).toEqual([
      "100",
      "0",
      "0",
    ]);
    rerender(<InForm key="b" onSend={onSend} />);
    await send();
    expect(onSend.mock.lastCall?.[0]).toEqual([]);
    rerender(<InForm key="c" onSend={onSend} required />);
    await send();
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(field("Design")).toBeInvalid();
  });

  it("sends its lines under the name of the Field without one of its own", async () => {
    const onSend = vi.fn();
    render(<InForm onSend={onSend} name={undefined} mode="linked" />);
    await send();
    expect(onSend).toHaveBeenCalledWith([
      ["hours", "34"],
      ["hours", "33"],
      ["hours", "33"],
    ]);
  });

  it("may leave something with allowRest, but never have too much", async () => {
    const onSend = vi.fn();
    render(<InForm onSend={onSend} allowRest defaultValue={{ design: 80 }} />);
    await send();
    expect(onSend).toHaveBeenCalledOnce();
    await type("Build", "30");
    await send();
    expect(onSend).toHaveBeenCalledOnce();
  });

  it("goes back to its start with the form, locks too", async () => {
    render(<InForm mode="linked" defaultValue={{ design: 20, build: 60, test: 20 }} />);
    slide("Design", 60);
    await userEvent.click(screen.getByRole("button", { name: "Keep Build at 30%" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(shown()).toEqual(["20%", "60%", "20%"]));
    expect(screen.getByRole("button", { name: "Keep Build at 60%" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("is disabled by a fieldset around it, and sends nothing then", async () => {
    const onSend = vi.fn();
    render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          onSend([...new FormData(event.currentTarget)]);
        }}
      >
        <Fieldset disabled>
          <SplitInput aria-label="Hours" items={items} name="hours" defaultValue={{ design: 5 }} />
        </Fieldset>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(field("Design")).toBeDisabled();
    await send();
    expect(onSend).toHaveBeenCalledWith([]);
  });
});
