import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ImageGallery,
  type ImageGalleryItem,
  type ImageGalleryProps,
  ImageGalleryStage,
  ImageGalleryThumbnails,
} from "./image-gallery.js";

const items: ImageGalleryItem[] = [
  { src: "/front.jpg", alt: "The front" },
  { src: "/back.jpg", alt: "The back, with two pockets", label: "Back" },
  { src: "/seam.jpg", alt: "" },
  { src: "/worn.mp4", alt: "Somebody wearing it", type: "video", poster: "/worn.jpg" },
];
const Shirt = (props: Partial<ImageGalleryProps>) => (
  <ImageGallery label="Linen shirt" items={items} {...props} />
);
const tab = (name: string) => screen.getByRole("tab", { name });
const chosen = () => screen.getByRole("tab", { selected: true });
/** The pictures of the stage, by their addresses. */
const stage = () => document.querySelector("[data-slot=image-gallery-stage]") as HTMLElement;
const onView = () =>
  stage().querySelector("[data-slot=carousel-slide][data-current] :is(img, video)");

describe("ImageGallery", () => {
  it("joins each thumbnail to its picture", async () => {
    render(<Shirt />);
    expect(screen.getByRole("region", { name: "Linen shirt" })).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Choose a picture" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((each) => each.getAttribute("aria-label"))).toEqual([
      "The front",
      "Back",
      "Picture 3 of 4",
      "Somebody wearing it, video",
    ]);
    const panel = document.getElementById(tab("Back").getAttribute("aria-controls") ?? "");
    expect(panel).toHaveAttribute("role", "tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tab("Back").id);
    expect(panel).not.toHaveAttribute("aria-roledescription");
    await expectNoA11yViolations(document.body);
  });

  it("moves through the thumbnails with the arrow keys, from one stop of the Tab key", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    render(<Shirt defaultIndex={1} onIndexChange={onIndexChange} />);
    const stops = screen.getAllByRole("tab").filter(({ tabIndex }) => tabIndex === 0);
    expect(stops).toEqual([tab("Back")]);
    act(() => tab("Back").focus());
    expect(onIndexChange).not.toHaveBeenCalled();
    await user.keyboard("{ArrowRight}");
    expect(tab("Picture 3 of 4")).toHaveFocus();
    expect(chosen()).toBe(tab("Picture 3 of 4"));
    expect(onView()).toHaveAttribute("src", "/seam.jpg");
    await user.keyboard("{End}{ArrowRight}");
    expect(chosen()).toBe(tab("The front"));
    await user.keyboard("{ArrowDown}");
    expect(chosen()).toBe(tab("The front"));
    expect(onIndexChange.mock.calls).toEqual([[2], [3], [0]]);
  });

  it("takes the arrows up and down beside the picture", async () => {
    const user = userEvent.setup();
    render(<Shirt thumbnails="start" />);
    const list = screen.getByRole("tablist");
    expect(list).toHaveAttribute("aria-orientation", "vertical");
    // Seen first, so it is the first stop as well.
    expect(list.compareDocumentPosition(stage())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    act(() => tab("The front").focus());
    await user.keyboard("{ArrowDown}");
    expect(chosen()).toBe(tab("Back"));
  });

  it("changes nothing under a passing pointer, and fetches the others then", async () => {
    const user = userEvent.setup();
    render(<Shirt />);
    const loading = () =>
      [...stage().querySelectorAll("img")].map((img) => img.getAttribute("loading"));
    expect(loading()).toEqual(["eager", "lazy", "lazy"]);
    await user.hover(tab("Back"));
    expect(chosen()).toBe(tab("The front"));
    expect(loading()).toEqual(["eager", "eager", "eager"]);
    await user.click(tab("Back"));
    expect(chosen()).toBe(tab("Back"));
  });

  it("goes on with its buttons, and follows an owner", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    const { rerender } = render(<Shirt index={0} onIndexChange={onIndexChange} />);
    await user.click(screen.getByRole("button", { name: "Next picture" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(chosen()).toBe(tab("The front"));
    rerender(<Shirt index={1} onIndexChange={onIndexChange} />);
    expect(chosen()).toBe(tab("Back"));
    expect(onIndexChange).toHaveBeenCalledTimes(1);
  });

  describe("with other items", () => {
    it("keeps a picture that both lists have, wherever it stands", () => {
      const onIndexChange = vi.fn();
      const { rerender } = render(<Shirt defaultIndex={1} onIndexChange={onIndexChange} />);
      rerender(
        <Shirt
          onIndexChange={onIndexChange}
          items={[{ src: "/blue.jpg", alt: "Blue" }, ...items]}
        />,
      );
      expect(chosen()).toBe(tab("Back"));
      expect(onView()).toHaveAttribute("src", "/back.jpg");
      expect(onIndexChange.mock.calls).toEqual([[2]]);
    });

    it("goes back to the first when the picture is gone", () => {
      const onIndexChange = vi.fn();
      const { rerender } = render(<Shirt defaultIndex={2} onIndexChange={onIndexChange} />);
      const blue = ["/a.jpg", "/b.jpg", "/c.jpg"].map((src) => ({ src, alt: src }));
      rerender(<Shirt onIndexChange={onIndexChange} items={blue} />);
      expect(chosen()).toBe(tab("/a.jpg"));
      expect(onIndexChange.mock.calls).toEqual([[0]]);
    });

    it("stays where it is for a new list of the same pictures", () => {
      const { rerender } = render(<Shirt defaultIndex={1} />);
      const before = onView();
      rerender(<Shirt items={items.map((item) => ({ ...item }))} />);
      expect(onView()).toBe(before);
      // More of them at the end leave it alone, too.
      rerender(<Shirt items={[...items, { src: "/more.jpg", alt: "More" }]} />);
      expect(onView()).toBe(before);
      expect(chosen()).toBe(tab("Back"));
    });

    it("begins with the one that was asked for when they come later", () => {
      const { rerender } = render(<Shirt items={[]} defaultIndex={1} />);
      expect(screen.getByRole("img", { name: "No picture" })).toBeInTheDocument();
      expect(screen.queryByRole("tablist")).toBeNull();
      rerender(<Shirt />);
      expect(chosen()).toBe(tab("Back"));
    });

    it("knows two that are the same picture apart", async () => {
      const user = userEvent.setup();
      const twins = [items[0], items[0], items[1]] as ImageGalleryItem[];
      const { rerender } = render(<Shirt items={twins} />);
      await user.click(screen.getAllByRole("tab")[1] as HTMLElement);
      rerender(<Shirt items={[...twins]} />);
      expect(screen.getAllByRole("tab")[1]).toHaveAttribute("aria-selected", "true");
    });
  });

  it("has no thumbnails for a single picture", () => {
    render(<Shirt items={items.slice(0, 1)} />);
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("group", { name: "1 of 1" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "The front" })).toBeInTheDocument();
  });

  it("makes groups of the pictures when the thumbnails are hidden or left out", () => {
    const { rerender } = render(
      <Shirt>
        <ImageGalleryStage />
        <ImageGalleryThumbnails style={{ display: "none" }} />
      </Shirt>,
    );
    expect(screen.queryByRole("tabpanel")).toBeNull();
    expect(screen.getByRole("group", { name: "1 of 4" })).toBeInTheDocument();
    rerender(
      <Shirt>
        <ImageGalleryStage />
      </Shirt>,
    );
    expect(screen.queryByRole("tabpanel")).toBeNull();
    expect(screen.getByText("1 of 4")).toBeInTheDocument();
  });

  it("opens the lightbox at the picture on view, and comes back with the one seen there", async () => {
    const user = userEvent.setup();
    render(<Shirt zoom="lightbox" defaultIndex={1} />);
    const enlarge = screen.getByRole("link", { name: "Enlarge" });
    expect(enlarge).toHaveAttribute("href", "/back.jpg");
    await user.click(enlarge);
    const dialog = await screen.findByRole("dialog", { name: "Linen shirt" });
    expect(within(dialog).getByRole("img", { name: /two pockets/ })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Next" }));
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(chosen()).toBe(tab("Picture 3 of 4"));
    // A video has a button of its own for that.
    await user.click(tab("Somebody wearing it, video"));
    expect(screen.queryByRole("link", { name: "Enlarge" })).toBeNull();
  });

  it("takes a picture that is drawn, on the stage, in the thumbnail and in the lightbox", async () => {
    const drawn = (name: string) => (
      <svg role="img" aria-label={name}>
        <title>{name}</title>
      </svg>
    );
    const user = userEvent.setup();
    render(
      <ImageGallery
        label="Mug"
        zoom="lightbox"
        mobileThumbnails
        items={[
          { src: "#front", alt: "The front", picture: drawn("The front, drawn") },
          { src: "#back", alt: "The back", picture: drawn("The back, drawn") },
        ]}
      />,
    );
    expect(document.querySelectorAll("img")).toHaveLength(0);
    expect(screen.getByRole("img", { name: "The front, drawn" })).toBeInTheDocument();
    // Its button has the name, and the small drawing says nothing a second time.
    const tab = screen.getByRole("tab", { name: "The front" });
    expect(tab.querySelector("[aria-hidden=true] svg")).not.toBeNull();
    await user.click(screen.getByRole("link", { name: "Enlarge" }));
    const large = await screen.findByRole("dialog");
    expect(within(large).getByRole("img", { name: "The front, drawn" })).toBeInTheDocument();
  });

  it("magnifies with the larger file", async () => {
    const user = userEvent.setup();
    const large = [{ src: "/front.jpg", largeSrc: "/front-large.jpg", alt: "The front" }];
    render(<Shirt zoom="lens" items={large} />);
    await user.click(screen.getByRole("button", { name: "Magnify" }));
    expect(stage().querySelector("img[src='/front-large.jpg']")).toBeInTheDocument();
  });

  it("stops a video when another picture comes", async () => {
    const user = userEvent.setup();
    render(<Shirt defaultIndex={3} />);
    const video = onView() as HTMLVideoElement;
    expect(video).toHaveAttribute("preload", "none");
    expect(video.autoplay).toBe(false);
    const pause = vi.spyOn(video, "pause").mockImplementation(() => {});
    Object.defineProperty(video, "paused", { value: false });
    await user.click(tab("Back"));
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it("speaks another language", () => {
    render(
      <Shirt
        zoom="lightbox"
        labels={{
          choose: "Bild wählen",
          picture: (at, count) => `Bild ${at} von ${count}`,
          enlarge: "Vergrößern",
        }}
      />,
    );
    expect(screen.getByRole("tablist", { name: "Bild wählen" })).toBeInTheDocument();
    expect(tab("Bild 3 von 4")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Vergrößern" })).toBeInTheDocument();
  });

  it("gives refs, classes and attributes on, and renders on a server", () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    render(
      <ImageGallery ref={refs[0]} label="Linen shirt" items={items} className="max-w-md" id="shirt">
        <ImageGalleryStage ref={refs[1]} className="p-1">
          <b>New</b>
        </ImageGalleryStage>
        <ImageGalleryThumbnails ref={refs[2]} className="p-2" />
      </ImageGallery>,
    );
    expect(refs[0]?.current).toHaveClass("max-w-md");
    expect(refs[0]?.current).toHaveAttribute("id", "shirt");
    expect(refs[1]?.current).toHaveClass("p-1");
    expect(refs[1]?.current).toContainElement(screen.getByText("New"));
    expect(refs[2]?.current).toHaveAttribute("role", "tablist");
    const html = renderToString(<Shirt defaultIndex={1} />);
    expect(html).toContain("2 of 4");
    expect(html).toContain('aria-selected="true"');
  });
});
