import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ExpandingCard,
  ExpandingCardClose,
  ExpandingCardContent,
  ExpandingCardPreview,
  type ExpandingCardProps,
  ExpandingCardShared,
  ExpandingCardTitle,
  ExpandingCardTrigger,
} from "./expanding-card.js";

function Story(props: ExpandingCardProps) {
  return (
    <ExpandingCard {...props}>
      <ExpandingCardPreview className="caller">
        <ExpandingCardShared name="cover">
          <img src="data:," alt="" />
        </ExpandingCardShared>
        <h3>
          <ExpandingCardTrigger>The last ferry</ExpandingCardTrigger>
        </h3>
        <a href="#more">More like this</a>
      </ExpandingCardPreview>
      <ExpandingCardContent>
        <ExpandingCardClose />
        <ExpandingCardShared name="cover">
          <img src="data:," alt="A ferry" />
        </ExpandingCardShared>
        <ExpandingCardTitle>The last ferry of the day</ExpandingCardTitle>
      </ExpandingCardContent>
    </ExpandingCard>
  );
}

const trigger = () => screen.getByRole("button", { name: "The last ferry" });

describe("ExpandingCard", () => {
  it("has a button named by the title, inside its heading, and other links beside it", async () => {
    const { container } = render(<Story />);
    expect(trigger().closest("h3")).not.toBeNull();
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.getByRole("link", { name: "More like this" })).toBeInTheDocument();
    expect(container.querySelector("[data-slot=expanding-card-preview]")).toHaveClass("caller");
    await expectNoA11yViolations(container);
  });

  it("opens a named dialog, takes the focus in, and gives it back to the card", async () => {
    const user = userEvent.setup();
    render(<Story />);
    await user.click(trigger());
    const dialog = await screen.findByRole("dialog", { name: "The last ferry of the day" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());
    await expectNoA11yViolations(dialog);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("gives the focus to the card also when it was open from the start", async () => {
    const user = userEvent.setup();
    render(<Story defaultOpen />);
    await user.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it("has one view in the page for the open card, and none for the others", async () => {
    render(
      <>
        <Story />
        <Story defaultOpen />
      </>,
    );
    expect(await screen.findAllByRole("dialog")).toHaveLength(1);
  });

  it("does what its owner says, and can be stopped", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Story open={false} onOpenChange={onOpenChange} />);
    await user.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Story open onOpenChange={(_, details) => details.cancel()} />);
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("stays shut when its owner cancels the opening", async () => {
    const user = userEvent.setup();
    render(<Story onOpenChange={(_, details) => details.cancel()} />);
    await user.click(trigger());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes in StrictMode too, with a button of its owner's", async () => {
    render(
      <StrictMode>
        <ExpandingCard defaultOpen>
          <ExpandingCardContent>
            <ExpandingCardTitle>Alone</ExpandingCardTitle>
            <ExpandingCardClose>Keep looking</ExpandingCardClose>
          </ExpandingCardContent>
        </ExpandingCard>
      </StrictMode>,
    );
    const close = await screen.findByRole("button", { name: "Keep looking" });
    await act(async () => {
      fireEvent.click(close);
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says so when a part stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ExpandingCardPreview />)).toThrow(/inside one/);
    vi.restoreAllMocks();
  });
});
