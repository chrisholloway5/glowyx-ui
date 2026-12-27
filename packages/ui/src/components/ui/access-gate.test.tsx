import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { AccessCheck } from "../../lib/access-store.js";
import { AccessGate, AccessProvider, useAccess } from "./access-gate.js";
import { NumberField } from "./number-field.js";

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

  it("is refused with one of several when all of them say no", () => {
    render(page(() => false, gate({ can: ["a", "b"], need: "one", refused: "replace" })));
    expect(screen.getByText("You can't do this")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });

  it("lets other keys through a greyed control, and keeps a press and a release from it", async () => {
    const heard = vi.fn();
    render(
      page(
        () => false,
        <>
          <AccessGate can="delete" refused="disable">
            <button type="button" onKeyDown={heard} onKeyUp={heard} onMouseDown={heard}>
              Delete
            </button>
          </AccessGate>
          <AccessGate can="delete" refused="disable">
            no element
          </AccessGate>
        </>,
      ),
    );
    expect(screen.queryByText("no element")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    const control = screen.getByRole("button", { name: "Delete" });
    fireEvent.mouseDown(control);
    fireEvent.keyUp(control, { key: " " });
    expect(heard).not.toHaveBeenCalled();
    fireEvent.keyDown(control, { key: "a" });
    fireEvent.keyUp(control, { key: "a" });
    expect(heard).toHaveBeenCalledTimes(2);
    const tip = () => document.querySelector("[data-slot=tooltip-content]");
    expect(tip()).toBeNull();
    fireEvent.click(control);
    await vi.waitFor(() => expect(tip()).toHaveTextContent("You can't do this"));
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it("keeps the focus where the part was: on it, on what stands instead, or just before", async () => {
    let yes = true;
    const content = (version: number, refused: "hide" | "disable" | "replace") =>
      page(
        () => yes,
        <>
          <button type="button">Before</button>
          {gate({ refused })}
        </>,
        version,
      );
    const lose = async (refused: "hide" | "disable" | "replace") => {
      yes = true;
      const view = render(content(1, refused));
      act(() => screen.getByRole("button", { name: "Delete" }).focus());
      yes = false;
      view.rerender(content(2, refused));
      const at = document.activeElement;
      const name = at?.getAttribute("data-slot") ?? at?.textContent;
      view.unmount();
      return name;
    };
    expect(await lose("hide")).toBe("Before");
    expect(await lose("replace")).toBe("access-gate-instead");
    expect(await lose("disable")).toBe("tooltip-trigger");
  });

  it("asks again only what has failed", async () => {
    const check = vi.fn((can: string) => {
      if (can === "b") throw new Error("down");
      return true;
    });
    render(page(check, gate({ can: ["a", "b"], refused: "replace" })));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(check.mock.calls.map((call) => call[0])).toEqual(["a", "b", "b"]);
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
      '{"allowed":false,"pending":false,"failed":false,"reason":"Only owners"}',
    );
  });

  it("asks by what the app says tells one thing from another", () => {
    const check = vi.fn(() => true);
    const on = [
      { id: 7, shop: "a" },
      { id: 7, shop: "b" },
    ];
    render(
      <AccessProvider check={check} getKey={(each) => JSON.stringify(each)}>
        {on.map((each) => (
          <AccessGate key={each.shop} can="see" on={each}>
            {each.shop}
          </AccessGate>
        ))}
        <AccessGate can="see">none</AccessGate>
      </AccessProvider>,
    );
    expect(check).toHaveBeenCalledTimes(3);
  });

  it("asks by the newest way to tell things apart, and never tells nothing apart", () => {
    const check = vi.fn(() => true);
    const invoice = { id: 7, shop: "a" };
    const shown = (key: "id" | "shop", on?: object) => (
      <AccessProvider check={check} getKey={(each) => String((each as typeof invoice)[key])}>
        <AccessGate can="see" on={on}>
          Seen
        </AccessGate>
      </AccessProvider>
    );
    const { rerender } = render(shown("id"));
    rerender(shown("shop", invoice));
    rerender(shown("shop", { ...invoice, id: 8 }));
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("leaves the way out of a greyed field, and marking and copying", () => {
    const heard = vi.fn();
    render(
      page(
        () => false,
        <AccessGate can="x" refused="disable">
          <input aria-label="Name" onKeyDown={heard} />
        </AccessGate>,
      ),
    );
    const field = screen.getByLabelText("Name");
    const sends = (init: KeyboardEventInit) => fireEvent.keyDown(field, init);
    for (const key of ["Tab", "Escape", "Shift", "F6"]) expect(sends({ key })).toBe(true);
    expect(sends({ key: "c", ctrlKey: true })).toBe(true);
    expect(sends({ key: "a", metaKey: true })).toBe(true);
    // The C of a Russian keyboard, and the A of a Greek one.
    expect(sends({ key: "с", code: "KeyC", ctrlKey: true })).toBe(true);
    expect(sends({ key: "α", code: "KeyA", metaKey: true })).toBe(true);
    expect(sends({ key: "v", ctrlKey: true })).toBe(false);
    expect(sends({ key: "м", code: "KeyV", ctrlKey: true })).toBe(false);
    expect(sends({ key: "c" })).toBe(false);
    expect(sends({ key: "с", code: "KeyC" })).toBe(false);
    // AltGr and A write a letter on a Polish keyboard, and Windows says Ctrl and Alt for AltGr.
    expect(sends({ key: "ą", code: "KeyA", ctrlKey: true, altKey: true })).toBe(false);
    expect(heard).toHaveBeenCalledTimes(8);
  });

  it("gives the focus to the part once the answer is there, also with a sign of waiting of one's own", async () => {
    const { check, answers } = held();
    const content = (version: number) =>
      page(
        check,
        <>
          {gate({ pending: "Wait" })}
          <button type="button">After</button>
        </>,
        version,
      );
    const { rerender } = render(content(1));
    await act(async () => answers[0]?.yes(true));
    act(() => button()?.focus());
    rerender(content(2));
    await act(async () => answers[1]?.yes(true));
    expect(button()).toHaveFocus();
    rerender(content(3));
    act(() => screen.getByRole("button", { name: "After" }).focus());
    await act(async () => answers[2]?.yes(true));
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("waits at the place of the part, and goes on when the answer is no", async () => {
    const { check, answers } = held();
    const content = (version: number) =>
      page(
        check,
        <>
          {gate()}
          <button type="button">After</button>
        </>,
        version,
      );
    const { rerender } = render(content(1));
    await act(async () => answers[0]?.yes(true));
    act(() => button()?.focus());
    rerender(content(2));
    expect(document.activeElement).toHaveTextContent("Checking your rights");
    await act(async () => answers[1]?.yes(false));
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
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

  /** Questions that the test answers. */
  function waiting() {
    const answers: { yes: () => void; no: () => void }[] = [];
    const ask = vi.fn(
      () =>
        new Promise<void>((yes, no) => {
          answers.push({ yes, no: () => no(new Error("down")) });
        }),
    );
    return { ask, answers };
  }

  it("says nothing of a late answer to a question about another thing", async () => {
    const { ask, answers } = waiting();
    const no = () => false;
    const about = (id: string) => page(no, gate({ refused: "replace", onAsk: ask, on: { id } }));
    const { rerender } = render(about("a"));
    const press = () => userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    await press();
    rerender(about("b"));
    await press();
    expect(ask).toHaveBeenCalledTimes(2);
    await act(async () => answers[0]?.no());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => answers[1]?.no());
    expect(screen.getByRole("alert")).toHaveTextContent("down");
    rerender(about("c"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the focus when somebody else says yes, or takes the way to ask away", () => {
    const no = () => false;
    const asking = gate({ refused: "replace", onAsk: () => {} });
    const { rerender, container } = render(page(no, asking, 1));
    screen.getByRole("button", { name: "Ask for access" }).focus();
    rerender(page(no, gate({ refused: "replace" }), 1));
    expect(container.querySelector("[data-slot=access-gate-instead]")).toHaveFocus();
    rerender(page(no, asking, 1));
    screen.getByRole("button", { name: "Ask for access" }).focus();
    rerender(page(() => true, asking, 2));
    expect(button()).toHaveFocus();
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const { container } = render(
      page(() => true, gate({ onFocus, onKeyDown, onKeyDownCapture, "aria-label": "Ours" })),
    );
    const part = container.querySelector("[data-slot=access-gate]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
  });

  const no = () => false;

  it("has words when the reason is empty", () => {
    render(
      page(
        () => "",
        <AccessGate can="x" refused="replace">
          a
        </AccessGate>,
      ),
    );
    expect(screen.getByText("You can't do this")).toBeInTheDocument();
  });

  it("stands an empty list of rights, with one of none as no", () => {
    render(
      page(
        no,
        <>
          <AccessGate can={[]} need="one" refused="replace">
            a
          </AccessGate>
          <AccessGate can={[]}>open</AccessGate>
        </>,
      ),
    );
    expect(screen.getByText("You can't do this")).toBeInTheDocument();
    expect(screen.getByText("open")).toBeInTheDocument();
  });

  it("takes a BigInt for an id", () => {
    render(
      page(
        (_, on) => (on as { id: bigint }).id === 1n,
        <AccessGate can="x" on={{ id: 1n }}>
          yes
        </AccessGate>,
      ),
    );
    expect(screen.getByText("yes")).toBeInTheDocument();
  });

  it("can tell two kinds of things with one id apart", () => {
    const check: AccessCheck = (_, on) => (on as { kind: string }).kind === "invoice";
    render(
      <AccessProvider check={check}>
        <AccessGate can="delete" on={{ kind: "invoice", id: 7 }}>
          invoice
        </AccessGate>
        <AccessGate can="delete" on={{ kind: "order", id: 7 }}>
          order
        </AccessGate>
      </AccessProvider>,
    );
    expect(screen.queryByText("order")).toBeNull();
  });

  it("keeps the child's own description", () => {
    render(
      page(
        no,
        <>
          <span id="own">Own words</span>
          <AccessGate can="x" refused="disable">
            <button type="button" aria-describedby="own">
              Delete
            </button>
          </AccessGate>
        </>,
      ),
    );
    expect(screen.getByRole("button")).toHaveAccessibleDescription(/Own words/);
  });

  it("stops the middle button of a mouse on a link", () => {
    render(
      page(
        no,
        <AccessGate can="x" refused="disable">
          <a href="/x">Open</a>
        </AccessGate>,
      ),
    );
    const event = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 });
    screen.getByRole("link").dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it("lets nobody type into a greyed field", async () => {
    render(
      page(
        no,
        <>
          <AccessGate can="x" refused="disable">
            <input aria-label="Name" defaultValue="Ana" />
          </AccessGate>
          <AccessGate can="x" refused="disable">
            <textarea aria-label="Text" defaultValue="Ana" />
          </AccessGate>
        </>,
      ),
    );
    for (const field of [screen.getByLabelText("Name"), screen.getByLabelText("Text")]) {
      act(() => field.focus());
      await userEvent.keyboard("x{Backspace}{Delete}");
      await userEvent.paste("more");
      expect(field).toHaveValue("Ana");
    }
  });

  it("lets no arrow move a greyed slider", () => {
    const heard = vi.fn();
    render(
      page(
        no,
        <AccessGate can="x" refused="disable">
          <input type="range" aria-label="V" onKeyDown={heard} />
        </AccessGate>,
      ),
    );
    for (const key of ["ArrowRight", "ArrowLeft", "Home", "End", "PageUp", "PageDown"])
      fireEvent.keyDown(screen.getByRole("slider"), { key });
    expect(heard).not.toHaveBeenCalled();
  });

  it("says why where it can't grey the part out", () => {
    render(
      page(
        () => "Only owners",
        <AccessGate can="x" refused="disable">
          a text<b>and more</b>
        </AccessGate>,
      ),
    );
    expect(screen.getByText("Only owners")).toBeInTheDocument();
  });

  it("says why also where the part is a fragment", () => {
    const two = (
      <>
        <button type="button">A</button>
        <button type="button">B</button>
      </>
    );
    const { container } = render(
      page(
        () => "Only owners",
        <AccessGate can="x" refused="disable">
          {two}
        </AccessGate>,
      ),
    );
    expect(container).toHaveTextContent(/^Only owners$/);
  });

  it("brings the focus to the part after trying again", async () => {
    let answer: (yes: boolean) => void = () => {};
    let up = false;
    const check = () =>
      up
        ? new Promise<boolean>((done) => {
            answer = done;
          })
        : Promise.reject(new Error("down"));
    render(
      page(
        check,
        <>
          <AccessGate can="x" refused="replace">
            <button type="button">Delete</button>
          </AccessGate>
          <button type="button">After</button>
        </>,
      ),
    );
    await act(async () => {});
    up = true;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await act(async () => answer(true));
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  });

  it("tells useAccess that the check has failed", () => {
    const { container } = render(
      page(
        () => {
          throw new Error("down");
        },
        <Asks />,
      ),
    );
    const failed = container.textContent;
    const other = render(page(no, <Asks />));
    expect(failed).not.toBe(other.container.textContent);
  });

  it.each([[undefined], ["Nobody there"]])("has words for a refusal of asking: %s", async (why) => {
    render(
      page(
        no,
        <AccessGate can="x" refused="replace" onAsk={() => Promise.reject(why)}>
          a
        </AccessGate>,
      ),
    );
    await userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(why ?? "That didn't work");
  });

  it("sets nothing off for two quick presses", () => {
    const onClick = vi.fn();
    render(
      page(
        no,
        <AccessGate can="x" refused="disable">
          <button type="button" onClick={onClick}>
            Delete
          </button>
        </AccessGate>,
      ),
    );
    fireEvent.doubleClick(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("asked for one version isn't asked for the next", async () => {
    const gate = (
      <AccessGate can="x" refused="replace" onAsk={() => {}}>
        a
      </AccessGate>
    );
    const { rerender } = render(page(no, gate, 1));
    await userEvent.click(screen.getByRole("button", { name: "Ask for access" }));
    rerender(page(no, gate, 2));
    expect(screen.getByRole("button", { name: "Ask for access" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("says that it is off where the focus is, also in a part of several elements", () => {
    render(
      page(
        () => "Only owners",
        <AccessGate can="x" refused="disable">
          <NumberField aria-label="Days" defaultValue={3} />
        </AccessGate>,
      ),
    );
    const field = screen.getByLabelText("Days");
    expect(field).toHaveAttribute("aria-disabled", "true");
    expect(field).toHaveAccessibleDescription("Only owners");
  });
});
