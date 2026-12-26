import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  LockedContent,
  LockedContentActions,
  LockedContentDescription,
  LockedContentMessage,
  type LockedContentProps,
  LockedContentTitle,
} from "./locked-content.js";

const message = (
  <LockedContentMessage>
    <LockedContentTitle>Read on as a member</LockedContentTitle>
    <LockedContentDescription>It costs nothing.</LockedContentDescription>
    <LockedContentActions>
      <button type="button">Join</button>
    </LockedContentActions>
  </LockedContentMessage>
);

function Locked(props: Partial<LockedContentProps>) {
  return (
    <LockedContent message={message} {...props}>
      <p>A sample</p>
      <a href="/more">More</a>
    </LockedContent>
  );
}

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=locked-content${name}]`) as HTMLElement;

/** Gives the content a size, which jsdom doesn't. */
function sized(width: number, height: number) {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(height);
}

afterEach(() => {
  vi.restoreAllMocks();
});

const mounted = vi.fn();
function Counted() {
  useEffect(() => {
    mounted();
  }, []);
  return <input aria-label="Search" />;
}

function Opens() {
  const [locked, setLocked] = useState(true);
  return (
    <LockedContent
      locked={locked}
      message={
        <LockedContentMessage>
          <LockedContentTitle>Report</LockedContentTitle>
          <button type="button" onClick={() => setLocked(false)}>
            Open
          </button>
        </LockedContentMessage>
      }
    >
      <Counted />
    </LockedContent>
  );
}

describe("LockedContent", () => {
  it.each(["fade", "blur", "veil", "replace"] as const)(
    "keeps what lies under it from the keyboard and from screen readers: %s",
    (variant) => {
      render(<Locked variant={variant} />);
      expect(part("-preview")).toHaveAttribute("inert");
      expect(screen.queryByRole("link")).toBeNull();
      expect(part("")).toHaveAttribute("data-variant", variant);
      expect(part("")).toHaveAttribute("data-locked");
      expect(screen.getByRole("button", { name: "Join" })).toBeInTheDocument();
    },
  );

  it("has a region named by its title, with the reason as a word", () => {
    const { rerender } = render(<Locked />);
    const region = screen.getByRole("region", { name: "Read on as a member" });
    expect(region).toHaveTextContent("Needs a plan");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Read on as a member");
    for (const [reason, word] of [
      ["sign-in", "Needs a sign-in"],
      ["permission", "Needs permission"],
      ["soon", "Coming soon"],
    ] as const) {
      rerender(<Locked reason={reason} />);
      expect(region).toHaveTextContent(word);
    }
    rerender(<Locked reasonLabel="Abo nötig" />);
    expect(region).toHaveTextContent("Abo nötig");
  });

  it("takes another icon, or none", () => {
    const page = (icon?: LockedContentProps["children"]) => (
      <LockedContent message={<LockedContentMessage icon={icon} aria-label="Closed" />} />
    );
    const { rerender } = render(page());
    expect(document.querySelector(".lucide-lock")).not.toBeNull();
    rerender(page(<b>!</b>));
    expect(part("-icon")).toHaveTextContent("!");
    rerender(page(null));
    expect(part("-icon")).toBeNull();
    expect(screen.getByRole("region", { name: "Closed" })).not.toHaveAttribute("aria-labelledby");
  });

  it("shows only the content when it isn't locked", () => {
    render(<Locked locked={false} />);
    expect(screen.getByRole("link", { name: "More" })).toBeInTheDocument();
    expect(screen.queryByRole("region")).toBeNull();
    expect(part("-preview")).not.toHaveAttribute("inert");
    expect(part("-preview")).not.toHaveAttribute("aria-hidden");
  });

  it("opens in place, says so, and takes the focus along", async () => {
    mounted.mockClear();
    render(<Opens />);
    const input = document.querySelector("input");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("textbox")).toBe(input);
    expect(mounted).toHaveBeenCalledTimes(1);
    expect(part("-preview")).toHaveFocus();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Unlocked"));
    await userEvent.tab();
    expect(input).toHaveFocus();
  });

  it("leaves a focus that is elsewhere alone when it opens", async () => {
    const page = (locked: boolean) => (
      <>
        <input aria-label="Else" />
        <Locked locked={locked} />
      </>
    );
    const { rerender } = render(page(true));
    act(() => screen.getByRole("textbox").focus());
    rerender(page(false));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("is as high as a message that needs more than the content, but not under a fade or once open", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.dataset.slot === "locked-content-message" ? 300 : 200;
    });
    const { rerender } = render(<Locked variant="blur" />);
    expect(part("").style.minHeight).toBe("300px");
    rerender(<Locked variant="fade" />);
    expect(part("").style.minHeight).toBe("");
    rerender(<Locked variant="blur" locked={false} />);
    expect(part("").style.minHeight).toBe("");
  });

  it("leaves the height to the content when the message fits", () => {
    sized(600, 90);
    render(<Locked variant="blur" />);
    expect(part("").style.minHeight).toBe("");
  });

  it("puts a veil over what is too large to blur", () => {
    sized(1200, 900);
    render(<Locked variant="blur" />);
    expect(part("")).toHaveAttribute("data-variant", "veil");
    expect(part("-preview").className).not.toContain("blur");
  });

  it("takes the height of the preview in px or as a length", () => {
    const height = () => part("").style.getPropertyValue("--glowyx-locked-content-preview");
    const { rerender } = render(<Locked style={{ color: "red" }} />);
    expect(height()).toBe("12rem");
    expect(part("").style.color).toBe("red");
    rerender(<Locked previewHeight={80} />);
    expect(height()).toBe("80px");
  });

  it("prints only the message", () => {
    render(<Locked />);
    expect(part("-preview")).toHaveClass("print:hidden");
  });

  it("passes its ref, className and props on, and takes another element", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <LockedContent ref={ref} message={message} id="part" className="my-4" render={<section />} />,
    );
    expect(ref.current).toBe(part(""));
    expect(ref.current?.tagName).toBe("SECTION");
    expect(ref.current).toHaveClass("my-4");
    expect(ref.current?.id).toBe("part");
  });

  it("is locked in the server's HTML", () => {
    const html = renderToString(<Locked />);
    expect(html).toContain("inert");
    expect(html).toContain("Read on as a member");
    expect(renderToString(<Locked locked={false} />)).not.toContain("inert");
  });

  it("has no accessibility violations", async () => {
    const { container, rerender } = render(<Locked variant="blur" />);
    await expectNoA11yViolations(container);
    rerender(<Locked locked={false} />);
    await expectNoA11yViolations(container);
  });
});
