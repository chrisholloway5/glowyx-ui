import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { VolumeIcon, type VolumeIconProps } from "./volume-icon.js";

const icon = () => document.querySelector("[data-slot=volume-icon]") as SVGSVGElement;
const shows = (part: Element) => !part.classList.contains("opacity-0");
/** How many waves or bars show. */
const marks = () =>
  Array.from(icon().querySelectorAll("[data-slot=volume-icon-mark]")).filter(shows).length;
const cross = () => shows(icon().querySelector("[data-slot=volume-icon-cross]") as Element);

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("VolumeIcon", () => {
  it.each<[VolumeIconProps, number]>([
    [{}, 2],
    [{ level: 0 }, 0],
    [{ level: 0.01 }, 1],
    [{ level: 0.5 }, 1],
    [{ level: 0.505 }, 2],
    [{ level: 1 }, 2],
    [{ kind: "bars", level: 0 }, 0],
    [{ kind: "bars", level: 0.3 }, 1],
    [{ kind: "bars", level: 0.5 }, 2],
    [{ kind: "bars", level: 0.7 }, 3],
  ])("draws %o on the server with %i beside the speaker", (props, count) => {
    document.body.innerHTML = renderToString(<VolumeIcon {...props} />);
    expect(marks()).toBe(count);
    expect(cross()).toBe(false);
  });

  it("shows a cross when muted and the old waves afterwards, and nothing of it at 0", () => {
    const { rerender } = render(<VolumeIcon level={0.8} muted />);
    expect([marks(), cross()]).toEqual([0, true]);
    expect(icon()).toHaveAttribute("data-muted");
    rerender(<VolumeIcon level={0.8} />);
    expect([marks(), cross()]).toEqual([2, false]);
    rerender(<VolumeIcon level={0} />);
    expect([marks(), cross()]).toEqual([0, false]);
    expect(icon()).not.toHaveAttribute("data-muted");
  });

  it("doesn't flicker while the level trembles round a border", () => {
    const { rerender } = render(<VolumeIcon level={0.2} />);
    const seen = [0.49, 0.51, 0.49, 0.5, 0.52, 0.51, 0.49, 0.5, 0.48, 0.51].map((level) => {
      rerender(<VolumeIcon level={level} />);
      return marks();
    });
    expect(seen).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 1, 1]);
  });

  it("goes over every border in one step, and counts anew for another kind", () => {
    const { rerender } = render(<VolumeIcon kind="bars" level={0} />);
    rerender(<VolumeIcon kind="bars" level={1} />);
    expect(marks()).toBe(3);
    rerender(<VolumeIcon level={0.4} />);
    expect(marks()).toBe(1);
    rerender(<VolumeIcon level={0} />);
    expect(marks()).toBe(0);
  });

  it.each([
    [Number.NaN, 0],
    [-3, 0],
    [7, 2],
    [null as never, 0],
  ])("is safe with a level of %s", (level, count) => {
    render(<VolumeIcon level={level} />);
    expect(marks()).toBe(count);
  });

  it("is hidden without a label, and passes props and a ref to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<VolumeIcon ref={ref} id="volume" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "volume");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).not.toHaveAttribute("data-off");
    rerender(<VolumeIcon label="Muted" muted />);
    expect(icon()).toHaveAccessibleName("Muted");
  });
});
