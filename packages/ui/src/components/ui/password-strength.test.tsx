import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type {
  PasswordEstimate,
  PasswordEstimator,
  PasswordStrengthRule,
} from "../../lib/password-strength-estimate.js";
import { Field, FieldLabel } from "./field.js";
import { PasswordField } from "./password-field.js";
import {
  PasswordStrength,
  PasswordStrengthMeter,
  type PasswordStrengthProps,
  PasswordStrengthRules,
} from "./password-strength.js";

function NewPassword(props: PasswordStrengthProps) {
  return (
    <>
      <Field name="password">
        <FieldLabel>New password</FieldLabel>
        <PasswordField autoComplete="new-password" />
        <PasswordStrength {...props} />
      </Field>
      <button type="button">Next</button>
    </>
  );
}

/** Tells when it is drawn, and when the strength in it is, which asks for the words of its rule each time. */
function Counted({ around, own }: { around: () => void; own: (min: number) => string }) {
  around();
  return (
    <Field name="password">
      <FieldLabel>New password</FieldLabel>
      <PasswordField />
      <PasswordStrength labels={{ length: own }} />
    </Field>
  );
}

/** Laid out by hand: the rules above the input, the meter below. */
function ByHand() {
  return (
    <Field name="password">
      <FieldLabel>New password</FieldLabel>
      <PasswordStrengthRules rules={policy} />
      <PasswordField />
      <PasswordStrengthMeter score={0} variant="bar" size="sm" />
    </Field>
  );
}

const input = () => screen.getByLabelText("New password");
const meter = () => screen.getByRole("meter", { name: "Password strength" });
const level = () => meter().getAttribute("aria-valuetext");
const advice = (container: HTMLElement) =>
  container.querySelector("[data-slot=password-strength-advice]");
const rules = () => screen.getAllByRole("listitem").map((item) => item.textContent);
const states = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => ("met" in item.dataset ? "met" : "missed" in item.dataset ? "missed" : "open"));

const policy: PasswordStrengthRule[] = [
  { id: "digit", label: "A digit", test: (password) => /\d/.test(password) },
  { id: "sign", label: "A sign", test: (password) => /[^\p{L}\p{N}]/u.test(password) },
];

