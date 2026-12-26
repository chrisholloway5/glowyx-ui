import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Logo } from "./logo.js";

const drawings = () => Array.from(document.querySelectorAll("[data-slot=logo-drawing]"));
/** What is drawn, one entry for each drawing in the page. */
const drawn = () =>
  drawings().map(
    (one) =>
      one.querySelector("img")?.getAttribute("src") ??
      one.querySelector("svg")?.dataset.testid ??
      one.textContent,
  );

const four = { full: "/full.svg", fullDark: "/full-d.svg", sign: "/s.svg", signDark: "/s-d.svg" };

// Which of two drawings shows is CSS: e2e/items/logo.spec.ts.
describe("Logo", () => {
  it("has both versions in the page from the server, as one image with one name", async () => {
    const html = renderToString(<Logo label="Tolverby" {...four} />);
    expect(html).toContain("/full.svg");
    expect(html).toContain("/full-d.svg");
    const { container } = render(<Logo label="Tolverby" {...four} />);
    expect(drawn()).toEqual(["/full.svg", "/full-d.svg"]);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Tolverby" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("keeps its name when it shows the sign", () => {
    render(<Logo label="Tolverby" {...four} show="sign" />);
    expect(drawn()).toEqual(["/s.svg", "/s-d.svg"]);
    expect(screen.getByRole("img", { name: "Tolverby" })).toBeInTheDocument();
  });

  it("has only the version of the ground that is named", () => {
    const { rerender } = render(<Logo label="Tolverby" {...four} ground="dark" />);
    expect(drawn()).toEqual(["/full-d.svg"]);
    rerender(<Logo label="Tolverby" {...four} ground="light" />);
    expect(drawn()).toEqual(["/full.svg"]);
  });

  it("uses what there is when not all four are given", () => {
    const { rerender } = render(<Logo label="Tolverby" full="/full.svg" />);
    expect(drawn()).toEqual(["/full.svg"]);
    rerender(<Logo label="Tolverby" full="/full.svg" ground="dark" />);
    expect(drawn()).toEqual(["/full.svg"]);
    rerender(<Logo label="Tolverby" full="/full.svg" fullDark="/full-d.svg" show="sign" />);
    expect(drawn()).toEqual(["/full.svg", "/full-d.svg"]);
    rerender(<Logo label="Tolverby" sign="/s.svg" />);
    expect(drawn()).toEqual(["/s.svg"]);
    rerender(<Logo label="Tolverby" fullDark="/full-d.svg" />);
    expect(drawn()).toEqual(["/full-d.svg"]);
  });

  it("writes the name where a file can't be loaded, and the first letter for the sign", () => {
    const { rerender } = render(<Logo label="Örebro Bikes" {...four} />);
    const [light] = screen.getByRole("img").querySelectorAll("img");
    fireEvent.error(light as HTMLImageElement);
    expect(drawn()).toEqual(["Örebro Bikes", "/full-d.svg"]);
    // Another address is another try.
    rerender(<Logo label="Örebro Bikes" full="/new.svg" />);
    expect(drawn()).toEqual(["/new.svg"]);
    rerender(<Logo label="Örebro Bikes" sign="/gone.svg" show="sign" />);
    fireEvent.error(document.querySelector("img") as HTMLImageElement);
    expect(drawn()).toEqual(["Ö"]);
  });

  it("writes the name when it was given no drawing", () => {
    render(<Logo label="Tolverby" />);
    expect(drawn()).toEqual(["Tolverby"]);
  });

  it("is left out for screen readers beside the same name, and never writes it twice", () => {
    render(<Logo label="Tolverby" full="/full.svg" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.error(document.querySelector("img") as HTMLImageElement);
    expect(drawn()).toEqual([""]);
  });

  it("draws an svg once when it takes the colour of the text, since that suits any ground", () => {
    const { rerender } = render(
      <Logo
        label="Tolverby"
        full={<svg data-testid="light" />}
        fullDark={<svg data-testid="dark" />}
      />,
    );
    expect(drawn()).toEqual(["light", "dark"]);
    rerender(
      <Logo
        label="Tolverby"
        full={<svg data-testid="light" />}
        fullDark={<svg data-testid="dark" />}
        ink="current"
      />,
    );
    expect(drawn()).toEqual(["light"]);
    // A file can't take a colour, so it still needs both.
    rerender(<Logo label="Tolverby" {...four} ink="current" />);
    expect(drawn()).toEqual(["/full.svg", "/full-d.svg"]);
  });

  it("has a height that grows with the text, and passes on what a span takes", () => {
    const ref = createRef<HTMLSpanElement>();
    const { rerender } = render(<Logo ref={ref} label="Tolverby" full="/a.svg" />);
    const height = () => ref.current?.style.getPropertyValue("--glowyx-logo-height");
    expect(height()).toBe("1.75rem");
    rerender(<Logo ref={ref} label="Tolverby" full="/a.svg" size={64} id="mine" className="m-0" />);
    expect(height()).toBe("4rem");
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("m-0");
    expect(ref.current?.className).not.toContain("/4)");
  });
});
