import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createElement, Fragment } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents, referenceTo } from "../../../test/from-server.js";
import { PhotoGrid, PhotoGridItem, type PhotoGridPhoto } from "./photo-grid.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const photos: PhotoGridPhoto[] = [
  { src: "/pier.jpg", alt: "The pier", width: 1500, height: 1000, caption: "At noon" },
  { src: "/tower.jpg", alt: "The tower", width: 300, height: 3000 },
  { src: "/gull.jpg", alt: "", caption: "Too quick for me" },
  { src: "/bay.jpg", alt: "The bay", width: 9000, height: 900 },
  { src: "/hut.jpg", alt: "The hut", width: 1000, height: 1250 },
];

const list = () => screen.getByRole("list");
const items = () => within(list()).getAllByRole("listitem");
const checks = () => screen.getAllByRole("checkbox");
const check = (name: string) => screen.getByRole("checkbox", { name });
const chosen = () =>
  checks()
    .filter((box) => box.getAttribute("aria-checked") === "true")
    .map((box) => box.getAttribute("aria-label")?.replace("Select ", ""));
const ratios = () =>
  items().map((item) => item.style.getPropertyValue("--glowyx-photo-grid-ratio"));

/** A press on the photo's checkbox with Shift held, as a mouse does it. */
function pressWithShift(box: HTMLElement) {
  fireEvent.pointerDown(box, { shiftKey: true });
  fireEvent.click(box, { shiftKey: true });
}

const drawn = vi.fn();
const counted = (photo: PhotoGridPhoto) => {
  drawn(photo.src);
  return <img src={photo.src} alt={photo.alt} />;
};

function Own({ photo }: { photo: PhotoGridPhoto }) {
  return (
    <PhotoGridItem photo={photo}>
      <button type="button">More</button>
    </PhotoGridItem>
  );
}

const Hidden = () => <PhotoGridItem photo={photos[0] as PhotoGridPhoto} />;

