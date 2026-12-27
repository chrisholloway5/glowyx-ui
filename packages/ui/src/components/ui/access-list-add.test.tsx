import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AccessListAdd, type AccessListAddProps } from "./access-list-add.js";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
];
const picker: AccessListAddProps["picker"] = ({ value, onValueChange }) => (
  <button type="button" onClick={() => onValueChange(["ana"])}>
    {value.length} chosen
  </button>
);

describe("AccessListAdd", () => {
  it("adds with a right and a note, and empties itself", async () => {
    const onAdd = vi.fn(async () => {});
    render(<AccessListAdd picker={picker} rights={rights} defaultRight="edit" onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose somebody first");
    expect(onAdd).not.toHaveBeenCalled();
    // The page isn't sent away.
    expect(fireEvent.submit(screen.getByRole("button", { name: "Add" }))).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Note/ }), " Welcome ");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(["ana"], "edit", "Welcome");
    expect(screen.getByRole("button", { name: "0 chosen" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Note/ })).toHaveValue("");
  });

  it("keeps a note that was typed before a server's page woke up, and sends it", async () => {
    const onAdd = vi.fn(async () => {});
    const page = (
      <StrictMode>
        <AccessListAdd picker={picker} rights={rights} onAdd={onAdd} />
      </StrictMode>
    );
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    onTestFinished(() => host.remove());
    (screen.getByRole("textbox", { name: /Note/ }) as HTMLTextAreaElement).value = "Welcome";
    const root = await act(async () => hydrateRoot(host, page));
    expect(screen.getByRole("textbox", { name: /Note/ })).toHaveValue("Welcome");
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(["ana"], "view", "Welcome");
    act(() => root.unmount());
  });

  it("starts with the first right, takes another, and says how many were added", async () => {
    const onAdd = vi.fn(async () => {});
    const { container } = render(<AccessListAdd picker={picker} rights={rights} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenLastCalledWith(["ana"], "view", "");
    await vi.waitFor(() =>
      expect(container.querySelector("[data-slot=announcer]")).toHaveTextContent("1 added"),
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Right for those you add" }));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenLastCalledWith(["ana"], "edit", "");
  });

  it("keeps what was entered when it is refused", async () => {
    let fail: (error: Error) => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          fail = reject;
        }),
    );
    render(<AccessListAdd picker={picker} rights={rights} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    await act(async () => fail(new Error("No seats left")));
    expect(screen.getByRole("alert")).toHaveTextContent("No seats left");
    expect(screen.getByRole("button", { name: "1 chosen" })).toBeInTheDocument();
  });

  it("renders on a server, passes axe, merges className last and forwards ref", async () => {
    const element = <AccessListAdd picker={picker} rights={rights} onAdd={() => {}} />;
    expect(renderToString(element)).toContain("Add");
    const ref = createRef<HTMLFormElement>();
    const { container } = render(
      <AccessListAdd
        ref={ref}
        className="opacity-90"
        picker={picker}
        rights={rights}
        onAdd={() => {}}
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-90");
    await expectNoA11yViolations(document.body);
  });

  it("keeps what is chosen and written while it is on its way", async () => {
    let done: () => void = () => {};
    const onAdd = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    const two: AccessListAddProps["picker"] = ({ value, onValueChange }) => (
      <>
        <button type="button" onClick={() => onValueChange([...value, "ana"])}>
          Ana
        </button>
        <button type="button" onClick={() => onValueChange([...value, "ben"])}>
          Ben
        </button>
        <p>{value.join()}</p>
      </>
    );
    render(<AccessListAdd picker={two} rights={rights} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "Ana" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await userEvent.click(screen.getByRole("button", { name: "Ben" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Note/ }), "Next");
    await act(async () => done());
    expect(screen.getByText("ben")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Note/ })).toHaveValue("Next");
  });

  it("gives no right that is offered no longer", async () => {
    const onAdd = vi.fn();
    const form = (offered = rights) => (
      <AccessListAdd picker={picker} rights={offered} defaultRight="edit" onAdd={onAdd} />
    );
    const { rerender } = render(form());
    rerender(form(rights.slice(0, 1)));
    expect(screen.getByRole("combobox")).toHaveTextContent("Can view");
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).toHaveBeenCalledWith(["ana"], "view", "");
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const onKeyDownCapture = vi.fn();
    const onSubmit = vi.fn();
    const { container } = render(
      <AccessListAdd
        picker={picker}
        rights={rights}
        onAdd={() => {}}
        onSubmit={onSubmit}
        {...{ onFocus, onKeyDown, onKeyDownCapture }}
        aria-label="Ours"
      />,
    );
    const part = container.querySelector("[data-slot=access-list-add]") as HTMLElement;
    expect(part).toHaveAttribute("aria-label", "Ours");
    fireEvent.focus(part);
    fireEvent.keyDown(part, { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(onKeyDownCapture).toHaveBeenCalled();
    fireEvent.submit(part);
    expect(onSubmit).toHaveBeenCalled();
    // Ours runs as well.
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  const toggle: AccessListAddProps["picker"] = ({ value, onValueChange }) => (
    <button type="button" onClick={() => onValueChange(value.length ? [] : ["ana"])}>
      {value.length} chosen
    </button>
  );
  it("doesn't send a form round the dialog it stands in", async () => {
    const outer = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <div onSubmit={outer}>
        <AccessListAdd picker={toggle} rights={rights} onAdd={() => {}} />
      </div>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(outer).not.toHaveBeenCalled();
  });

  it("gives nothing while there are no rights to give", async () => {
    const onAdd = vi.fn();
    render(<AccessListAdd picker={toggle} rights={[]} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("falls back to the default right, not to the highest one", async () => {
    const high = [
      { id: "own", label: "Owner" },
      { id: "edit", label: "Can edit" },
      { id: "view", label: "Can view" },
    ];
    const { rerender } = render(
      <AccessListAdd picker={toggle} rights={high} defaultRight="view" onAdd={() => {}} />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Can edit" }));
    rerender(
      <AccessListAdd
        picker={toggle}
        rights={high.filter((r) => r.id !== "edit")}
        defaultRight="view"
        onAdd={() => {}}
      />,
    );
    expect(screen.getByRole("combobox")).toHaveTextContent("Can view");
  });

  it("says one thing at a time", async () => {
    render(
      <AccessListAdd
        picker={toggle}
        rights={rights}
        onAdd={() => Promise.reject(new Error("No seats"))}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("No seats")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "1 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
  it.each([
    [undefined, "That didn't work"],
    ["No seats", "No seats"],
    [new Error(""), "That didn't work"],
  ])("has our words for %s", async (why, text) => {
    render(<AccessListAdd picker={toggle} rights={rights} onAdd={() => Promise.reject(why)} />);
    await userEvent.click(screen.getByRole("button", { name: "0 chosen" }));
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });
});
