import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  PromptTemplate,
  PromptTemplateActions,
  type PromptTemplateProps,
  PromptTemplateText,
} from "./prompt-template.js";

const template = "Write a {tone} reply to {name} about {topic}.";
const box = (name: string) => screen.getByRole<HTMLTextAreaElement>("textbox", { name });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

function setup(props: Partial<PromptTemplateProps> = {}) {
  const onUse = vi.fn();
  const view = render(<PromptTemplate template={template} onUse={onUse} {...props} />);
  return { onUse, ...view };
}

/** Writes every topic in capitals. */
function Owner({ onValuesChange }: { onValuesChange: (values: Record<string, string>) => void }) {
  const [values, setValues] = useState<Record<string, string>>({ tone: "short" });
  return (
    <PromptTemplate
      template={template}
      fields={{ name: { defaultValue: "Ada" } }}
      values={values}
      onValuesChange={(next) => {
        onValuesChange(next);
        setValues({ ...next, topic: next.topic?.toUpperCase() ?? "" });
      }}
    />
  );
}

describe("PromptTemplate", () => {
  it("hands over the finished text and its values, once, on Enter and on Use", async () => {
    const { onUse } = setup({ defaultValues: { tone: "friendly", name: "Ada" } });
    await userEvent.type(box("topic"), "the {tone} garden{Enter}".replace(/[{](?=tone)/, "{{"));
    expect(onUse).toHaveBeenLastCalledWith(
      "Write a friendly reply to Ada about the {tone} garden.",
      { tone: "friendly", name: "Ada", topic: "the {tone} garden" },
    );
    await press("Use");
    expect(onUse).toHaveBeenCalledTimes(2);
  });

  it.each(["inline", "form"] as const)(
    "goes to the first empty gap and sends nothing (%s)",
    async (layout) => {
      const { onUse } = setup({ layout, defaultValues: { tone: "short" } });
      expect(box("name")).not.toBeInvalid();
      await press("Use");
      expect(onUse).not.toHaveBeenCalled();
      expect(box("name")).toHaveFocus();
      expect(box("name")).toBeInvalid();
      expect(box("name")).toHaveAccessibleDescription(/“name” is still empty/);
      expect(box("topic")).toBeInvalid();
      expect(box("tone")).not.toBeInvalid();

      await userEvent.keyboard("Ada");
      expect(box("name")).not.toBeInvalid();
      expect(box("topic")).toBeInvalid();
      // Again, from where the same gaps are marked already.
      await press("Use");
      expect(box("topic")).toHaveFocus();
    },
  );

  it("keeps the marks round a gap in one piece with it, and loses none", () => {
    setup({ template: 'Say "{word}", then {name}\'s (or {word}\'s) {a}"{b}" ({c}).' });
    const units = [...document.querySelectorAll("[data-slot=prompt-template-unit]")];
    const marks = units.map((unit) => [unit.firstChild, unit.lastChild].map((n) => n?.nodeValue));
    expect(marks).toEqual([
      ['"', '",'],
      [null, "'"],
      [null, '"'],
      [null, '"'],
      ["(", ")."],
    ]);
    expect(document.querySelector("[data-slot=prompt-template-sentence]")?.textContent).toBe(
      'Say "word\u200b", then name\u200b\'s (or word\'s) a\u200b"b\u200b" (c\u200b).',
    );
  });

  it("has one value for the same gap twice, and shows it in the second place", async () => {
    const { onUse } = setup({ template: "Greet {name}. Then ask {name} why." });
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    await userEvent.type(box("name"), "Ada{Enter}");
    expect(onUse.mock.calls[0]?.[0]).toBe("Greet Ada. Then ask Ada why.");
    expect(screen.getByText("Ada", { selector: "[data-slot=prompt-template-echo]" })).toBeVisible();
  });

  it("keeps the values that a new template has a gap for, and forgets the marks", async () => {
    const onUse = vi.fn();
    const { rerender } = setup({ onUse });
    await userEvent.type(box("name"), "Ada");
    await press("Use");
    rerender(<PromptTemplate template="Thank {name} for {gift}" onUse={onUse} />);
    expect(box("name")).toHaveValue("Ada");
    expect(box("gift")).not.toBeInvalid();
    await userEvent.type(box("gift"), "the book{Enter}");
    expect(onUse).toHaveBeenCalledWith("Thank Ada for the book", { name: "Ada", gift: "the book" });
  });

  it("makes one line of what is pasted, but for a gap of several lines", async () => {
    const { onUse } = setup({
      template: "{title}: {letter}",
      fields: { letter: { multiline: true } },
    });
    await userEvent.click(box("title"));
    await userEvent.paste("Two \n  lines");
    expect(box("title")).toHaveValue("Two lines");
    await userEvent.click(box("letter"));
    await userEvent.paste("Dear all\nBye");
    await userEvent.keyboard("{Enter}You");
    expect(onUse).not.toHaveBeenCalled();
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onUse.mock.calls[0]?.[0]).toBe("Two lines: Dear all\nBye\nYou");
  });

  it("makes one line at once of a text with a long row of spaces", () => {
    setup({ template: "{title}" });
    const spaces = " ".repeat(100_000);
    const began = performance.now();
    fireEvent.change(box("title"), { target: { value: `Two${spaces}lines\nhere` } });
    expect(performance.now() - began).toBeLessThan(1000);
    expect(box("title")).toHaveValue(`Two${spaces}lines here`);
  });

  it("leaves an Enter that confirms a word alone", () => {
    const { onUse } = setup({ template: "{name}", defaultValues: { name: "Ada" } });
    fireEvent.keyDown(box("name"), { key: "Enter", isComposing: true });
    expect(onUse).not.toHaveBeenCalled();
  });

  it("offers a choice, and one that may stay empty can be emptied again", async () => {
    const onValuesChange = vi.fn();
    const { onUse } = setup({
      template: "Answer {tone}",
      fields: {
        tone: { options: ["kindly", { value: "in short", label: "Briefly" }], required: false },
      },
      onValuesChange,
    });
    const choose = async (name: string) => {
      await userEvent.click(screen.getByRole("combobox", { name: "tone" }));
      await userEvent.click(await screen.findByRole("option", { name }));
    };
    await choose("Briefly");
    expect(onValuesChange).toHaveBeenLastCalledWith({ tone: "in short" });
    expect(screen.getByRole("combobox")).toHaveTextContent("Briefly");
    await press("Use");
    expect(onUse).toHaveBeenLastCalledWith("Answer in short", { tone: "in short" });
    await choose("None");
    await press("Use");
    expect(onUse).toHaveBeenLastCalledWith("Answer", { tone: "" });
  });

  it("leaves the values to an owner who has them", async () => {
    const onValuesChange = vi.fn();
    render(<Owner onValuesChange={onValuesChange} />);
    await userEvent.type(box("topic"), "a");
    expect(box("topic")).toHaveValue("A");
    expect(onValuesChange).toHaveBeenLastCalledWith({ tone: "short", name: "Ada", topic: "a" });
  });

  it("shows the finished text on demand", async () => {
    setup({ defaultValues: { tone: "short", name: "Ada" } });
    const button = screen.getByRole("button", { name: "Preview" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const preview = screen.getByRole("region", { name: "Preview" });
    expect(preview).toHaveTextContent("Write a short reply to Ada about topic.");
    await userEvent.type(box("topic"), "tea");
    expect(preview).toHaveTextContent("Write a short reply to Ada about tea.");
  });

  it("waits for a promise, and can't be used twice meanwhile", async () => {
    let done = () => {};
    const onUse = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    setup({ template: "{name}", defaultValues: { name: "Ada" }, onUse });
    await press("Use");
    expect(screen.getByRole("button", { name: "Use" })).toHaveAttribute("aria-busy", "true");
    fireEvent.submit(screen.getByRole("form"));
    expect(onUse).toHaveBeenCalledTimes(1);
    await act(async () => done());
    expect(screen.getByRole("button", { name: "Use" })).not.toHaveAttribute("aria-busy");
  });

  it("offers a text without gaps as it is", async () => {
    const { onUse } = setup({ template: "Say {{hello}}" });
    await press("Use");
    expect(onUse).toHaveBeenCalledWith("Say {hello}", {});
  });

  it("goes back to the start on a reset, and is out of use when disabled", async () => {
    const { onUse, rerender } = setup({
      defaultValues: { tone: "short" },
      children: (
        <>
          <PromptTemplateText />
          <PromptTemplateActions showPreview={false}>
            <button type="reset">Again</button>
          </PromptTemplateActions>
        </>
      ),
    });
    expect(screen.queryByRole("button", { name: "Preview" })).toBeNull();
    await userEvent.type(box("tone"), "er");
    await press("Use");
    await press("Again");
    expect(box("tone")).toHaveValue("short");
    expect(box("name")).not.toBeInvalid();
    rerender(<PromptTemplate template={template} onUse={onUse} disabled />);
    for (const control of within(screen.getByRole("form")).getAllByRole("textbox"))
      expect(control).toBeDisabled();
    fireEvent.submit(screen.getByRole("form"));
    expect(onUse).not.toHaveBeenCalled();
  });

  it("names gaps after fields, or with spaces, and can mark them from the start", () => {
    setup({
      template: "{first_name} {x}",
      fields: { x: { label: "Subject", description: "In two words" } },
      labels: { missing: (label) => `${label} fehlt` },
      showMissing: true,
    });
    expect(box("first name")).toHaveAccessibleDescription(/first name fehlt/);
    expect(box("Subject")).toHaveAccessibleDescription(/Subject fehlt In two words/);
  });

  it("is drawn whole on a server", () => {
    const html = renderToString(
      <PromptTemplate template="To {name}" defaultValues={{ name: "Ada" }} />,
    );
    expect(html).toContain("Ada");
  });
});
