import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { EmailField, type EmailFieldProps } from "./email-field.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const input = () => document.querySelector("[data-slot=email-field-input]") as HTMLInputElement;
const line = () => document.querySelector("[data-slot=email-field-suggestion]");
const take = (email: string) => screen.getByRole("button", { name: `Use ${email}` });
const keep = (email: string) => screen.getByRole("button", { name: `Keep ${email}` });

function Contact({ onSend, ...props }: EmailFieldProps & { onSend?: (email: unknown) => void }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSend?.(new FormData(event.currentTarget).get("email"));
      }}
    >
      <EmailField aria-label="Email" name="email" {...props} />
      <button type="submit">Send</button>
      <button type="reset">Reset</button>
    </form>
  );
}

function Controlled(props: EmailFieldProps) {
  const [value, setValue] = useState("");
  return <Contact {...props} value={value} onValueChange={setValue} />;
}

function paste(text: string) {
  fireEvent.input(input(), { target: { value: text }, inputType: "insertFromPaste" });
}

describe("EmailField", () => {
  it("asks after the field is left, and changes nothing by itself", async () => {
    const onValueChange = vi.fn();
    render(<Contact onValueChange={onValueChange} />);
    await userEvent.type(input(), "ada@gmial.com");
    expect(line()).toBeNull();
    await userEvent.tab();
    expect(line()).toHaveTextContent("Did you mean ada@gmail.com?");
    expect(input()).toHaveValue("ada@gmial.com");
    expect(onValueChange).toHaveBeenLastCalledWith("ada@gmial.com", {
      reason: "input",
      event: expect.any(Event),
    });
  });

  it.each([
    ["alone", Contact],
    ["with a value from outside", Controlled],
  ])("takes the suggestion %s, and goes back into the input", async (_, Form) => {
    const onChange = vi.fn();
    render(<Form onChange={onChange} />);
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    // The next stop, right after the input.
    await userEvent.click(take("ada@gmail.com"));
    expect(input()).toHaveValue("ada@gmail.com");
    expect(input()).toHaveFocus();
    expect(input().selectionStart).toBe("ada@gmail.com".length);
    expect(line()).toBeNull();
    // A form library that listens to the DOM's event hears of it too.
    expect(onChange).toHaveBeenCalledTimes("ada@gmial.com".length + 1);
  });

  it("says why the text changed", async () => {
    const onValueChange = vi.fn();
    render(<Contact onValueChange={onValueChange} />);
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    await userEvent.click(take("ada@gmail.com"));
    expect(onValueChange.mock.lastCall?.[1].reason).toBe("suggestion");
    await userEvent.clear(input());
    expect(onValueChange.mock.lastCall?.[1].reason).toBe("input");
    await userEvent.type(input(), " ada@example.com ");
    await userEvent.tab();
    expect(onValueChange.mock.lastCall).toEqual([
      "ada@example.com",
      { reason: "clean", event: expect.any(Event) },
    ]);
  });

  it("doesn't ask again once refused for that text", async () => {
    render(<Contact />);
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    await userEvent.click(keep("ada@gmial.com"));
    expect(line()).toBeNull();
    expect(input()).toHaveFocus();
    await userEvent.tab();
    expect(line()).toBeNull();

    // Another text is another question.
    await userEvent.type(input(), "{Backspace}n");
    await userEvent.tab();
    expect(take("ada@gmail.com")).toBeInTheDocument();
  });

  it("takes the question back when the text changes, also from outside", async () => {
    const { rerender } = render(<EmailField aria-label="Email" value="ada@gmial.com" />);
    act(() => input().focus());
    await userEvent.tab();
    expect(line()).not.toBeNull();
    rerender(<EmailField aria-label="Email" value="bob@example.com" />);
    expect(line()).toBeNull();
  });

  it("starts again with its form", async () => {
    render(<Contact />);
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(line()).toBeNull());
    expect(input()).toHaveValue("");
  });

  it("waits until a press is over, so that what is pressed stays in its place", async () => {
    render(<Contact />);
    await userEvent.type(input(), "ada@gmial.com");
    const user = userEvent.setup();
    await user.pointer({
      keys: "[MouseLeft>]",
      target: screen.getByRole("button", { name: "Send" }),
    });
    expect(input()).not.toHaveFocus();
    expect(line()).toBeNull();
    await user.pointer("[/MouseLeft]");
    await waitFor(() => expect(line()).not.toBeNull());
  });

  it("never holds the form back for a suggestion", async () => {
    const onSend = vi.fn();
    render(<Contact onSend={onSend} />);
    await userEvent.type(input(), "ada@gmial.com{Enter}");
    expect(onSend).toHaveBeenLastCalledWith("ada@gmial.com");
  });

  it("says the question to a screen reader once, after the field is left", async () => {
    render(<Contact />);
    const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
    await userEvent.type(input(), "ada@gmial.com");
    expect(said()).toBe("");
    await userEvent.tab();
    await waitFor(() => expect(said()).toBe("Did you mean ada@gmail.com?"));
  });

  it("can ask in another language", async () => {
    render(
      <Contact
        suggestionText={(email) => <>Meinten Sie {email}?</>}
        labels={{ use: (email) => `${email} verwenden`, keep: (email) => `${email} behalten` }}
      />,
    );
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    expect(line()).toHaveTextContent("Meinten Sie ada@gmail.com?");
    expect(screen.getByRole("button", { name: "ada@gmail.com verwenden" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "ada@gmial.com behalten" })).toBeInTheDocument();
  });

  it("asks nothing with suggest off, read-only or for a domain that isn't allowed", async () => {
    const { rerender } = render(<EmailField aria-label="Email" suggest={false} />);
    const leave = async () => {
      act(() => input().focus());
      await userEvent.tab();
    };
    await userEvent.type(input(), "ada@gmial.com");
    await leave();
    expect(line()).toBeNull();
    rerender(<EmailField aria-label="Email" readOnly />);
    await leave();
    expect(line()).toBeNull();
    rerender(<EmailField aria-label="Email" blockedDomains={["gmail.com"]} />);
    await leave();
    expect(line()).toBeNull();
  });

  it.each([
    [" ada@example.com ", "ada@example.com"],
    ["mailto:ada@example.com?subject=Hello", "ada@example.com"],
    ["MAILTO:ada%2Bnews@example.com", "ada+news@example.com"],
    ["mailto:100%@example.com", "100%@example.com"],
    ["Ada Lovelace <Ada@example.com>", "Ada@example.com"],
    ["ada@example.com<mailto:ada@example.com>", "ada@example.com"],
    ["<ada@example.com>", "ada@example.com"],
    ["Ada <3>", "Ada <3>"],
  ])("cleans a pasted %j at once", (pasted, clean) => {
    const onValueChange = vi.fn();
    render(<Contact onValueChange={onValueChange} />);
    paste(pasted);
    expect(input()).toHaveValue(clean);
    expect(onValueChange.mock.calls.map(([text]) => text)).toEqual([clean]);
  });

  it("cleans what was typed on leaving and at Enter, not before", async () => {
    const onSend = vi.fn();
    render(<Contact onSend={onSend} />);
    await userEvent.type(input(), "Ada <ada@example.com>");
    expect(input()).toHaveValue("Ada <ada@example.com>");
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenLastCalledWith("ada@example.com");
    await userEvent.type(input(), " ");
    await userEvent.tab();
    expect(input()).toHaveValue("ada@example.com");
  });

  it("takes every address that gets its mail, and only one", async () => {
    render(<Contact />);
    const isRight = (text: string) => {
      fireEvent.change(input(), { target: { value: text } });
      return input().validity.valid;
    };
    for (const right of [
      "",
      "a@b.co",
      "ada+news@example.com",
      "jörg@müller.example",
      "o'neil_%x@mail.example.co.uk",
    ]) {
      expect(isRight(right), right).toBe(true);
    }
    for (const wrong of ["ada", "ada@", "@b.co", "ada@b", "a@b@c.co", "a b@c.co", "a@b..co"]) {
      expect(isRight(wrong), wrong).toBe(false);
    }
    expect(input().validationMessage).toBe("Enter an address like name@example.com");
  });

  it("names the domains that are allowed, and one that isn't", () => {
    const { rerender } = render(<Contact allowedDomains={["Example.com"]} />);
    const errorFor = (text: string) => {
      fireEvent.change(input(), { target: { value: text } });
      return input().validationMessage;
    };
    expect(errorFor("ada@example.com")).toBe("");
    expect(errorFor("ada@gmail.com")).toBe("Use an address at example.com");
    rerender(<Contact allowedDomains={["a.example", "b.example", "c.example"]} />);
    expect(errorFor("bob@gmail.com")).toBe("Use an address at a.example, b.example or c.example");
    rerender(<Contact blockedDomains={["mailinator.com"]} />);
    expect(errorFor("ada@mailinator.com")).toBe("Addresses at mailinator.com can't be used here");
    expect(errorFor("ada@gmail.com")).toBe("");
  });

  it.each([false, true])(
    "shows its error in a Field, and keeps the Field's own and a server's (complete: %s)",
    async (complete) => {
      const onFormSubmit = vi.fn();
      const draw = (errors?: Record<string, string>) => (
        <Form onFormSubmit={onFormSubmit} {...(errors && { errors })}>
          <Field
            name="email"
            validate={(value) => (value === "eve@example.com" ? "Not you, Eve" : null)}
          >
            <FieldLabel>Email</FieldLabel>
            <EmailField complete={complete} />
            <FieldError />
          </Field>
          <button type="submit">Send</button>
        </Form>
      );
      const { rerender } = render(draw());
      const field = screen.getByLabelText("Email", { selector: "[data-slot]" });
      await userEvent.type(field, "ada{Enter}");
      expect(screen.getByText("Enter an address like name@example.com")).toBeInTheDocument();
      expect(field).toBeInvalid();
      expect(field).toHaveFocus();

      await userEvent.clear(field);
      await userEvent.type(field, "eve@example.com{Enter}");
      expect(screen.getByText("Not you, Eve")).toBeInTheDocument();
      rerender(draw());
      expect(screen.getByText("Not you, Eve")).toBeInTheDocument();

      await userEvent.clear(field);
      await userEvent.type(field, "ada@example.com{Enter}");
      expect(onFormSubmit).toHaveBeenCalledTimes(1);
      expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ email: "ada@example.com" });
      rerender(draw({ email: "There is an account already" }));
      expect(screen.getByText("There is an account already")).toBeInTheDocument();
      await userEvent.type(field, "x");
      // Not the form's voice, which has said it aloud and keeps it for a few seconds.
      await waitFor(() => expect(document.querySelector("[data-slot=field-error]")).toBeNull());
    },
  );

  it("lists domains behind the @, and takes one", async () => {
    const onValueChange = vi.fn();
    render(<Contact complete onValueChange={onValueChange} />);
    const options = () => screen.queryAllByRole("option").map((el) => el.textContent);
    await userEvent.type(input(), "ada");
    expect(options()).toEqual([]);
    await userEvent.type(input(), "@");
    expect(options()).toHaveLength(6);
    await userEvent.type(input(), "g");
    expect(options()).toEqual(["ada@gmail.com", "ada@googlemail.com", "ada@gmx.de", "ada@gmx.net"]);
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(input()).toHaveValue("ada@gmail.com");
    expect(onValueChange.mock.lastCall).toEqual([
      "ada@gmail.com",
      { reason: "completion", event: expect.any(Event) },
    ]);
    expect(input()).toHaveAttribute("aria-expanded", "false");
    await userEvent.tab();
    expect(line()).toBeNull();
  });

  it("leaves Escape to a dialog when no list is there", async () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={onKeyDown}>
        <Contact complete />
      </div>,
    );
    await userEvent.type(input(), "ada@g");
    onKeyDown.mockClear();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryAllByRole("option")).toEqual([]));
    expect(input()).toHaveValue("ada@g");
    await userEvent.type(input(), "mail.com");
    onKeyDown.mockClear();
    await userEvent.keyboard("{Escape}");
    expect(input()).toHaveValue("ada@gmail.com");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("asks and cleans with completion too", async () => {
    const onSend = vi.fn();
    render(<Contact complete onSend={onSend} />);
    paste("Ada <ada@gmial.com>");
    expect(input()).toHaveValue("ada@gmial.com");
    act(() => input().focus());
    await userEvent.tab();
    await userEvent.click(take("ada@gmail.com"));
    expect(input()).toHaveValue("ada@gmail.com");
    expect(input()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onSend).toHaveBeenLastCalledWith("ada@gmail.com");
  });

  it("hands its props and its ref to the input", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <EmailField
        ref={ref}
        aria-label="Email"
        autoComplete="username"
        placeholder="name@example.com"
        className="max-w-xs"
      />,
    );
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("autocomplete", "username");
    expect(input()).toHaveAttribute("inputmode", "email");
    expect(input()).toHaveAttribute("spellcheck", "false");
    expect(document.querySelector("[data-slot=email-field]")).toHaveClass("max-w-xs");
  });

  it("keeps room for the question with reserveLine", () => {
    render(<EmailField aria-label="Email" reserveLine />);
    expect(document.querySelector("[data-slot=email-field-line]")).toBeEmptyDOMElement();
  });

  it("can be drawn on a server", () => {
    expect(renderToString(<EmailField defaultValue="ada@example.com" />)).toContain(
      'value="ada@example.com"',
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <EmailField complete />
      </Field>,
    );
    await expectNoA11yViolations(container);
    await userEvent.type(input(), "ada@gmial.com");
    await userEvent.tab();
    expect(line()).not.toBeNull();
    await expectNoA11yViolations(container);
  });
});
