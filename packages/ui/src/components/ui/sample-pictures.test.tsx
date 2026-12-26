import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type Picture, SamplePicture, type SampleScene } from "./sample-pictures.js";

const scenes: readonly SampleScene[] = [
  "hills",
  "harbour",
  "studio",
  "table",
  "street",
  "workshop",
  "room",
  "portrait",
  "object",
  "stage",
  "dish",
  "dining-room",
  "gym",
  "treatment-room",
  "classroom",
  "facade",
  "plan",
  "site",
  "instrument",
  "machine",
];

const root = (container: Element) => container.querySelector("svg") as SVGSVGElement;

describe("SamplePicture", () => {
  it("is an image with a sentence of its own for each scene", async () => {
    const { container } = render(
      scenes.map((scene) => <SamplePicture key={scene} scene={scene} />),
    );
    const names = screen.getAllByRole("img").map((image) => image.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(20);
    await expectNoA11yViolations(container);
  });

  it("takes another label, and is hidden with an empty one", () => {
    const { container, rerender } = render(<SamplePicture scene="hills" label="Our valley" />);
    expect(screen.getByRole("img", { name: "Our valley" })).toBeTruthy();
    rerender(<SamplePicture scene="hills" label="" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(root(container).getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("text")).toBeNull();
  });

  it("takes a label whose lines are the same in a wireframe", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const word = "a".repeat(24);
    const { container } = render(<SamplePicture scene="hills" label={`${word} ${word}`} />);
    expect(container.querySelectorAll("tspan")).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("gives each picture gradients of its own, and uses no other", () => {
    const { container } = render(
      <>
        <SamplePicture scene="room" />
        <SamplePicture scene="room" />
      </>,
    );
    const pictures = Array.from(container.querySelectorAll("[data-slot=sample-picture]"));
    const ids = pictures.map((picture) =>
      Array.from(picture.querySelectorAll("defs > *"), ({ id }) => id),
    );
    expect(new Set(ids.flat()).size).toBe(8);
    for (const [i, picture] of pictures.entries()) {
      const used = Array.from(picture.innerHTML.matchAll(/url\(#([^)]+)\)/g), ([, id]) => id);
      expect(used.length).toBeGreaterThan(0);
      for (const id of used) expect(ids[i]).toContain(id);
      for (const id of ids[i] ?? []) expect(id).toMatch(/^[\w-]+$/);
    }
  });

  it("follows the mode unless a light is asked for", () => {
    const dusk = (container: Element) =>
      root(container).style.getPropertyValue("--glowyx-picture-dusk");
    const { container, rerender } = render(<SamplePicture scene="street" />);
    expect(dusk(container)).toBe("var(--glow-dark, 0)");
    rerender(<SamplePicture scene="street" light="day" />);
    expect(dusk(container)).toBe("0");
    rerender(<SamplePicture scene="street" light="dusk" />);
    expect(dusk(container)).toBe("1");
  });

  it("fills its box and keeps the part that focus names", () => {
    const { container, rerender } = render(<SamplePicture scene="stage" />);
    const crop = () => container.querySelector("[viewBox]")?.getAttribute("preserveAspectRatio");
    expect(crop()).toBe("xMidYMid slice");
    rerender(<SamplePicture scene="stage" focus="start" />);
    expect(crop()).toBe("xMinYMid slice");
    rerender(<SamplePicture scene="stage" focus="end" />);
    expect(crop()).toBe("xMaxYMid slice");
  });

  it("draws the hills for a scene it doesn't know", () => {
    render(<SamplePicture scene={"moon" as SampleScene} />);
    expect(screen.getByRole("img", { name: /^Hills/ })).toBeTruthy();
  });

  it("puts className last, keeps the caller's style and hands on the ref", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <SamplePicture
        ref={ref}
        scene="object"
        className="aspect-square h-24"
        style={{ opacity: 0.5 }}
      />,
    );
    expect(ref.current?.getAttribute("class")).toContain("aspect-square h-24");
    expect(ref.current?.getAttribute("class")).not.toMatch(/aspect-3|h-full/);
    expect(ref.current?.style.opacity).toBe("0.5");
  });

  it("draws another arrangement for another seed, and the same for the same", () => {
    const drawing = (scene: SampleScene, seed?: number | string) => {
      const { container, unmount } = render(<SamplePicture scene={scene} seed={seed} />);
      // Without its gradients' names, which are another picture's each time.
      const text = container.querySelector("[data-slot=sample-picture-drawing]")?.innerHTML ?? "";
      unmount();
      return text.replace(/glowyx-picture-[\w-]+?-(sky|halo|shadow|ray)/g, "$1");
    };
    for (const scene of ["dish", "facade", "object"] as const) {
      expect(new Set([1, 2, 3, 4, 5, 6].map((seed) => drawing(scene, seed))).size).toBe(6);
      expect(drawing(scene)).toBe(drawing(scene, 1));
      expect(drawing(scene, 7)).toBe(drawing(scene, 1));
      expect(drawing(scene, 0)).toBe(drawing(scene, 6));
      expect(drawing(scene, "lemon-tart")).toBe(drawing(scene, "lemon-tart"));
      expect(drawing(scene, Number.NaN)).toBe(drawing(scene, 1));
    }
    expect(drawing("hills", 3)).toBe(drawing("hills"));
  });

  it("is the same from a server as in the browser", () => {
    const pictures = scenes.map((scene) => <SamplePicture key={scene} scene={scene} />);
    const errors: unknown[] = [];
    const container = document.createElement("div");
    container.innerHTML = renderToString(pictures);
    render(pictures, {
      container,
      hydrate: true,
      onRecoverableError: (error: unknown) => errors.push(error),
    });
    expect(errors).toEqual([]);
  });
});

it("Picture is a photograph or a scene, told apart by `scene`", () => {
  const draw = (picture: Picture) =>
    picture.scene ? picture.scene : `${picture.src} ${picture.width}`;
  expect(draw({ scene: "table", alt: "" })).toBe("table");
  expect(draw({ src: "/a.jpg", alt: "", width: 600, height: 400 })).toBe("/a.jpg 600");
});
