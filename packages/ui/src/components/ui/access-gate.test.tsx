import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type AccessCheck, AccessGate, AccessProvider, useAccess } from "./access-gate.js";

const page = (check: AccessCheck, content: ReactNode, version?: number) => (
  <AccessProvider check={check} version={version}>
    {content}
  </AccessProvider>
);
/** A check whose answers the test gives. */
function held() {
  const answers: { can: string; yes: (value: boolean | string) => void; no: () => void }[] = [];
  const check = vi.fn(
    (can: string) =>
      new Promise<boolean | string>((yes, no) => {
        answers.push({ can, yes, no: () => no(new Error("down")) });
      }),
  );
  return { check, answers };
}
const gate = (props: Partial<Parameters<typeof AccessGate>[0]> = {}) => (
  <AccessGate can="delete" {...props}>
    <button type="button">Delete</button>
  </AccessGate>
);
const button = () => screen.queryByRole("button", { name: "Delete" });

function Asks() {
  const access = useAccess("delete");
  return <p>{JSON.stringify(access)}</p>;
}

const many = Array.from({ length: 200 }, (_, at) => `gate ${at}`);

describe("AccessGate", () => {
  it("never shows the skeleton for a synchronous check", () => {
    const { container } = render(page(() => true, gate()));
    expect(button()).toBeInTheDocument();
    expect(container.querySelector("[data-slot=access-gate-pending]")).toBeNull();
    expect(renderToString(page(() => true, gate()))).toContain("Delete");
  });

  it("keeps the room until the answer is there, and shows nothing of the part before", async () => {
    const { check, answers } = held();
    const { container } = render(page(check, gate()));
    expect(screen.getByText("Checking your rights")).toBeInTheDocument();
    expect(button()).not.toBeInTheDocument();
    await act(async () => answers[0]?.yes(true));
    expect(button()).toBeInTheDocument();
    expect(container.querySelector("[data-slot=access-gate-pending]")).toBeNull();
    render(page(held().check, gate({ pending: "Wait" })));
    expect(screen.getByText("Wait")).toBeInTheDocument();
  });

  it("asks once for 200 gates with the same question, and by the id of the thing", () => {
    const check = vi.fn(() => true);
    render(
      page(
        check,
        many.map((name) => (
          <AccessGate key={name} can="see" on={{ id: 7, name }}>
            {name}
          </AccessGate>
        )),
      ),
    );
    expect(check).toHaveBeenCalledTimes(1);
  });

  it("asks again for another thing and when the version changes, not for a new check", () => {
    const first = vi.fn(() => true);
    const second = vi.fn(() => false);
    const { rerender } = render(page(first, gate({ on: "a" }), 1));
    rerender(page(second, gate({ on: "a" }), 1));
    expect(button()).toBeInTheDocument();
    rerender(page(second, gate({ on: "b" }), 1));
    expect(button()).not.toBeInTheDocument();
    rerender(page(first, gate({ on: "b" }), 2));
    expect(button()).toBeInTheDocument();
  });

  it("needs all of several, or one of them", async () => {
    const check = (can: string) => can === "see" || `No ${can}`;
    const { rerender } = render(page(check, gate({ can: ["see", "delete"], refused: "replace" })));
    expect(screen.getByText("No delete")).toBeInTheDocument();
    rerender(page(check, gate({ can: ["see", "delete"], need: "one" })));
    expect(button()).toBeInTheDocument();

    // One no settles "all" at once; for "one" another may still say yes.
    const later = held();
    render(page(later.check, gate({ can: ["a", "b"], refused: "replace" })));
    await act(async () => later.answers[0]?.yes(false));
    expect(screen.getByText("You can't do this")).toBeInTheDocument();
    const other = held();
    render(page(other.check, gate({ can: ["a", "b"], need: "one", pending: "Wait" })));
    await act(async () => other.answers[0]?.yes(false));
    expect(screen.getByText("Wait")).toBeInTheDocument();
  });

  it("hides what is refused and leaves nothing for a screen reader", () => {
    const { container } = render(page(() => false, gate()));
    expect(container).toHaveTextContent("");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("replaces it, with a fallback or the reason, and asks for access once", async () => {
    const onAsk = vi.fn();
    render(page(() => "Only owners", gate({ refused: "replace", onAsk })));
    expect(screen.getByText("Only owners")).toBeInTheDocument();
    const ask = screen.getByRole("button", { name: "Ask for access" });
    await userEvent.click(ask);
    await userEvent.click(ask);
    expect(onAsk).toHaveBeenCalledTimes(1);
    expect(onAsk).toHaveBeenCalledWith("delete");
    expect(screen.getByRole("status")).toHaveTextContent("Access was asked for");
    render(page(() => false, gate({ refused: "replace", fallback: "Ask your lead" })));
    expect(screen.getByText("Ask your lead")).toBeInTheDocument();
  });

  it("says a refused asking", async () => {
    const onAsk = async () => {
      throw new Error("Nobody to ask");
    };
    render(page(() => false, gate({ refused: "replace", onAsk })));
    await userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Nobody to ask");
  });

  it("keeps a disabled control in reach, with the reason, and stops every press", async () => {
    const onClick = vi.fn();
    const onDown = vi.fn();
    render(
      page(
        () => "Only owners",
        <AccessGate can="delete" refused="disable">
          <button type="button" onClick={onClick} onKeyDown={onDown} onPointerDown={onDown}>
            Delete
          </button>
        </AccessGate>,
      ),
    );
    const control = screen.getByRole("button", { name: "Delete" });
    expect(control).toHaveAttribute("aria-disabled", "true");
    expect(control).toHaveAccessibleDescription("Only owners");
    await userEvent.tab();
    expect(control).toHaveFocus();
    await userEvent.keyboard("{Enter} {ArrowDown}");
    await userEvent.click(control);
    fireEvent.keyUp(control, { key: " " });
    expect(onClick).not.toHaveBeenCalled();
    expect(onDown).not.toHaveBeenCalled();
    // Said for a screen reader, and shown after a press, since a finger can't hover.
    await vi.waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).toHaveTextContent(
        "Only owners",
      ),
    );
  });

  it("does not send a form by Enter through a disabled submit button", async () => {
    const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      page(
        () => false,
        <form onSubmit={onSubmit}>
          <input aria-label="Name" />
          <AccessGate can="save" refused="disable">
            <button type="submit">Save</button>
          </AccessGate>
        </form>,
      ),
    );
    await userEvent.type(screen.getByRole("textbox"), "a{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("offers to try again when the check fails, thrown or rejected", async () => {
    let up = false;
    const check = vi.fn(() => {
      if (!up) throw new Error("down");
      return true;
    });
    render(page(check, gate({ refused: "replace", onAsk: () => {} })));
    expect(screen.getByText("It couldn't be checked whether you can")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ask for access" })).not.toBeInTheDocument();
    up = true;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(button()).toBeInTheDocument();
    expect(button()).toHaveFocus();

    const later = held();
    render(page(later.check, gate({ can: "x", refused: "disable" })));
    await act(async () => later.answers[0]?.no());
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(later.check).toHaveBeenCalledTimes(2);
  });

  it("hands the focus on when a yes becomes a no", async () => {
    let yes = true;
    const content = (version: number) => (
      <>
        {page(
          () => yes,
          <>
            {gate()}
            <button type="button">After</button>
          </>,
          version,
        )}
      </>
    );
    const { rerender } = render(content(1));
    await userEvent.tab();
    yes = false;
    rerender(content(2));
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("tells useAccess the answer and the reason", () => {
    render(page(() => "Only owners", <Asks />));
    expect(screen.getByText(/Only owners/)).toHaveTextContent(
      '{"allowed":false,"pending":false,"reason":"Only owners"}',
    );
  });

  it("needs a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(gate())).toThrow("AccessProvider");
  });

  it("passes axe, merges className last and forwards ref", async () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(
      page(() => false, gate({ ref, className: "block", refused: "replace" } as never)),
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("block");
    expect(container.firstElementChild).not.toHaveClass("contents");
    await expectNoA11yViolations(document.body);
  });
});
