import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MenuItem } from "./menu.js";
import {
  SplitButton,
  SplitButtonAction,
  SplitButtonMenu,
  type SplitButtonProps,
  SplitButtonTrigger,
} from "./split-button.js";

const button = (name: string) => screen.getByRole("button", { name });
const send = vi.fn();
const later = vi.fn();

const setup = (props?: Partial<SplitButtonProps>, action?: { disabled: boolean }) => {
  send.mockClear();
  later.mockClear();
  return render(
    <SplitButton aria-label="Send" {...props}>
      <SplitButtonAction onClick={send} {...action}>
        Send now
      </SplitButtonAction>
      <SplitButtonMenu label="More ways to send">
        <MenuItem onClick={later}>Send later</MenuItem>
      </SplitButtonMenu>
    </SplitButton>,
  );
};

const ways = { merge: "Merge all changes", squash: "Squash and merge", rebase: "Rebase" };

describe("SplitButton", () => {
  it("acts with the main part, and only opens the menu with the arrow", async () => {
    const onOpenChange = vi.fn();
    setup({ onOpenChange });
    await userEvent.click(button("Send now"));
    expect(send).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.click(button("More ways to send"));
    expect(send).toHaveBeenCalledTimes(1);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Send later" }));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(later).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("opens with the arrow key, and Escape gives the focus back to the arrow", async () => {
    setup();
    button("More ways to send").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu", { name: "More ways to send" })).toBeVisible();
    await waitFor(() => expect(screen.getByRole("menuitem")).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(button("More ways to send")).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("closes the menu and acts once when the main part is pressed meanwhile", async () => {
    setup({ defaultOpen: true });
    await screen.findByRole("menu");
    await userEvent.click(screen.getByText("Send now"));
    expect(send).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("submits a form with the main part, and never with the arrow", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
      return new FormData(event.target as HTMLFormElement, event.submitter).get("way");
    });
    render(
      <form ref={(form) => void form?.addEventListener("submit", onSubmit)}>
        <SplitButton items={ways} defaultValue="squash">
          <SplitButtonAction type="submit" name="way" />
          <SplitButtonMenu label="Ways to merge" />
        </SplitButton>
      </form>,
    );
    await userEvent.click(button("Ways to merge"));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("Squash and merge", { selector: "button *" }));
    expect(onSubmit).toHaveReturnedWith("squash");
  });

  it("remembers what was chosen, without doing it", async () => {
    const onValueChange = vi.fn();
    const onClick = vi.fn((event: { currentTarget: unknown }) =>
      Reflect.get(event.currentTarget as object, "value"),
    );
    render(
      <SplitButton items={ways} onValueChange={onValueChange}>
        <SplitButtonAction onClick={onClick} />
        <SplitButtonMenu label="Ways to merge" />
      </SplitButton>,
    );
    expect(button("Merge all changes")).toBeVisible();
    await userEvent.click(button("Ways to merge"));
    expect(await screen.findByRole("menuitemradio", { name: "Merge all changes" })).toBeChecked();
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Squash and merge" }));
    expect(onValueChange).toHaveBeenCalledWith("squash", expect.anything());
    expect(onClick).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Squash and merge"));
    await userEvent.click(button("Squash and merge"));
    expect(onClick).toHaveReturnedWith("squash");
  });

  it("shows the first way when the chosen one is gone, so that it always has words", () => {
    const draw = (items: Record<string, string>) => (
      <SplitButton items={items} defaultValue="rebase">
        <SplitButtonAction name="way" />
        <SplitButtonMenu label="Ways to merge" />
      </SplitButton>
    );
    const { rerender } = render(draw(ways));
    expect(button("Rebase")).toHaveValue("rebase");
    rerender(draw({ merge: ways.merge, squash: ways.squash }));
    expect(button("Merge all changes")).toHaveValue("merge");
    rerender(draw(ways));
    expect(button("Rebase")).toHaveValue("rebase");
  });

  it("says the words of an item that is pressed on its icon", async () => {
    render(
      <SplitButton
        items={{
          merge: "Merge",
          squash: (
            <>
              <svg data-testid="icon" aria-hidden="true" />
              Squash
            </>
          ),
        }}
      >
        <SplitButtonAction>Merge the changes</SplitButtonAction>
        <SplitButtonMenu label="Ways to merge" />
      </SplitButton>,
    );
    await userEvent.click(button("Ways to merge"));
    await userEvent.click(await screen.findByTestId("icon"));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Squash"));
  });

  it("leaves the choice to an owner, and says nothing that isn't so", async () => {
    render(
      <SplitButton items={ways} value="rebase">
        <SplitButtonAction />
        <SplitButtonMenu label="Ways to merge" />
      </SplitButton>,
    );
    await userEvent.click(button("Ways to merge"));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Squash and merge" }));
    expect(button("Rebase")).toBeInTheDocument();
    // Longer than an announcement waits.
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("blocks both parts while it loads, and keeps the focus", async () => {
    const { rerender } = setup();
    const arrow = button("More ways to send");
    arrow.focus();
    rerender(
      <SplitButton aria-label="Send" loading>
        <SplitButtonAction onClick={send}>Send now</SplitButtonAction>
        <SplitButtonMenu label="More ways to send">
          <MenuItem onClick={later}>Send later</MenuItem>
        </SplitButtonMenu>
      </SplitButton>,
    );
    expect(arrow).toHaveFocus();
    expect(arrow).toHaveAttribute("aria-disabled", "true");
    expect(button("Send now")).toHaveAttribute("aria-busy", "true");
    await userEvent.click(button("Send now"));
    await userEvent.click(arrow);
    await userEvent.keyboard("{Enter}{ArrowDown}");
    expect(send).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("disables both, or the main part alone", async () => {
    const { unmount } = setup({ disabled: true });
    expect(button("Send now")).toBeDisabled();
    expect(button("More ways to send")).toBeDisabled();
    unmount();
    setup({}, { disabled: true });
    expect(button("Send now")).toBeDisabled();
    await userEvent.click(button("More ways to send"));
    expect(await screen.findByRole("menu")).toBeVisible();
  });

  it("takes a trigger of the caller's own, and passes axe", async () => {
    const { container } = render(
      <SplitButton aria-label="Export">
        <SplitButtonAction>Export</SplitButtonAction>
        <SplitButtonMenu
          trigger={<SplitButtonTrigger aria-label="Other formats">…</SplitButtonTrigger>}
        >
          <MenuItem>As a table</MenuItem>
        </SplitButtonMenu>
      </SplitButton>,
    );
    expect(button("Other formats")).toHaveTextContent("…");
    expect(screen.getByRole("group", { name: "Export" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
