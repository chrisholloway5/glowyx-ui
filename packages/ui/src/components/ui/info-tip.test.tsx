import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { Checkbox } from "./checkbox.js";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog.js";
import { Field, FieldLabel } from "./field.js";
import { InfoTip, InfoTipLabel, type InfoTipProps } from "./info-tip.js";
import { Input } from "./input.js";

const words = "Eleven digits, on your last tax letter.";

const Tip = forwardRef<HTMLButtonElement, Partial<InfoTipProps>>((props, ref) => (
  <InfoTip
    ref={ref}
    {...({ label: "About the tax number", children: words, ...props } as InfoTipProps)}
  />
));

const button = () => screen.getByRole("button", { name: "About the tax number" });
const popup = () => screen.queryByRole("dialog", { name: "About the tax number" });

describe("InfoTip", () => {
  it("opens and closes by a press, and tells screen readers what it says", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <StrictMode>
        <Tip onOpenChange={onOpenChange} />
      </StrictMode>,
    );
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(button()).toHaveAttribute("type", "button");
    await user.click(button());
    expect(popup()).toHaveAccessibleDescription(words);
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(button()).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(words));
    await expectNoA11yViolations(document.body);
    await user.click(button());
    await waitFor(() => expect(popup()).toBeNull());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
  });

  it("opens by keys and leaves the focus on the button when there is nothing to do in it", async () => {
    const user = userEvent.setup();
    render(<Tip />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(popup()).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(words));
    expect(button()).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("moves into one with a link when it was opened by keys, and not by a mouse", async () => {
    const user = userEvent.setup();
    render(
      <Tip>
        On your last letter. <a href="#where">Where to find it</a>
      </Tip>,
    );
    await user.click(button());
    expect(popup()).toBeInTheDocument();
    await act(async () => {});
    expect(button()).toHaveFocus();
    await user.click(button());
    await waitFor(() => expect(popup()).toBeNull());

    await user.keyboard("{Enter}");
    await waitFor(() => expect(popup()).toHaveFocus());
    await user.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(button()).toHaveFocus());
  });

  it("opens after a moment under the mouse, stays when it is pressed then, and says so once", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Tip delay={0} onOpenChange={onOpenChange} />);
    await user.hover(button());
    await waitFor(() => expect(popup()).toBeInTheDocument());
    await user.click(button());
    await user.unhover(button());
    await new Promise((done) => setTimeout(done, 250));
    expect(popup()).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    await user.click(button());
    await waitFor(() => expect(popup()).toBeNull());
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("goes with the mouse that opened it", async () => {
    const user = userEvent.setup();
    render(<Tip delay={0} />);
    await user.hover(button());
    await waitFor(() => expect(popup()).toBeInTheDocument());
    await user.unhover(button());
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("closes the one that is open when another opens", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Tip />
        <InfoTip label="About the name" delay={0}>
          As on your passport.
        </InfoTip>
      </>,
    );
    await user.click(button());
    expect(popup()).toBeInTheDocument();
    await user.hover(screen.getByRole("button", { name: "About the name" }));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "About the name" })).toBeInTheDocument(),
    );
    await waitFor(() => expect(popup()).toBeNull());
  });

  it("closes one that was open from the start when another opens", async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Tip defaultOpen />
        <InfoTip label="About the name" delay={0}>
          As on your passport.
        </InfoTip>
      </StrictMode>,
    );
    expect(popup()).toBeInTheDocument();
    await user.hover(screen.getByRole("button", { name: "About the name" }));
    await waitFor(() => expect(popup()).toBeNull());
    expect(screen.getByRole("dialog", { name: "About the name" })).toBeInTheDocument();
  });

  it("can be controlled, and disabled", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Tip open={false} />);
    await user.click(button());
    expect(popup()).toBeNull();
    rerender(<Tip open />);
    expect(popup()).toBeInTheDocument();
    rerender(<Tip disabled open={undefined} key="disabled" />);
    await user.click(button());
    expect(popup()).toBeNull();
  });

  it("closes with Escape and leaves the dialog around it open", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Edit</DialogTrigger>
        <DialogContent>
          <DialogTitle>Company</DialogTitle>
          <Tip />
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByText("Edit"));
    await user.click(button());
    expect(popup()).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(popup()).toBeNull());
    expect(screen.getByRole("dialog", { name: "Company" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("is a word within a text, named by itself", async () => {
    const user = userEvent.setup();
    render(
      <p>
        The price holds{" "}
        <InfoTip text="VAT">
          <p>Value added tax.</p>
        </InfoTip>{" "}
        already.
      </p>,
    );
    const word = screen.getByRole("button", { name: "VAT" });
    expect(word.tagName).toBe("SPAN");
    word.focus();
    await user.keyboard(" ");
    expect(screen.getByRole("dialog", { name: "VAT" })).toHaveTextContent("Value added tax.");
  });

  it("gives its words to the printer", () => {
    const { container } = render(
      <Tip>
        <p>One of:</p>
        <ul>
          <li>a passport</li>
          <li>an identity card</li>
        </ul>
      </Tip>,
    );
    expect(container.querySelector("[data-slot=info-tip]")).toHaveAttribute(
      "data-print",
      " (One of: a passport an identity card)",
    );
  });

  it.runIf(hasServerComponents)("has words from a server component for the printer", async () => {
    const words = await fromServer(<p>Value added tax.</p>);
    const { container } = render(<Tip>{words}</Tip>);
    expect(container.querySelector("[data-slot=info-tip]")).toHaveAttribute(
      "data-print",
      " (Value added tax.)",
    );
  });

  it("hands its ref and other props to the button, and runs their handlers too", () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    render(<Tip ref={ref} onClick={onClick} className="text-primary" data-testid="tip" />);
    expect(ref.current).toBe(button());
    expect(button()).toHaveAttribute("data-testid", "tip");
    expect(button()).toHaveClass("text-primary");
    fireEvent.click(button());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("renders on a server", () => {
    expect(renderToString(<Tip />)).toContain('aria-label="About the tax number"');
  });
});

describe("InfoTipLabel", () => {
  it("leaves the control alone, and the control's name without the button's", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Field>
          <InfoTipLabel>
            <FieldLabel>Tax number</FieldLabel>
            <Tip />
          </InfoTipLabel>
          <Input />
        </Field>
        <Field>
          <InfoTipLabel>
            <FieldLabel>
              <Checkbox />
              Reverse charge
            </FieldLabel>
            <InfoTip label="About reverse charge">The buyer pays the tax.</InfoTip>
          </InfoTipLabel>
        </Field>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Tax number" })).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox", { name: "Reverse charge" });
    await user.click(screen.getByRole("button", { name: "About reverse charge" }));
    expect(checkbox).not.toBeChecked();
    await user.click(screen.getByText("Reverse charge"));
    expect(checkbox).toBeChecked();
  });
});
