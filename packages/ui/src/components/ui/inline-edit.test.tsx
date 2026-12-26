import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  InlineEdit,
  InlineEditActions,
  InlineEditControl,
  InlineEditInput,
  InlineEditPreview,
  type InlineEditProps,
} from "./inline-edit.js";

const editButton = () => screen.getByRole("button", { name: "Edit title" });
const field = () => screen.getByRole("textbox", { name: "title" });

/** A promise that the test settles itself. */
function later() {
  let resolve = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

const Title = (props: Partial<InlineEditProps>) => (
  <InlineEdit label="title" defaultValue="Plans" {...props} />
);

function Renamed() {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setEditing(true)}>
        Rename
      </button>
      <Title editing={editing} onEditingChange={setEditing} />
    </>
  );
}

describe("InlineEdit", () => {
  it("opens a field with the whole text selected, and saves with Enter", async () => {
    const onValueChange = vi.fn();
    const onSave = vi.fn();
    render(<Title onValueChange={onValueChange} onSave={onSave} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(editButton());
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("Plans");
    expect((field() as HTMLTextAreaElement).selectionEnd).toBe(5);
    await userEvent.keyboard("Ideas");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onSave).toHaveBeenCalledExactlyOnceWith("Ideas");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("Ideas");
    expect(screen.getByText("Ideas")).toBeInTheDocument();
    expect(editButton()).toHaveFocus();
  });

  it("begins with a press on the text, but not on a link in it", async () => {
    render(
      <Title>
        <InlineEditPreview>
          {(value) => (
            <>
              {value} <a href="#more">more</a>
            </>
          )}
        </InlineEditPreview>
        <InlineEditInput />
      </Title>,
    );
    await userEvent.click(screen.getByRole("link", { name: "more" }));
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(screen.getByText("Plans", { exact: false }));
    expect(field()).toHaveFocus();
  });

  it("doesn't begin when a part of the text was marked", () => {
    render(<Title />);
    const text = screen.getByText("Plans");
    getSelection()?.selectAllChildren(text);
    fireEvent.click(text);
    expect(screen.queryByRole("textbox")).toBeNull();
    getSelection()?.removeAllRanges();
    fireEvent.click(text);
    expect(field()).toBeInTheDocument();
  });

  it("takes the change back with Escape, which the dialog around it doesn't hear", async () => {
    const onKeyDown = vi.fn();
    const onValueChange = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: it stands in for a dialog
      <div onKeyDown={onKeyDown}>
        <Title onValueChange={onValueChange} />
      </div>,
    );
    await userEvent.click(editButton());
    onKeyDown.mockClear();
    fireEvent.change(field(), { target: { value: "Ideas" } });
    await userEvent.keyboard("{Escape}");
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(screen.getByText("Plans")).toBeInTheDocument();
    expect(editButton()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Change taken back"));
  });

  it("saves when the field is left, and leaves the focus where it went", async () => {
    const onSave = vi.fn();
    render(
      <>
        <Title onSave={onSave} />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onSave).toHaveBeenCalledExactlyOnceWith("Ideas");
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it("saves only by the keys it is told to", async () => {
    const onSave = vi.fn();
    render(
      <>
        <Title onSave={onSave} submitOn={[]} />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.type(field(), "{Control>}{Enter}{/Control}");
    expect(onSave).toHaveBeenCalledExactlyOnceWith("Ideas");
  });

  it("saves nothing when nothing changed", async () => {
    const onSave = vi.fn();
    const onValueChange = vi.fn();
    render(<Title onSave={onSave} onValueChange={onValueChange} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("{Enter}");
    expect(editButton()).toHaveFocus();
    expect(onSave).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("has a tick and a cross, and then leaving the field saves nothing", async () => {
    const onSave = vi.fn();
    render(
      <>
        <Title onSave={onSave}>
          <InlineEditPreview />
          <InlineEditInput />
          <InlineEditActions />
        </Title>
        <button type="button">Next</button>
      </>,
    );
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(field()).toHaveValue("Ideas");
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledExactlyOnceWith("Ideas");
    expect(editButton()).toHaveFocus();
    await userEvent.click(editButton());
    await userEvent.keyboard("Other");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Ideas")).toBeInTheDocument();
  });

  it("makes lines with Enter where there may be several, and none where there may not", async () => {
    const onSave = vi.fn();
    const { rerender } = render(<Title multiline onSave={onSave} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("a{Enter}b");
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onSave).toHaveBeenCalledExactlyOnceWith("a\nb");
    rerender(<Title onSave={onSave} />);
    await userEvent.click(editButton());
    fireEvent.change(field(), { target: { value: "Two \n lines" } });
    expect(field()).toHaveValue("Two lines");
  });

  it("makes one line at once of a text with a long row of spaces", async () => {
    render(<Title />);
    await userEvent.click(editButton());
    const spaces = " ".repeat(100_000);
    const began = performance.now();
    fireEvent.change(field(), { target: { value: `Two${spaces}lines\nhere` } });
    expect(performance.now() - began).toBeLessThan(1000);
    expect(field()).toHaveValue(`Two${spaces}lines here`);
  });

  it("leaves the Enter alone that confirms a word", async () => {
    const onSave = vi.fn();
    render(<Title onSave={onSave} />);
    await userEvent.click(editButton());
    fireEvent.change(field(), { target: { value: "計画" } });
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Enter", keyCode: 229 });
    expect(onSave).not.toHaveBeenCalled();
  });

  it("shows the new text while it saves", async () => {
    const answer = later();
    const onValueChange = vi.fn();
    const { container } = render(
      <Title onSave={() => answer.promise} onValueChange={onValueChange} />,
    );
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas{Enter}");
    expect(screen.getByText("Ideas")).toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute("aria-busy", "true");
    expect(editButton()).toHaveFocus();
    await userEvent.click(editButton());
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => answer.resolve());
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("Ideas");
    expect(container.firstChild).not.toHaveAttribute("aria-busy");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Saved"));
  });

  it("opens again with the text and the reason when saving fails", async () => {
    const answer = later();
    const onEditingChange = vi.fn();
    render(<Title onSave={() => answer.promise} onEditingChange={onEditingChange} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas{Enter}");
    await act(async () => answer.reject(new Error("Another page has this title.")));
    expect(field()).toHaveValue("Ideas");
    expect(field()).toHaveFocus();
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription("Another page has this title.");
    expect(onEditingChange).toHaveBeenLastCalledWith(true, { reason: "failed" });
    // The next key mends the text and doesn't write over it.
    await userEvent.keyboard("!");
    expect(field()).toHaveValue("Ideas!");
    expect(field()).not.toBeInvalid();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Plans")).toBeInTheDocument();
  });

  it("doesn't call people back who have gone on when saving fails", async () => {
    const answer = later();
    render(
      <>
        <Title onSave={() => answer.promise} />
        <input aria-label="Next" />
      </>,
    );
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas");
    await userEvent.click(screen.getByLabelText("Next"));
    await act(async () => answer.reject(null));
    expect(field()).toHaveValue("Ideas");
    expect(screen.getByText("That couldn't be saved. Try again.")).toBeInTheDocument();
    expect(screen.getByLabelText("Next")).toHaveFocus();
  });

  it("keeps a text that isn't valid in the field", async () => {
    const onSave = vi.fn();
    render(<Title onSave={onSave} validate={(value) => (value ? null : "It needs a title.")} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("{Backspace}{Enter}");
    expect(onSave).not.toHaveBeenCalled();
    expect(field()).toHaveAccessibleDescription("It needs a title.");
    expect(field()).toHaveFocus();
  });

  it("shows the placeholder for an empty text", async () => {
    render(<Title defaultValue="" placeholder="Add a title" />);
    await userEvent.click(screen.getByText("Add a title"));
    expect(field()).toHaveValue("");
    expect(field()).toHaveAttribute("placeholder", "Add a title");
  });

  it("goes on with what is typed when the value changes, and shows it after Escape", async () => {
    const { rerender } = render(<InlineEdit label="title" value="Plans" />);
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas");
    rerender(<InlineEdit label="title" value="Goals" />);
    expect(field()).toHaveValue("Ideas");
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Goals")).toBeInTheDocument();
  });

  it("leaves the text to an owner who doesn't take it", async () => {
    render(<InlineEdit label="title" value="Plans" onValueChange={() => {}} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas{Enter}");
    expect(screen.getByText("Plans")).toBeInTheDocument();
  });

  it("shows what was saved until the owner's value comes", async () => {
    const { rerender } = render(<InlineEdit label="title" value="Plans" onSave={() => {}} />);
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas{Enter}");
    expect(screen.getByText("Ideas")).toBeInTheDocument();
    rerender(<InlineEdit label="title" value="Ideas (2)" onSave={() => {}} />);
    expect(screen.getByText("Ideas (2)")).toBeInTheDocument();
    rerender(<InlineEdit label="title" value="Plans" onSave={() => {}} />);
    expect(screen.getByText("Plans")).toBeInTheDocument();
  });

  it("can be opened and closed by its owner", async () => {
    render(<Renamed />);
    await userEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(field()).toHaveFocus();
    await userEvent.keyboard("Ideas{Enter}");
    expect(screen.getByText("Ideas")).toBeInTheDocument();
  });

  it("stays usable when its owner doesn't close it", async () => {
    const onSave = vi.fn();
    render(<Title editing onSave={onSave} />);
    fireEvent.change(field(), { target: { value: "One" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.change(field(), { target: { value: "Two" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onSave.mock.calls).toEqual([["One"], ["Two"]]);
  });

  it("takes any other control, whose choice saves at once", async () => {
    const onSave = vi.fn();
    render(
      <InlineEdit label="status" defaultValue="open" onSave={onSave}>
        <InlineEditPreview>{(value) => <b>{value.toUpperCase()}</b>}</InlineEditPreview>
        <InlineEditControl>
          {({ value, save, cancel, props }) => (
            <select
              {...props}
              value={value}
              onChange={(event) => {
                save(event.target.value);
                cancel();
              }}
            >
              <option>open</option>
              <option>done</option>
            </select>
          )}
        </InlineEditControl>
      </InlineEdit>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Edit status" }));
    const select = screen.getByRole("combobox", { name: "status" });
    expect(select).toHaveFocus();
    await userEvent.selectOptions(select, "done");
    expect(onSave).toHaveBeenCalledExactlyOnceWith("done");
    expect(screen.getByText("DONE")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit status" })).toHaveFocus();
  });

  it("stays a heading, whose name is the text alone", () => {
    render(
      <Title size="inherit">
        <InlineEditPreview render={<h2 />} />
        <InlineEditInput />
      </Title>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Plans" })).toBeInTheDocument();
  });

  it("keeps what was typed while it is out of use, and calls nobody back after", async () => {
    const page = (disabled: boolean) => (
      <>
        <Title submitOn={["enter"]} disabled={disabled} />
        <input aria-label="Next" />
      </>
    );
    const { rerender } = render(page(false));
    await userEvent.click(editButton());
    await userEvent.keyboard("Ideas");
    rerender(page(true));
    expect(screen.getByText("Plans")).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Next"));
    rerender(page(false));
    expect(field()).toHaveValue("Ideas");
    expect(screen.getByLabelText("Next")).toHaveFocus();
  });

  it("can't be edited when it is disabled or read-only", async () => {
    const { rerender } = render(<Title disabled />);
    expect(editButton()).toBeDisabled();
    await userEvent.click(screen.getByText("Plans"));
    expect(screen.queryByRole("textbox")).toBeNull();
    rerender(<Title readOnly />);
    expect(screen.queryByRole("button")).toBeNull();
    await userEvent.click(screen.getByText("Plans"));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("translates its words", async () => {
    render(
      <Title
        label="Titel"
        labels={{ edit: (label) => `${label} bearbeiten`, save: "Speichern", cancel: "Abbrechen" }}
      >
        <InlineEditPreview />
        <InlineEditInput />
        <InlineEditActions />
      </Title>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Titel bearbeiten" }));
    expect(screen.getByRole("button", { name: "Speichern" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abbrechen" })).toBeInTheDocument();
  });

  it("renders on a server, open too", () => {
    expect(renderToString(<Title />)).toContain("Plans");
    expect(renderToString(<Title defaultEditing />)).toContain("<textarea");
  });

  it("has no axe violations, closed and open", async () => {
    const { container } = render(
      <div>
        <Title />
        <Title label="subtitle" defaultEditing />
        <Title label="note" disabled />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
