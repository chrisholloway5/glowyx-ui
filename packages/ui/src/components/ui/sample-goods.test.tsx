import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SampleGood,
  type SampleGoodName,
  type SampleGoodView,
  ShopPicture,
  sampleGoodNames,
} from "./sample-goods.js";

const views: readonly SampleGoodView[] = ["front", "back", "detail", "in-use", "in-scale"];

const root = (container: Element) => container.querySelector("svg") as SVGSVGElement;
const drawing = (container: Element) =>
  (container.querySelector("[data-slot=sample-good-drawing]") as Element).innerHTML.replace(
    /glowyx-good-[\w-]+?-(?=\w+[")])/g,
    "",
  );

describe("SampleGood", () => {
  it("has sixteen goods, and says which one is seen from where", async () => {
    expect(new Set(sampleGoodNames).size).toBe(16);
    const { container } = render(
      sampleGoodNames.flatMap((good) =>
        views.map((view) => <SampleGood key={`${good} ${view}`} good={good} view={view} />),
      ),
    );
    const names = screen.getAllByRole("img").map((image) => image.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(80);
    expect(names).toContain("Coat, from the back");
    await expectNoA11yViolations(container.querySelector("svg") as Element);
  });

  it("draws something else for each view", () => {
    for (const good of sampleGoodNames) {
      const seen = views.map((view) => {
        const { container, unmount } = render(<SampleGood good={good} view={view} />);
        const markup = drawing(container);
        unmount();
        return markup;
      });
      expect(new Set(seen).size, good).toBe(5);
    }
  });

  it("takes another label, and is hidden with an empty one", () => {
    const { container, rerender } = render(<SampleGood good="coat" label="Rain coat in moss" />);
    expect(screen.getByRole("img", { name: "Rain coat in moss" })).toBeTruthy();
    rerender(<SampleGood good="coat" label="" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(root(container).getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("text")).toBeNull();
  });

  it("shares no id among a hundred, and each uses only its own", () => {
    const { container } = render(
      Array.from({ length: 100 }, (_, i) => (
        <SampleGood
          // biome-ignore lint/suspicious/noArrayIndexKey: a hundred that never move
          key={i}
          good={sampleGoodNames[i % 16] as SampleGoodName}
          view={views[i % 5]}
        />
      )),
    );
    const all = Array.from(container.querySelectorAll("[id]"), ({ id }) => id);
    expect(new Set(all).size).toBe(all.length);
    for (const picture of container.querySelectorAll("[data-slot=sample-good]")) {
      const own = Array.from(picture.querySelectorAll("[id]"), ({ id }) => id);
      const used = new Set(
        Array.from(picture.innerHTML.matchAll(/url\(#([^)]+)\)/g), ([, id]) => id as string),
      );
      expect(used.size).toBeGreaterThan(0);
      for (const id of used) {
        expect(own).toContain(id);
        expect(id).toMatch(/^[\w-]+$/);
      }
    }
  });

  it("changes its colour without a new element", () => {
    const { container, rerender } = render(<SampleGood good="coat" color="olive" />);
    const before = Array.from(container.querySelectorAll("*"));
    const color = () => root(container).style.getPropertyValue("--glowyx-good-color");
    expect(color()).toBe("olive");
    rerender(<SampleGood good="coat" color="navy" />);
    expect(color()).toBe("navy");
    expect(Array.from(container.querySelectorAll("*"))).toEqual(before);
    rerender(<SampleGood good="coat" />);
    expect(color()).toBe("var(--chart-1)");
  });

  it("draws the bowl for a good it doesn't know, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<SampleGood good={"teapot" as SampleGoodName} />);
    rerender(<SampleGood good={"teapot" as SampleGoodName} view="back" />);
    expect(screen.getByRole("img", { name: /^Bowl/ })).toBeTruthy();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"teapot"');
    // What every object has isn't a good either.
    rerender(<SampleGood good={"constructor" as SampleGoodName} />);
    expect(screen.getByRole("img", { name: /^Bowl/ })).toBeTruthy();
    warn.mockRestore();
  });

  it("leaves the ground out, or puts the good on a stand", () => {
    const { container, rerender } = render(<SampleGood good="mug" />);
    const plain = drawing(container);
    rerender(<SampleGood good="mug" ground="scene" />);
    expect(drawing(container)).not.toBe(plain);
    rerender(<SampleGood good="mug" ground="none" />);
    const ground = container.querySelector("[data-slot=sample-good-ground]");
    expect(ground?.getAttribute("class")).toContain("hidden");
  });

  it("fills its box as a photograph does, cut or whole", () => {
    const { container, rerender } = render(<SampleGood good="lamp" />);
    const crop = () => container.querySelector("[viewBox]")?.getAttribute("preserveAspectRatio");
    expect(crop()).toBe("xMidYMid slice");
    rerender(<SampleGood good="lamp" fit="contain" />);
    expect(crop()).toBe("xMidYMid meet");
  });

  it("stands alone at the foot of its box, from the front or the back", () => {
    const { container, rerender } = render(<SampleGood good="lamp" fit="stand" />);
    const drawing = () => container.querySelector("[data-slot=sample-good-alone]");
    expect(drawing()).toHaveAttribute("viewBox", "190 216 522 590");
    expect(drawing()).toHaveAttribute("preserveAspectRatio", "xMidYMax meet");
    expect(container.querySelector("[data-slot=sample-good-ground]")).toHaveClass("hidden");
    // A room can't stand on a board.
    rerender(<SampleGood good="lamp" fit="stand" view="in-use" />);
    expect(container.firstElementChild).toHaveAttribute("data-view", "front");
    rerender(<SampleGood good="lamp" fit="stand" view="back" />);
    expect(container.firstElementChild).toHaveAttribute("data-view", "back");
  });

  it("puts className last, keeps the caller's style and hands on the ref", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <SampleGood ref={ref} good="bag" className="aspect-square h-24" style={{ opacity: 0.5 }} />,
    );
    expect(ref.current?.getAttribute("class")).toContain("aspect-square h-24");
    expect(ref.current?.getAttribute("class")).not.toMatch(/aspect-4|h-full/);
    expect(ref.current?.style.opacity).toBe("0.5");
  });

  it("is the same from a server as in the browser", () => {
    const pictures = sampleGoodNames.map((good, i) => (
      <SampleGood key={good} good={good} view={views[i % 5]} ground={i % 2 ? "scene" : "plain"} />
    ));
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

describe("ShopPicture", () => {
  it("draws a photograph, a scene or a good, each with the alt of the data", () => {
    const { container, rerender } = render(
      <ShopPicture picture={{ src: "/coat.jpg", alt: "The coat", width: 800, height: 1000 }} />,
    );
    const photo = screen.getByRole("img", { name: "The coat" }) as HTMLImageElement;
    expect(photo.tagName).toBe("IMG");
    expect([photo.width, photo.height]).toEqual([800, 1000]);
    rerender(<ShopPicture picture={{ scene: "table", alt: "A laid table" }} />);
    expect(container.querySelector("[data-scene=table]")?.getAttribute("aria-label")).toBe(
      "A laid table",
    );
    rerender(
      <ShopPicture
        picture={{ good: "coat", view: "back", color: "olive", alt: "The coat's back" }}
      />,
    );
    const good = screen.getByRole("img", { name: "The coat's back" });
    expect(good.getAttribute("data-good")).toBe("coat");
    expect(good.getAttribute("data-view")).toBe("back");
    expect(good.style.getPropertyValue("--glowyx-good-color")).toBe("olive");
  });

  it("gives all three the same box and the same props", () => {
    const pictures = [
      { src: "/a.jpg", alt: "a", width: 1, height: 1 },
      { scene: "hills", alt: "b" },
      { good: "bowl", alt: "c" },
    ] as const;
    render(
      pictures.map((picture) => (
        <ShopPicture
          key={picture.alt}
          picture={picture}
          fit="contain"
          loading="lazy"
          sizes="50vw"
          data-place="card"
          className="rounded-lg"
        />
      )),
    );
    const drawn = screen.getAllByRole("img");
    expect(drawn).toHaveLength(3);
    for (const element of drawn) {
      expect(element.getAttribute("data-slot")).toBe("shop-picture");
      expect(element.getAttribute("data-place")).toBe("card");
      const classes = element.getAttribute("class");
      expect(classes).toContain("aspect-4/5");
      expect(classes).toContain("rounded-lg");
    }
    expect(drawn[0]?.getAttribute("class")).toContain("object-contain");
    expect(drawn[0]?.getAttribute("loading")).toBe("lazy");
    // What only a photograph has isn't left on a drawing.
    for (const element of drawn.slice(1)) {
      expect(element.hasAttribute("loading")).toBe(false);
      expect(element.hasAttribute("sizes")).toBe(false);
    }
  });

  it("is hidden when the text beside it says the same", () => {
    const { container } = render(
      <>
        <ShopPicture alt="" picture={{ good: "bowl", alt: "Bowl" }} />
        <ShopPicture alt="" picture={{ scene: "hills", alt: "Hills" }} />
        <ShopPicture alt="" picture={{ src: "/a.jpg", alt: "A", width: 1, height: 1 }} />
      </>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
  });
});
