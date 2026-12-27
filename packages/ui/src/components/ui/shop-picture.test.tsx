import { PassThrough } from "node:stream";
import { text } from "node:stream/consumers";
import { act, render, screen, waitFor } from "@testing-library/react";
import { type ComponentType, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToPipeableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ShopPicture, type ShopPictureProps } from "./shop-picture.js";

/** As sections do that ask the browser something. */
function Shelf({ Picture }: { Picture: ComponentType<ShopPictureProps> }) {
  const [place, setPlace] = useState("server");
  useEffect(() => setPlace("browser"), []);
  return (
    <div data-place={place}>
      <Picture picture={{ good: "bowl", alt: "A bowl" }} className="rounded-lg" />
    </div>
  );
}

describe("ShopPicture", () => {
  // First, since the drawings are only fetched once.
  it("gives all three the same box and the same props, also while a drawing is fetched", async () => {
    const pictures = [
      { src: "/a.jpg", alt: "a", width: 1, height: 1 },
      { scene: "hills", alt: "b" },
      { good: "bowl", alt: "c" },
    ] as const;
    const { container } = render(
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
    const check = () => {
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
    };
    check();
    expect(container.querySelector("[data-scene], [data-good]")).toBeNull();
    await waitFor(() => {
      expect(container.querySelector("[data-scene=hills]")).toBeTruthy();
      expect(container.querySelector("[data-good=bowl]")).toBeTruthy();
    });
    check();
  });

  it("draws a photograph, a scene or a good, each with the alt of the data", async () => {
    const { container, rerender } = render(
      <ShopPicture picture={{ src: "/coat.jpg", alt: "The coat", width: 800, height: 1000 }} />,
    );
    const photo = screen.getByRole("img", { name: "The coat" }) as HTMLImageElement;
    expect(photo.tagName).toBe("IMG");
    expect([photo.width, photo.height]).toEqual([800, 1000]);
    rerender(<ShopPicture picture={{ scene: "table", alt: "A laid table" }} />);
    await waitFor(() =>
      expect(container.querySelector("[data-scene=table]")).toHaveAttribute(
        "aria-label",
        "A laid table",
      ),
    );
    rerender(
      <ShopPicture
        picture={{ good: "coat", view: "back", color: "olive", alt: "The coat's back" }}
      />,
    );
    await waitFor(() => expect(container.querySelector("[data-good=coat]")).toBeTruthy());
    const good = screen.getByRole("img", { name: "The coat's back" });
    expect(good.getAttribute("data-view")).toBe("back");
    expect(good.style.getPropertyValue("--glowyx-good-color")).toBe("olive");
  });

  it("is hidden when the text beside it says the same", async () => {
    const { container } = render(
      <>
        <ShopPicture alt="" picture={{ good: "bowl", alt: "Bowl" }} />
        <ShopPicture alt="" picture={{ scene: "hills", alt: "Hills" }} />
        <ShopPicture alt="" picture={{ src: "/a.jpg", alt: "A", width: 1, height: 1 }} />
      </>,
    );
    expect(screen.queryByRole("img")).toBeNull();
    await waitFor(() => expect(container.querySelector("[data-good=bowl]")).toBeTruthy());
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("comes from a server with its drawing, without a script that puts it there", async () => {
    const html = await new Promise<string>((done, fail) => {
      // React 18 has it too, and nothing in react-dom/static.
      const { pipe } = renderToPipeableStream(
        Array.from({ length: 40 }, (_, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: forty that never move
          <ShopPicture key={at} picture={{ good: "coat", view: "in-use", alt: "Coat" }} />
        )),
        { onAllReady: () => text(pipe(new PassThrough())).then(done, fail), onError: fail },
      );
    });
    expect(html.match(/data-good="coat"/g)).toHaveLength(40);
    expect(html).not.toMatch(/<script|<div hidden/);
  });

  it("keeps the server's drawing where the part around it is drawn again at once", async () => {
    const container = document.createElement("div");
    container.innerHTML = await new Promise<string>((done) => {
      const { pipe } = renderToPipeableStream(<Shelf Picture={ShopPicture} />, {
        onAllReady: () => done(text(pipe(new PassThrough()))),
      });
    });
    const drawing = container.querySelector("[data-good=bowl]");
    expect(drawing).toBeTruthy();
    // In the browser nothing is fetched yet.
    vi.resetModules();
    const { ShopPicture: InBrowser } = await import("./shop-picture.js");
    const onRecoverableError = vi.fn();
    const root = await act(async () =>
      hydrateRoot(container, <Shelf Picture={InBrowser} />, { onRecoverableError }),
    );
    expect(container.querySelector("[data-place=browser]")).toBeTruthy();
    await act(() => import("./sample-goods.js"));
    expect(container.querySelector("[data-good=bowl]")).toBe(drawing);
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => root.unmount());
  });
});
