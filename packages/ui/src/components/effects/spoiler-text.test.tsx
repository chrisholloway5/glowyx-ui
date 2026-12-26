import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { wordsOf } from "../../../test/words-of.js";
import { SpoilerText, type SpoilerTextProps } from "./spoiler-text.js";

testEffectContract({
  slug: "spoiler-text",
  render: (props) => <SpoilerText {...props}>the keeper did it</SpoilerText>,
});

const root = () => document.querySelector<HTMLElement>("[data-glowyx-spoiler-text]") as HTMLElement;
const words = () => root().querySelector("[data-spoiler-text-words]") as HTMLElement;
const cover = () => screen.getByRole("button", { name: "Show hidden text" });
const isOpen = () => root().hasAttribute("data-open");

function Held({ refuse = false, ...props }: SpoilerTextProps & { refuse?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <SpoilerText open={open} onOpenChange={refuse ? undefined : setOpen} {...props}>
      the keeper did it
    </SpoilerText>
  );
}

describe("Spoiler Text", () => {
  it("covered, is a button that says nothing of the words", () => {
    render(<SpoilerText>the keeper did it</SpoilerText>);
    expect(cover()).toBe(root());
    expect(cover()).toHaveAttribute("tabindex", "0");
    expect(words()).toHaveAttribute("aria-hidden", "true");
    expect(words()).toHaveAttribute("inert");
    expect(root()).toHaveAttribute("data-closed");
  });

  it("opens to plain text that keeps the focus", () => {
    render(<SpoilerText>the keeper did it</SpoilerText>);
    const element = cover();
    element.focus();
    fireEvent.click(element);
    expect(screen.queryByRole("button")).toBeNull();
    expect(root()).toBe(element);
    expect(root()).toHaveFocus();
    expect(root()).not.toHaveAttribute("role");
    expect(root()).toHaveAttribute("tabindex", "-1");
    expect(words()).not.toHaveAttribute("aria-hidden");
    expect(words()).not.toHaveAttribute("inert");
    expect(wordsOf(root())).toBe("the keeper did it");
  });

  it("stays covered while the Enter that covered it is held down", () => {
    render(
      <SpoilerText defaultOpen hideAgain>
        words
      </SpoilerText>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Hide text" }));
    expect(cover()).toHaveFocus();
    fireEvent.keyDown(cover(), { key: "Enter", repeat: true });
    expect(isOpen()).toBe(false);
    fireEvent.keyDown(cover(), { key: "Enter" });
    expect(isOpen()).toBe(true);
  });

  it("opens when Enter goes down and when Space comes up", () => {
    const { unmount } = render(<SpoilerText>words</SpoilerText>);
    fireEvent.keyDown(cover(), { key: "Enter" });
    expect(isOpen()).toBe(true);
    unmount();
    render(<SpoilerText>words</SpoilerText>);
    // Not prevented, it would scroll the page.
    expect(fireEvent.keyDown(cover(), { key: " " })).toBe(false);
    expect(isOpen()).toBe(false);
    fireEvent.keyUp(cover(), { key: " " });
    expect(isOpen()).toBe(true);
  });

  it("leaves other keys, and the keys of open words, alone", () => {
    render(<SpoilerText>words</SpoilerText>);
    expect(fireEvent.keyDown(cover(), { key: "a" })).toBe(true);
    expect(isOpen()).toBe(false);
    fireEvent.click(cover());
    expect(fireEvent.keyDown(root(), { key: " " })).toBe(true);
  });

  it("says why it changed, and stays covered when that is cancelled", () => {
    const onOpenChange = vi.fn<NonNullable<SpoilerTextProps["onOpenChange"]>>();
    const { rerender } = render(<SpoilerText onOpenChange={onOpenChange}>words</SpoilerText>);
    onOpenChange.mockImplementationOnce((_, details) => details.cancel());
    fireEvent.click(cover());
    expect(isOpen()).toBe(false);
    fireEvent.click(cover());
    expect(isOpen()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange.mock.calls[1]?.[0]).toBe(true);
    expect(onOpenChange.mock.calls[1]?.[1]).toMatchObject({ reason: "trigger-press" });
    expect(onOpenChange.mock.calls[1]?.[1].event.type).toBe("click");
    rerender(<SpoilerText onOpenChange={onOpenChange}>other words</SpoilerText>);
    expect(isOpen()).toBe(true);
  });

  it("does as its owner says", () => {
    const { unmount } = render(<Held />);
    fireEvent.click(cover());
    expect(isOpen()).toBe(true);
    unmount();
    render(<Held refuse />);
    fireEvent.click(cover());
    expect(isOpen()).toBe(false);
  });

  it("can be open from the start", () => {
    render(<SpoilerText defaultOpen>words</SpoilerText>);
    expect(isOpen()).toBe(true);
    expect(root()).not.toHaveAttribute("data-opening");
  });

  it("covers the words again with a button, and gives the focus back to the cover", () => {
    render(<SpoilerText hideAgain>words</SpoilerText>);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(cover());
    const hide = screen.getByRole("button", { name: "Hide text" });
    hide.focus();
    fireEvent.click(hide);
    expect(cover()).toHaveFocus();
    expect(isOpen()).toBe(false);
  });

  it("doesn't take the focus when somebody else covers the words", () => {
    const { rerender } = render(<SpoilerText open>words</SpoilerText>);
    rerender(<SpoilerText open={false}>words</SpoilerText>);
    expect(cover()).not.toHaveFocus();
  });

  it("takes names in another language", () => {
    render(
      <SpoilerText hideAgain label="Ende zeigen" hideLabel="Verbergen">
        words
      </SpoilerText>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ende zeigen" }));
    expect(screen.getByRole("button", { name: "Verbergen" })).toBeVisible();
  });

  it("sends the grains towards the press, and up for a key", () => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 50, 200, 20),
    );
    const { unmount } = render(<SpoilerText>words</SpoilerText>);
    fireEvent.click(cover(), { clientX: 300, clientY: 50 });
    expect(root().style.getPropertyValue("--glowyx-spoiler-text-x")).toBe("0.60em");
    expect(root().style.getPropertyValue("--glowyx-spoiler-text-y")).toBe("-0.60em");
    unmount();
    render(<SpoilerText>words</SpoilerText>);
    fireEvent.keyDown(cover(), { key: "Enter" });
    expect(root().style.getPropertyValue("--glowyx-spoiler-text-x")).toBe("");
    vi.restoreAllMocks();
  });

  it("forgets the grains once they are gone, and not with an animation of its content", () => {
    render(<SpoilerText>words</SpoilerText>);
    fireEvent.click(cover());
    expect(root()).toHaveAttribute("data-opening");
    const end = (animationName: string) =>
      act(() => {
        const event = Object.assign(new Event("animationend", { bubbles: true }), {
          animationName,
        });
        words().dispatchEvent(event);
      });
    end("something-else");
    expect(root()).toHaveAttribute("data-opening");
    end("glowyx-spoiler-text-show");
    expect(root()).not.toHaveAttribute("data-opening");
  });

  it("sends a server's reader the words, and no button that would do nothing", () => {
    const html = renderToString(<SpoilerText>words</SpoilerText>);
    expect(html).toContain("data-closed");
    expect(html).not.toMatch(/role=|aria-hidden=|inert=/);
    expect(html).toContain("(scripting: none)");
  });

  it("draws nothing without content", () => {
    for (const nothing of [undefined, null, false, ""]) {
      const { container, unmount } = render(<SpoilerText>{nothing}</SpoilerText>);
      expect(container, String(nothing)).toBeEmptyDOMElement();
      unmount();
    }
    render(<SpoilerText>{0}</SpoilerText>);
    expect(words()).toHaveTextContent("0");
  });
});
