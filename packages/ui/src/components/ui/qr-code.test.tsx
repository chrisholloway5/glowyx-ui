import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Color, contrastRatio, convertColor, parseColor } from "../../lib/color-math.js";
import { encodeQr } from "../../lib/qr-encode.js";
import { downloadQrCode, QrCode } from "./qr-code.js";

const menu = "https://example.com/menu";
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);
const image = () => screen.getByRole("img");
const drawn = () => slot("qr-code-squares")?.innerHTML ?? "";
/** How many squares wide the code is, with its empty edge. */
const width = () => Number(image().getAttribute("viewBox")?.split(" ")[2]);

describe("QrCode", () => {
  it("is one picture with a name, with an empty edge of 4 squares around it", () => {
    const ref = createRef<HTMLElement>();
    render(<QrCode ref={ref} value={menu} label="The menu" className="mt-4" id="menu" />);
    const { size } = encodeQr(menu);
    expect(image()).toHaveAccessibleName("The menu");
    expect(image()).toHaveAttribute("viewBox", `-4 -4 ${size + 8} ${size + 8}`);
    expect(ref.current).toHaveAttribute("id", "menu");
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current?.style.width).toBe("10rem");
  });

  it("takes another edge and another size", () => {
    const { container } = render(<QrCode value={menu} label="Menu" quietZone={0} size="100%" />);
    expect(width()).toBe(encodeQr(menu).size);
    expect(container.firstElementChild).toHaveStyle({ width: "100%" });
  });

  it("stands on a light plate in dark mode too", () => {
    const { rerender } = render(<QrCode value={menu} label="Menu" />);
    expect(slot("qr-code-plate")).toHaveClass("light", "bg-white", "text-black");
    rerender(<QrCode value={menu} label="Menu" surface="card" />);
    expect(slot("qr-code-plate")).toHaveClass("light", "bg-card");
  });

  it("needs no script on a server", () => {
    const html = renderToStaticMarkup(<QrCode value={menu} label="Menu" showValue />);
    expect(html).toContain("<svg");
    expect(html).not.toMatch(/<button|<script|tabindex|role="status"/);
    expect(html).toContain(`>${menu}</span>`);
  });

  it("has the level H with a logo, and no squares behind it", () => {
    const { rerender } = render(<QrCode value={menu} label="Menu" />);
    const plain = width();
    rerender(<QrCode value={menu} label="Menu" logo={<svg aria-hidden="true" />} />);
    expect(encodeQr(menu, { level: "H" }).size).toBe(29);
    expect(width()).toBe(29 + 8);
    expect(width()).toBeGreaterThan(plain);
    // 7 of 29 squares, less half a square on each side.
    expect(slot("qr-code-logo")).toHaveStyle({ width: `${(6 / 37) * 100}%` });
    expect(slot("qr-code-logo")).toHaveAttribute("aria-hidden", "true");
    rerender(<QrCode value={menu} label="Menu" logo={false} />);
    expect(width()).toBe(plain);
  });

  it("covers no more than the level H can lose, however large a logo is asked for", () => {
    for (const value of ["HI", menu, menu.repeat(4), menu.repeat(20)]) {
      const { unmount } = render(<QrCode value={value} label="Menu" logo="G" logoSize={0.9} />);
      const { size } = encodeQr(value, { level: "H", minVersion: 2 });
      const hole =
        (Number.parseFloat((slot("qr-code-logo") as HTMLElement).style.width) / 100) * (size + 8) +
        1;
      expect(hole % 2).toBeCloseTo(1);
      expect(hole).toBeLessThanOrEqual(size * 0.3);
      expect(hole).toBeGreaterThan(4.9);
      unmount();
    }
  });

  it("says why there is no code, with the limit, in place of a crash", () => {
    const { rerender } = render(<QrCode value={"ä".repeat(1500)} label="Menu" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(slot("qr-code-error")).toHaveTextContent(
      "This text is too long for a QR code. It has 3000 bytes, and level M holds at most 2331 bytes.",
    );
    rerender(<QrCode value="" label="Menu" errorLabel="No link yet" />);
    expect(slot("qr-code-error")).toHaveTextContent("No link yet");
  });

  it("warns once when the squares are too small for a camera", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<QrCode value={menu} label="Menu" size={64} />);
    render(<QrCode value={menu} label="Menu" size={64} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toMatch(
      /a QrCode of 64px has 33 squares .* size of 66 or more/,
    );
    warn.mockRestore();
  });

  it("shows neither the code nor the value while it loads or once it has expired", () => {
    const { rerender } = render(<QrCode value={menu} label="Sign in" showValue />);
    const real = drawn();
    const size = width();
    rerender(<QrCode value={menu} label="Sign in" showValue state="loading" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(slot("qr-code-plate")).toHaveAttribute("aria-busy", "true");
    expect(slot("qr-code-value")).toBeNull();
    expect(drawn().length).toBeLessThan(real.length / 2);
    rerender(<QrCode value={menu} label="Sign in" showValue state="expired" />);
    expect(slot("qr-code-expired")).toHaveTextContent("Code expired");
    expect(slot("qr-code-value")).toBeNull();
    expect(drawn()).not.toContain(real.match(/d="([^"]*)"/)?.[1]);
    expect(screen.queryByRole("button")).toBeNull();
    expect(width()).toBe(size);
    // Without a value yet, or with one that is too long, there is still something to wait for.
    rerender(<QrCode value="" label="Sign in" state="loading" />);
    expect(image()).toBeInTheDocument();
  });

  it("draws the three corner marks in every shape, and leaves nothing out but the squares behind a logo", () => {
    const { rerender } = render(<QrCode value={menu} label="Menu" shape="dots" />);
    const { size, get } = encodeQr(menu);
    let dark = 0;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) if (get(x, y)) dark += 1;
    }
    // 33 of the 49 squares of a mark are dark.
    expect(drawn().match(/h\.01/g)).toHaveLength(dark - 3 * 33);
    rerender(<QrCode value={menu} label="Menu" shape="rounded" eyes="rounded" />);
    expect(image()).not.toHaveAttribute("shape-rendering");
    rerender(<QrCode value={menu} label="Menu" />);
    expect(image()).toHaveAttribute("shape-rendering", "crispEdges");
  });

  it("darkens every primary colour to 7:1 on white", () => {
    const white = parseColor("#fff") as Color;
    for (let h = 0; h < 360; h += 15) {
      for (const c of [0, 0.08, 0.16, 0.25, 0.37]) {
        const { r, g, b } = convertColor({ space: "oklch", l: 0.4, c, h, alpha: 1 }, "rgb");
        const clip = (channel: number) => Math.min(255, Math.max(0, channel));
        const ink = { space: "rgb", r: clip(r), g: clip(g), b: clip(b), alpha: 1 } as const;
        expect(contrastRatio(ink, white)).toBeGreaterThanOrEqual(7);
      }
    }
  });
});

