// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { CardTitle, Spinner } from "glowyx-ui";
import { afterEach, describe, expect, it } from "vitest";
import { readRepo } from "../content/repo";
import { drawnGuide } from "../site/drawn-guide.test-util";

afterEach(cleanup);

// What the page says of axe is held by packages/ui/e2e/pieces, of contrast by the library's tests of its
// themes, and of reduced motion by the tests of the effects.
describe("Accessibility", () => {
  it("claims no conformance", async () => {
    const { text } = await drawnGuide("accessibility");
    expect(text).toContain("No outside body has checked us");
    expect(text).not.toMatch(/conforms|compliant|certified/i);
  });

  it("names a box that the bug report has", () => {
    expect(readRepo(".github/ISSUE_TEMPLATE/bug_report.yml")).toContain(
      "This is an accessibility problem",
    );
  });

  it("is right that a card's title is no heading until you say so", () => {
    render(
      <>
        <CardTitle>Plain</CardTitle>
        <CardTitle render={<h2 />}>Heading</CardTitle>
      </>,
    );
    expect(screen.getByText("Plain").tagName).toBe("DIV");
    expect(screen.getByText("Heading").tagName).toBe("H2");
  });

  // Once somebody cures this, its line on the page goes.
  it("is right that a spinner there from the start has its words in it already", () => {
    render(<Spinner />);
    expect(screen.getByRole("status").textContent).not.toBe("");
  });
});
