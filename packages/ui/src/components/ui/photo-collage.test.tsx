import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PhotoCollage, type PhotoCollageItem } from "./photo-collage.js";

const photos: PhotoCollageItem[] = ["harbour", "lighthouse", "dunes", "pier", "gulls", "rocks"].map(
  (name) => ({ src: `/${name}.jpg`, alt: `The ${name}`, width: 1200, height: 800 }),
);
const items = () => screen.getAllByRole("listitem");
const list = () => screen.getByRole("list", { name: "Photos" });
const more = () => document.querySelector("[data-slot=photo-collage-more]");

describe("how many", () => {
  it("shows four of six, and says that there are two more", () => {
    render(<PhotoCollage photos={photos} />);
    expect(items()).toHaveLength(4);
    expect(more()).toHaveTextContent("+2");
    expect(items()[3]).toHaveTextContent("and 2 more photos");
  });

  it("counts those that it wasn't given", () => {
    render(<PhotoCollage photos={photos.slice(0, 4)} total={31} max={3} />);
    expect(items()).toHaveLength(3);
    expect(more()).toHaveTextContent("+28");
  });

  it("isn't misled by a total that is too small", () => {
    render(<PhotoCollage photos={photos.slice(0, 4)} total={2} />);
    expect(items()).toHaveLength(4);
    expect(more()).toBeNull();
  });

  it("shows from two to five", () => {
    const { rerender } = render(<PhotoCollage photos={photos} max={1} />);
    expect(items()).toHaveLength(2);
    rerender(<PhotoCollage photos={photos} max={9} />);
    expect(items()).toHaveLength(5);
    expect(items()[4]).toHaveTextContent("and 1 more photo");
    rerender(<PhotoCollage photos={photos} max={Number.NaN} />);
    expect(items()).toHaveLength(4);
  });

  it("draws nothing without any", () => {
    const { container } = render(<PhotoCollage photos={[]} lightbox />);
    expect(container).toBeEmptyDOMElement();
  });

  it("gives one photo its own shape, within limits", () => {
    const one = (width: number, height: number) => [{ src: "/a.jpg", alt: "A", width, height }];
    const { rerender } = render(<PhotoCollage photos={one(1200, 800)} />);
    expect(list().style.aspectRatio).toMatch(/^1\.5/);
    rerender(<PhotoCollage photos={one(900, 2000)} />);
    expect(list().style.aspectRatio).toMatch(/^0\.8/);
    rerender(<PhotoCollage photos={one(4000, 500)} />);
    expect(list().style.aspectRatio).toMatch(/^2/);
    rerender(<PhotoCollage photos={[{ src: "/a.jpg", alt: "A" }]} />);
    expect(list().style.aspectRatio).toBe("");
  });
});

describe("pressing", () => {
  it("has nothing to press unless something happens then", () => {
    render(<PhotoCollage photos={photos} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("tells which one was pressed, and names the last one with the rest", () => {
    const onPhotoClick = vi.fn();
    render(<PhotoCollage photos={photos} onPhotoClick={onPhotoClick} />);
    fireEvent.click(screen.getByRole("button", { name: "The lighthouse" }));
    expect(onPhotoClick).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByRole("button", { name: "The pier and 2 more photos" }));
    expect(onPhotoClick).toHaveBeenLastCalledWith(3);
  });

  it("opens all of them large, and tells too", async () => {
    const onPhotoClick = vi.fn();
    render(<PhotoCollage photos={photos} lightbox onPhotoClick={onPhotoClick} label="Saltmere" />);
    const last = screen.getByRole("link", { name: "The pier and 2 more photos" });
    expect(last).toHaveAttribute("href", "/pier.jpg");
    fireEvent.click(last);
    const dialog = screen.getByRole("dialog", { name: "Saltmere" });
    expect(dialog).toHaveTextContent("4 of 6");
    expect(onPhotoClick).toHaveBeenCalledExactlyOnceWith(3);
    await waitFor(() => expect(dialog).toHaveFocus());
    await act(async () => fireEvent.keyDown(dialog, { key: "Escape" }));
    await waitFor(() => expect(last).toHaveFocus());
  });

  it("hands on what the lightbox shall have", () => {
    render(<PhotoCollage photos={photos} lightbox={{ thumbnails: "below", actions: [] }} />);
    fireEvent.click(screen.getByRole("link", { name: "The dunes" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByRole("group", { name: "Thumbnails" })).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Zoom in" })).toBeNull();
  });
});

describe("a photo", () => {
  it("shows how far its upload is, until it is done", () => {
    const uploading = (progress: number | null) =>
      photos.slice(0, 2).map((photo, i) => (i ? photo : { ...photo, progress }));
    const { rerender } = render(<PhotoCollage photos={uploading(40)} />);
    const ring = screen.getByRole("progressbar", { name: "Uploading The harbour" });
    expect(ring).toHaveAttribute("aria-valuenow", "40");
    rerender(<PhotoCollage photos={uploading(null)} />);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
    for (const done of [100, 100.4]) {
      rerender(<PhotoCollage photos={uploading(done)} />);
      expect(screen.queryByRole("progressbar")).toBeNull();
    }
  });

  it("draws the small version, and the still picture of a video", () => {
    const [first, second] = photos as [PhotoCollageItem, PhotoCollageItem];
    render(
      <PhotoCollage
        photos={[
          { ...first, thumbnail: "/small.jpg" },
          { ...second, type: "video", src: "/film.mp4", poster: "/still.jpg" },
        ]}
      />,
    );
    const drawn = screen.getAllByRole("img").map((image) => image.getAttribute("src"));
    expect(drawn).toEqual(["/small.jpg", "/still.jpg"]);
    expect(document.querySelectorAll("[data-slot=photo-collage-video]")).toHaveLength(1);
  });

  it("draws nothing under the sign of a video that has no still picture", () => {
    render(<PhotoCollage photos={[{ type: "video", src: "/film.mp4", alt: "Waves" }]} />);
    expect(screen.getByRole("img", { name: "Waves" })).toBeInTheDocument();
    expect(document.querySelectorAll("svg")).toHaveLength(1);
  });

  it("keeps its place when it is broken", async () => {
    render(<PhotoCollage photos={photos.slice(0, 3)} />);
    fireEvent.error(screen.getByRole("img", { name: "The lighthouse" }));
    await act(async () => {});
    expect(items()).toHaveLength(3);
    expect(within(items()[1] as HTMLElement).getByRole("img")).toHaveAccessibleName(
      "The lighthouse",
    );
  });
});

it("takes a class, a ref, attributes and words of the app's own", () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <PhotoCollage
      ref={ref}
      photos={photos}
      className="own"
      data-testid="collage"
      countLabel={(rest) => `und ${rest} weitere`}
    />,
  );
  expect(ref.current).toBe(screen.getByTestId("collage"));
  expect(ref.current).toHaveClass("own", "@container");
  expect(items()[3]).toHaveTextContent("und 2 weitere");
});

it("is drawn on a server, and has no accessibility violations", async () => {
  expect(renderToString(<PhotoCollage photos={photos} lightbox />)).toContain("/harbour.jpg");
  const { container } = render(
    <PhotoCollage photos={photos.map((photo) => ({ ...photo, progress: 20 }))} lightbox />,
  );
  await expectNoA11yViolations(container);
});
