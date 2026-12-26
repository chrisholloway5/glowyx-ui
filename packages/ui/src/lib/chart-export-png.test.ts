import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const exportImage = vi.hoisted(() => vi.fn(async (_file: Blob, _options?: object) => new Blob()));
vi.mock("./image-export.js", () => ({ exportImage }));

import { svgToPng } from "./chart-export-png.js";

const svg = '<svg font-family="&quot;Own Font&quot;, serif"><defs></defs><text>Ab</text></svg>';
const read = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });
const drawn = () => read(exportImage.mock.lastCall?.[0] as Blob);
const fetched = vi.fn();

function face(css: string) {
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = css;
}
const loaded = (...families: string[]) =>
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: families.map((family) => ({
      family,
      weight: "400",
      style: "normal",
      status: "loaded",
    })),
  });

beforeEach(() => {
  exportImage.mockClear();
  fetched.mockReset().mockResolvedValue({ ok: true, blob: async () => new Blob(["font"]) });
  vi.stubGlobal("fetch", fetched);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
  Reflect.deleteProperty(document, "fonts");
});

describe("svgToPng", () => {
  it("draws the file as it is where there are no web fonts", async () => {
    loaded();
    await svgToPng(svg);
    expect(await drawn()).toBe(svg);
    expect(exportImage.mock.lastCall?.[1]).toEqual({ type: "image/png" });
    expect(fetched).not.toHaveBeenCalled();
  });

  it("puts the fonts that are used into the file", async () => {
    face(
      '@font-face{font-family:"Own Font";font-weight:400;font-style:normal;src:url("own.woff2")}',
    );
    face(
      '@font-face{font-family:"Other";font-weight:400;font-style:normal;src:url("other.woff2")}',
    );
    loaded('"Own Font"', "Other");
    await svgToPng(svg);
    expect(fetched).toHaveBeenCalledTimes(1);
    expect(fetched.mock.calls[0]?.[0]).toMatch(/\/own\.woff2$/);
    expect(await drawn()).toMatch(/<defs><style>@font-face\{.*src:url\(data:.*;base64,Zm9udA==\)/);
  });

  it("goes on without a font that can't be read", async () => {
    face(
      '@font-face{font-family:"Own Font";font-weight:400;font-style:normal;src:url("own.woff2")}',
    );
    loaded('"Own Font"');
    fetched.mockRejectedValue(new TypeError("blocked"));
    await svgToPng(svg);
    expect(await drawn()).toBe(svg);
  });
});