describe("PhotoGrid", () => {
  it("is a named list of photos in their order", async () => {
    const { container } = render(<PhotoGrid photos={photos} label="A week at the sea" />);
    expect(list()).toHaveAccessibleName("A week at the sea");
    expect(items()).toHaveLength(5);
    expect([...container.querySelectorAll("img")].map((img) => img.getAttribute("src"))).toEqual(
      photos.map(({ src }) => src),
    );
    // Nothing to press, and no captions, unless it is asked for.
    expect(container.querySelector("a, button, [role=checkbox]")).toBeNull();
    expect(container).not.toHaveTextContent("At noon");
    await expectNoA11yViolations(container);
  });

  it("gives each its shape before anything is loaded, but no tower and no strip", () => {
    const { rerender } = render(<PhotoGrid photos={photos} />);
    expect(ratios()).toEqual(["1.5", "0.5625", "1.5", "5", "0.8"]);
    rerender(<PhotoGrid photos={photos} layout="squares" />);
    expect(ratios()).toEqual(["1", "1", "1", "1", "1"]);
    rerender(
      <PhotoGrid photos={[{ src: "/a.jpg", alt: "", width: 0, height: 10 }]} rowHeight={100} />,
    );
    expect(ratios()).toEqual(["1.5"]);
  });

  it("draws nothing without photos", () => {
    const { container, rerender } = render(<PhotoGrid photos={[]} lightbox selectable />);
    expect(container).toBeEmptyDOMElement();
    rerender(<PhotoGrid />);
    expect(container).toBeEmptyDOMElement();
  });

  it("asks for a file that is large enough, and for the first ones at once", () => {
    const srcSet = "/pier-400.jpg 400w, /pier-1500.jpg 1500w";
    const some = photos.map((photo) => ({ ...photo, srcSet, thumbnail: "/small.jpg" }));
    const { container, rerender } = render(
      <PhotoGrid photos={some} eager={2} rowHeight={{ base: 100, md: 200 }} />,
    );
    const imgs = () => [...container.querySelectorAll("img")];
    expect(imgs().map((img) => img.getAttribute("loading"))).toEqual([
      "eager",
      "eager",
      "lazy",
      "lazy",
      "lazy",
    ]);
    expect(imgs()[0]).toHaveAttribute("src", "/small.jpg");
    expect(imgs()[0]).toHaveAttribute("srcset", srcSet);
    // Half as large again as the row, times 1.3 for a row that has grown.
    expect(imgs()[0]).toHaveAttribute("sizes", "min(100vw, 390px)");
    rerender(<PhotoGrid photos={some} layout="squares" rowHeight={100} />);
    expect(imgs()[0]).toHaveAttribute("sizes", "min(34vw, 130px)");
  });

  it("draws the still of a video, with a sign on it", () => {
    const film = { src: "/waves.mp4", alt: "Waves", type: "video", poster: "/waves.jpg" } as const;
    const { container } = render(<PhotoGrid photos={[film]} />);
    expect(screen.getByRole("img", { name: "Waves" })).toHaveAttribute("src", "/waves.jpg");
    expect(container.querySelector("[data-slot=photo-grid-video]")).toBeInTheDocument();
  });

  it("puts the captions below, or on the photo", () => {
    const { container, rerender } = render(<PhotoGrid photos={photos} caption="below" />);
    const captions = () => [...container.querySelectorAll("[data-slot=photo-grid-caption]")];
    expect(captions().map(({ textContent }) => textContent)).toEqual([
      "At noon",
      "Too quick for me",
    ]);
    expect(captions()[0]?.closest("[data-slot=photo-grid-frame]")).toBeNull();
    // Nobody could bring it out where there is nothing to press.
    rerender(<PhotoGrid photos={photos} caption="overlay" />);
    expect(captions()[0]?.closest("[data-slot=photo-grid-frame]")).not.toBeNull();
    expect(captions()[0]).not.toHaveClass("opacity-0");
    rerender(<PhotoGrid photos={photos} caption="overlay" onPhotoClick={() => {}} />);
    expect(captions()[0]).toHaveClass("opacity-0");
  });

  describe("pressing", () => {
    it("tells which photo, and names one without words by its number", async () => {
      const onPhotoClick = vi.fn();
      const { container } = render(<PhotoGrid photos={photos} onPhotoClick={onPhotoClick} />);
      await userEvent.click(screen.getByRole("button", { name: "The bay" }));
      await userEvent.click(screen.getByRole("button", { name: "Photo 3" }));
      expect(onPhotoClick.mock.calls.map(([index]) => index)).toEqual([3, 2]);
      await expectNoA11yViolations(container);
    });

    it("leads where a photo has an address, but runs no script", async () => {
      const onPhotoClick = vi.fn((_index: number, event: { preventDefault: () => void }) =>
        event.preventDefault(),
      );
      const linked = [
        { src: "/a.jpg", alt: "The pier", href: "/photos/pier" },
        // biome-ignore lint/suspicious/noExplicitAny: an address from a stranger
        { src: "/b.jpg", alt: "The trap", href: "javascript:alert(1)" as any },
      ];
      const { rerender } = render(<PhotoGrid photos={linked} />);
      expect(screen.getByRole("link", { name: "The pier" })).toHaveAttribute(
        "href",
        "/photos/pier",
      );
      expect(screen.getAllByRole("link")).toHaveLength(1);
      rerender(<PhotoGrid photos={linked} onPhotoClick={onPhotoClick} />);
      const link = screen.getByRole("link", { name: "The pier" });
      fireEvent.click(link);
      expect(onPhotoClick).toHaveBeenCalledExactlyOnceWith(0, expect.anything());
      // The browser opens a new tab.
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link, { ctrlKey: true });
      expect(onPhotoClick).toHaveBeenCalledOnce();
    });

    it("opens the photos large", async () => {
      const onPhotoClick = vi.fn();
      render(
        <PhotoGrid
          photos={photos}
          label="A week at the sea"
          lightbox={{ labels: { close: "Shut" } }}
          onPhotoClick={onPhotoClick}
        />,
      );
      const link = screen.getByRole("link", { name: "The bay" });
      expect(link).toHaveAttribute("href", "/bay.jpg");
      await userEvent.click(link);
      const dialog = await screen.findByRole("dialog", { name: "A week at the sea" });
      expect(within(dialog).getByRole("img", { name: "The bay" })).toBeInTheDocument();
      expect(within(dialog).getByRole("button", { name: "Shut" })).toBeInTheDocument();
      expect(onPhotoClick).toHaveBeenCalledExactlyOnceWith(3, expect.anything());
    });
  });

  describe("selecting", () => {
    it("has a named checkbox for each, and tells all that are selected", async () => {
      const onValueChange = vi.fn();
      const { container } = render(
        <PhotoGrid
          photos={photos}
          selectable
          defaultValue={["/hut.jpg"]}
          onValueChange={onValueChange}
        />,
      );
      expect(checks()).toHaveLength(5);
      expect(chosen()).toEqual(["The hut"]);
      await userEvent.click(check("Select Photo 3"));
      expect(chosen()).toEqual(["Photo 3", "The hut"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["/hut.jpg", "/gull.jpg"]);
      expect(items()[2]).toHaveAttribute("data-selected");
      await userEvent.click(check("Select The hut"));
      expect(onValueChange).toHaveBeenLastCalledWith(["/gull.jpg"]);
      expect(items()[4]).not.toHaveAttribute("data-selected");
      await expectNoA11yViolations(container);
    });

    it("says how many there are, once the hand rests", async () => {
      vi.useFakeTimers();
      render(<PhotoGrid photos={photos} selectable />);
      fireEvent.click(check("Select The pier"));
      act(() => vi.advanceTimersByTime(200));
      fireEvent.click(check("Select The bay"));
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByRole("status")).toHaveTextContent("2 photos selected");
    });

    it("selects a run with Shift, and takes one back", async () => {
      render(<PhotoGrid photos={photos} selectable />);
      await userEvent.click(check("Select The hut"));
      pressWithShift(check("Select The tower"));
      expect(chosen()).toEqual(["The tower", "Photo 3", "The bay", "The hut"]);
      // From the one that was pressed last.
      pressWithShift(check("Select The bay"));
      expect(chosen()).toEqual(["The hut"]);
      await userEvent.click(check("Select The pier"));
      expect(chosen()).toEqual(["The pier", "The hut"]);
    });

    it("does so with the keys too", async () => {
      render(<PhotoGrid photos={photos} selectable />);
      check("Select The pier").focus();
      await userEvent.keyboard(" ");
      check("Select Photo 3").focus();
      await userEvent.keyboard("{Shift>} {/Shift}");
      expect(chosen()).toEqual(["The pier", "The tower", "Photo 3"]);
    });

    it("shows what whoever holds the value says, and keeps what isn't here", async () => {
      const onValueChange = vi.fn();
      const grid = (value: string[]) => (
        <PhotoGrid
          photos={photos.map((photo, at) => ({ ...photo, id: `p${at}` }))}
          selectable
          value={value}
          onValueChange={onValueChange}
        />
      );
      const { rerender } = render(grid(["elsewhere", "p1"]));
      await userEvent.click(check("Select The bay"));
      expect(onValueChange).toHaveBeenLastCalledWith(["elsewhere", "p1", "p3"]);
      expect(chosen()).toEqual(["The tower"]);
      rerender(grid([]));
      expect(chosen()).toEqual([]);
    });

    it("goes with a form, and starts again with it", async () => {
      render(
        <form data-testid="form">
          <PhotoGrid photos={photos} selectable name="photo" defaultValue={["/bay.jpg"]} />
          <button type="reset">Reset</button>
        </form>,
      );
      const sent = () => new FormData(screen.getByTestId("form")).getAll("photo");
      await userEvent.click(check("Select The pier"));
      expect(sent()).toEqual(["/pier.jpg", "/bay.jpg"]);
      await userEvent.click(screen.getByRole("button", { name: "Reset" }));
      expect(sent()).toEqual(["/bay.jpg"]);
      expect(chosen()).toEqual(["The bay"]);
    });

    it("draws one of a thousand again for a press on it", async () => {
      const many = Array.from({ length: 1000 }, (_, at) => ({ src: `/${at}.jpg`, alt: `${at}` }));
      const grid = (value: string[]) => (
        <PhotoGrid photos={many} selectable value={value} renderPhoto={counted} lightbox={{}} />
      );
      const { rerender } = render(grid([]));
      drawn.mockClear();
      // Whoever holds the value makes new objects for the Lightbox as well.
      rerender(grid(["/500.jpg"]));
      expect(drawn.mock.calls).toEqual([["/500.jpg"]]);
    });
  });

  it("draws the picture with something else, and tells it the size", () => {
    render(
      <PhotoGrid
        photos={photos}
        rowHeight={200}
        renderPhoto={({ alt }, { index, sizes }) => <b>{`${index} ${alt} ${sizes}`}</b>}
      />,
    );
    expect(items()[0]).toHaveTextContent("0 The pier min(100vw, 390px)");
  });

  it("knows the same photo twice", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<PhotoGrid photos={[...photos, ...photos]} />);
    expect(items()).toHaveLength(10);
    expect(log).not.toHaveBeenCalled();
  });

  describe("with items of your own", () => {
    it("takes them out of fragments and components that hand the photo on", async () => {
      const onPhotoClick = vi.fn();
      const [first, second, third] = photos as [PhotoGridPhoto, PhotoGridPhoto, PhotoGridPhoto];
      render(
        <PhotoGrid onPhotoClick={onPhotoClick} selectable>
          <PhotoGridItem photo={first} className="mine">
            <span>New</span>
          </PhotoGridItem>
          {null}
          <Fragment key="more">
            <Own photo={second} />
            <Own photo={third} />
          </Fragment>
          <li>
            <button type="button">Add photos</button>
          </li>
        </PhotoGrid>,
      );
      expect(items()).toHaveLength(4);
      expect(items()[0]).toHaveClass("mine");
      expect(items()[0]).toHaveTextContent("New");
      await userEvent.click(screen.getByRole("button", { name: "Photo 3" }));
      expect(onPhotoClick).toHaveBeenCalledExactlyOnceWith(2, expect.anything());
      await userEvent.click(check("Select The pier"));
      pressWithShift(check("Select Photo 3"));
      expect(chosen()).toEqual(["The pier", "The tower", "Photo 3"]);
      expect(screen.getAllByRole("button", { name: "More" })).toHaveLength(2);
    });

    it("selects a run of them with Shift, over what is no photo", () => {
      render(
        <PhotoGrid selectable>
          <Own photo={photos[0] as PhotoGridPhoto} />
          <Own photo={photos[1] as PhotoGridPhoto} />
          <li>Add photos</li>
          <Own photo={photos[3] as PhotoGridPhoto} />
          <Own photo={photos[4] as PhotoGridPhoto} />
        </PhotoGrid>,
      );
      fireEvent.click(check("Select The tower"));
      pressWithShift(check("Select The hut"));
      expect(chosen()).toEqual(["The tower", "The bay", "The hut"]);
    });

    it("asks a component of your own for the photo that it hides", () => {
      const log = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(
        <PhotoGrid selectable>
          <Hidden />
        </PhotoGrid>,
      );
      expect(log).toHaveBeenCalledWith(expect.stringContaining("the same `photo` prop"));
      expect(check("The pier")).toBeInTheDocument();
    });

    it("says where an item belongs", () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect(() => render(<PhotoGridItem photo={{ src: "/a.jpg", alt: "" }} />)).toThrow(
        /inside a <PhotoGrid>/,
      );
    });
  });

  describe("on a server", () => {
    it("sends everything, and wakes up without a word", async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const element = (
        <PhotoGrid photos={photos} rowHeight={{ base: 120, md: 200 }} selectable lightbox />
      );
      const host = document.createElement("div");
      host.innerHTML = renderToString(element);
      document.body.append(host);
      expect(host.querySelectorAll("li")).toHaveLength(5);
      const root = await act(async () => hydrateRoot(host, element));
      expect(log).not.toHaveBeenCalled();
      await act(async () => root.unmount());
      host.remove();
    });

    it.runIf(hasServerComponents)("takes items from a server component", async () => {
      const Grid = referenceTo(PhotoGrid);
      const Item = referenceTo(PhotoGridItem);
      render(
        await fromServer(
          createElement(
            Grid,
            { label: "Photos of the flat", lightbox: true },
            photos.map((photo) => createElement(Item, { key: photo.src, photo })),
          ),
        ),
      );
      expect(ratios()).toEqual(["1.5", "0.5625", "1.5", "5", "0.8"]);
      expect(screen.getByRole("link", { name: "The hut" })).toHaveAttribute("href", "/hut.jpg");
    });
  });
});
