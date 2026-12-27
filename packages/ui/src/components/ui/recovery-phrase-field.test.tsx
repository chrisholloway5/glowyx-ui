import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { RecoveryPhraseField, type RecoveryPhraseFieldProps } from "./recovery-phrase-field.js";

const list = [
  "act",
  "action",
  "actor",
  "apple",
  "arm",
  "army",
  "bread",
  "cabin",
  "candle",
  "desk",
  "echo",
  "frost",
  "garden",
  "harbor",
  "ivory",
  "jacket",
];
const twelve = list.slice(3, 15);

const field = (at: number, of = 12) =>
  screen.getByLabelText<HTMLInputElement>(`Word ${at} of ${of}`);
const slot = (name: string) => document.querySelector(`[data-slot=recovery-phrase-field-${name}]`);
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const values = () => Array.from(document.querySelectorAll("input"), (input) => input.value);
const type = (at: number, text: string) => {
  act(() => field(at).focus());
  fireEvent.change(field(at), { target: { value: text } });
};
const paste = (at: number, text: string, of?: number) =>
  fireEvent.paste(field(at, of), { clipboardData: { getData: () => text } });
/** The fields start again once the browser has emptied its own. */
const reset = (form: HTMLFormElement | null) =>
  act(async () => {
    form?.reset();
    await new Promise((done) => setTimeout(done, 20));
  });
const key = (at: number, name: string) => fireEvent.keyDown(field(at), { key: name });
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

/** A check whose answers the test gives. */
function held() {
  const answers: {
    with: (answer: boolean | string) => Promise<void>;
    no: () => Promise<void>;
  }[] = [];
  const check = vi.fn(
    (_: string[]) =>
      new Promise<boolean | string>((resolve, reject) => {
        answers.push({
          with: (answer) => act(async () => resolve(answer)),
          no: () => act(async () => reject(new Error("down"))),
        });
      }),
  );
  return { check, answers };
}

function Phrase(props: RecoveryPhraseFieldProps) {
  return <RecoveryPhraseField words={list} {...props} />;
}

afterEach(() => vi.useRealTimers());

