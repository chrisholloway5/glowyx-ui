import { Switch } from "@base-ui/react/switch";
import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  type ComponentPropsWithoutRef,
  createRef,
  forwardRef,
  useEffect,
  useRef,
  useState,
  version,
} from "react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import { useFormReset } from "./use-form-reset.js";

const Control = forwardRef<HTMLElement, Switch.Root.Props>(function Control(props, forwardedRef) {
  const { key, ref } = useFormReset(forwardedRef);
  return <Switch.Root key={key} ref={ref} aria-label="Weekly email" name="weekly" {...props} />;
});

function Busy({ dragging }: { dragging: boolean }) {
  const { key, ref } = useFormReset<HTMLElement>(undefined, { busy: "[data-dragging]" });
  return <Switch.Root key={key} ref={ref} data-dragging={dragging ? "" : undefined} />;
}

function Controlled() {
  const [checked, setChecked] = useState(false);
  return <Control checked={checked} onCheckedChange={setChecked} />;
}

/** Its Cancel resets the form and goes away, and the buttons after it move up one place. */
function Editing({ onDelete }: { onDelete: () => void }) {
  const [editing, setEditing] = useState(true);
  return (
    <form>
      <Control />
      {editing ? (
        <>
          <button type="submit">Save</button>
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.form?.reset();
              // In one update with the reset, as a browser does it: act() would run this one first.
              queueMicrotask(() => setEditing(false));
            }}
          >
            Cancel
          </button>
        </>
      ) : (
        <button type="button">Edit</button>
      )}
      <button type="button" onClick={onDelete}>
        Delete account
      </button>
    </form>
  );
}

function Form({ children, ...props }: ComponentPropsWithoutRef<"form">) {
  return (
    <form data-testid="form" {...props}>
      {children}
      <button type="reset">Reset</button>
    </form>
  );
}

/** Moves the focus to its message once it has saved. */
function Saving() {
  const [saved, setSaved] = useState(false);
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (saved) message.current?.focus();
  }, [saved]);
  return (
    <Form action={async () => setSaved(true)}>
      <p ref={message} tabIndex={-1}>
        {saved ? "Saved" : "Not saved"}
      </p>
      <Control />
    </Form>
  );
}

const control = () => screen.getByRole("switch", { name: "Weekly email" });
const reset = () => userEvent.click(screen.getByRole("button", { name: "Reset" }));
const submitted = () =>
  new FormData(screen.getByTestId<HTMLFormElement>("form")).get("weekly") !== null;

describe("useFormReset", () => {
  it("starts an uncontrolled control again from its default when its form resets", async () => {
    render(
      <Form>
        <Control defaultChecked />
      </Form>,
    );
    await userEvent.click(control());
    expect(control()).not.toBeChecked();
    expect(submitted()).toBe(false);
    await reset();
    expect(control()).toBeChecked();
    expect(submitted()).toBe(true);
  });

  it("leaves a controlled control as its owner has it, and submits that", async () => {
    render(
      <Form>
        <Controlled />
      </Form>,
    );
    await userEvent.click(control());
    await reset();
    expect(control()).toBeChecked();
    expect(submitted()).toBe(true);
  });

  it("does nothing when the page calls the reset off", async () => {
    render(
      <Form onReset={(event) => event.preventDefault()}>
        <Control />
      </Form>,
    );
    await userEvent.click(control());
    const before = control();
    await reset();
    expect(control()).toBe(before);
    expect(control()).toBeChecked();
  });

  it("follows a form linked by id, and no other form", async () => {
    render(
      <>
        <form id="settings" data-testid="form" />
        <form data-testid="other" />
        <Control form="settings" />
      </>,
    );
    await userEvent.click(control());
    await act(async () => screen.getByTestId<HTMLFormElement>("other").reset());
    expect(control()).toBeChecked();
    await act(async () => screen.getByTestId<HTMLFormElement>("form").reset());
    expect(control()).not.toBeChecked();
    expect(submitted()).toBe(false);
  });

  it("follows a form inside a shadow root, which the event never leaves", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = host.attachShadow({ mode: "open" });
    render(
      createPortal(
        <form>
          <Control />
        </form>,
        root as unknown as Element,
      ),
    );
    const inside = () => root.querySelector<HTMLElement>("[role=switch]");
    await act(async () => inside()?.click());
    expect(inside()).toHaveAttribute("aria-checked", "true");
    await act(async () => root.querySelector("form")?.reset());
    expect(inside()).toHaveAttribute("aria-checked", "false");
    host.remove();
  });

  it("leaves a control alone while it is busy, and starts it again at the next reset", async () => {
    const form = (dragging: boolean) => (
      <Form>
        <Busy dragging={dragging} />
      </Form>
    );
    const { rerender } = render(form(true));
    const before = screen.getByRole("switch");
    await userEvent.click(before);
    await reset();
    expect(screen.getByRole("switch")).toBe(before);
    expect(before).toBeChecked();
    rerender(form(false));
    await reset();
    expect(screen.getByRole("switch")).not.toBe(before);
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("keeps the focus on the control", async () => {
    render(
      <Form>
        <Control />
      </Form>,
    );
    await userEvent.click(control());
    const before = control();
    expect(before).toHaveFocus();
    await act(async () => screen.getByTestId<HTMLFormElement>("form").reset());
    expect(control()).not.toBe(before);
    expect(control()).toHaveFocus();
  });

  it("gives the focus to nothing else when the button that reset the form goes away", async () => {
    const onDelete = vi.fn();
    render(<Editing onDelete={onDelete} />);
    const before = control();
    const cancel = screen.getByRole("button", { name: "Cancel" });
    act(() => cancel.focus());
    await act(async () => cancel.click());
    expect(control()).not.toBe(before);
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(document.body).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onDelete).not.toHaveBeenCalled();
  });

  // Only React 19 runs a function given as a form's action.
  it.skipIf(Number(version.split(".")[0]) < 19)(
    "leaves the focus where the page has moved it after a form action",
    async () => {
      render(<Saving />);
      await userEvent.click(control());
      const before = control();
      await act(async () => screen.getByTestId<HTMLFormElement>("form").requestSubmit());
      expect(control()).not.toBe(before);
      expect(screen.getByText("Saved")).toHaveFocus();
    },
  );

  it("hands the element to an object ref and to a function ref, and runs the clean-up a function returns", () => {
    const object = createRef<HTMLElement>();
    const first = render(<Control ref={object} />);
    expect(object.current).toBe(control());
    first.unmount();
    expect(object.current).toBeNull();

    const seen = vi.fn();
    const second = render(<Control ref={(element) => void seen(element)} />);
    expect(seen).toHaveBeenLastCalledWith(control());
    second.unmount();
    expect(seen).toHaveBeenLastCalledWith(null);

    const cleanUp = vi.fn();
    const withCleanUp = vi.fn(() => cleanUp);
    const third = render(<Control ref={withCleanUp} />);
    third.unmount();
    expect(cleanUp).toHaveBeenCalledTimes(1);
    expect(withCleanUp).not.toHaveBeenCalledWith(null);
  });
});
