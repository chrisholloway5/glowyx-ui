import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BellToggleIcon,
  CameraToggleIcon,
  CaptionsToggleIcon,
  EyeToggleIcon,
  LocationToggleIcon,
  MicToggleIcon,
  ScreenShareToggleIcon,
  SpeakerToggleIcon,
} from "./slash-toggle-icons.js";

const icons = [
  ["eye", EyeToggleIcon],
  ["mic", MicToggleIcon],
  ["camera", CameraToggleIcon],
  ["bell", BellToggleIcon],
  ["speaker", SpeakerToggleIcon],
  ["screen-share", ScreenShareToggleIcon],
  ["location", LocationToggleIcon],
  ["captions", CaptionsToggleIcon],
] as const;

const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`);

describe.each(icons)("the %s", (name, Icon) => {
  it("has a line over a drawing that is masked by a line of the same course", () => {
    const { container } = render(<Icon />);
    const line = slot(`${name}-toggle-icon-slash`);
    const gap = slot(`${name}-toggle-icon-gap`);
    expect(gap).toHaveAttribute("d", line?.getAttribute("d"));
    expect(gap).toHaveAttribute("class", line?.getAttribute("class"));
    const mask = container.querySelector("mask");
    expect(mask).toContainElement(gap as SVGElement);
    expect(container.querySelector("g[mask]")).toHaveAttribute("mask", `url(#${mask?.id})`);
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<Icon ref={ref} id="mine" className="text-primary" />);
    expect(ref.current).toBe(slot(`${name}-toggle-icon`));
    expect(ref.current).toHaveAttribute("id", "mine");
    expect(ref.current).toHaveClass("text-primary");
    expect(ref.current).toHaveAttribute("aria-hidden", "true");
    rerender(<Icon label="Off" />);
    expect(screen.getByRole("img", { name: "Off" })).toBe(slot(`${name}-toggle-icon`));
  });
});

describe("the slash", () => {
  it("has a mask of its own in each icon", () => {
    const html = renderToString(
      <>
        <MicToggleIcon />
        <MicToggleIcon />
        <CameraToggleIcon />
      </>,
    );
    const ids = Array.from(html.matchAll(/<mask id="([^"]+)"/g), ([, id]) => id);
    expect(new Set(ids).size).toBe(3);
  });

  it("cuts a gap as wide as the line and as much again beside it", () => {
    const { rerender } = render(<MicToggleIcon weight="light" />);
    expect(slot("mic-toggle-icon-gap")).toHaveAttribute("stroke-width", "5");
    rerender(<MicToggleIcon weight="bold" />);
    expect(slot("mic-toggle-icon-gap")).toHaveAttribute("stroke-width", "6");
  });

  it("turns round what the icon follows, but not what `on` says", () => {
    const inverted = "[--glowyx-slash-toggle-icons-off:var(--glowyx-icon-on)]";
    const { rerender } = render(<MicToggleIcon invert />);
    expect(slot("mic-toggle-icon")).toHaveClass(inverted);
    for (const on of [true, false]) {
      rerender(<MicToggleIcon invert on={on} />);
      expect(slot("mic-toggle-icon")).not.toHaveClass(inverted);
    }
  });
});

describe("EyeToggleIcon", () => {
  it("closes to a lid without a line", () => {
    const { container } = render(<EyeToggleIcon lid on={false} />);
    expect(slot("eye-toggle-icon-lashes")).toBeInTheDocument();
    expect(slot("eye-toggle-icon-slash")).toBeNull();
    expect(container.querySelector("mask")).toBeNull();
  });
});

describe("MicToggleIcon", () => {
  it.each([
    [0.25, "inset(75% 0 0)"],
    [1, "inset(0% 0 0)"],
    [3, "inset(0% 0 0)"],
  ])("fills with a loudness of %s", (level, clip) => {
    const html = renderToString(<MicToggleIcon on level={level} />);
    expect(html).toContain(`clip-path:${clip}`);
  });

  it.each([0, -1, Number.NaN])("is empty with a loudness of %s", (level) => {
    const html = renderToString(<MicToggleIcon on level={level} />);
    expect(html).toContain("clip-path:inset(100% 0 0)");
  });

  it("keeps its filling through a silence, so that it falls and rises instead of jumping", () => {
    const { rerender } = render(<MicToggleIcon on level={0.6} />);
    const filling = slot("mic-toggle-icon-level");
    expect(filling).toBeInTheDocument();
    rerender(<MicToggleIcon on level={0} />);
    expect(slot("mic-toggle-icon-level")).toBe(filling);
  });

  it("has no filling without a loudness", () => {
    render(<MicToggleIcon on />);
    expect(slot("mic-toggle-icon-level")).toBeNull();
  });
});