describe("RecoveryPhraseField", () => {
  it("has a field for each word, covered until it has the focus", () => {
    render(<Phrase />);
    expect(document.querySelectorAll("input")).toHaveLength(12);
    expect(field(1)).toHaveAttribute("type", "password");
    for (const [name, value] of [
      ["autocomplete", "off"],
      ["autocapitalize", "none"],
      ["autocorrect", "off"],
      ["spellcheck", "false"],
    ]) {
      expect(field(1)).toHaveAttribute(name as string, value as string);
    }
    act(() => field(1).focus());
    expect(field(1)).toHaveAttribute("type", "text");
    expect(field(2)).toHaveAttribute("type", "password");
  });

  it("shows the words when nothing is to be covered", () => {
    render(<Phrase covered={false} length={24} />);
    expect(field(24, 24)).toHaveAttribute("type", "text");
  });

  it("offers words that begin as typed, in one list", () => {
    render(<Phrase length={24} />);
    act(() => field(1, 24).focus());
    fireEvent.change(field(1, 24), { target: { value: "Ac" } });
    expect(options()).toEqual(["act", "action", "actor"]);
    expect(screen.getAllByRole("listbox")).toHaveLength(1);
    expect(field(1, 24)).toHaveAttribute("aria-expanded", "true");
    expect(field(1, 24)).toHaveAttribute(
      "aria-activedescendant",
      screen.getAllByRole("option")[0]?.id,
    );
  });

  it("offers near ones for a word that isn't in the list", () => {
    render(<Phrase />);
    type(1, "breat");
    expect(options()).toEqual(["bread"]);
    type(1, "cnadle");
    expect(options()).toEqual(["candle"]);
    type(1, "zzzzzz");
    expect(options()).toEqual([]);
  });

  it("goes on with Enter, a space or a press, and keeps a whole word as typed", async () => {
    const user = userEvent.setup();
    render(<Phrase />);
    type(1, "ap");
    key(1, "Enter");
    expect(field(1).value).toBe("apple");
    expect(field(2)).toHaveFocus();
    type(2, "ac");
    key(2, "ArrowDown");
    key(2, " ");
    expect(field(2).value).toBe("action");
    expect(field(3)).toHaveFocus();
    type(3, "act");
    key(3, " ");
    expect(field(3).value).toBe("act");
    expect(field(4)).toHaveFocus();
    type(4, "a");
    await user.click(screen.getByRole("option", { name: "arm" }));
    expect(field(4).value).toBe("arm");
    expect(field(5)).toHaveFocus();
    type(5, "ac");
    key(5, "ArrowUp");
    key(5, "Enter");
    expect(field(5).value).toBe("actor");
  });

  it("stays on a word that can't go on", () => {
    render(<Phrase />);
    type(1, "zzz");
    key(1, "Enter");
    key(1, " ");
    expect(field(1)).toHaveFocus();
    expect(field(1).value).toBe("zzz");
  });

  it("takes the space that a phone types, and stays on the last field", () => {
    render(<Phrase />);
    type(1, "apple ");
    expect(field(1).value).toBe("apple");
    expect(field(2)).toHaveFocus();
    type(12, "des");
    key(12, "Enter");
    expect(field(12)).toHaveFocus();
    expect(field(12).value).toBe("desk");
  });

  it("goes back with Backspace in an empty field, and closes the list with Escape", () => {
    render(<Phrase />);
    type(2, "ac");
    key(2, "Escape");
    expect(options()).toEqual([]);
    key(2, "ArrowDown");
    expect(options()).toHaveLength(3);
    type(2, "");
    key(2, "Backspace");
    expect(field(1)).toHaveFocus();
    key(1, "Backspace");
    expect(field(1)).toHaveFocus();
  });

  it.each([
    ["spaces", twelve.join(" ")],
    ["line ends", twelve.join("\r\n")],
    ["double blanks and commas", `  ${twelve.join(",  ")}  `],
    ["numbers in front", twelve.map((word, at) => `${at + 1}. ${word}`).join("\n")],
    ["numbers without blanks", twelve.map((word, at) => `${at + 1})${word}`).join(" ")],
    [
      "capitals and dashes",
      twelve.map((word, at) => `${at + 1} - ${word.toUpperCase()}`).join("\n"),
    ],
  ])("fills all fields from a paste with %s", (_, text) => {
    render(<Phrase />);
    act(() => field(5).focus());
    paste(5, text);
    expect(values()).toEqual(twelve);
    expect(field(12)).toHaveFocus();
  });

  it("fills from the field it is in with fewer words, and takes one word with a number", () => {
    render(<Phrase />);
    act(() => field(3).focus());
    paste(3, "apple bread");
    expect(values().slice(0, 5)).toEqual(["", "", "apple", "bread", ""]);
    expect(field(5)).toHaveFocus();
    paste(5, "7. Cabin");
    expect(field(5).value).toBe("cabin");
  });

  it("fills nothing and says so when the text is too long", async () => {
    render(<Phrase />);
    act(() => field(1).focus());
    paste(1, [...twelve, "apple"].join(" "));
    expect(values().join("")).toBe("");
    expect(slot("problem")).toHaveTextContent("The text has 13 words, this phrase 12.");
    type(1, "apple");
    expect(slot("problem")).toBeNull();
  });

  it("keeps the places after one in the middle is emptied", () => {
    const onValueChange = vi.fn();
    render(<Phrase defaultValue={twelve} onValueChange={onValueChange} />);
    type(5, "");
    const [words, details] = onValueChange.mock.lastCall ?? [];
    expect(words).toEqual([...twelve.slice(0, 4), "", ...twelve.slice(5)]);
    expect(details).toEqual({ complete: false, valid: false });
  });

  it("marks a word that isn't in the list once the field is left, and says only its number", async () => {
    vi.useFakeTimers();
    render(<Phrase />);
    type(3, "secretword");
    expect(field(3)).not.toHaveAttribute("aria-invalid");
    act(() => field(4).focus());
    await pass(600);
    expect(field(3)).toHaveAttribute("aria-invalid", "true");
    expect(field(3)).toBeInvalid();
    expect(said()).toBe("Word 3 isn't in the list");
    expect(slot("unknown")).not.toBeNull();
    for (const element of document.querySelectorAll("[aria-label], [data-slot=announcer]")) {
      expect(`${element.getAttribute("aria-label")} ${element.textContent}`).not.toContain(
        "secret",
      );
    }
  });

  it("says complete and valid with the list and without", () => {
    const onValueChange = vi.fn();
    const view = render(
      <Phrase defaultValue={["", ...twelve.slice(1)]} onValueChange={onValueChange} />,
    );
    type(1, "zzz");
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ complete: true, valid: false });
    type(1, "apple");
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ complete: true, valid: true });
    view.unmount();
    render(
      <RecoveryPhraseField defaultValue={["", ...twelve.slice(1)]} onValueChange={onValueChange} />,
    );
    type(1, "zzz");
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ complete: true, valid: true });
    expect(options()).toEqual([]);
    expect(field(1)).not.toHaveAttribute("role");
  });

  it("checks the whole once every word is there and known", async () => {
    const { check, answers } = held();
    render(<Phrase value={twelve} check={check} />);
    await act(async () => {});
    expect(check).toHaveBeenLastCalledWith(twelve);
    expect(slot("state")).toHaveTextContent("Checking the phrase");
    await answers[0]?.with(true);
    expect(slot("state")).toHaveTextContent("The phrase is right");
  });

  it("says what a check answers, or that it failed", async () => {
    const view = render(<Phrase value={twelve} check={() => false} />);
    await act(async () => {});
    expect(slot("state")).toHaveTextContent("These words don't fit together");
    expect(field(1)).toBeInvalid();
    view.unmount();
    render(<Phrase value={twelve} check={() => "This phrase is for another account"} />);
    await act(async () => {});
    expect(slot("state")).toHaveTextContent("This phrase is for another account");
  });

  it("says that the check failed", async () => {
    render(<Phrase value={twelve} check={() => Promise.reject(new Error("down"))} />);
    await act(async () => {});
    expect(slot("state")).toHaveTextContent("The phrase couldn't be checked");
    expect(field(1)).toBeValid();
  });

  it("doesn't judge newer words by a late answer", async () => {
    const { check, answers } = held();
    const view = render(<Phrase value={twelve} check={check} />);
    await act(async () => {});
    const other = [...twelve.slice(1), "apple"];
    view.rerender(<Phrase value={other} check={check} />);
    await act(async () => {});
    await answers[0]?.with(false);
    expect(slot("state")).toHaveTextContent("Checking the phrase");
    view.rerender(<Phrase value={twelve.slice(1)} check={check} />);
    await answers[1]?.with(true);
    expect(slot("state")).toBeNull();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("keeps the focus inside and closes the list when it becomes disabled", () => {
    const view = render(<Phrase />);
    type(2, "ac");
    view.rerender(<Phrase disabled />);
    expect(options()).toEqual([]);
    expect(document.querySelector("[data-slot=recovery-phrase-field]")).toHaveFocus();
    expect(field(1)).toBeDisabled();
  });

  it("leaves the focus alone when it becomes disabled elsewhere", () => {
    const view = render(<Phrase />);
    view.rerender(<Phrase disabled />);
    expect(document.body).toHaveFocus();
  });

  it("offers nothing and changes nothing when it is read-only", () => {
    const onValueChange = vi.fn();
    render(<Phrase readOnly defaultValue={["ac"]} onValueChange={onValueChange} />);
    act(() => field(1).focus());
    key(1, "ArrowDown");
    paste(1, twelve.join(" "));
    expect(options()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(field(1)).toHaveAttribute("readonly");
  });

  it("hands the focus on when the phrase gets shorter", () => {
    const view = render(<Phrase length={24} />);
    act(() => field(20, 24).focus());
    view.rerender(<Phrase length={12} />);
    expect(field(12)).toHaveFocus();
  });

  it("follows words that come from outside while a field has the focus", () => {
    const view = render(<Phrase value={["ac"]} />);
    act(() => field(1).focus());
    view.rerender(<Phrase value={["brea"]} />);
    expect(field(1)).toHaveFocus();
    expect(options()).toEqual(["bread"]);
  });

  it("sends the words with a form and goes back when it is reset", async () => {
    const { container } = render(
      <form>
        <Phrase name="phrase" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    paste(1, twelve.join(" "));
    expect(new FormData(form).getAll("phrase")).toEqual(twelve);
    await reset(form);
    expect(values().join("")).toBe("");
  });

  it("keeps its own names inside a Field", () => {
    render(
      <Field>
        <FieldLabel>Backup</FieldLabel>
        <Phrase />
      </Field>,
    );
    const ids = Array.from(document.querySelectorAll("input"), (input) => input.id);
    expect(new Set(ids).size).toBe(12);
    expect(field(2)).not.toHaveAttribute("aria-labelledby");
  });

  it("opens the list again on typing, and starts at its first word", () => {
    render(<Phrase />);
    type(1, "ac");
    key(1, "ArrowDown");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    key(1, "Escape");
    fireEvent.change(field(1), { target: { value: "a" } });
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    key(1, "ArrowDown");
    act(() => field(2).focus());
    act(() => field(1).focus());
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    expect(field(1)).toHaveAttribute("aria-autocomplete", "list");
  });

  it("closes the list once a word is taken", () => {
    render(<Phrase />);
    type(12, "des");
    key(12, "Enter");
    expect(options()).toEqual([]);
    type(1, "ac");
    paste(1, "act bread");
    act(() => field(1).focus());
    type(1, "ac");
    expect(options()).toHaveLength(3);
  });

  it("keeps a key from the browser only where it has a use for it", () => {
    render(<Phrase />);
    type(2, "ac");
    expect(fireEvent.keyDown(field(2), { key: "Backspace" })).toBe(true);
    expect(field(2)).toHaveFocus();
    for (const name of ["ArrowDown", "Escape", "Enter", " "]) {
      expect(fireEvent.keyDown(field(2), { key: name }), name).toBe(false);
      type(2, "ac");
    }
    fireEvent.change(field(2), { target: { value: "" } });
    expect(fireEvent.keyDown(field(2), { key: "Escape" })).toBe(true);
    key(2, "Enter");
    expect(field(2)).toHaveFocus();
    expect(fireEvent.keyDown(field(2), { key: "Backspace" })).toBe(false);
  });

  it("leaves a paste without words to the browser", () => {
    render(<Phrase />);
    act(() => field(1).focus());
    expect(paste(1, "  12  ")).toBe(true);
    expect(paste(1, "apple")).toBe(false);
    expect(field(1)).toHaveFocus();
  });

  it("says once how a paste was too long, that a phrase is right, and nothing of a known word", async () => {
    vi.useFakeTimers();
    const view = render(<Phrase />);
    type(1, "apple");
    act(() => field(2).focus());
    act(() => field(3).focus());
    await pass(600);
    expect(said()).toBe("");
    paste(3, [...twelve, "apple"].join(" "));
    await pass(600);
    expect(said()).toBe("The text has 13 words, this phrase 12.");
    view.unmount();
    render(<Phrase value={twelve} check={() => true} />);
    await pass(1);
    await pass(600);
    expect(said()).toBe("The phrase is right");
    expect(field(1).validity.customError).toBe(false);
  });

  it("asks only about a whole phrase of known words, and marks a wrong one for the form", async () => {
    const check = vi.fn(() => false);
    const view = render(<Phrase value={twelve.slice(1)} check={check} />);
    view.rerender(<Phrase value={[...twelve.slice(1), "zzz"]} check={check} />);
    await act(async () => {});
    expect(check).not.toHaveBeenCalled();
    expect(field(1)).not.toHaveAttribute("aria-invalid");
    view.rerender(<Phrase value={twelve} check={check} />);
    await act(async () => {});
    expect(field(1).validity.customError).toBe(true);
  });

  it("drops an answer about words that have been changed and changed back", async () => {
    const { check, answers } = held();
    const view = render(<Phrase value={twelve} check={check} />);
    await act(async () => {});
    view.rerender(<Phrase value={twelve.slice(1)} check={check} />);
    view.rerender(<Phrase value={twelve} check={check} />);
    await act(async () => {});
    await answers[0]?.with(false);
    expect(slot("state")).toHaveTextContent("Checking the phrase");
    view.rerender(<Phrase value={twelve.slice(1)} check={check} />);
    view.rerender(<Phrase value={twelve} check={check} />);
    await answers[1]?.no();
    expect(slot("state")).toHaveTextContent("Checking the phrase");
  });

  it("marks no empty field, and forgets a problem on reset", async () => {
    const { container } = render(
      <form>
        <Phrase />
      </form>,
    );
    type(1, "");
    act(() => field(2).focus());
    expect(field(1)).not.toHaveAttribute("aria-invalid");
    paste(2, [...twelve, "apple"].join(" "));
    await reset(container.querySelector("form"));
    expect(slot("problem")).toBeNull();
  });

  it("writes no word into the page's HTML, neither here nor on a server", () => {
    const html = renderToString(<Phrase name="phrase" defaultValue={twelve} covered={false} />);
    for (const word of twelve) expect(html).not.toContain(word);
    const { container } = render(<Phrase name="phrase" defaultValue={twelve} />);
    expect(values()).toEqual(twelve);
    act(() => field(2).focus());
    fireEvent.change(field(2), { target: { value: "zebra" } });
    act(() => field(3).focus());
    paste(3, "harbor ivory");
    act(() => field(8).focus());
    expect(values()[1]).toBe("zebra");
    // The list under a field shows words, but the field has the focus then.
    for (const word of ["zebra", ...values()]) expect(container.innerHTML).not.toContain(word);
  });

  it("goes back to the app's words when the app takes no others", () => {
    render(<Phrase value={["apple"]} />);
    type(1, "arm");
    expect(field(1).value).toBe("apple");
    type(2, "bread");
    expect(field(2).value).toBe("");
  });

  it("calls no word unknown that was just taken from the list, or replaced by a paste", async () => {
    vi.useFakeTimers();
    render(<Phrase />);
    type(1, "app");
    key(1, "Enter");
    await pass(600);
    expect(field(1).value).toBe("apple");
    expect(said()).toBe("");
    type(2, "zzz");
    paste(2, "bread cabin");
    await pass(600);
    expect(said()).toBe("");
    type(4, "ap");
    fireEvent.click(screen.getByRole("option", { name: "apple" }));
    await pass(600);
    expect(said()).toBe("");
  });

  it("says after a paste which words aren't in the list, by their numbers, and shows it", async () => {
    vi.useFakeTimers();
    const { container } = render(<Phrase />);
    act(() => field(1).focus());
    paste(
      1,
      ["apple", "secretone", ...twelve.slice(2, 6), "secrettwo", ...twelve.slice(7)].join(" "),
    );
    await pass(600);
    expect(said()).toBe("Words 2 and 7 aren't in the list");
    expect(slot("problem")).toHaveTextContent("Words 2 and 7 aren't in the list");
    expect(container.textContent).not.toContain("secret");
    type(2, "bread");
    act(() => field(7).focus());
    expect(slot("problem")).toHaveTextContent("Word 7 isn't in the list");
    type(7, "frost");
    expect(slot("problem")).toBeNull();
  });

  it("still calls a wrong word wrong when somebody comes back to it, until it is changed", () => {
    render(<Phrase />);
    type(1, "zzz");
    act(() => field(2).focus());
    act(() => field(1).focus());
    expect(field(1)).toHaveAttribute("aria-invalid", "true");
    type(1, "zz");
    expect(field(1)).not.toHaveAttribute("aria-invalid");
  });

  it("puts no other word in place of a wrong one by itself", async () => {
    vi.useFakeTimers();
    render(<Phrase />);
    type(1, "breat");
    expect(options()).toEqual(["bread"]);
    expect(field(1)).not.toHaveAttribute("aria-activedescendant");
    key(1, " ");
    expect(field(1).value).toBe("breat");
    expect(field(1)).toHaveFocus();
    await pass(600);
    expect(said()).toBe("Word 1 isn't in the list");
    key(1, "ArrowDown");
    key(1, "Enter");
    expect(field(1).value).toBe("bread");
  });

  it("leaves the keys of an input method alone", () => {
    const words = ["あいこくしん", "あいさつ"];
    render(<Phrase words={words} />);
    type(1, "あい");
    for (const event of [
      { key: "Enter", isComposing: true },
      { key: "Enter", keyCode: 229 },
      { key: " ", isComposing: true },
      { key: "ArrowDown", isComposing: true },
      { key: "Escape", keyCode: 229 },
    ]) {
      expect(fireEvent.keyDown(field(1), event)).toBe(true);
    }
    expect(field(1).value).toBe("あい");
    expect(field(1)).toHaveFocus();
    expect(options()).toHaveLength(2);
  });

  it("knows a word with accents, whichever way its letters are written", () => {
    // The lists of the standard have the letter and its accent apart, a keyboard types them as one.
    const words = ["ábaco", "académie", "zorro"].map((word) => word.normalize("NFKD"));
    const onValueChange = vi.fn();
    render(<Phrase length={3} words={words} onValueChange={onValueChange} />);
    act(() => field(1, 3).focus());
    paste(1, "ÁBACO Académie zorro".normalize("NFC"), 3);
    expect(onValueChange.mock.lastCall).toEqual([words, { complete: true, valid: true }]);
    act(() => field(1, 3).focus());
    fireEvent.change(field(1, 3), { target: { value: "áb".normalize("NFC") } });
    expect(options()).toEqual([words[0]]);
  });

  it.each([
    ["quotes and brackets", JSON.stringify(twelve)],
    ["signs that can't be seen", twelve.map((word) => `\u200B${word}\u2060`).join("\uFEFF ")],
    ["full stops behind and lines between", twelve.map((word) => `- ${word}.`).join("\n|\n")],
    ["Japanese blanks", twelve.join("\u3000")],
  ])("reads a paste with %s", (_, text) => {
    render(<Phrase />);
    act(() => field(1).focus());
    paste(1, text);
    expect(values()).toEqual(twelve);
  });

  it("doesn't rub out one word after the other while Backspace is held", () => {
    render(<Phrase defaultValue={twelve} />);
    type(5, "");
    fireEvent.keyDown(field(5), { key: "Backspace", repeat: true });
    expect(field(5)).toHaveFocus();
    fireEvent.keyDown(field(5), { key: "Backspace" });
    expect(field(4)).toHaveFocus();
  });

  it("takes an empty answer of the check for a wrong phrase, and doesn't let it be sent", async () => {
    render(<Phrase value={twelve} check={() => ""} />);
    await act(async () => {});
    expect(slot("state")).toHaveTextContent("These words don't fit together");
    expect(field(1).validity.customError).toBe(true);
  });

  it("says nothing of a phrase that was there from the start of the page but what the check says", async () => {
    vi.useFakeTimers();
    render(<Phrase defaultValue={["zzz"]} />);
    await pass(600);
    expect(said()).toBe("");
  });

  it("is reset only when the form is, not when the app calls it off", async () => {
    const { container } = render(
      <form onReset={(event) => event.preventDefault()}>
        <Phrase name="phrase" />
      </form>,
    );
    paste(1, twelve.join(" "));
    await reset(container.querySelector("form"));
    expect(values()).toEqual(twelve);
  });

  it("still sends the words it began with after a reset", async () => {
    const { container } = render(
      <form>
        <Phrase name="phrase" defaultValue={twelve} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    type(1, "arm");
    await reset(form);
    expect(new FormData(form).getAll("phrase")).toEqual(twelve);
  });

  it("takes the words of another language", () => {
    render(<Phrase labels={{ word: (at, of) => `Wort ${at} von ${of}` }} />);
    expect(screen.getByLabelText("Wort 1 von 12")).toBeVisible();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <RecoveryPhraseField ref={ref} className="opacity-50" size="lg" />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("data-size", "lg");
  });

  it("renders on a server", () => {
    expect(renderToString(<Phrase />)).toContain("Word 12 of 12");
  });

  it("has no axe violations, also with the list open", async () => {
    render(<Phrase />);
    type(1, "ac");
    await expectNoA11yViolations(document.body);
  });
});
