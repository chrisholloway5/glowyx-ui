import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, StrictMode, useRef, useState, version } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useFormChanges } from "./use-form-changes.js";

function Simple() {
  const form = useRef<HTMLFormElement>(null);
  const { changed, isChanged } = useFormChanges(form);
  return (
    <form ref={form}>
      <input aria-label="Name" name="name" />
      <p role="status">{isChanged ? changed.join(", ") : "saved"}</p>
    </form>
  );
}

function Box() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);
  return (
    <form ref={form}>
      <input type="checkbox" aria-label="Weekly" name="weekly" defaultChecked />
      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

function Controlled() {
  const [value, setValue] = useState("Ada");
  const form = useRef<HTMLFormElement>(null);
  const { changed, keep, restore } = useFormChanges(form);
  return (
    <form ref={form}>
      <input
        aria-label="Name"
        name="name"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <p role="status">{changed.join(", ") || "saved"}</p>
      <button type="button" onClick={() => keep()}>
        Save
      </button>
      <button type="button" onClick={restore}>
        Take back
      </button>
    </form>
  );
}

const Rows = () => <RowsThatSave sent={() => undefined} />;

function RowsThatSave({ sent }: { sent: () => FormData | undefined }) {
  const form = useRef<HTMLFormElement>(null);
  const { changed, keep } = useFormChanges(form);
  const [rows, setRows] = useState<number[]>([]);
  const next = useRef(0);
  return (
    <form ref={form}>
      {rows.map((id) => (
        <input key={id} aria-label={`Row ${id}`} name="rows" defaultValue="" />
      ))}
      <button type="button" onClick={() => setRows([...rows, next.current++])}>
        Add
      </button>
      <button type="button" onClick={() => setRows(rows.slice(0, -1))}>
        Remove
      </button>
      <button type="button" onClick={() => keep(sent())}>
        It is saved
      </button>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

function Reset() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);
  return (
    <form ref={form}>
      <input aria-label="Name" name="name" defaultValue="Ada" />
      <button type="reset">Reset</button>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

function Counting({
  onRender,
  onChange,
}: {
  onRender: () => void;
  onChange: (changed: readonly string[]) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form, { onChange });
  onRender();
  return (
    <form ref={form}>
      <input aria-label="Name" name="name" />
      <button type="button">Plain</button>

      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

/** A hidden value that code writes, a field that typing brings, and another form beside it. */
function Several({ plan = "small", isLocked = false }: { plan?: string; isLocked?: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const { changed } = useFormChanges(form);
  return (
    <>
      <form ref={form}>
        <fieldset disabled={isLocked}>
          <input type="hidden" name="plan" value={plan} />
          <input aria-label="Name" name="name" onChange={(event) => setName(event.target.value)} />
          {name && <input aria-label="Title" name="title" defaultValue="Dr" />}
        </fieldset>
        <p role="status">{changed.join(", ") || "saved"}</p>
      </form>
      <form aria-label="Search" />
    </>
  );
}

function Outside() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);
  return (
    <>
      <form ref={form} id="outside" />
      <input aria-label="Name" name="name" form="outside" />
      <p role="status">{changed.join(", ") || "saved"}</p>
    </>
  );
}

function Server() {
  const form = useRef<HTMLFormElement>(null);
  const { changed, isChanged } = useFormChanges(form);
  return <p>{isChanged ? changed.join(",") : "saved"}</p>;
}

function Sending({ sent }: { sent: () => FormData | undefined }) {
  const form = useRef<HTMLFormElement>(null);
  const { changed, keep } = useFormChanges(form);
  return (
    <form ref={form}>
      <input aria-label="Name" name="name" />
      <button type="button" onClick={() => keep(sent())}>
        It is saved
      </button>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

function Locked() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);
  const [isLocked, setIsLocked] = useState(false);
  return (
    <>
      <form ref={form}>
        <fieldset disabled={isLocked}>
          <input aria-label="Name" name="name" />
          <input aria-label="Town" name="town" />
        </fieldset>
      </form>
      <button type="button" onClick={() => setIsLocked(!isLocked)}>
        Lock
      </button>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </>
  );
}

/** Saves with an action, after which React 19 resets the form. */
function Action({ isKept }: { isKept: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState("Ada");
  const { changed, keep } = useFormChanges(form);
  const action = async (data: FormData) => {
    await Promise.resolve();
    keep(data);
    if (isKept) setSaved(String(data.get("name")));
  };
  return (
    // The types of React 18 know no function here.
    <form ref={form} {...({ action } as unknown as ComponentPropsWithoutRef<"form">)}>
      <input aria-label="Name" name="name" defaultValue={saved} />
      <button type="submit" name="how" value="now">
        Save
      </button>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </form>
  );
}

/** A list whose button stands above the form. */
function RowsFromOutside() {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form);
  const [rows, setRows] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setRows(rows + 1)}>
        Add
      </button>
      <form ref={form}>
        {Array.from({ length: rows }, (_, row) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they only ever grow.
          <input key={row} aria-label={`Row ${row}`} name="rows" defaultValue="" />
        ))}
      </form>
      <p role="status">{changed.join(", ") || "saved"}</p>
    </>
  );
}

function Swap({
  which,
  onChange,
}: {
  which: string | null;
  onChange: (changed: readonly string[]) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { changed } = useFormChanges(form, { onChange });
  return (
    <>
      {which && (
        <form ref={form} key={which}>
          <input aria-label="Name" name="name" defaultValue={which} />
        </form>
      )}
      <p role="status">{changed.join(", ") || "saved"}</p>
    </>
  );
}

describe("useFormChanges", () => {
  it("names a field that differs, and forgets it when it is typed back", async () => {
    render(<Simple />);
    const name = screen.getByLabelText("Name");
    await userEvent.type(name, "Ada");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.clear(name);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("counts a box that lost its tick", async () => {
    render(<Box />);
    await userEvent.click(screen.getByLabelText("Weekly"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("weekly"));
    await userEvent.click(screen.getByLabelText("Weekly"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("keeps the present as the saved state and restores it, telling controlled fields", async () => {
    render(<Controlled />);
    const name = screen.getByLabelText("Name");
    await userEvent.type(name, " Lovelace");
    expect(name).toHaveValue("Ada Lovelace");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
    await userEvent.type(name, "!");
    expect(name).toHaveValue("Ada Lovelace!");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.click(screen.getByRole("button", { name: "Take back" }));
    expect(name).toHaveValue("Ada Lovelace");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("counts a row that is added or taken out", async () => {
    render(<Rows />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("rows"));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("keeps what was typed while it saved as a change", async () => {
    let sent: FormData | undefined;
    render(<Sending sent={() => sent} />);
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    await userEvent.type(name, "Ada");
    sent = new FormData(name.form as HTMLFormElement);
    await userEvent.type(name, "!");
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.type(name, "{Backspace}");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("takes no part of what was sent for a field that the form doesn't have", async () => {
    let sent: FormData | undefined;
    render(<Sending sent={() => sent} />);
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    await userEvent.type(name, "Ada");
    sent = new FormData(name.form as HTMLFormElement);
    // What the pressed button adds, and what the app does.
    sent.append("how", "now");
    sent.append("id", "7");
    await userEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("counts a row that was sent and taken out while it saved", async () => {
    let sent: FormData | undefined;
    render(<RowsThatSave sent={() => sent} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("rows"));
    sent = new FormData(screen.getByLabelText<HTMLInputElement>("Row 0").form ?? undefined);
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
    await userEvent.click(screen.getByRole("button", { name: "It is saved" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("rows"));
  });

  it("counts a row that a button outside of the form adds", async () => {
    render(<RowsFromOutside />);
    await act(() => new Promise((done) => setTimeout(done, 10)));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("rows"));
  });

  it("counts a value that code writes, without any event", async () => {
    const { rerender, unmount } = render(<Several />);
    const pause = () => act(() => new Promise((done) => setTimeout(done, 10)));
    await pause();
    rerender(<Several plan="large" />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/^plan$/));
    rerender(<Several plan="small" />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
    // Nothing of it stays on the page.
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    unmount();
    render(<Several />).unmount();
    const names = (calls: unknown[][]) =>
      calls.map(([name]) => name).filter((name) => name === "keyup");
    expect(names(add.mock.calls)).toHaveLength(1);
    expect(names(remove.mock.calls)).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it("counts a field that typing brings, though nobody pressed anything", async () => {
    render(<Several />);
    await act(() => new Promise((done) => setTimeout(done, 10)));
    screen.getByLabelText("Name").focus();
    await userEvent.keyboard("A");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name, title"));
  });

  it("forgets a locked field when its form resets, and not when another one does", async () => {
    const { rerender } = render(<Several />);
    await userEvent.type(screen.getByLabelText("Name"), "A");
    rerender(<Several isLocked />);
    const pause = () => act(() => new Promise((done) => setTimeout(done, 10)));
    await pause();
    expect(screen.getByRole("status")).toHaveTextContent("name");
    screen.getByLabelText<HTMLFormElement>("Search").reset();
    await pause();
    expect(screen.getByRole("status")).toHaveTextContent("name");
    screen.getByLabelText<HTMLInputElement>("Name").form?.reset();
    await pause();
    expect(screen.getByRole("status")).not.toHaveTextContent("name");
  });

  describe.skipIf(Number(version.split(".")[0]) < 19)("with an action", () => {
    it("has nothing to save once the form has its new values", async () => {
      render(<Action isKept />);
      await userEvent.type(screen.getByLabelText("Name"), " Lovelace");
      await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
      await userEvent.click(screen.getByRole("button"));
      await act(() => new Promise((done) => setTimeout(done, 10)));
      expect(screen.getByLabelText("Name")).toHaveValue("Ada Lovelace");
      expect(screen.getByRole("status")).toHaveTextContent("saved");
    });

    it("says so when React puts back the value from before the save", async () => {
      render(<Action isKept={false} />);
      await userEvent.type(screen.getByLabelText("Name"), " Lovelace");
      await userEvent.click(screen.getByRole("button"));
      await act(() => new Promise((done) => setTimeout(done, 10)));
      expect(screen.getByLabelText("Name")).toHaveValue("Ada");
      expect(screen.getByRole("status")).toHaveTextContent(/^name$/);
    });
  });

  it("keeps its names while the form is locked", async () => {
    render(<Locked />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await userEvent.click(screen.getByRole("button"));
    await act(() => new Promise((done) => setTimeout(done, 10)));
    expect(screen.getByRole("status")).toHaveTextContent(/^name$/);
  });

  it("begins anew with another form, and has nothing to say without one", async () => {
    const onChange = vi.fn();
    const { rerender, unmount } = render(<Swap which="Ada" onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Name"), "!");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    rerender(<Swap which={null} onChange={onChange} />);
    expect(screen.getByRole("status")).toHaveTextContent("saved");
    expect(onChange).toHaveBeenLastCalledWith([]);
    rerender(<Swap which="Grace" onChange={onChange} />);
    await act(() => new Promise((done) => setTimeout(done, 10)));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
    await userEvent.type(screen.getByLabelText("Name"), "!");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    onChange.mockClear();
    unmount();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("empties the list when the form resets", async () => {
    render(<Reset />);
    await userEvent.type(screen.getByLabelText("Name"), "x");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });

  it("renders only when a name comes or goes, and calls onChange then", async () => {
    const onRender = vi.fn();
    const onChange = vi.fn();
    render(<Counting onRender={onRender} onChange={onChange} />);
    const before = onRender.mock.calls.length;
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    expect(onRender.mock.calls.length).toBe(before + 1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(["name"]);
    await userEvent.click(screen.getByRole("button", { name: "Plain" }));
    expect(onRender.mock.calls.length).toBe(before + 1);
    expect(onChange).toHaveBeenCalledTimes(1);
    await userEvent.clear(screen.getByLabelText("Name"));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("counts a field outside of the form that belongs to it by its form attribute", async () => {
    render(<Outside />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
  });

  it("does nothing after unmounting", async () => {
    const onChange = vi.fn();
    const { unmount } = render(<Counting onRender={vi.fn()} onChange={onChange} />);
    const name = screen.getByLabelText<HTMLInputElement>("Name");
    // The event schedules a look; unmounting before it runs must cancel it.
    act(() => {
      name.value = "Ada";
      name.dispatchEvent(new Event("input", { bubbles: true }));
    });
    unmount();
    await act(async () => {
      await new Promise((done) => setTimeout(done, 10));
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("gives an empty list on a server and doesn't throw", () => {
    expect(renderToString(<Server />)).toContain("saved");
  });

  it("works in StrictMode, where effects run twice", async () => {
    render(
      <StrictMode>
        <Simple />
      </StrictMode>,
    );
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("name"));
    await userEvent.clear(screen.getByLabelText("Name"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("saved"));
  });
});
