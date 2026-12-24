import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SplitLayout, SplitLayoutAside, SplitLayoutMain } from "./split-layout.js";

const parts = (container: Element) =>
  container.querySelector<HTMLElement>("[data-slot=split-layout-parts]");

describe("SplitLayout", () => {
  it("holds a main part and a named aside, in the order they are written", async () => {
    const { container } = render(
      <SplitLayout side="start">
        <SplitLayoutAside aria-label="Notes">Notes</SplitLayoutAside>
        <SplitLayoutMain>Text</SplitLayoutMain>
      </SplitLayout>,
    );
    expect(screen.getByRole("complementary", { name: "Notes" })).toBeInTheDocument();
    expect(parts(container)?.textContent).toBe("NotesText");
    await expectNoA11yViolations(container);
  });

  it("measures the outer element, which takes className and ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <SplitLayout ref={ref} className="mt-4" id="split">
        <SplitLayoutMain render={<main />}>Text</SplitLayoutMain>
      </SplitLayout>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toHaveClass("@container", "mt-4");
    expect(ref.current).toHaveAttribute("id", "split");
    expect(screen.getByRole("main")).toHaveAttribute("data-slot", "split-layout-main");
  });

  it("writes the width of the aside and the gap as variables", () => {
    const { container, rerender } = render(<SplitLayout asideWidth={60} gap={4} />);
    const style = () => parts(container)?.style;
    expect(style()?.getPropertyValue("--glowyx-split-layout-aside")).toBe(
      "calc(var(--spacing, 0.25rem) * 60)",
    );
    expect(style()?.getPropertyValue("--glowyx-split-layout-gap-base")).toBe(
      "calc(var(--spacing, 0.25rem) * 4)",
    );
    expect(style()?.getPropertyValue("--glowyx-split-layout-gap-lg")).toBe("");
    rerender(<SplitLayout />);
    expect(style()?.getPropertyValue("--glowyx-split-layout-aside")).toBe("20rem");
    expect(style()?.getPropertyValue("--glowyx-split-layout-gap-base")).toBe("2rem");
    expect(style()?.getPropertyValue("--glowyx-split-layout-gap-lg")).toBe("3rem");
  });

  it("is no landmark when the part belongs to the main one", () => {
    render(
      <SplitLayout>
        <SplitLayoutAside render={<div />}>A picture</SplitLayoutAside>
      </SplitLayout>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("gives a sticky aside a box of its own that scrolls, inside the landmark", async () => {
    const { container } = render(
      <SplitLayout>
        <SplitLayoutMain>Text</SplitLayoutMain>
        <SplitLayoutAside sticky aria-label="Your order" className="pt-2">
          Total
        </SplitLayoutAside>
      </SplitLayout>,
    );
    const aside = screen.getByRole("complementary", { name: "Your order" });
    expect(aside).toHaveClass("pt-2");
    expect(aside).toContainElement(screen.getByRole("group", { name: "Your order" }));
    await expectNoA11yViolations(container);
  });

  it("renders on a server", () => {
    expect(
      renderToString(
        <SplitLayout divided equal>
          <SplitLayoutMain>Text</SplitLayoutMain>
          <SplitLayoutAside sticky>Notes</SplitLayoutAside>
        </SplitLayout>,
      ),
    ).toContain("Notes");
  });
});
