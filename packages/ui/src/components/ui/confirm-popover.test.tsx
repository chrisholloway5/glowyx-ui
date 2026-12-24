import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  ConfirmPopover,
  ConfirmPopoverContent,
  type ConfirmPopoverContentProps,
  type ConfirmPopoverProps,
  ConfirmPopoverTrigger,
} from "./confirm-popover.js";

function Remove({
  name = "Mara",
  content,
  ...props
}: Partial<ConfirmPopoverProps> & {
  name?: string;
  content?: Partial<ConfirmPopoverContentProps>;
}) {
  return (
    <ConfirmPopover onConfirm={() => {}} {...props}>
      <ConfirmPopoverTrigger render={<Button />}>Remove {name}</ConfirmPopoverTrigger>
      <ConfirmPopoverContent
        title={`Remove ${name}?`}
        description="They lose access."
        action="Remove"
        {...content}
      />
    </ConfirmPopover>
  );
}

/** A promise that the test settles. */
function later() {
  let resolve = () => {};
  let reject = (_: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const button = (name: string) => screen.getByRole("button", { name });
const ask = async (name = "Mara") => {
  await userEvent.click(button(`Remove ${name}`));
  return screen.findByRole("dialog", { name: `Remove ${name}?` });
};
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

describe("ConfirmPopover", () => {
  it("asks, does it once and closes, and the focus goes back", async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<Remove onConfirm={onConfirm} onOpenChange={onOpenChange} />);
    const dialog = await ask();
    expect(dialog).toHaveAccessibleDescription("They lose access.");
    expect(onConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(button("Remove")).toHaveFocus());
    await userEvent.dblClick(button("Remove"));
    await gone();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    await waitFor(() => expect(button("Remove Mara")).toHaveFocus());
  });

  it("starts on Cancel when it is destructive, and Escape cancels", async () => {
    const onConfirm = vi.fn();
    render(<Remove onConfirm={onConfirm} content={{ variant: "destructive" }} />);
    await ask();
    await waitFor(() => expect(button("Cancel")).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await gone();
    await ask();
    await userEvent.click(button("Cancel"));
    await gone();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("stays while it works, whatever is pressed", async () => {
    const { promise, resolve } = later();
    const onConfirm = vi.fn(() => promise);
    render(<Remove onConfirm={onConfirm} />);
    await ask();
    await userEvent.click(button("Remove"));
    expect(button("Remove")).toHaveAttribute("aria-busy", "true");
    expect(button("Cancel")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(document.body);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(button("Remove"));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    await gone();
  });

  it("says why it failed, and can be tried again", async () => {
    const onConfirm = vi
      .fn()
      .mockRejectedValueOnce(new Error("Mara owns this project."))
      .mockRejectedValueOnce(undefined)
      .mockResolvedValueOnce(undefined);
    render(<Remove onConfirm={onConfirm} />);
    const dialog = await ask();
    await userEvent.click(button("Remove"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Mara owns this project.");
    expect(dialog).toHaveAccessibleDescription("Mara owns this project.");
    await userEvent.click(button("Try again"));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong."),
    );
    // A new question doesn't begin with the old answer.
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(await ask()).toHaveAccessibleDescription("They lose access.");
    await userEvent.click(button("Remove"));
    await gone();
  });

  it("does it at once when there is nothing to ask", async () => {
    let isEmpty = true;
    const onConfirm = vi.fn();
    render(<Remove onConfirm={onConfirm} skip={() => isEmpty} />);
    await userEvent.click(button("Remove Mara"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    isEmpty = false;
    await ask();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("opens after all when what it did at once has failed", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("No connection."));
    render(<Remove onConfirm={onConfirm} skip />);
    await userEvent.click(button("Remove Mara"));
    expect(await screen.findByRole("alert")).toHaveTextContent("No connection.");
    await userEvent.click(button("Try again"));
    await gone();
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it("closes the first when a second is opened, and takes a second press on the trigger", async () => {
    render(
      <>
        <Remove name="Mara" />
        <Remove name="Tomás" />
      </>,
    );
    await ask("Mara");
    await userEvent.click(screen.getByText("Remove Tomás"));
    await screen.findByRole("dialog", { name: "Remove Tomás?" });
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));
    await userEvent.click(screen.getByText("Remove Tomás"));
    await gone();
  });

  it("can be controlled, and disabled", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Remove open={false} onOpenChange={onOpenChange} />);
    await userEvent.click(button("Remove Mara"));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Remove open onOpenChange={onOpenChange} />);
    await screen.findByRole("dialog");
    rerender(<Remove open={false} disabled />);
    await gone();
    expect(button("Remove Mara")).toBeDisabled();
  });

  it("asks anew each time that it is opened from outside", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("No connection."));
    const { rerender } = render(<Remove open onConfirm={onConfirm} />);
    await screen.findByRole("dialog");
    await userEvent.click(button("Remove"));
    await screen.findByRole("alert");
    rerender(<Remove open={false} onConfirm={onConfirm} />);
    await gone();
    rerender(<Remove open onConfirm={onConfirm} />);
    expect(await screen.findByRole("dialog")).toHaveAccessibleDescription("They lose access.");
  });

  it("doesn't let a press in it reach the row around its trigger", async () => {
    const onClick = vi.fn();
    render(
      // biome-ignore lint/a11y: a row that opens something on a click
      <div onClick={onClick}>
        <Remove />
      </div>,
    );
    await ask();
    onClick.mockClear();
    await userEvent.click(button("Remove"));
    await gone();
    expect(onClick).not.toHaveBeenCalled();
  });

  it("has the arrow of its popover", async () => {
    render(<Remove />);
    await ask();
    expect(document.querySelector("[data-slot=popover-arrow]")).not.toBeNull();
  });

  it("takes an icon, or none", async () => {
    render(<Remove content={{ icon: null }} />);
    const dialog = await ask();
    expect(dialog.querySelector("[data-slot=confirm-popover-icon]")).toBeNull();
  });
});

function List({ wait = 0, ...props }: { wait?: number } & Partial<ConfirmPopoverProps>) {
  const [names, setNames] = useState(["Ada", "Ben", "Cleo"]);
  return (
    <main>
      <button type="button">Invite</button>
      <ul>
        {names.map((name) => (
          <li key={name}>
            <a href="#x">{name}</a>
            <Remove
              name={name}
              onConfirm={() => {
                const remove = () => setNames((now) => now.filter((other) => other !== name));
                if (wait) setTimeout(() => act(remove), wait);
                else remove();
              }}
              {...props}
            />
          </li>
        ))}
      </ul>
    </main>
  );
}
describe("the focus after the row has gone", () => {
  const remove = async (name: string) => {
    await ask(name);
    await userEvent.click(button("Remove"));
    await waitFor(() => expect(screen.queryByText(name)).toBeNull());
  };

  it("goes to the same button in the next row, then in the one before, then to the list", async () => {
    render(
      <StrictMode>
        <List />
      </StrictMode>,
    );
    await remove("Ben");
    await waitFor(() => expect(button("Remove Cleo")).toHaveFocus());
    await remove("Cleo");
    await waitFor(() => expect(button("Remove Ada")).toHaveFocus());
    await remove("Ada");
    await waitFor(() => expect(screen.getByRole("list")).toHaveFocus());
  });

  it("does so too when the row goes long after the popover", async () => {
    render(<List wait={400} />);
    await ask("Ada");
    await userEvent.click(button("Remove"));
    await gone();
    await waitFor(() => expect(button("Remove Ada")).toHaveFocus());
    await waitFor(() => expect(button("Remove Ben")).toHaveFocus());
  });

  it("goes where returnFocus says", async () => {
    render(<List returnFocus={() => button("Invite")} />);
    await remove("Ben");
    await waitFor(() => expect(button("Invite")).toHaveFocus());
  });
});

it("has no axe violations, asking and failed", async () => {
  render(<Remove onConfirm={() => Promise.reject(new Error("No connection."))} />);
  await ask();
  await expectNoA11yViolations(document.body);
  await userEvent.click(button("Remove"));
  await screen.findByRole("alert");
  await expectNoA11yViolations(document.body);
});
