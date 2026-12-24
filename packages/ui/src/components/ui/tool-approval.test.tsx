import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ToolApproval,
  ToolApprovalActions,
  ToolApprovalDetail,
  type ToolApprovalDetailProps,
  ToolApprovalDetails,
  type ToolApprovalProps,
  ToolApprovalReceipt,
  type ToolApprovalReceiptProps,
  ToolApprovalTitle,
} from "./tool-approval.js";

interface SceneProps extends ToolApprovalProps {
  detail?: Partial<ToolApprovalDetailProps>;
  receipt?: ToolApprovalReceiptProps;
  command?: string;
}

function Scene({ detail, receipt, command, ...props }: SceneProps) {
  return (
    <ToolApproval {...props}>
      <ToolApprovalTitle>Send an email</ToolApprovalTitle>
      <ToolApprovalReceipt {...receipt} />
      <ToolApprovalDetails>
        {command ?? <ToolApprovalDetail label="Subject" value="Invoice 12" {...detail} />}
      </ToolApprovalDetails>
      <ToolApprovalActions />
    </ToolApproval>
  );
}

const scopes = [
  { value: "once", label: "Allow once", description: "Only this command." },
  { value: "chat", label: "Allow in this chat", description: "Until this chat ends." },
  { value: "always", label: "Always allow", description: "In every chat from now on." },
];
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const group = () => screen.getByRole("group", { name: "Send an email" });
/** Lets an observer, or a promise, have its turn. */
const settle = () => act(async () => {});

afterEach(() => {
  vi.useRealTimers();
});

