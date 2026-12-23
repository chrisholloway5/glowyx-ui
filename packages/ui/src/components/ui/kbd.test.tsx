import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Kbd } from "./kbd.js";

describe("Kbd", () => {
  it("renders a kbd element", () => {
    render(<Kbd>Ctrl</Kbd>);
    const key = screen.getByText("Ctrl");
    expect(key.tagName).toBe("KBD");
    expect(key).toHaveTextContent("Ctrl");
  });

  it("keeps a key on one line", () => {
    render(<Kbd>Arrow Right</Kbd>);
    expect(screen.getByText("Arrow Right")).toHaveClass("whitespace-nowrap");
  });

  // Firefox ignores the unicode-bidi of a flex container, so ⌘R would turn round in a right-to-left page.
  it("sets bare text in a block, and an icon with its text in a row", () => {
    render(
      <>
        <Kbd>⌘{"R"}</Kbd>
        <Kbd data-testid="icon">
          <svg aria-hidden="true" />K
        </Kbd>
        <Kbd className="hidden">Esc</Kbd>
      </>,
    );
    const text = screen.getByText("⌘R");
    expect(text).toHaveClass("inline-block", "[unicode-bidi:plaintext]");
    expect(text).not.toHaveAttribute("dir");
    expect(screen.getByTestId("icon")).toHaveClass("inline-flex");
    expect(screen.getByText("Esc")).not.toHaveClass("inline-block");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Kbd ref={ref} className="px-3" data-testid="kbd">
        K
      </Kbd>,
    );
    const key = screen.getByTestId("kbd");
    expect(ref.current).toBe(key);
    expect(key.className).toContain("px-3");
    expect(key.className).not.toMatch(/(^|\s)px-1\.5(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Kbd>K</Kbd>);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["kbd"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Kbd>Ctrl</Kbd>)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(
      <p>
        Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.
      </p>,
    );
    await expectNoA11yViolations(document.body);
  });
});
