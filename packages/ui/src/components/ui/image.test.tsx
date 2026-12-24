import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentPropsWithoutRef, createRef, forwardRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Image } from "./image.js";

/** jsdom loads no pictures, so each test says how far its pictures have come. */
let picture = { complete: false, naturalWidth: 0 };
beforeEach(() => {
  picture = { complete: false, naturalWidth: 0 };
  for (const name of ["complete", "naturalWidth"] as const) {
    vi.spyOn(HTMLImageElement.prototype, name, "get").mockImplementation(
      () => picture[name] as never,
    );
  }
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Stands for a framework's own component, which asks its server for a smaller file. */
const Framework = forwardRef<HTMLImageElement, ComponentPropsWithoutRef<"img">>(function Framework(
  { src, ...props },
  ref,
) {
  // biome-ignore lint/a11y/useAltText: it is among the props.
  return <img ref={ref} {...props} src={`/_resize${src}`} />;
});

const box = () => document.querySelector("[data-slot=image]") as HTMLElement;
const waiting = () => document.querySelector("[data-slot=image-waiting]");
const img = () => document.querySelector("img") as HTMLImageElement;

describe("Image", () => {
  it("is a picture that can be seen in the server's HTML", () => {
    const html = renderToString(<Image src="/boat.jpg" alt="A blue boat" ratio="video" />);
    expect(html).toContain("<img");
    expect(html).toContain('alt="A blue boat"');
    expect(html).not.toContain("opacity-0");
    // Safari and Firefox start to load when they meet the address.
    expect(html.indexOf('loading="lazy"')).toBeLessThan(html.indexOf("src="));
  });

  it("doesn't fade a picture that was there before React", async () => {
    const seen = vi.fn();
    const photo = <Image src="/boat.jpg" alt="A boat" ratio="video" onStatusChange={seen} />;
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = renderToString(photo);
    picture = { complete: true, naturalWidth: 800 };
    const root = await act(async () => hydrateRoot(page, photo));
    expect(box()).toHaveAttribute("data-status", "loaded");
    expect(img().className).not.toMatch(/opacity/);
    expect(waiting()).toBeNull();
    expect(seen.mock.calls).toEqual([["loaded"]]);
    act(() => root.unmount());
    page.remove();
  });

  it("fades in a picture that comes later, and takes the surface away after it", () => {
    render(<Image src="/boat.jpg" alt="A boat" ratio="video" />);
    expect(img()).toHaveClass("opacity-0");
    expect(waiting()).toHaveAttribute("aria-hidden", "true");
    expect(waiting()).not.toHaveClass("opacity-0");
    fireEvent.load(img());
    expect(img()).not.toHaveClass("opacity-0");
    expect(img()).toHaveClass("transition-opacity", "motion-reduce:transition-none");
    expect(waiting()).toHaveClass("opacity-0", "delay-200");
  });

  it("doesn't hide a picture of which a part is painted already", () => {
    picture = { complete: false, naturalWidth: 800 };
    render(<Image src="/boat.jpg" alt="A boat" ratio="video" />);
    expect(img()).not.toHaveClass("opacity-0");
  });

  it("shows a drawing with the picture's name when it fails", () => {
    render(<Image src="/gone.jpg" alt="A blue boat" ratio="video" />);
    fireEvent.error(img());
    expect(box()).toHaveAttribute("data-status", "error");
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "A blue boat" })).toHaveAttribute(
      "data-slot",
      "image-placeholder",
    );
  });

  it("stays silent when decoration fails", () => {
    render(<Image src="/gone.jpg" alt="" ratio="video" />);
    fireEvent.error(img());
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("[data-slot=image-placeholder]")).not.toBeNull();
  });

  it("keeps what is in a fallback of your own within reach, beside the name", () => {
    render(
      <Image
        src="/gone.jpg"
        alt="A blue boat"
        ratio="video"
        fallback={<button type="button">Upload it again</button>}
      />,
    );
    fireEvent.error(img());
    expect(screen.getByRole("img", { name: "A blue boat" })).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Upload it again" })).toBeInTheDocument();
  });

  it("tries the other address once, without the first one's srcSet, and tells of no error", () => {
    const seen = vi.fn();
    render(
      <Image
        src="/gone.jpg"
        srcSet="/gone-2x.jpg 2x"
        fallbackSrc="/boat.jpg"
        alt="A boat"
        ratio="video"
        onStatusChange={seen}
      />,
    );
    expect(img()).toHaveAttribute("srcset", "/gone-2x.jpg 2x");
    fireEvent.error(img());
    expect(img()).toHaveAttribute("src", "/boat.jpg");
    expect(img()).not.toHaveAttribute("srcset");
    expect(seen).not.toHaveBeenCalled();
    fireEvent.error(img());
    expect(document.querySelector("img")).toBeNull();
    expect(seen.mock.calls).toEqual([["error"]]);
  });

  it("isn't caught in a loop by a second address that is the first", () => {
    render(<Image src="/gone.jpg" fallbackSrc="/gone.jpg" alt="A boat" ratio="video" />);
    fireEvent.error(img());
    expect(document.querySelector("img")).toBeNull();
  });

  it("begins anew with a new address after a failure", () => {
    const { rerender } = render(
      <Image src="/gone.jpg" fallbackSrc="/none.jpg" alt="A boat" ratio="video" />,
    );
    fireEvent.error(img());
    fireEvent.error(img());
    rerender(<Image src="/boat.jpg" fallbackSrc="/none.jpg" alt="A boat" ratio="video" />);
    expect(img()).toHaveAttribute("src", "/boat.jpg");
  });

  it.each([[undefined], [null], [""]])("asks for nothing with %j as its address", (src) => {
    const html = renderToString(<Image src={src} alt="A boat" ratio="video" />);
    expect(html).not.toContain("<img");
    render(<Image src={src} alt="A boat" ratio="video" />);
    expect(box()).toHaveAttribute("data-status", "idle");
    expect(screen.getByRole("img", { name: "A boat" })).toBeInTheDocument();
  });

  it("keeps the old picture until the new one is there", () => {
    const { rerender } = render(<Image src="/one.jpg" alt="One" ratio="video" />);
    const element = img();
    fireEvent.load(element);
    rerender(<Image src="/two.jpg" alt="Two" ratio="video" />);
    expect(img()).toBe(element);
    expect(box()).toHaveAttribute("data-status", "loading");
    expect(img()).not.toHaveClass("opacity-0");
    expect(waiting()).toBeNull();
    fireEvent.load(element);
    expect(box()).toHaveAttribute("data-status", "loaded");
  });

  it("holds its room by a ratio, or by a width and a height", () => {
    const { rerender } = render(<Image src="/boat.jpg" alt="" ratio="portrait" />);
    const ratio = () => box().style.getPropertyValue("--glowyx-image-ratio");
    expect(ratio()).toBe("0.75");
    expect(box()).toHaveClass("aspect-(--glowyx-image-ratio)", "w-full");
    rerender(<Image src="/boat.jpg" alt="" width={300} height="200" />);
    expect(ratio()).toBe("1.5");
    expect(box()).toHaveClass("w-(--glowyx-image-width)");
    expect(img()).toHaveAttribute("width", "300");
    rerender(<Image src="/boat.jpg" alt="" shape="circle" width={300} height={200} />);
    expect(ratio()).toBe("1");
    rerender(<Image src="/boat.jpg" alt="" ratio={0} />);
    expect(ratio()).toBe("");
    rerender(
      <Image src="/boat.jpg" alt="" ratio={2} width={300} className="w-full aspect-square" />,
    );
    expect(box()).toHaveClass("w-full", "aspect-square");
    expect(box()).not.toHaveClass("w-(--glowyx-image-width)");
  });

  it("warns when the page will jump, but not when a class gives it a height", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const size = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
    size.mockReturnValue(new DOMRect(0, 0, 400, 160));
    render(<Image src="/boat.jpg" alt="" className="h-40" />);
    expect(warn).not.toHaveBeenCalled();
    size.mockReturnValue(new DOMRect(0, 0, 400, 0));
    render(<Image src="/boat.jpg" alt="" ratio="video" />);
    expect(warn).not.toHaveBeenCalled();
    render(<Image src="/boat.jpg" alt="" />);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain("/boat.jpg");
  });

  it("keeps the focal point in sight", () => {
    render(<Image src="/boat.jpg" alt="" ratio={1} focalPoint={{ x: 0.2, y: 1.4 }} />);
    expect(img().style.objectPosition).toBe("20% 100%");
  });

  it("draws its placeholder as asked", () => {
    const at = (placeholder: Parameters<typeof Image>[0]["placeholder"]) => {
      const { unmount } = render(
        <Image src="/boat.jpg" alt="" ratio={1} placeholder={placeholder} />,
      );
      const html = waiting()?.outerHTML;
      unmount();
      return html;
    };
    expect(at("none")).toBeUndefined();
    expect(at("surface")).toContain("bg-muted");
    expect(at("shimmer")).toContain("data-glowyx-image-shimmer");
    expect(at({ color: "rgb(1, 2, 3)" })).toContain("rgb(1, 2, 3)");
    // A quote in the address may not end the CSS.
    expect(at({ src: "data:image/svg+xml,<svg xmlns='a\"b'/>" })).toContain("blur-xl");
  });

  it("has both pictures for two modes in the HTML, the second without what is the first's alone", () => {
    const ref = createRef<HTMLImageElement>();
    render(
      <Image
        ref={ref}
        id="plan"
        src="/light.svg"
        srcSet="/light-2x.svg 2x"
        darkSrc="/dark.svg"
        alt="How the parts fit"
        ratio="video"
      />,
    );
    const [light, dark] = document.querySelectorAll("img");
    expect(light?.className).toContain(".dark");
    expect(dark?.className).toContain(":not(.dark");
    expect(ref.current).toBe(light);
    expect(light).toHaveAttribute("id", "plan");
    expect(dark).toHaveAttribute("src", "/dark.svg");
    expect(dark).toHaveAttribute("loading", "lazy");
    expect(dark).toHaveAttribute("alt", "How the parts fit");
    expect(dark).not.toHaveAttribute("id");
    expect(dark).not.toHaveAttribute("srcset");
  });

  it("gives everything else to the img, and calls your handlers too", () => {
    const onLoad = vi.fn();
    render(
      <Image
        src="/boat.jpg"
        alt="A boat"
        ratio={1}
        loading="eager"
        fetchPriority="high"
        data-testid="boat"
        onLoad={onLoad}
        className="mt-4"
        imageClassName="object-top"
      />,
    );
    expect(screen.getByTestId("boat")).toBe(img());
    expect(img()).toHaveAttribute("loading", "eager");
    expect(img()).toHaveClass("object-top");
    expect(box()).toHaveClass("mt-4");
    fireEvent.load(img());
    expect(onLoad).toHaveBeenCalledOnce();
    expect(box()).toHaveAttribute("data-status", "loaded");
  });

  it("draws the img with a framework's component, which gets the second address too", () => {
    render(
      <Image
        src="/gone.jpg"
        fallbackSrc="/boat.jpg"
        alt="A boat"
        ratio={1}
        render={<Framework src="/gone.jpg" alt="" />}
      />,
    );
    expect(img()).toHaveAttribute("src", "/_resize/gone.jpg");
    expect(img()).toHaveAttribute("alt", "A boat");
    fireEvent.error(img());
    expect(img()).toHaveAttribute("src", "/_resize/boat.jpg");
  });
});