describe("ToolApproval", () => {
  it("is a group named by its title, which writes the risk and stands open", () => {
    render(<Scene risk="medium" reversible={false} />);
    expect(group()).toHaveAccessibleDescription("Medium risk, can’t be undone");
    expect(screen.getByText("Subject").tagName).toBe("DT");
    expect(screen.getByText("Invoice 12")).toBeVisible();
    expect(
      within(group())
        .getAllByRole("button")
        .map((it) => it.textContent),
    ).toEqual(["Deny", "Allow"]);
  });

  it("says that it needs an answer, and leaves the focus where it is", () => {
    vi.useFakeTimers();
    const { rerender } = render(<input aria-label="Message" />);
    screen.getByRole("textbox").focus();
    rerender(
      <>
        <input aria-label="Message" />
        <Scene />
      </>,
    );
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Approval needed: Send an email");
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("answers once, and folds into a receipt that stays", async () => {
    const onAllow = vi.fn();
    render(<Scene onAllow={onAllow} />);
    act(() => {
      button("Allow").click();
      button("Allow").click();
    });
    expect(onAllow).toHaveBeenCalledExactlyOnceWith({ scope: undefined, values: {} });
    expect(group()).toHaveAttribute("data-status", "allowed");
    expect(group()).toHaveTextContent(/Allowed by you/);
    expect(screen.getByText("Invoice 12")).not.toBeVisible();
    // What was pressed has gone, and the focus with it.
    await userEvent.click(button("Show details"));
    expect(screen.getByText("Invoice 12")).toBeVisible();
    expect(button("Hide details")).toHaveAttribute("aria-expanded", "true");
  });

  it("hands the focus to the receipt", async () => {
    render(<Scene />);
    button("Deny").focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toHaveTextContent(/^Denied by you/);
  });

  it("stays locked after the answer until its owner changes the status", async () => {
    const onAllow = vi.fn(() => Promise.resolve());
    const { rerender } = render(<Scene status="waiting" onAllow={onAllow} />);
    await userEvent.click(button("Allow"));
    expect(group()).toHaveAttribute("data-status", "waiting");
    await userEvent.click(button("Allow"));
    await userEvent.click(button("Deny"));
    expect(onAllow).toHaveBeenCalledTimes(1);
    expect(button("Deny")).toHaveAttribute("aria-disabled", "true");
    rerender(<Scene status="allowed" onAllow={onAllow} />);
    rerender(<Scene status="waiting" onAllow={onAllow} />);
    await userEvent.click(button("Allow"));
    expect(onAllow).toHaveBeenCalledTimes(2);
  });

  it("unlocks when the answer is rejected, and says why", async () => {
    const onAllow = vi.fn().mockRejectedValueOnce(new Error("The mail server is down."));
    render(<Scene onAllow={onAllow} />);
    await userEvent.click(button("Allow"));
    expect(screen.getByRole("alert")).toHaveTextContent("The mail server is down.");
    expect(button("Allow")).toHaveFocus();
    await userEvent.click(button("Allow"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(group()).toHaveAttribute("data-status", "allowed");
  });

  it("is busy while the answer is on its way, and ignores a deadline that passes then", async () => {
    vi.useFakeTimers();
    let finish = () => {};
    const onExpire = vi.fn();
    const onAllow = () => new Promise<void>((resolve) => (finish = resolve));
    render(<Scene onAllow={onAllow} expiresAt={Date.now() + 5000} onExpire={onExpire} />);
    act(() => button("Allow").click());
    expect(button("Allow")).toHaveAttribute("aria-busy", "true");
    act(() => vi.advanceTimersByTime(6000));
    expect(group()).toHaveAttribute("data-status", "waiting");
    finish();
    await settle();
    expect(group()).toHaveAttribute("data-status", "allowed");
    expect(onExpire).not.toHaveBeenCalled();
  });

  describe("scopes", () => {
    it("never begins with the widest", () => {
      const { unmount } = render(<Scene scopes={scopes} defaultScope="always" />);
      expect(button("Allow once")).toHaveAccessibleDescription("Only this command.");
      unmount();
      render(<Scene scopes={scopes} defaultScope="chat" />);
      expect(button("Allow in this chat")).toBeInTheDocument();
    });

    it("sends the chosen one, and writes it into the receipt", async () => {
      const onAllow = vi.fn();
      render(<Scene scopes={scopes} onAllow={onAllow} />);
      await userEvent.click(button("Other ways to allow"));
      await userEvent.click(
        await screen.findByRole("menuitemradio", { name: /^Allow in this chat/ }),
      );
      await userEvent.click(button("Allow in this chat"));
      expect(onAllow).toHaveBeenCalledWith({ scope: "chat", values: {} });
      expect(group()).toHaveTextContent("Until this chat ends.");
    });

    it("offers only the first where the risk is high", async () => {
      const onAllow = vi.fn();
      render(<Scene risk="high" scopes={scopes} defaultScope="chat" onAllow={onAllow} />);
      expect(screen.queryByRole("button", { name: "Other ways to allow" })).toBeNull();
      await userEvent.click(button("Allow once"));
      expect(onAllow).toHaveBeenCalledWith({ scope: "once", values: {} });
    });
  });

  it("asks for a word first, and says what is missing", async () => {
    const onAllow = vi.fn();
    render(<Scene risk="high" confirmText="invoices" onAllow={onAllow} />);
    const field = screen.getByRole("textbox", { name: "Type invoices to allow this" });
    await userEvent.click(button("Allow"));
    expect(onAllow).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription("Type “invoices” first.");
    await userEvent.type(field, " invoices ");
    expect(field).toBeValid();
    await userEvent.click(button("Allow"));
    expect(onAllow).toHaveBeenCalledTimes(1);
  });

  it("doesn't send a form around it with Enter in a field", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Scene confirmText="yes" detail={{ name: "subject", editable: true }} />
        <button type="submit">Send</button>
      </form>,
    );
    for (const field of screen.getAllByRole("textbox")) await userEvent.type(field, "a{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("asks for a reason, takes it back with Escape, and sends it", async () => {
    const onDeny = vi.fn();
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog around it
      <div onKeyDown={(event) => event.key === "Escape" && onKeyDown()}>
        <Scene denyWithReason onDeny={onDeny} />
      </div>,
    );
    await userEvent.click(button("Deny"));
    expect(screen.getByRole("textbox", { name: "What should it do instead?" })).toHaveFocus();
    expect(onDeny).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(button("Deny")).toHaveFocus();
    expect(onKeyDown).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" Ask Ana first ");
    await userEvent.click(button("Deny"));
    expect(onDeny).toHaveBeenCalledExactlyOnceWith({ reason: "Ask Ana first" });
    expect(group()).toHaveTextContent(/Denied by you.*Ask Ana first/);
  });

  describe("when the details change", () => {
    it("locks the buttons for a moment", async () => {
      vi.useFakeTimers();
      const onAllow = vi.fn();
      const { rerender } = render(<Scene command="rm a.txt" onAllow={onAllow} />);
      rerender(<Scene command="rm -r ." onAllow={onAllow} />);
      await settle();
      act(() => button("Allow").click());
      expect(onAllow).not.toHaveBeenCalled();
      expect(group()).toHaveTextContent("The details have changed. Read them again.");
      act(() => vi.advanceTimersByTime(790));
      act(() => button("Allow").click());
      expect(onAllow).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(20));
      act(() => button("Allow").click());
      expect(onAllow).toHaveBeenCalledTimes(1);
    });

    it("also for the value of a field, and forgets the typed word", async () => {
      vi.useFakeTimers();
      const props = { confirmText: "yes" };
      const detail = { name: "subject", editable: true };
      const { rerender } = render(<Scene {...props} detail={detail} />);
      const word = screen.getByRole("textbox", { name: "Type yes to allow this" });
      fireEvent.change(word, { target: { value: "yes" } });
      rerender(<Scene {...props} detail={{ ...detail, value: "Invoice 13" }} />);
      await settle();
      expect(button("Allow")).toHaveAttribute("aria-disabled", "true");
      expect(word).toHaveValue("");
    });

    it("also when an answer comes back that was given to other details", async () => {
      vi.useFakeTimers();
      let fail = (_: Error) => {};
      const onAllow = vi.fn(() => new Promise((_, reject) => (fail = reject)));
      const { rerender } = render(<Scene command="rm a.txt" onAllow={onAllow} />);
      act(() => button("Allow").click());
      rerender(<Scene command="rm -r ." onAllow={onAllow} />);
      await settle();
      await act(async () => fail(new Error("No connection.")));
      expect(group()).toHaveTextContent("The details have changed. Read them again.");
      act(() => button("Allow").click());
      expect(onAllow).toHaveBeenCalledTimes(1);
      act(() => vi.advanceTimersByTime(1000));
      act(() => button("Allow").click());
      expect(onAllow).toHaveBeenCalledTimes(2);
    });

    it("says of which request, since several may wait", async () => {
      vi.useFakeTimers();
      const { rerender } = render(<Scene command="rm a.txt" />);
      rerender(<Scene command="rm -r ." />);
      await settle();
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getByRole("status")).toHaveTextContent(
        "Approval needed: Send an email. The details have changed. Read them again.",
      );
    });

    it("but not for the same details drawn again, or for what people type", async () => {
      const detail = { name: "subject", editable: true, value: "a\u200Bb" };
      const { rerender } = render(<Scene detail={detail} />);
      rerender(<Scene detail={detail} />);
      await userEvent.type(screen.getByRole("textbox"), "c\u200B");
      await settle();
      expect(button("Allow")).not.toHaveAttribute("aria-disabled", "true");
    });
  });

  it("draws characters that can't be seen", () => {
    render(<Scene command={"open \u202Efdp.exe"} />);
    expect(screen.getByText("U+202E").tagName).toBe("MARK");
    expect(group()).toHaveTextContent("open U+202Efdp.exe");
  });

  describe("corrections", () => {
    const detail = { name: "subject", editable: true };

    it("go out in values, and are named in the receipt", async () => {
      const onAllow = vi.fn();
      render(<Scene detail={detail} onAllow={onAllow} />);
      const field = screen.getByRole("textbox", { name: "Subject" });
      await userEvent.type(field, "3");
      expect(field).toHaveAccessibleDescription("Corrected by you");
      await userEvent.click(button("Allow"));
      expect(onAllow).toHaveBeenCalledWith({
        scope: undefined,
        values: { subject: "Invoice 123" },
      });
      expect(group()).toHaveTextContent("Corrected: Subject");
      await userEvent.click(button("Show details"));
      expect(screen.getByText("Invoice 123")).toBeVisible();
    });

    it("aren't overwritten by a late change, which is told", async () => {
      const { rerender } = render(<Scene detail={detail} />);
      await userEvent.type(screen.getByRole("textbox"), "3");
      rerender(<Scene detail={{ ...detail, value: "Invoice 13" }} />);
      expect(screen.getByRole("textbox")).toHaveValue("Invoice 123");
      expect(group()).toHaveTextContent("New suggestion: Invoice 13");
    });

    it("send what the field shows, also when the value changes in the meantime", async () => {
      const onAllow = vi.fn();
      const { rerender } = render(<Scene detail={detail} onAllow={onAllow} />);
      const field = screen.getByRole("textbox");
      await userEvent.type(field, "3");
      vi.useFakeTimers();
      rerender(<Scene detail={{ ...detail, value: "Invoice 13" }} onAllow={onAllow} />);
      // Back to what was asked first, which isn't what is asked now.
      fireEvent.change(field, { target: { value: "Invoice 12" } });
      act(() => vi.advanceTimersByTime(1000));
      act(() => button("Allow").click());
      expect(onAllow).toHaveBeenCalledWith({
        scope: undefined,
        values: { subject: "Invoice 12" },
      });
    });

    it("that were taken back make room for a new value", async () => {
      const { rerender } = render(<Scene detail={detail} />);
      await userEvent.type(screen.getByRole("textbox"), "3{Backspace}");
      rerender(<Scene detail={{ ...detail, value: "Invoice 13" }} />);
      expect(screen.getByRole("textbox")).toHaveValue("Invoice 13");
    });

    it("of a row that has gone don't go out", async () => {
      vi.useFakeTimers();
      const onAllow = vi.fn();
      const { rerender } = render(<Scene detail={detail} onAllow={onAllow} />);
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "Mine" } });
      rerender(<Scene command="Another one" onAllow={onAllow} />);
      await settle();
      act(() => vi.advanceTimersByTime(1000));
      act(() => button("Allow").click());
      expect(onAllow).toHaveBeenCalledWith({ scope: undefined, values: {} });
    });

    it("that were taken back are none", async () => {
      const onAllow = vi.fn();
      render(<Scene detail={detail} onAllow={onAllow} />);
      await userEvent.type(screen.getByRole("textbox"), "3{Backspace}");
      await userEvent.click(button("Allow"));
      expect(onAllow).toHaveBeenCalledWith({ scope: undefined, values: {} });
      expect(group()).not.toHaveTextContent(/corrected/i);
    });

    it("don't show in a request that was denied", async () => {
      render(<Scene detail={detail} />);
      await userEvent.type(screen.getByRole("textbox"), "3");
      await userEvent.click(button("Deny"));
      await userEvent.click(button("Show details"));
      expect(screen.getByText("Invoice 12")).toBeVisible();
    });
  });

  describe("a deadline", () => {
    it("counts down, can be put off, and is read at one minute", () => {
      vi.useFakeTimers();
      const onExtend = vi.fn();
      const end = Date.now() + 150_000;
      const { rerender } = render(<Scene expiresAt={end} onExtend={onExtend} />);
      expect(group()).toHaveTextContent("3 min left to answer");
      act(() => vi.advanceTimersByTime(89_000));
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
      act(() => vi.advanceTimersByTime(1000));
      act(() => vi.advanceTimersByTime(600));
      expect(screen.getByRole("status")).toHaveTextContent(
        "Approval needed: Send an email. 60 s left to answer",
      );
      act(() => button("More time").click());
      expect(onExtend).toHaveBeenCalledTimes(1);
      rerender(<Scene expiresAt={null} onExtend={onExtend} />);
      expect(group()).not.toHaveTextContent("left to answer.");
      expect(screen.queryByRole("button", { name: "More time" })).toBeNull();
    });

    it("ends the request, which can be asked again", () => {
      vi.useFakeTimers();
      const onExpire = vi.fn();
      const onAskAgain = vi.fn();
      const props = { onExpire, onAskAgain };
      const { rerender } = render(<Scene {...props} expiresAt={Date.now() + 5000} />);
      act(() => button("Allow").focus());
      act(() => vi.advanceTimersByTime(5000));
      expect(onExpire).toHaveBeenCalledTimes(1);
      expect(group()).toHaveTextContent("Expired, nothing was done");
      expect(screen.queryByRole("button", { name: "Allow" })).toBeNull();
      expect(document.activeElement).toHaveTextContent(/^Expired/);
      act(() => button("Ask again").focus());
      act(() => button("Ask again").click());
      expect(onAskAgain).toHaveBeenCalledTimes(1);
      rerender(<Scene {...props} expiresAt={Date.now() + 60_000} />);
      expect(button("Allow")).toBeEnabled();
      expect(button("Deny")).toHaveFocus();
    });
  });

  it("draws a receipt from records, on a server too", () => {
    const html = renderToString(
      <Scene
        status="denied"
        risk="high"
        receipt={{ by: "Ana", at: "2026-12-24T14:05:00Z", children: "Ask me on Monday" }}
      />,
    );
    const page = document.createElement("div");
    page.innerHTML = html;
    document.body.append(page);
    expect(group()).toHaveTextContent(/Denied by Ana.*High risk.*Ask me on Monday/);
    expect(screen.queryByRole("status")).toBeEmptyDOMElement();
    page.remove();
  });

  it("says an answer that was given elsewhere", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Scene status="waiting" />);
    rerender(<Scene status="allowed" receipt={{ by: "Ana" }} />);
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Allowed by Ana. Send an email");
  });

  it("opens the details of an old receipt, and has no button for none", () => {
    const { rerender } = render(<Scene status="allowed" />);
    expect(button("Show details")).toBeInTheDocument();
    rerender(
      <ToolApproval key="bare" status="allowed">
        <ToolApprovalTitle>Send an email</ToolApprovalTitle>
        <ToolApprovalReceipt />
      </ToolApproval>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("speaks another language, and tells who forgot the root", () => {
    render(<Scene labels={{ allow: "Erlauben", deny: "Ablehnen" }} />);
    expect(button("Erlauben")).toBeInTheDocument();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ToolApprovalActions />)).toThrow("must be inside a ToolApproval");
  });
});
