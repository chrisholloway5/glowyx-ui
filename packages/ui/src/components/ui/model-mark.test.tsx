import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ModelMark, type ModelMarkProps, modelInitials } from "./model-mark.js";

const mark = () => document.querySelector("[data-slot=model-mark]") as HTMLElement;
const html = (props: ModelMarkProps) => renderToStaticMarkup(<ModelMark {...props} />);
const lettersOf = (props: ModelMarkProps) => {
  const { unmount } = render(<ModelMark {...props} />);
  const text = mark().textContent;
  unmount();
  return text;
};

describe("modelInitials", () => {
  it.each([
    ["Nova 3", "N3"],
    ["nova-3-mini", "N3"],
    ["Nova3", "N3"],
    ["acme/nova-3", "N3"],
    ["Nova 3 (preview)", "N3"],
    ["Open Harbour Large", "OH"],
    ["Atlas", "AT"],
    ["Ada's Notes", "AN"],
    ["4o", "4O"],
    ["X", "X"],
    ["Élan", "ÉL"],
    ["E\u0301lan", "E\u0301L"],
    ["通义千问", "通"],
    ["Nova 通", "N通"],
    ["جيس 7b", "ج\u200c7"],
    ["\u{1f680}", "\u{1f680}"],
    ["(beta)", "B"],
    ["???", ""],
    ["  ", ""],
    ["", ""],
    [null, ""],
    [undefined, ""],
  ])("%s gives %s", (name, letters) => {
    expect(modelInitials(name)).toBe(letters);
  });
});

// Its colours and the room its letters have are measured in a browser: e2e/items/model-mark.spec.ts.
describe("ModelMark", () => {
  it("draws the letters, one of them in the smallest", () => {
    expect(lettersOf({ name: "Nova 3" })).toBe("N3");
    expect(lettersOf({ name: "Nova 3", size: "xs" })).toBe("N");
    expect(lettersOf({ name: "Nova 3", initials: "NVA" })).toBe("NVA");
    expect(lettersOf({ name: "Nova 3", initials: "NOVAX" })).toBe("NOVA");
    const family = "\u{1f469}\u{1f3fd}\u200d\u{1f467}\u{1f3fd}";
    expect(lettersOf({ name: `${family}\u{1f680}`, size: "xs" })).toBe(family);
  });

  it("draws a spark without a name", () => {
    render(<ModelMark name={undefined} decorative={false} pattern />);
    expect(mark().textContent).toBe("");
    expect(mark().querySelectorAll("svg")).toHaveLength(1);
    // An image without a name would only be a riddle.
    expect(mark()).toHaveAttribute("aria-hidden", "true");
  });

  it("is always the same for a name, however it is spelled, and differs between names", () => {
    const look = (name: string) => html({ name, pattern: true, tone: "auto", initials: "N3" });
    expect(look("Nova 3")).toBe(look("Nova 3"));
    expect(look("nova-3")).toBe(look(" Nova 3 "));
    expect(look("Nova 3")).not.toBe(look("Nadir 3"));
    // Written down, so that a new version doesn't recolour people's screens.
    const tones = ["Nova 3", "Atlas", "Harbour", "Lumen", "Tern"].map(
      (name) => /data-tone="([^"]*)"/.exec(html({ name, tone: "auto" }))?.[1],
    );
    expect(tones).toMatchInlineSnapshot(`
      [
        "chart-3",
        "chart-5",
        "chart-4",
        "chart-4",
        "chart-2",
      ]
    `);
  });

  it("is passed over by screen readers, and an image when it stands alone", () => {
    const { rerender } = render(<ModelMark name="Nova 3" />);
    expect(mark()).toHaveAttribute("aria-hidden", "true");
    expect(mark()).not.toHaveAttribute("role");
    rerender(<ModelMark name="Nova 3" decorative={false} />);
    expect(screen.getByRole("img", { name: "Nova 3" })).toBe(mark());
    expect(mark()).not.toHaveAttribute("aria-hidden");
  });

  it("takes a drawing of your own in place of the letters", () => {
    render(
      <ModelMark name="Nova 3" shape="hexagon" pattern>
        <img src="data:," alt="" />
      </ModelMark>,
    );
    expect(mark().textContent).toBe("");
    expect(mark().querySelector("img")).toBeInTheDocument();
  });

  it("renders as another element, with the caller's classes last, a ref and any attribute", () => {
    const ref = createRef<HTMLElement>();
    render(<ModelMark ref={ref} name="Nova 3" render={<div />} className="size-20" id="mark" />);
    expect(ref.current).toBe(mark());
    expect(mark().tagName).toBe("DIV");
    expect(mark()).toHaveAttribute("id", "mark");
    expect(mark()).toHaveClass("size-20");
    expect(mark()).not.toHaveClass("size-8");
    expect(mark()).toHaveTextContent("N3");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <ModelMark name="Nova 3" decorative={false} pattern shape="hexagon" />
        <button type="button">
          <ModelMark name="Atlas" /> Atlas
        </button>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
