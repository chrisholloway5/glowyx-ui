import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type ReadSpamTrapOptions, readSpamTrap } from "../../lib/read-spam-trap.js";
import { SpamTrap } from "./spam-trap.js";

let now = 0;
beforeEach(() => {
  // The page has been open for an hour.
  now = 3_600_000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** What a server says about each time the form is sent. */
const judge = vi.fn();
function Signup({
  children = <SpamTrap />,
  ...options
}: ReadSpamTrapOptions & { children?: ReactNode }) {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    judge(readSpamTrap(new FormData(event.currentTarget), options));
  };
  return (
    <form aria-label="Sign up" onSubmit={onSubmit}>
      {children}
      <label>
        Email <input name="email" type="email" />
      </label>
      <button type="submit">Sign up</button>
    </form>
  );
}
function Leaving() {
  const [there, setThere] = useState(true);
  return (
    <form aria-label="Sign up">
      {there && <SpamTrap />}
      <button type="button" onClick={() => setThere(false)}>
        Remove
      </button>
    </form>
  );
}

beforeEach(() => {
  judge.mockReset();
});

const form = () => screen.getByRole<HTMLFormElement>("form", { hidden: true });
const field = (name: string) => form().elements.namedItem(name) as HTMLInputElement;
const human = { verdict: "human", reasons: [] };
const tooFast = { verdict: "suspect", reasons: ["too-fast"] };

describe("SpamTrap", () => {
  it("counts from the first touch, not from when the page was opened", () => {
    render(<Signup />);
    fireEvent.pointerDown(screen.getByRole("textbox"));
    now += 1000;
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(tooFast);

    now += 2500;
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(human);
  });

  it.each([
    ["a press", (input: Element) => fireEvent.pointerDown(input)],
    ["a key", (input: Element) => fireEvent.keyDown(input, { key: "a" })],
    [
      "autofill or dictation",
      (input: Element) => fireEvent.input(input, { target: { value: "a" } }),
    ],
    ["a screen reader's click", (input: Element) => fireEvent.click(input)],
  ])("starts with %s", (_, touch) => {
    render(<Signup />);
    touch(screen.getByRole("textbox"));
    now += 500;
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(tooFast);
  });

  it("starts also when the page stops the event on its way up", () => {
    render(<Signup />);
    const input = screen.getByRole("textbox");
    input.addEventListener("keydown", (event) => event.stopPropagation());
    fireEvent.keyDown(input, { key: "a" });
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(tooFast);
  });

  it("doesn't blame a person whose clock is wrong or was set meanwhile", () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(9e14).mockReturnValue(5);
    render(<Signup />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "a" });
    now += 6000;
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(human);
  });

  it("leaves the time open when nobody touched the form", () => {
    render(<Signup />);
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith({ verdict: "human", reasons: ["no-script"] });
  });

  it("goes on counting after a reset, so that a quick correction isn't suspect", () => {
    render(<Signup />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "a" });
    now += 5000;
    fireEvent.submit(form());
    act(() => form().reset());
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "a" });
    now += 700;
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(human);
  });

  it("counts what was typed before the script ran from the page's beginning", () => {
    const place = document.body.appendChild(document.createElement("div"));
    place.innerHTML = renderToString(<Signup />);
    // The form as a server sends it, and as somebody without a script sends it.
    expect(readSpamTrap(new FormData(form()))).toEqual({
      verdict: "human",
      reasons: ["no-script"],
    });
    (screen.getByRole("textbox") as HTMLInputElement).value = "ines@example.com";
    render(<Signup />, { container: place, hydrate: true });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(human);
  });

  it("isn't fooled by values that the page itself put there", () => {
    render(
      <Signup>
        <SpamTrap />
        <input aria-label="Name" value="Ines" onChange={() => {}} />
        <input aria-label="Town" defaultValue="Varrowby" />
        <textarea aria-label="Message" value="Hello" onChange={() => {}} />
        <input aria-label="Budget" type="range" />
        <input aria-label="Colour" type="color" />
        <input aria-label="News" type="checkbox" defaultChecked />
      </Signup>,
    );
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Email" }), { key: "a" });
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(tooFast);
  });

  it("suspects a robot that fills in every field", () => {
    render(<Signup />);
    fireEvent.pointerDown(form());
    now += 9000;
    for (const input of form().querySelectorAll<HTMLInputElement>("input:not([type=hidden])")) {
      input.value = "https://example.com";
    }
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith({ verdict: "suspect", reasons: ["filled"] });
  });

  it("keeps the time when it renders again under another name", () => {
    const { rerender } = render(<Signup name="notes_1">{<SpamTrap name="notes_1" />}</Signup>);
    fireEvent.pointerDown(form());
    now += 1000;
    fireEvent.submit(form());
    expect(field("notes_1_ms").value).toBe("1000");
    rerender(<Signup name="notes_9">{<SpamTrap name="notes_9" label="Nothing here" />}</Signup>);
    expect(field("notes_9_ms").value).toBe("1000");
    fireEvent.submit(form());
    expect(judge).toHaveBeenLastCalledWith(tooFast);
  });

  it("is passed over by Tab, by screen readers and by autofill", async () => {
    vi.mocked(performance.now).mockRestore();
    const { container } = render(<Signup />);
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole("textbox")).toHaveFocus();
    await user.tab({ shift: true });
    expect(document.body).toHaveFocus();

    // Two are in the page, and one can be found by its role.
    expect(container.querySelectorAll("input:not([type=hidden])")).toHaveLength(2);
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    const trap = field("more_details_2");
    expect(trap).toHaveAttribute("autocomplete", "off");
    expect(trap.labels?.[0]).toHaveTextContent("Leave this field empty");
    await expectNoA11yViolations(container);
  });

  it("takes a label, a ref, classes and attributes", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Signup>
        {<SpamTrap ref={ref} label="Bitte leer lassen" className="mine" id="trap" />}
      </Signup>,
    );
    expect(ref.current).toHaveTextContent("Bitte leer lassen");
    expect(ref.current).toHaveClass("mine", "fixed");
    expect(ref.current).toHaveAttribute("id", "trap");
    expect(ref.current).toHaveAttribute("data-slot", "spam-trap");
  });

  it("lets go of the form when it goes", () => {
    render(<Leaving />);
    const removed = vi.spyOn(form(), "removeEventListener");
    const added = vi.spyOn(form(), "addEventListener");
    fireEvent.click(screen.getByRole("button"));
    expect(removed.mock.calls.map(([type]) => type).sort()).toEqual([
      "click",
      "formdata",
      "input",
      "keydown",
      "pointerdown",
      "submit",
    ]);
    expect(added).not.toHaveBeenCalled();
  });

  it("says once in development that it needs a form", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <SpamTrap />
        <SpamTrap />
      </>,
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("isn't in a form"));
  });
});