describe("PasswordStrength", () => {
  it("shows no level before anything is typed, but what to do", async () => {
    const { container } = render(<NewPassword />);
    expect(screen.queryByRole("meter")).toBeNull();
    expect(advice(container)).toHaveTextContent("Three or four words do well.");
    expect(rules()).toEqual(["At least 15 characters, not met"]);
    expect(states()).toEqual(["open"]);
    expect(input()).toHaveAccessibleDescription(
      "Three or four words do well. At least 15 characters, not met",
    );
    await expectNoA11yViolations(container);
  });

  it("tells the level by bars and in words, and what would make it better", async () => {
    const { container } = render(<NewPassword />);
    await userEvent.type(input(), "Password1!");
    expect(meter()).toHaveAttribute("aria-valuenow", "0");
    expect(level()).toBe("Very weak");
    expect(advice(container)).toHaveTextContent("Very weak. Choose a few rarer words.");
    expect(input()).toHaveAccessibleDescription(
      "Very weak. Choose a few rarer words. At least 15 characters, not met",
    );
    await expectNoA11yViolations(container);

    await userEvent.clear(input());
    await userEvent.type(input(), "correct horse battery staple");
    expect(meter()).toHaveAttribute("aria-valuenow", "4");
    expect(level()).toBe("Strong");
    expect(advice(container)?.textContent?.trim()).toBe("Strong");
    expect(rules()).toEqual(["At least 15 characters, met"]);
    expect(input()).toHaveAccessibleDescription("Strong At least 15 characters, met");
    expect(container.querySelector("[data-slot=password-strength]")).toHaveAttribute(
      "data-score",
      "4",
    );

    await userEvent.clear(input());
    expect(screen.queryByRole("meter")).toBeNull();
    expect(advice(container)).toHaveTextContent("Three or four words do well.");
  });

  it("keeps the password out of the page's markup", async () => {
    const log = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const { container } = render(<NewPassword rules={policy} />);
    await userEvent.type(input(), "zebra canoe 7!");
    await userEvent.tab();
    expect(level()).toBe("Good");
    expect(container.innerHTML).not.toMatch(/zebra|canoe/);
    for (const spy of log) expect(spy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("takes words that others know for a weakness", async () => {
    const { rerender } = render(<PasswordStrength value="InesDuarte1990" />);
    const before = Number(meter().getAttribute("aria-valuenow"));
    rerender(<PasswordStrength value="InesDuarte1990" context={["Ines Duarte"]} />);
    expect(Number(meter().getAttribute("aria-valuenow"))).toBeLessThan(before);
    expect(screen.getByText(/Leave out names that others know\./)).toBeVisible();
  });

  it("asks for less beside a second factor, for what you say, or for nothing", () => {
    const { rerender } = render(<PasswordStrength value="12345678" mfa />);
    expect(rules()).toEqual(["At least 8 characters, met"]);
    rerender(<PasswordStrength value="12345678" mfa minLength={10} />);
    expect(rules()).toEqual(["At least 10 characters, not met"]);
    rerender(<PasswordStrength value="12345678" minLength={0} rules={policy} />);
    expect(rules()).toEqual(["A digit, met", "A sign, not met"]);
  });

  it("scolds for a rule only when the field is left", async () => {
    render(<NewPassword rules={policy} minLength={4} />);
    // Nobody who only passes by has done anything wrong.
    await userEvent.click(input());
    await userEvent.tab();
    await userEvent.tab();
    expect(states()).toEqual(["open", "open", "open"]);

    await userEvent.type(input(), "abc1");
    expect(states()).toEqual(["met", "met", "open"]);
    // Broken again, while somebody still types.
    await userEvent.keyboard("{Backspace}");
    expect(states()).toEqual(["open", "open", "open"]);
    // The button that shows the password is a part of the field.
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    await userEvent.tab();
    expect(states()).toEqual(["open", "open", "open"]);
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(states()).toEqual(["missed", "missed", "missed"]);
    expect(rules()[0]).toBe("At least 4 characters, not met");

    await userEvent.type(input(), "1");
    expect(states()).toEqual(["met", "met", "missed"]);
    await userEvent.keyboard("{Backspace}");
    expect(states()).toEqual(["open", "open", "missed"]);
    await userEvent.clear(input());
    expect(states()).toEqual(["open", "open", "open"]);
  });

  it("leaves somebody alone who fetches the password from another window", async () => {
    render(<NewPassword />);
    await userEvent.type(input(), "abc");
    // The browser says so too when the window loses the focus, and the input keeps its own.
    fireEvent.focusOut(input(), { relatedTarget: null });
    expect(input()).toHaveFocus();
    expect(states()).toEqual(["open"]);
  });

  it("draws only itself for a letter, and nothing around it", async () => {
    const around = vi.fn();
    const own = vi.fn((min: number) => `At least ${min} characters`);
    render(<Counted around={around} own={own} />);
    around.mockClear();
    own.mockClear();
    // As a password manager or the clipboard fills it in.
    await userEvent.click(input());
    await userEvent.paste("correct horse battery staple");
    expect(level()).toBe("Strong");
    expect(around).not.toHaveBeenCalled();
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("has a bar, two columns, or neither meter nor rules", () => {
    const { container, rerender } = render(<PasswordStrength value="abc" meter="bar" />);
    expect(container.querySelectorAll("[data-slot=meter-piece]")).toHaveLength(1);
    rerender(<PasswordStrength value="abc" rulesLayout="two-columns" />);
    expect(container.querySelectorAll("[data-slot=meter-piece]")).toHaveLength(4);
    expect(screen.getByRole("list")).toHaveAttribute("data-layout", "two-columns");
    rerender(<PasswordStrength value="abc" rulesLayout="none" />);
    expect(screen.queryByRole("list")).toBeNull();
    const estimate = vi.fn(() => ({ score: 1 as const }));
    rerender(<PasswordStrength value="abc" meter="none" estimate={estimate} />);
    expect(screen.queryByRole("meter")).toBeNull();
    expect(advice(container)).toBeNull();
    expect(estimate).not.toHaveBeenCalled();
    rerender(<PasswordStrength value="abc" meter="none" rulesLayout="none" />);
    expect(container.querySelector("[data-slot=password-strength]")).toBeEmptyDOMElement();
  });

  it("speaks another language in every sentence", async () => {
    const labels: PasswordStrengthProps["labels"] = {
      name: "Stärke",
      levels: ["Sehr schwach", "Schwach", "Mittel", "Gut", "Stark"],
      hint: "Drei oder vier Wörter genügen.",
      advice: { common: "Nimm lieber seltenere Wörter." },
      length: (min) => `Mindestens ${min} Zeichen`,
      met: "erfüllt",
      notMet: "fehlt",
    };
    const { rerender, container } = render(<PasswordStrength labels={labels} />);
    expect(container).toHaveTextContent("Drei oder vier Wörter genügen.");
    rerender(<PasswordStrength labels={labels} value="Password1!" />);
    expect(screen.getByRole("meter", { name: "Stärke" })).toHaveAttribute(
      "aria-valuetext",
      "Sehr schwach",
    );
    expect(advice(container)).toHaveTextContent("Nimm lieber seltenere Wörter.");
    expect(rules()).toEqual(["Mindestens 15 Zeichen, fehlt"]);
    rerender(<PasswordStrength labels={labels} value="correct horse battery staple" />);
    expect(rules()).toEqual(["Mindestens 15 Zeichen, erfüllt"]);
  });

  it("is drawn on the server as it is before anything is typed", () => {
    const html = renderToString(<NewPassword rules={policy} />);
    expect(html).toContain("Three or four words do well.");
    expect(html).toContain("At least 15 characters");
    expect(html.match(/data-slot="meter-piece"/g)).toHaveLength(4);
  });

  it("passes on props, a class and a ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<PasswordStrength ref={ref} id="mine" className="gap-6" data-testid="root" />);
    expect(screen.getByTestId("root")).toBe(ref.current);
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("gap-6");
    expect(ref.current).not.toHaveClass("gap-2");
  });
});

describe("what is said", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  /** Everything the page has told screen readers by itself. */
  function listen(container: HTMLElement) {
    const said: string[] = [];
    const region = container.querySelector("[data-slot=password-strength] > [role=status]") as Node;
    new MutationObserver(() => {
      if (region.textContent) said.push(region.textContent);
    }).observe(region, { childList: true, characterData: true, subtree: true });
    return said;
  }
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("tells the level once, a second after the last letter, and again only when it changes", async () => {
    const { container } = render(<NewPassword />);
    const said = listen(container);
    const type = (value: string) => fireEvent.change(input(), { target: { value } });
    for (let i = 1; i <= 10; i++) {
      type("Password1!".slice(0, i));
      await wait(300);
    }
    expect(said).toEqual([]);
    await wait(1000);
    const weak = "Password strength: Very weak. Choose a few rarer words.";
    expect(said).toEqual([weak]);
    // Still as weak.
    type("Password1");
    await wait(3000);
    expect(said).toEqual([weak]);
    type("Password1 canoe zebra lamp");
    await wait(3000);
    expect(said).toEqual([weak, "Password strength: Strong."]);
  });

  it("takes an estimate that comes later, and drops one for an earlier password", async () => {
    const answers = new Map<string, (estimate: PasswordEstimate) => void>();
    const estimate: PasswordEstimator = (password) =>
      new Promise((resolve) => answers.set(password, resolve));
    const answer = (password: string, result: PasswordEstimate) =>
      act(async () => answers.get(password)?.(result));
    const { container, rerender } = render(<PasswordStrength value="a" estimate={estimate} />);
    // Nothing is known yet, and nothing is said about it.
    expect(screen.queryByRole("meter")).toBeNull();
    expect(advice(container)).toBeEmptyDOMElement();
    await answer("a", { score: 1, advice: "Known from a leak." });
    expect(level()).toBe("Weak");
    expect(advice(container)).toHaveTextContent("Weak. Known from a leak.");

    rerender(<PasswordStrength value="ab" estimate={estimate} />);
    expect(level()).toBe("Weak");
    rerender(<PasswordStrength value="abc" estimate={estimate} />);
    await answer("ab", { score: 4 });
    expect(level()).toBe("Weak");
    await answer("abc", { score: 2 });
    expect(level()).toBe("Fair");

    rerender(<PasswordStrength value="" estimate={estimate} />);
    expect(screen.queryByRole("meter")).toBeNull();
    expect(advice(container)).toHaveTextContent("Three or four words do well.");
  });

  it("judges by itself when a dictionary can't be loaded", async () => {
    const estimate = async () => Promise.reject(new Error("offline"));
    render(<PasswordStrength value="Password1!" estimate={estimate} />);
    await wait(0);
    expect(level()).toBe("Very weak");
  });
});

describe("the parts", () => {
  it("stand alone in a Field", async () => {
    const { container } = render(<ByHand />);
    await userEvent.type(input(), "a 1");
    expect(rules()).toEqual(["At least 15 characters, not met", "A digit, met", "A sign, met"]);
    expect(input()).toHaveAccessibleDescription(
      "At least 15 characters, not met A digit, met A sign, met Very weak",
    );
    expect(level()).toBe("Very weak");
    expect(meter()).toHaveAttribute("aria-valuenow", "0");
    expect(within(container).queryByText("Three or four words do well.")).toBeNull();
    await expectNoA11yViolations(container);
  });
});
