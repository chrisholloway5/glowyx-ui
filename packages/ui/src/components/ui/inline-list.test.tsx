import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { InlineList, type InlineListProps } from "./inline-list.js";

const names = ["Ana", "Ben", "Chen", "Dina", "Emil"];
const root = () => document.querySelector("[data-slot=inline-list]");
const text = (props: InlineListProps) => {
  const { unmount } = render(<InlineList locale="en-US" {...props} />);
  const words = root()?.textContent;
  unmount();
  return words;
};

describe("InlineList", () => {
  it("joins as the language does", () => {
    const items = names.slice(0, 3);
    expect(text({ items: ["Ana"] })).toBe("Ana");
    expect(text({ items: ["Ana", "Ben"] })).toBe("Ana and Ben");
    expect(text({ items })).toBe("Ana, Ben, and Chen");
    expect(text({ items, locale: "en-GB" })).toBe("Ana, Ben and Chen");
    expect(text({ items, locale: "ja" })).toBe("Ana、Ben、Chen");
    expect(text({ items, type: "or" })).toBe("Ana, Ben, or Chen");
    // The word changes with the sound that follows it, also inside a link.
    const spanish = [
      "Francia",
      <a key="i" href="/irlanda">
        {"Irlanda"}
      </a>,
    ];
    expect(text({ items: spanish, locale: "es" })).toBe("Francia e Irlanda");
  });

  it("puts the comma of the language between them all, and no word", () => {
    const items = names.slice(0, 3);
    expect(text({ items, type: "comma" })).toBe("Ana, Ben, Chen");
    expect(text({ items, type: "comma", locale: "zh" })).toBe("Ana、Ben、Chen");
    expect(text({ items, type: "comma", locale: "ar" })).toBe("Ana، Ben، Chen");
  });

  it("leaves nothing behind for what isn't there", () => {
    expect(text({ items: ["Ana", false, null, undefined, "", "Ben"] })).toBe("Ana and Ben");
    expect(text({ children: ["Ana", false, 0] })).toBe("Ana and 0");
    const { container } = render(<InlineList items={[null, false]} />);
    expect(container).toBeEmptyDOMElement();
    render(<InlineList items={[]} fallback="Nobody yet" />);
    expect(screen.getByText("Nobody yet")).toBeVisible();
  });

  it("says how many more there are, but never one", () => {
    expect(text({ items: names, max: 2 })).toBe("Ana, Ben, and 3 more");
    expect(text({ items: names.slice(0, 4), max: 3 })).toBe("Ana, Ben, Chen, and Dina");
    expect(text({ items: names, max: 0 })).toBe("5 more");
    expect(text({ items: names, max: Number.NaN })).toContain("Emil");
    expect(
      text({ items: names, max: 2, locale: "de", moreLabel: (count) => `${count} weitere` }),
    ).toBe("Ana, Ben und 3 weitere");
  });

  it("shows the rest at a press, and takes the focus to the first of them", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(
      <InlineList
        locale="en-US"
        items={names}
        max={2}
        more="button"
        onExpandedChange={onExpandedChange}
      />,
    );
    const button = screen.getByRole("button", { name: "Show 3 more" });
    expect(button).toHaveTextContent("3 more");
    await user.click(button);
    expect(root()).toHaveTextContent("Ana, Ben, Chen, Dina, and Emil");
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(document.activeElement).toBe(screen.getByText(/^Chen/));
    await user.tab();
    expect(document.querySelector("[tabindex]")).toBeNull();
  });

  it("goes to the link in the first new item, and keeps every link's own click", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <InlineList
        max={1}
        more="button"
        items={names.map((name) => (
          <a key={name} href={`/${name}`} onClick={onClick}>
            {name}
          </a>
        ))}
      />,
    );
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("link", { name: "Ben" })).toHaveFocus();
    await user.click(screen.getByRole("link", { name: "Dina" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("asks when it is controlled, and keeps the focus when the answer is no", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    const list = (expanded: boolean) => (
      <InlineList
        items={names}
        max={2}
        more="button"
        expanded={expanded}
        onExpandedChange={onExpandedChange}
      />
    );
    const { rerender } = render(list(false));
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveFocus();
    expect(onExpandedChange).toHaveBeenCalledOnce();
    rerender(list(true));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("waits for a slow answer, and leaves the focus where somebody has taken it", async () => {
    const user = userEvent.setup();
    const list = (expanded: boolean, label = "Crew") => (
      <>
        <InlineList items={names} max={2} more="button" expanded={expanded} aria-label={label} />
        <input />
      </>
    );
    const { rerender } = render(list(false));
    await user.click(screen.getByRole("button"));
    // Something else changes first, as when the rest is being fetched.
    rerender(list(false, "Crew, loading"));
    rerender(list(true));
    expect(document.activeElement).toBe(screen.getByText(/^Chen/));

    rerender(list(false));
    await user.click(screen.getByRole("button"));
    await user.click(screen.getByRole("textbox"));
    rerender(list(false, "Crew, loading"));
    expect(screen.getByRole("textbox")).toHaveFocus();
    rerender(list(true));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("parts facts by signs for the eye, and by a comma for the ear", () => {
    render(<InlineList type="dot" items={["4 min", "Garden", "2026"]} />);
    expect(root()).toHaveTextContent("4 min, Garden, 2026");
    const signs = document.querySelectorAll("[data-slot=inline-list-sign]");
    expect(signs).toHaveLength(2);
    for (const sign of signs) expect(sign).toHaveAttribute("aria-hidden", "true");
  });

  it("can be a real list, and passes on what it gets", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <InlineList
        ref={ref}
        render={<ul />}
        type="slash"
        items={names}
        className="text-sm"
        aria-label="Crew"
      />,
    );
    expect(screen.getByRole("list", { name: "Crew" })).toBe(ref.current);
    expect(ref.current).toHaveClass("text-sm");
    expect(screen.getAllByRole("listitem").map((item) => item.lastChild?.textContent)).toEqual(
      names,
    );
    await expectNoA11yViolations(container);
  });
});
