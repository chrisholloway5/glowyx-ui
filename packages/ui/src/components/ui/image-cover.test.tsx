import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Heading } from "./heading.js";
import { ImageCover, ImageCoverContent, type ImageCoverProps } from "./image-cover.js";
import { LinkOverlay } from "./link-overlay.js";
import { Text } from "./text.js";

const slot = (container: Element, name: string) => {
  const found = container.querySelector<HTMLElement>(`[data-slot=${name}]`);
  if (!found) throw new Error(`There is no ${name}`);
  return found;
};
const image = (container: Element) => slot(container, "image-picture") as HTMLImageElement;

function Cover(props: ImageCoverProps) {
  return (
    <ImageCover src="/harbour.jpg" {...props}>
      <ImageCoverContent>
        <Heading level={2}>Kelpworth</Heading>
        <Text>Five nights above the harbour</Text>
      </ImageCoverContent>
    </ImageCover>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ImageCover", () => {
  it("lays words over a picture that a screen reader passes over", async () => {
    const { container } = render(<Cover />);
    expect(image(container)).toHaveAttribute("src", "/harbour.jpg");
    expect(image(container)).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Kelpworth" })).toBeInTheDocument();
    // The picture first, so that what comes after it is drawn over it.
    expect(
      slot(container, "image-cover-picture").compareDocumentPosition(
        slot(container, "image-cover-content"),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it("names the picture when it says something of its own", () => {
    render(<Cover alt="A blue boat at the quay" />);
    expect(screen.getByRole("img", { name: "A blue boat at the quay" })).toBeInTheDocument();
  });

  it("hands the img what chooses and cuts its file", () => {
    const { container } = render(
      <Cover
        srcSet="/harbour-800.jpg 800w, /harbour-1600.jpg 1600w"
        sizes="100vw"
        focalPoint={{ x: 0.8, y: 0.25 }}
      />,
    );
    expect(image(container)).toHaveAttribute(
      "srcset",
      "/harbour-800.jpg 800w, /harbour-1600.jpg 1600w",
    );
    expect(image(container)).toHaveAttribute("sizes", "100vw");
    expect(image(container).style.objectPosition).toBe("80% 25%");
  });

  it("waits with the picture until it is near, unless it has priority", () => {
    const { container, rerender } = render(<Cover />);
    expect(image(container)).toHaveAttribute("loading", "lazy");
    rerender(<Cover priority />);
    expect(image(container)).toHaveAttribute("loading", "eager");
  });

  it("takes a picture of your own in place of the address", () => {
    const { container } = render(
      <Cover
        picture={
          <picture data-testid="own">
            <source srcSet="/harbour.avif" type="image/avif" />
            <img src="/harbour.jpg" alt="" />
          </picture>
        }
      />,
    );
    expect(slot(container, "image-cover-picture")).toContainElement(screen.getByTestId("own"));
    expect(container.querySelector("[data-slot=image]")).toBeNull();
  });

  it("keeps the words and draws a placeholder when the picture can't be loaded", () => {
    const { container } = render(<Cover />);
    fireEvent.error(image(container));
    expect(container.querySelector("[data-slot=image]")).toHaveAttribute("data-status", "error");
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading", { name: "Kelpworth" })).toBeInTheDocument();
  });

  it("turns the words and the picture dark or light, and not itself", () => {
    const { container, rerender } = render(<Cover />);
    const cover = slot(container, "image-cover");
    const [picture, scrim] = [
      slot(container, "image-cover-picture"),
      slot(container, "image-cover-scrim"),
    ];
    expect(cover).toHaveAttribute("data-tone", "dark");
    expect(picture).toHaveClass("dark");
    expect(scrim).toHaveClass("dark");
    // Its focus ring lies on the page, so it has to be the page's.
    expect(cover).not.toHaveClass("dark");
    rerender(<Cover tone="light" />);
    expect(picture).toHaveClass("light");
    expect(scrim).toHaveClass("light");
    expect(scrim).not.toHaveClass("dark");
  });

  it("gives a panel the page's own colours unless it is told a tone", () => {
    const { container, rerender } = render(<Cover scrim="panel" />);
    const scrim = slot(container, "image-cover-scrim");
    expect(slot(container, "image-cover")).not.toHaveAttribute("data-tone");
    expect(scrim).not.toHaveClass("dark");
    expect(scrim).not.toHaveClass("light");
    rerender(<Cover scrim="panel" tone="dark" />);
    expect(scrim).toHaveClass("dark");
  });

  it("says its scrim and its placement for a stylesheet of the app", () => {
    const { container, rerender } = render(<Cover />);
    const cover = slot(container, "image-cover");
    expect(cover).toHaveAttribute("data-scrim", "gradient");
    expect(cover).toHaveAttribute("data-placement", "bottom-start");
    rerender(<Cover scrim="blur" placement="center" />);
    expect(cover).toHaveAttribute("data-scrim", "blur");
    expect(cover).toHaveAttribute("data-placement", "center");
  });

  it.each([
    [{}, "1.3333333333333333", ""],
    [{ ratio: "portrait" }, "0.75", ""],
    [{ ratio: 2 }, "2", ""],
    [{ minHeight: "28rem" }, "", "28rem"],
    [{ minHeight: 320 }, "", "320px"],
    [{ minHeight: 320, ratio: "wide" }, `${21 / 9}`, "320px"],
    [{ height: "screen" }, "", ""],
  ] as const)("has a shape or a least height: %j", (props, ratio, height) => {
    const { container } = render(<Cover {...props} />);
    const { style } = slot(container, "image-cover");
    expect(style.getPropertyValue("--glowyx-image-cover-ratio")).toBe(ratio);
    expect(style.getPropertyValue("--glowyx-image-cover-height")).toBe(height);
  });

  it("is one link that its heading names, with other buttons beside it", async () => {
    const { container } = render(
      <ImageCover src="/studio.jpg">
        <button type="button">Save</button>
        <ImageCoverContent>
          <Heading level={3}>
            <LinkOverlay href="/rooms/studio">The studio</LinkOverlay>
          </Heading>
          <Text>For two to six people</Text>
        </ImageCoverContent>
      </ImageCover>,
    );
    expect(slot(container, "image-cover")).toHaveAttribute("data-link-area");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "The studio" })).toHaveAttribute(
      "href",
      "/rooms/studio",
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("passes ref, class, style and attributes to both of its parts", () => {
    const [cover, content] = [createRef<HTMLElement>(), createRef<HTMLDivElement>()];
    render(
      <ImageCover
        ref={cover}
        src="/harbour.jpg"
        render={<section />}
        aria-label="Offer"
        className="max-w-xs"
        style={{ marginTop: 8 }}
      >
        <ImageCoverContent ref={content} id="words" className="gap-1" style={{ padding: 4 }}>
          Kelpworth
        </ImageCoverContent>
      </ImageCover>,
    );
    expect(cover.current).toBe(screen.getByRole("region", { name: "Offer" }));
    expect(cover.current).toHaveClass("max-w-xs");
    expect(cover.current?.style.marginTop).toBe("8px");
    expect(cover.current?.style.getPropertyValue("--glowyx-image-cover-ratio")).toBe(`${4 / 3}`);
    expect(content.current).toHaveAttribute("id", "words");
    expect(content.current).toHaveAttribute("data-slot", "image-cover-content");
    expect(content.current).toHaveClass("gap-1");
    expect(content.current).not.toHaveClass("gap-3");
    expect(content.current?.style.padding).toBe("4px");
  });

  it("says where the words belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<ImageCoverContent>Lost</ImageCoverContent>)).toThrow(
      "ImageCoverContent belongs inside <ImageCover>.",
    );
  });

  it("shows picture and words before a script has run, and is taken over without a word", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = renderToString(<Cover priority zoomOnHover />);
    expect(host.querySelector("img")).not.toHaveClass("opacity-0");
    expect(host).toHaveTextContent("Kelpworth");
    const before = slot(host, "image-cover").className;
    const root = await act(async () => hydrateRoot(host, <Cover priority zoomOnHover />));
    expect(slot(host, "image-cover").className).toBe(before);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });
});
