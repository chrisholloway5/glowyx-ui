import { DirectionProvider } from "@base-ui/react/direction-provider";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Lightbox,
  LightboxCaption,
  LightboxContent,
  type LightboxContentProps,
  type LightboxItem,
  type LightboxProps,
  LightboxTrigger,
} from "./lightbox.js";

const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
/** What the browser says of the pictures in the page, which jsdom doesn't load. */
function stub(values: { complete?: boolean; naturalWidth?: number; naturalHeight?: number }) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
}
beforeEach(() => stub({ complete: true, naturalWidth: 1200, naturalHeight: 800 }));
afterEach(() => {
  for (const name of ["complete", "naturalWidth", "naturalHeight"] as const) {
    Object.defineProperty(HTMLImageElement.prototype, name, own[name] as PropertyDescriptor);
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const names = ["harbour", "lighthouse", "dunes", "pier", "gulls"];
const photos: LightboxItem[] = names.map((name) => ({
  src: `/${name}.jpg`,
  alt: `The ${name}`,
  width: 1200,
  height: 800,
}));

function Gallery({
  items = photos,
  content,
  children,
  ...props
}: Partial<LightboxProps> & { content?: LightboxContentProps }) {
  return (
    <Lightbox items={items} label="Saltmere" {...props}>
      {items.map(({ src, alt }, index) => (
        <LightboxTrigger key={src} index={index}>
          <img src={`/small${src}`} alt={alt} />
        </LightboxTrigger>
      ))}
      {content && <LightboxContent {...content} />}
      {children}
    </Lightbox>
  );
}

/** Keeps the photo itself, as an address does: 0 is none. */
function Held({ asked }: { asked: string[] }) {
  const [photo, setPhoto] = useState(0);
  return (
    <Gallery
      open={photo > 0}
      index={photo - 1}
      onIndexChange={(index) => {
        asked.push(`index ${index}`);
        setPhoto(index + 1);
      }}
      onOpenChange={(next) => {
        asked.push(`open ${next}`);
        if (!next) setPhoto(0);
      }}
    />
  );
}

const slot = (name: string, root: ParentNode = document) =>
  root.querySelector<HTMLElement>(`[data-slot=lightbox-${name}]`);
const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot=lightbox-${name}]`),
];
const popup = () => screen.getByRole("dialog");
const onView = () => {
  const slide = document.querySelector("[data-slot=lightbox-slide][data-current]");
  return slide?.querySelector("[data-slot=lightbox-image]")?.getAttribute("alt");
};
const key = (name: string) => fireEvent.keyDown(document.activeElement ?? popup(), { key: name });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
async function open(name = "The harbour") {
  fireEvent.click(screen.getByRole("link", { name }));
  await waitFor(() => expect(popup()).toHaveFocus());
}
const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

/** A finger or a mouse goes from one place to another, in some ms. */
function drag(
  element: Element,
  [fromX, fromY]: [number, number],
  [toX, toY]: [number, number],
  { ms = 1000, pointerType = "touch" } = {},
) {
  const begin = 10_000;
  // jsdom knows no pointer that an event wasn't made for by a hand.
  vi.spyOn(HTMLElement.prototype, "setPointerCapture").mockImplementation(() => {});
  const at = (type: string, x: number, y: number, time: number) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 7,
      isPrimary: true,
      pointerType,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    });
    Object.defineProperty(event, "timeStamp", { value: begin + time });
    fireEvent(element, event);
  };
  at("pointerdown", fromX, fromY, 0);
  for (const part of [0.25, 0.5, 0.75, 1]) {
    at("pointermove", fromX + (toX - fromX) * part, fromY + (toY - fromY) * part, ms * part);
  }
  at("pointerup", toX, toY, ms);
}

describe("the trigger", () => {
  it("is a link to the large file before any script, and stays one", async () => {
    const html = renderToString(
      <StrictMode>
        <Gallery />
      </StrictMode>,
    );
    const box = document.createElement("div");
    box.innerHTML = html;
    expect(box.querySelectorAll("a")).toHaveLength(5);
    expect(box.querySelector("a")).toHaveAttribute("href", "/harbour.jpg");

    document.body.append(box);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () =>
      hydrateRoot(
        box,
        <StrictMode>
          <Gallery />
        </StrictMode>,
      ),
    );
    expect(error).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "The harbour" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
    act(() => root.unmount());
    box.remove();
  });

  it("leaves a press with Ctrl, Command, Shift or Alt to the browser", () => {
    render(<Gallery />);
    const link = screen.getByRole("link", { name: "The harbour" });
    let prevented = true;
    // jsdom would try to go there.
    const last = (event: Event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    };
    window.addEventListener("click", last);
    for (const held of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      fireEvent.click(link, { [held]: true });
      expect(prevented).toBe(false);
    }
    window.removeEventListener("click", last);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has no address for one that would run a script", () => {
    render(<Gallery items={[{ src: "javascript:alert(1)", alt: "Trap" }]} />);
    expect(screen.getByText((_, element) => element?.tagName === "A")).not.toHaveAttribute("href");
  });

  it("lets the app stop it", () => {
    render(
      <Lightbox items={photos}>
        <LightboxTrigger index={0} onClick={(event) => event.preventDefault()}>
          Open
        </LightboxTrigger>
      </Lightbox>,
    );
    fireEvent.click(screen.getByText("Open"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("opening and closing", () => {
  it("shows the pressed one, and gives the focus to the trigger of the last one", async () => {
    render(<Gallery />);
    await open("The dunes");
    expect(popup()).toHaveAccessibleName("Saltmere");
    expect(onView()).toBe("The dunes");
    key("ArrowRight");
    expect(onView()).toBe("The pier");
    key("Escape");
    await closed();
    expect(screen.getByRole("link", { name: "The pier" })).toHaveFocus();
  });

  it("gives the focus to the trigger that was pressed when the last one has none", async () => {
    render(
      <Lightbox items={photos}>
        <LightboxTrigger index={0}>First</LightboxTrigger>
      </Lightbox>,
    );
    fireEvent.click(screen.getByText("First"));
    await waitFor(() => expect(popup()).toHaveFocus());
    key("End");
    key("Escape");
    await closed();
    expect(screen.getByText("First")).toHaveFocus();
  });

  it("gives the focus to the trigger that stands nearest where several show the last one", async () => {
    const two = photos.slice(0, 2);
    render(
      <Lightbox items={two}>
        <ul>
          {two.map(({ src }, index) => (
            <LightboxTrigger key={src} index={index}>
              {`Above ${index}`}
            </LightboxTrigger>
          ))}
        </ul>
        <article>
          {two.map(({ src }, index) => (
            <LightboxTrigger key={src} index={index}>
              {`Below ${index}`}
            </LightboxTrigger>
          ))}
        </article>
      </Lightbox>,
    );
    for (const place of ["Below", "Above"]) {
      fireEvent.click(screen.getByText(`${place} 0`));
      await waitFor(() => expect(popup()).toHaveFocus());
      key("ArrowRight");
      key("Escape");
      await closed();
      expect(screen.getByText(`${place} 1`)).toHaveFocus();
    }
  });

  it("closes at a press beside the picture, and not at the end of a drag", async () => {
    render(<Gallery />);
    await open();
    const stage = slot("stage") as HTMLElement;
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 300 });
    fireEvent.click(stage, { clientX: 360, clientY: 300 });
    expect(popup()).toBeInTheDocument();
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 300 });
    fireEvent.click(stage, { clientX: 301, clientY: 300 });
    await closed();
  });

  it("stays open at a press on the picture, the caption and the count", async () => {
    render(<Gallery items={photos.map((photo) => ({ ...photo, caption: "By the sea" }))} />);
    await open();
    for (const element of [
      slot("image", slot("slide", popup())?.parentElement ?? document),
      screen.getAllByText("By the sea")[0],
      screen.getByText("1 of 5"),
    ]) {
      fireEvent.pointerDown(element as Element, { clientX: 9, clientY: 9 });
      fireEvent.click(element as Element, { clientX: 9, clientY: 9 });
    }
    expect(popup()).toBeInTheDocument();
  });

  it("asks its owner, who may refuse", async () => {
    const onOpenChange = vi.fn((next: boolean, details: { cancel: () => void }) => {
      if (!next) details.cancel();
    });
    render(<Gallery onOpenChange={onOpenChange} />);
    await open();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    press("Close");
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "close-press" }),
    );
    expect(popup()).toBeInTheDocument();
  });

  it("calls a press beside the picture and a swipe down a press outside", async () => {
    const reasons: string[] = [];
    render(
      <Gallery
        onOpenChange={(next, details) => {
          if (next) return;
          reasons.push(details.reason);
          details.cancel();
        }}
      />,
    );
    await open();
    const stage = slot("stage") as HTMLElement;
    fireEvent.pointerDown(stage, { clientX: 300, clientY: 300 });
    fireEvent.click(stage, { clientX: 300, clientY: 300 });
    drag(stage, [200, 200], [205, 380]);
    expect(reasons).toEqual(["outside-press", "outside-press"]);
    expect(popup()).toBeInTheDocument();
  });

  it("goes back to a picture at once on a page that scrolls smoothly", async () => {
    const scroll = vi.fn();
    render(<Gallery />);
    await open();
    screen.getByRole("link", { name: "The harbour", hidden: true }).scrollIntoView = scroll;
    key("Escape");
    await closed();
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ behavior: "instant" }));
  });

  it("is run by its owner, and keeps the last picture while it closes", async () => {
    const asked: string[] = [];
    render(<Held asked={asked} />);
    await open("The lighthouse");
    expect(asked).toEqual(["index 1", "open true"]);
    expect(onView()).toBe("The lighthouse");
    key("ArrowRight");
    key("Escape");
    await closed();
    expect(asked).toEqual(["index 1", "open true", "index 2", "open false"]);
    expect(screen.getByRole("link", { name: "The dunes" })).toHaveFocus();
  });

  it("doesn't open without items, and closes when the last one goes", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Gallery items={[]} open onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<Gallery items={photos.slice(0, 1)} open onOpenChange={onOpenChange} />);
    expect(popup()).toBeInTheDocument();
    rerender(<Gallery items={[]} open onOpenChange={onOpenChange} />);
    await closed();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
  });
});

describe("moving on", () => {
  it("has only the one on view and its neighbours in the page, and these rest", async () => {
    render(<Gallery />);
    await open("The dunes");
    const slides = slots("slide");
    expect(slides).toHaveLength(3);
    expect(slides.map((slide) => slot("image", slide)?.getAttribute("alt"))).toEqual([
      "The lighthouse",
      "The dunes",
      "The pier",
    ]);
    expect(slides.map((slide) => slide.hasAttribute("inert"))).toEqual([true, false, true]);
  });

  it("goes round, or stops at the ends", async () => {
    const { unmount } = render(<Gallery />);
    await open();
    press("Previous");
    expect(onView()).toBe("The gulls");
    press("Next");
    expect(onView()).toBe("The harbour");
    unmount();

    render(<Gallery loop={false} />);
    await open();
    expect(screen.getByRole("button", { name: "Previous" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    key("ArrowLeft");
    expect(onView()).toBe("The harbour");
    key("End");
    expect(onView()).toBe("The gulls");
    key("PageDown");
    expect(onView()).toBe("The gulls");
    key("PageUp");
    expect(onView()).toBe("The pier");
    key("Home");
    expect(onView()).toBe("The harbour");
  });

  it("keeps a picture's element while it moves, also from the last to the first of two", async () => {
    render(<Gallery items={photos.slice(0, 2)} />);
    await open();
    const next = slots("slide")[2];
    press("Next");
    expect(document.querySelector("[data-slot=lightbox-slide][data-current]")).toBe(next);
    const first = slots("slide")[2];
    press("Next");
    expect(document.querySelector("[data-slot=lightbox-slide][data-current]")).toBe(first);
    expect(onView()).toBe("The harbour");
  });

  it("mirrors the arrow keys in a right-to-left page", async () => {
    render(
      <DirectionProvider direction="rtl">
        <Gallery />
      </DirectionProvider>,
    );
    await open("The dunes");
    key("ArrowLeft");
    expect(onView()).toBe("The pier");
    key("ArrowRight");
    expect(onView()).toBe("The dunes");
  });

  it("follows a swipe that is far or fast enough", async () => {
    render(<Gallery />);
    await open();
    const stage = slot("stage") as HTMLElement;
    vi.spyOn(stage, "clientWidth", "get").mockReturnValue(400);
    drag(stage, [300, 200], [260, 205]);
    expect(onView()).toBe("The harbour");
    drag(stage, [300, 200], [150, 205]);
    expect(onView()).toBe("The lighthouse");
    drag(stage, [200, 200], [260, 205], { ms: 60 });
    expect(onView()).toBe("The harbour");
    drag(stage, [200, 200], [500, 205], { pointerType: "mouse" });
    expect(onView()).toBe("The gulls");
  });

  it("closes when a finger goes down, and comes back when it didn't go far", async () => {
    render(<Gallery />);
    await open();
    const stage = slot("stage") as HTMLElement;
    const viewer = slot("viewer") as HTMLElement;
    drag(stage, [200, 200], [205, 250]);
    expect(viewer.style.getPropertyValue("--glowyx-lightbox-y")).toBe("0px");
    expect(popup()).toBeInTheDocument();
    drag(stage, [200, 200], [205, 380]);
    await closed();
  });

  it("has neither arrows nor a count for a single one", async () => {
    render(<Gallery items={photos.slice(0, 1)} content={{ thumbnails: "below" }} />);
    await open();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(slot("count")).toBeNull();
    expect(slot("thumbnails")).toBeNull();
    key("ArrowRight");
    expect(onView()).toBe("The harbour");
  });

  it("keeps the one on view when others come before it", async () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(<Gallery onIndexChange={onIndexChange} />);
    await open("The lighthouse");
    const element = document.querySelector("[data-slot=lightbox-slide][data-current]");
    const more = [{ src: "/new.jpg", alt: "The new one" }, ...photos];
    rerender(<Gallery items={more} onIndexChange={onIndexChange} />);
    expect(onView()).toBe("The lighthouse");
    expect(document.querySelector("[data-slot=lightbox-slide][data-current]")).toBe(element);
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    expect(slot("count")).toHaveTextContent("3 of 6");
  });

  it("opens what the trigger says after the items changed meanwhile", async () => {
    const { rerender } = render(<Gallery />);
    await open("The harbour");
    key("Escape");
    await closed();
    rerender(<Gallery items={[{ src: "/new.jpg", alt: "The new one" }, ...photos]} />);
    await open("The new one");
    expect(onView()).toBe("The new one");
  });

  it("says once where one is", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Gallery />);
    await open();
    const said = () =>
      [...popup().querySelectorAll("[aria-live],[role=status]")].map((e) => e.textContent).join("");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(said()).toBe("1 of 5, The harbour");
    key("ArrowRight");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(said()).toBe("2 of 5, The lighthouse");
  });

  it("moves in the row of thumbnails, which is one stop", async () => {
    render(<Gallery content={{ thumbnails: "below" }} />);
    await open();
    const row = within(screen.getByRole("group", { name: "Thumbnails" })).getAllByRole("button");
    expect(row.map((button) => button.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    fireEvent.click(row[3] as HTMLElement);
    expect(onView()).toBe("The pier");
    expect(row[3]).toHaveAttribute("aria-current", "true");
    act(() => row[3]?.focus());
    key("ArrowRight");
    expect(row[4]).toHaveFocus();
  });

  it("runs as a slideshow until somebody does something", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<Gallery content={{ actions: ["slideshow"] }} />);
    await open();
    press("Play slideshow");
    await act(() => vi.advanceTimersByTimeAsync(5100));
    expect(onView()).toBe("The lighthouse");
    await act(() => vi.advanceTimersByTimeAsync(5100));
    expect(onView()).toBe("The dunes");
    key("ArrowLeft");
    expect(onView()).toBe("The lighthouse");
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(11_000));
    expect(onView()).toBe("The lighthouse");
  });
});

describe("what it shows", () => {
  it("says what is broken, and goes on", async () => {
    render(<Gallery />);
    await open();
    const image = document.querySelector("[data-current] [data-slot=lightbox-image]") as Element;
    stub({ naturalWidth: 0 });
    fireEvent.error(image);
    await waitFor(() => expect(slot("error")).toHaveTextContent("This can’t be shown.The harbour"));
    expect(screen.getByRole("button", { name: "Zoom in" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    key("ArrowRight");
    expect(onView()).toBe("The lighthouse");
  });

  it("puts the small picture under the large one while that loads", async () => {
    stub({ complete: false });
    render(<Gallery />);
    await open();
    const preview = document.querySelector("[data-current] [data-slot=lightbox-preview]");
    expect(preview?.getAttribute("src")).toMatch(/\/small\/harbour\.jpg$/);
    fireEvent.load(document.querySelector("[data-current] [data-slot=lightbox-image]") as Element);
    await waitFor(() =>
      expect(document.querySelector("[data-current] [data-slot=lightbox-preview]")).toBeNull(),
    );
  });

  it("pauses a video when it is left", async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const track = { src: "/waves.vtt", kind: undefined, srcLang: "en", label: "English" };
    const waves: LightboxItem = {
      type: "video",
      src: "/waves.mp4",
      alt: "Waves",
      tracks: [track],
    };
    render(<Gallery items={[waves, ...photos]} />);
    await open("Waves");
    const film = screen.getByLabelText("Waves", { selector: "video" });
    expect(film.querySelector("track")).toHaveAttribute("kind", "captions");
    pause.mockClear();
    // Its own keys are its own.
    fireEvent.keyDown(film, { key: "ArrowRight" });
    expect(film.closest("[data-current]")).not.toBeNull();
    press("Next");
    expect(pause.mock.contexts).toContain(film);
  });

  it("draws the caption as the description, or what stands in its place", async () => {
    const items = photos.map((photo, i) => (i ? photo : { ...photo, caption: "By the sea" }));
    const { unmount } = render(<Gallery items={items} />);
    await open();
    expect(popup()).toHaveAccessibleDescription("By the sea");
    unmount();

    render(
      <Gallery
        items={items}
        content={{
          children: (item, index) => (
            <>
              <LightboxCaption />
              <button type="button">{`Order ${index + 1}, ${item.alt}`}</button>
            </>
          ),
        }}
      />,
    );
    await open();
    expect(popup()).toHaveAccessibleDescription("By the sea");
    expect(screen.getByRole("button", { name: "Order 1, The harbour" })).toBeInTheDocument();
  });

  it.each([null, false])("has no caption where %s stands in its place", async (nothing) => {
    const items = photos.map((photo) => ({ ...photo, caption: "By the sea" }));
    render(<Gallery items={items} content={{ caption: "panel", children: () => nothing }} />);
    await open();
    expect(screen.queryByText("By the sea")).toBeNull();
    // Nor an empty column.
    expect(slot("viewer")?.className).not.toContain("22rem");
  });

  it("draws slides of the app's own beside the pictures", async () => {
    render(
      <Gallery
        content={{
          renderItem: (item, { index, current }) =>
            index === 1 ? <p>{`${item.alt} as a map, ${current}`}</p> : undefined,
        }}
      />,
    );
    await open();
    expect(screen.getByText("The lighthouse as a map, false")).toBeInTheDocument();
    key("ArrowRight");
    expect(screen.getByText("The lighthouse as a map, true")).toBeInTheDocument();
  });

  it("has the buttons that were asked for, and no download where there is none", async () => {
    const items: LightboxItem[] = [
      { ...(photos[0] as LightboxItem), download: "/original.tif" },
      { ...(photos[1] as LightboxItem), download: false },
    ];
    render(<Gallery items={items} content={{ actions: ["rotate", "download"] }} />);
    await open();
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", "/original.tif");
    expect(screen.queryByRole("button", { name: "Zoom in" })).toBeNull();
    press("Rotate");
    expect(slot("rotor", document.querySelector("[data-current]") ?? document)?.style.rotate).toBe(
      "90deg",
    );
    key("ArrowRight");
    expect(screen.queryByRole("link", { name: "Download" })).toBeNull();
  });

  it("shares the page about a picture, or copies its address", async () => {
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    const items = [{ ...(photos[0] as LightboxItem), share: "/photos/1" }];
    render(<Gallery items={items} content={{ actions: ["share"] }} />);
    await open();
    await act(async () => press("Share"));
    expect(share).toHaveBeenCalledWith({
      title: "The harbour",
      url: new URL("/photos/1", document.baseURI).href,
    });
    Reflect.deleteProperty(navigator, "share");
  });

  it("takes words, a class and a ref of the app's own", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Lightbox items={photos} label="Fotos">
        <LightboxTrigger index={0}>Offen</LightboxTrigger>
        <LightboxContent
          ref={ref}
          className="own"
          backdrop="theme"
          labels={{ close: "Schließen", count: (position, count) => `${position} von ${count}` }}
        />
      </Lightbox>,
    );
    fireEvent.click(screen.getByText("Offen"));
    await waitFor(() => expect(popup()).toHaveFocus());
    expect(ref.current).toBe(popup());
    expect(popup()).toHaveClass("own");
    expect(popup()).not.toHaveClass("dark");
    expect(slot("count")).toHaveTextContent("1 von 5");
    press("Schließen");
    await closed();
  });

  it("has no accessibility violations", async () => {
    const items = photos.map((photo) => ({ ...photo, caption: "By the sea" }));
    render(<Gallery items={items} content={{ thumbnails: "below", caption: "panel" }} />);
    await open();
    await expectNoA11yViolations(document.body);
  });
});
