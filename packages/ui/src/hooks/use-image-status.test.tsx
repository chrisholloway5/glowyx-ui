import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type UseImageStatusOptions, useImageStatus } from "./use-image-status.js";

const seen: string[] = [];

function Photo({
  src,
  id,
  hideBroken = false,
  ...options
}: UseImageStatusOptions & { src?: string; id?: string; hideBroken?: boolean }) {
  const { status, ...image } = useImageStatus(src, options);
  seen.push(`${src}:${status}`);
  return (
    <>
      {hideBroken && status === "error" ? null : (
        <img key={id} {...image} src={src} alt="A harbour" />
      )}
      <output>{status}</output>
    </>
  );
}

const img = () => screen.getByRole("img");
const status = () => screen.getByRole("status").textContent;

/** What the browser says of the pictures in the page, which jsdom doesn't load. */
function stub(values: {
  complete?: boolean;
  naturalWidth?: number;
  currentSrc?: string;
  decode?: () => Promise<void>;
}) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      ...(typeof value === "function" ? { value } : { get: () => value }),
    });
  }
}
const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);

/** The page as a server sent it, taken over by React with the pictures as `stub` says. */
async function hydrate(src: string, values: Parameters<typeof stub>[0]) {
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = renderToString(<Photo src={src} />);
  stub(values);
  const root = await act(async () => hydrateRoot(box, <Photo src={src} />));
  return () => {
    act(() => root.unmount());
    box.remove();
  };
}

afterEach(() => {
  seen.length = 0;
  for (const name of ["complete", "naturalWidth", "currentSrc", "decode"]) {
    const before = own[name as keyof typeof own];
    if (before) Object.defineProperty(HTMLImageElement.prototype, name, before);
    else Reflect.deleteProperty(HTMLImageElement.prototype, name);
  }
  vi.restoreAllMocks();
});

describe("useImageStatus", () => {
  it("says loading on a server, and nothing in the console", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Photo src="/a.jpg" />)).toContain(">loading<");
    expect(renderToString(<Photo />)).toContain(">idle<");
    expect(error).not.toHaveBeenCalled();
  });

  it("follows the picture's events", () => {
    const { rerender } = render(<Photo src="/a.jpg" />, { wrapper: StrictMode });
    expect(status()).toBe("loading");
    fireEvent.load(img());
    expect(status()).toBe("loaded");
    rerender(<Photo src="/b.jpg" />);
    fireEvent.error(img());
    expect(status()).toBe("error");
  });

  it("is idle without an address, also when one is taken away", () => {
    const { rerender } = render(<Photo />);
    expect(status()).toBe("idle");
    rerender(<Photo src="/a.jpg" />);
    expect(status()).toBe("loading");
    fireEvent.load(img());
    rerender(<Photo />);
    expect(status()).toBe("idle");
  });

  it("finds a picture that was there before hydration", async () => {
    const end = await hydrate("/a.jpg", { complete: true, naturalWidth: 640 });
    expect(status()).toBe("loaded");
    end();
  });

  it("finds one that had failed before hydration", async () => {
    const decode = () => Promise.reject(new Error("broken"));
    const end = await hydrate("/a.jpg", { complete: true, naturalWidth: 0, decode });
    expect(status()).toBe("error");
    end();
  });

  it("asks the browser about a picture without a size, such as an SVG", async () => {
    const decode = () => Promise.resolve();
    const end = await hydrate("/a.svg", { complete: true, naturalWidth: 0, decode });
    expect(status()).toBe("loaded");
    end();
  });

  it("begins a new address at loading, in the same render", () => {
    const { rerender } = render(<Photo src="/a.jpg" />);
    fireEvent.load(img());
    seen.length = 0;
    rerender(<Photo src="/b.jpg" />);
    expect(status()).toBe("loading");
    expect(seen).not.toContain("/b.jpg:loaded");
    // Back at the first one, which has to load again.
    rerender(<Photo src="/a.jpg" />);
    expect(status()).toBe("loading");
  });

  it("drops the old picture's event while the new one is on its way", () => {
    const { rerender } = render(<Photo src="/a.jpg" />);
    rerender(<Photo src="/b.jpg" />);
    stub({ complete: false, currentSrc: "http://localhost/a.jpg" });
    fireEvent.error(img());
    fireEvent.load(img());
    expect(status()).toBe("loading");
    stub({ complete: true, currentSrc: "http://localhost/b.jpg" });
    fireEvent.load(img());
    expect(status()).toBe("loaded");
  });

  it("drops an old answer about a picture without a size", async () => {
    let refuse = () => {};
    stub({
      complete: true,
      naturalWidth: 0,
      decode: () =>
        new Promise<void>((_, reject) => {
          refuse = () => reject(new Error("another address"));
        }),
    });
    const { rerender } = render(<Photo src="/a.svg" />);
    rerender(<Photo src="/b.svg" />);
    rerender(<Photo src="/a.svg" />);
    await act(async () => refuse());
    expect(status()).toBe("loading");
  });

  it("stays at error when the broken picture is taken out of the page, until the next address", () => {
    const { rerender } = render(<Photo src="/a.jpg" hideBroken />);
    fireEvent.error(img());
    expect(status()).toBe("error");
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<Photo src="/b.jpg" hideBroken />);
    expect(status()).toBe("loading");
    expect(img()).toBeInTheDocument();
  });

  it("begins again with a new element, for a second try", () => {
    const { rerender } = render(<Photo src="/a.jpg" id="1" />);
    fireEvent.error(img());
    rerender(<Photo src="/a.jpg" id="2" />);
    expect(status()).toBe("loading");
  });

  it("tells each change once", () => {
    const onStatusChange = vi.fn();
    const { rerender } = render(<Photo src="/a.jpg" onStatusChange={onStatusChange} />, {
      wrapper: StrictMode,
    });
    expect(onStatusChange).not.toHaveBeenCalled();
    fireEvent.load(img());
    fireEvent.load(img());
    expect(onStatusChange.mock.calls).toEqual([["loaded"]]);
    rerender(<Photo src="/b.jpg" onStatusChange={onStatusChange} />);
    expect(onStatusChange).toHaveBeenLastCalledWith("loading");
  });
});
