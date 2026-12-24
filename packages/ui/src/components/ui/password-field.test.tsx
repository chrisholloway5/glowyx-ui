import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { PasswordField, type PasswordFieldProps } from "./password-field.js";

const input = () => screen.getByLabelText<HTMLInputElement>("Password");
const toggle = () => screen.getByRole("button", { name: /password/i });
const setup = (props?: PasswordFieldProps) =>
  render(
    <form aria-label="Sign in" onSubmit={(event) => event.preventDefault()}>
      <Field name="password">
        <FieldLabel>Password</FieldLabel>
        <PasswordField {...props} />
      </Field>
      <button type="submit">Sign in</button>
      <button type="reset">Clear</button>
    </form>,
  );
/** A key with Caps Lock on or off. */
const key = (on: boolean) => {
  const event = createEvent.keyDown(input(), { key: "a" });
  Object.defineProperty(event, "getModifierState", { value: () => on });
  fireEvent(input(), event);
};
const mark = () => document.querySelector("[data-slot=password-field-caps-lock]");

function Controlled() {
  const [shown, setShown] = useState(false);
  return <PasswordField aria-label="Password" revealed={shown} onRevealedChange={setShown} />;
}

describe("PasswordField", () => {
  it("shows what was typed and keeps the value, the caret and the focus", async () => {
    const onRevealedChange = vi.fn();
    setup({ onRevealedChange });
    expect(input().type).toBe("password");
    await userEvent.type(input(), "l1O0-secret");
    input().setSelectionRange(2, 5);
    await userEvent.click(toggle());
    expect(input().type).toBe("text");
    expect(input()).toHaveValue("l1O0-secret");
    expect(input()).toHaveFocus();
    expect([input().selectionStart, input().selectionEnd]).toEqual([2, 5]);
    expect(onRevealedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "press" }),
    );
  });

  it("names the button for what it does next, without a pressed state", async () => {
    setup();
    expect(toggle()).toHaveAccessibleName("Show password");
    expect(toggle()).toHaveAttribute("aria-controls", input().id);
    await userEvent.click(toggle());
    expect(toggle()).toHaveAccessibleName("Hide password");
    expect(toggle()).not.toHaveAttribute("aria-pressed");
    expect(await screen.findByText("Password is shown")).toHaveAttribute("role", "status");
  });

  it("is hidden when the form is submitted, before anybody reads it", async () => {
    const onRevealedChange = vi.fn();
    setup({ defaultValue: "secret", onRevealedChange });
    await userEvent.click(toggle());
    let seen = "";
    screen.getByRole("form").addEventListener("submit", (event) => {
      seen = `${input().type} ${new FormData(event.target as HTMLFormElement).get("password")}`;
    });
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(seen).toBe("password secret");
    expect(toggle()).toHaveAccessibleName("Show password");
    expect(onRevealedChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "submit" }),
    );
  });

  it("is hidden again after a reset, and not by another form", async () => {
    setup({ defaultRevealed: true });
    fireEvent.submit(document.body.appendChild(document.createElement("form")));
    expect(input().type).toBe("text");
    await userEvent.type(input(), "secret");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(input()).toHaveValue("");
    expect(input().type).toBe("password");
  });

  it("goes back to what its owner says when that stays", async () => {
    setup({ revealed: true });
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await vi.waitFor(() => expect(input().type).toBe("text"));
  });

  it("can be controlled", async () => {
    render(<Controlled />);
    await userEvent.click(toggle());
    expect(input().type).toBe("text");
    await userEvent.click(toggle());
    expect(input().type).toBe("password");
  });

  it("never cuts or blocks a paste", async () => {
    setup();
    await userEvent.click(input());
    await userEvent.paste("x".repeat(400));
    expect(input().value).toHaveLength(400);
    expect(input()).not.toHaveAttribute("maxlength");
  });

  it("shows Caps Lock, says it once and forgets it on blur", async () => {
    vi.useFakeTimers();
    try {
      const onKeyDown = vi.fn();
      setup({ onKeyDown });
      act(() => input().focus());
      key(true);
      expect(mark()).toHaveAttribute("title", "Caps Lock is on");
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      act(() => void vi.advanceTimersByTime(600));
      const region = screen.getByRole("status");
      expect(region).toHaveTextContent("Caps Lock is on");
      act(() => void vi.advanceTimersByTime(6000));
      expect(region).toBeEmptyDOMElement();
      key(true);
      act(() => void vi.advanceTimersByTime(600));
      expect(region).toBeEmptyDOMElement();
      key(false);
      expect(mark()).toBeNull();
      key(true);
      act(() => input().blur());
      expect(mark()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("has no Caps Lock mark when it is read-only or told so, and its button still shows it", async () => {
    setup({ readOnly: true, defaultValue: "secret" });
    key(true);
    expect(mark()).toBeNull();
    await userEvent.click(toggle());
    expect(input().type).toBe("text");
  });

  it("takes the button out of use with the field", () => {
    setup({ disabled: true });
    expect(input()).toBeDisabled();
    expect(toggle()).toBeDisabled();
  });

  it("gives the input what a password needs, and other words when asked", () => {
    const ref = createRef<HTMLInputElement>();
    setup({
      ref,
      autoComplete: "new-password",
      passwordRules: "minlength: 12;",
      labels: { show: "Palavra-passe: mostrar (password)" },
    } as PasswordFieldProps);
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("autocomplete", "new-password");
    expect(input()).toHaveAttribute("passwordrules", "minlength: 12;");
    expect(input()).toHaveAttribute("spellcheck", "false");
    expect(input()).toHaveAttribute("autocapitalize", "none");
    expect(toggle()).toHaveAccessibleName("Palavra-passe: mostrar (password)");
  });

  it("renders on a server, and passes axe", async () => {
    expect(renderToString(<PasswordField aria-label="Password" />)).toContain('type="password"');
    const { container } = setup();
    await expectNoA11yViolations(container);
  });
});
