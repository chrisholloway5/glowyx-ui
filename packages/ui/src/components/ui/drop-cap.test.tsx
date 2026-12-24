import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { DropCap } from "./drop-cap.js";

const long =
  "The ferry left at six, as it had left every morning since the bridge was closed for repairs.";
function Words() {
  return long;
}

const cap = () => document.querySelector<HTMLElement>("[data-slot=drop-cap]");
const hasLetter = () => /first-letter:/.test(cap()?.className ?? "");

describe("DropCap", () => {
  it("is the paragraph, with its text in one piece", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <DropCap ref={ref} className="mt-2" id="start">
        {long}
      </DropCap>,
    );
    expect(ref.current?.localName).toBe("p");
    expect(cap()).toHaveClass("mt-2");
    expect(cap()?.childNodes).toHaveLength(1);
    expect(cap()?.firstChild).toBeInstanceOf(Text);
    expect(hasLetter()).toBe(true);
    await expectNoA11yViolations(container);
  });

  it("takes the place of a paragraph inside, and becomes what render says", () => {
    const { rerender } = render(
      <DropCap className="mt-2">
        <p className="lead" lang="en">
          {long}
        </p>
      </DropCap>,
    );
    expect(document.querySelectorAll("p")).toHaveLength(1);
    expect(cap()).toHaveClass("lead", "mt-2");
    expect(cap()).toHaveAttribute("lang", "en");
    expect(cap()?.textContent).toBe(long);
    rerender(<DropCap render={<blockquote />}>{long}</DropCap>);
    expect(cap()?.localName).toBe("blockquote");
  });

  it.runIf(hasServerComponents)("does so with one from a server component", async () => {
    render(<DropCap>{await fromServer(<p lang="en">{long}</p>)}</DropCap>);
    expect(document.querySelectorAll("p")).toHaveLength(1);
    expect(cap()).toHaveAttribute("lang", "en");
  });

  it("does nothing for a text of a few words, unless it can't know them all", () => {
    const { rerender } = render(<DropCap>Opening hours below.</DropCap>);
    expect(hasLetter()).toBe(false);
    rerender(
      <DropCap>
        <Words />
      </DropCap>,
    );
    expect(hasLetter()).toBe(true);
  });

  it("leaves scripts alone whose letters join", () => {
    render(
      <DropCap lang="ar">
        تفتح الحديقة أبوابها في الثامنة صباحا، خذ خريطة من المدخل وابدأ من البركة.
      </DropCap>,
    );
    expect(hasLetter()).toBe(false);
  });

  it("sees such a script behind a quotation mark too", () => {
    render(
      <DropCap>
        «تفتح الحديقة أبوابها في الثامنة صباحا، خذ خريطة من المدخل وابدأ من البركة.»
      </DropCap>,
    );
    expect(hasLetter()).toBe(false);
  });

  it("sets the first words in small capitals and splits none of them", () => {
    const { rerender } = render(<DropCap smallCaps={3}>{long}</DropCap>);
    const words = () => document.querySelector("[data-slot=drop-cap-words]")?.textContent;
    expect(words()).toBe("The ferry left");
    expect(cap()?.textContent).toBe(long);
    rerender(
      <DropCap smallCaps={9}>
        <p>
          <em>The ferry</em> left at six, as it had every morning since the bridge closed.
        </p>
      </DropCap>,
    );
    expect(words()).toBe("The ferry");
    expect(screen.getByText(/left at six/)).toBe(cap());
  });
});