describe("QrCode with onRefresh", () => {
  it("offers a new code, is busy while it comes, and hands the focus to it", async () => {
    const user = userEvent.setup();
    let done: () => void = () => {};
    const onRefresh = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    const { rerender } = render(
      <QrCode value={menu} label="Sign in" state="expired" onRefresh={onRefresh} />,
    );
    const button = screen.getByRole("button", { name: "New code" });
    await user.click(button);
    await user.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveFocus();
    await act(async () => done());
    expect(button).not.toHaveAttribute("aria-busy");
    rerender(<QrCode value={`${menu}2`} label="Sign in" onRefresh={onRefresh} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(image()).toHaveFocus();
  });

  it("says when it expires, but not when it was old from the start", async () => {
    const { rerender } = render(
      <QrCode value={menu} label="Sign in" state="expired" onRefresh={() => {}} />,
    );
    const region = screen.getByRole("status");
    rerender(<QrCode value={menu} label="Sign in" onRefresh={() => {}} />);
    expect(region).toBeEmptyDOMElement();
    rerender(
      <QrCode
        value={menu}
        label="Sign in"
        state="expired"
        expiredLabel="This code is old"
        onRefresh={() => {}}
      />,
    );
    await waitFor(() => expect(region).toHaveTextContent("This code is old"), { timeout: 2000 });
  });
});

describe("downloadQrCode", () => {
  let saved: { blob: Blob; name: string }[] = [];
  beforeEach(() => {
    saved = [];
    let blob = new Blob();
    vi.stubGlobal(
      "URL",
      Object.assign(URL, {
        createObjectURL: (made: Blob) => {
          blob = made;
          return "blob:code";
        },
        revokeObjectURL: () => {},
      }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push({ blob, name: this.download });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("saves an SVG that stands for itself", async () => {
    await downloadQrCode(menu, { type: "svg", size: 500, name: "menu", color: '#123"' });
    expect(saved[0]?.name).toBe("menu.svg");
    const file = new DOMParser().parseFromString(
      (await saved[0]?.blob.text()) ?? "",
      "image/svg+xml",
    );
    const { size } = encodeQr(menu);
    const root = file.documentElement;
    expect(root.getAttribute("viewBox")).toBe(`-4 -4 ${size + 8} ${size + 8}`);
    expect(root.getAttribute("width")).toBe("500");
    const [ground, squares] = file.querySelectorAll("path");
    expect(ground?.getAttribute("fill")).toBe("#fff");
    expect(squares?.getAttribute("fill")).toBe('#123"');
  });

  it("refuses a text that is too long", async () => {
    await expect(downloadQrCode("a".repeat(5000))).rejects.toThrow("too long");
    expect(saved).toHaveLength(0);
  });
});
