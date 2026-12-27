import { render } from "@testing-library/react";
import { ClockIcon } from "lucide-react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconText, type IconTextProps } from "./icon-text.js";

const root = () => document.querySelector("[data-slot=icon-text]") as HTMLElement;
const icon = () => root().querySelector("[data-slot=icon-text-icon]");
const show = (props: IconTextProps) =>
  render(
    <IconText icon={<ClockIcon />} {...props}>
      Open until 18:00
    </IconText>,
  );

afterEach(() => vi.restoreAllMocks());

describe("the icon", () => {
  it("is skipped by screen readers, and stands on the side that is asked for", () => {
    const { rerender } = show({});
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(root().firstElementChild).toBe(icon());
    rerender(
      <IconText icon={<ClockIcon />} iconSide="end">
        Open until 18:00
      </IconText>,
    );
    expect(root().lastElementChild).toBe(icon());
  });

  it("says its label before the words, on either side", () => {
    show({ iconLabel: "Opening hours:", iconSide: "end" });
    expect(root().textContent).toBe("Opening hours:\u00a0Open until 18:00");
  });

  it.each([undefined, null, false, ""])("leaves nothing behind when it is %j", (nothing) => {
    show({ icon: nothing, iconLabel: "Opening hours:" });
    expect(icon()).toBeNull();
    expect(root().childElementCount).toBe(1);
    expect(root().textContent).toBe("Open until 18:00");
  });
});

it("is tied to the word beside it inside a sentence", () => {
  const { unmount } = show({ layout: "inline" });
  expect(icon()?.textContent).toBe("\u2060");
  expect(icon()?.lastChild?.nodeType).toBe(Node.TEXT_NODE);
  unmount();
  show({ layout: "inline", iconSide: "end" });
  expect(icon()?.firstChild?.nodeType).toBe(Node.TEXT_NODE);
});

it("warns once when there are no words", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { rerender } = render(<IconText />);
  rerender(<IconText icon={<ClockIcon />}>{""}</IconText>);
  rerender(<IconText icon={<ClockIcon />} iconLabel="Opens at eight" />);
  expect(warn).not.toHaveBeenCalled();
  rerender(<IconText icon={<ClockIcon />} />);
  rerender(<IconText icon={<ClockIcon />}>{null}</IconText>);
  expect(warn).toHaveBeenCalledOnce();
});

it("hands on the ref, attributes, classes and another element", () => {
  const ref = createRef<HTMLElement>();
  show({ ref, id: "hours", className: "gap-4", render: <li /> } as IconTextProps);
  expect(ref.current).toBe(root());
  expect(root().localName).toBe("li");
  expect(root()).toHaveAttribute("id", "hours");
  expect(root()).toHaveClass("gap-4");
  expect(root()).not.toHaveClass("gap-[0.45em]");
});
