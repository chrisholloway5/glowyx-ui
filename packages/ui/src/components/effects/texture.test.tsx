import { render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { fibreTile, fleckTile, grainTile } from "../../lib/texture-tiles.js";
import { Texture, type TextureProps } from "./texture.js";

testEffectContract({
  slug: "texture",
  decorative: true,
  render: (props) => <Texture {...props} />,
});

function draw(props: TextureProps = {}) {
  const { container } = render(<Texture {...props} />);
  const root = container.querySelector<HTMLElement>("[data-glowyx-texture]");
  if (!root) throw new Error("No root");
  return root;
}

/** The CSS that comes with it, as a server writes it. */
const cssOf = (props: TextureProps) =>
  /<style[^>]*>([^<]*)</.exec(renderToString(<Texture {...props} />))?.[1] ?? "";

const variants = ["grain", "paper", "linen", "brushed", "speckle", "scanlines"] as const;

describe("Texture", () => {
  it("lies behind the content, and over it when told to", () => {
    expect(draw()).toHaveClass("-z-10", "pointer-events-none", "opacity-3");
    const root = draw({ over: true });
    expect(root).toHaveClass("z-1", "pointer-events-none");
    expect(root).not.toHaveClass("-z-10");
  });

  it.each([
    ["subtle", "opacity-3"],
    ["medium", "opacity-5"],
    ["strong", "opacity-8"],
  ] as const)("is %s as %s, unless a class says otherwise", (strength, opacity) => {
    expect(draw({ strength })).toHaveClass(opacity);
    const root = draw({ strength, className: "opacity-12" });
    expect(root).toHaveClass("opacity-12");
    expect(root).not.toHaveClass(opacity);
  });

  it("is twice as large when coarse", () => {
    const scale = (props: TextureProps) =>
      draw(props).style.getPropertyValue("--glowyx-texture-scale");
    expect([scale({}), scale({ scale: "coarse" })]).toEqual(["1", "2"]);
  });

  it.each(variants)("draws %s without a filter, a blend mode or an animation", (variant) => {
    expect(draw({ variant })).toHaveAttribute("data-variant", variant);
    const css = cssOf({ variant });
    expect(css).toContain(`[data-glowyx-texture][data-variant=${variant}]{`);
    expect(css).not.toMatch(/filter|blend|animation|feTurbulence/);
  });

  it("brings each picture once, and only those that the material needs", () => {
    const pictures = (variant: (typeof variants)[number]) =>
      [grainTile, fibreTile, fleckTile].map((tile) => cssOf({ variant }).split(tile).length - 1);
    expect(Object.fromEntries(variants.map((variant) => [variant, pictures(variant)]))).toEqual({
      grain: [1, 0, 0],
      paper: [1, 1, 0],
      linen: [1, 0, 0],
      brushed: [1, 0, 0],
      speckle: [0, 0, 1],
      scanlines: [0, 0, 0],
    });
  });
});
