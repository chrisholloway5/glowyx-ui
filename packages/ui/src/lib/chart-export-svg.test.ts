import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chartName, chartToSvg } from "./chart-export-svg.js";

// jsdom lays nothing out: `data-box` says where an element is, and its text is there too.
const boxOf = (element: Element | null | undefined) => {
  const [x = 0, y = 0, width = 0, height = 0] = (
    element?.closest("[data-box]")?.getAttribute("data-box") ?? ""
  )
    .split(" ")
    .map(Number);
  return new DOMRect(x, y, width, height);
};

beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return boxOf(this);
  });
  const range = Range.prototype as unknown as Record<string, unknown>;
  range.getBoundingClientRect = function (this: Range) {
    return boxOf(this.startContainer.parentElement);
  };
  range.getClientRects = () => [1];
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  vi.restoreAllMocks();
  for (const name of ["getBoundingClientRect", "getClientRects"])
    Reflect.deleteProperty(Range.prototype, name);
  document.body.innerHTML = "";
});

const chart = (inside: string, attributes = 'aria-label="Sales &amp; more"') => {
  document.body.innerHTML = `<figure data-slot="chart" data-box="100 50 200 100" ${attributes}>${inside}</figure>`;
  return document.body.firstElementChild as HTMLElement;
};
const bar =
  '<span class="bg-primary" data-box="110 60 20 90" style="background-color:rgb(1, 2, 3)"></span>';

describe("chartToSvg", () => {
  it("writes boxes and texts with plain colours, and none of the page's classes", () => {
    const svg = chartToSvg(
      chart(`${bar}<b data-box="110 40 20 12" style="color:rgb(9, 9, 9)">1 &lt; 2</b>`),
    );
    expect(svg).toContain('<rect x="110" y="60" width="20" height="90" fill="#010203"/>');
    expect(svg).toMatch(/<text x="110"[^>]* fill="#090909" textLength="20"[^>]*>1 &lt; 2<\/text>/);
    expect(svg).toMatch(/<title id="(chart\d+)-title">Sales &amp; more<\/title>/);
    expect(svg).not.toContain("class");
    expect(new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")).toBe(
      null,
    );
  });

  it("leaves 24px around it, and shows it larger without changing it", () => {
    const element = chart(bar);
    const include = [] as const;
    expect(chartToSvg(element, { include, background: "transparent" })).toContain(
      'width="68" height="138" viewBox="0 0 68 138"',
    );
    expect(chartToSvg(element, { include, scale: 2 })).toContain(
      'width="136" height="276" viewBox="0 0 68 138"',
    );
  });

  it("leaves out what is for the page: tooltips, buttons, hidden words and what isn't printed", () => {
    const words = (inside: string, options = {}) =>
      [...chartToSvg(chart(bar + inside), options).matchAll(/<text[^>]*>([^<]*)/g)].map(
        ([, text]) => text,
      );
    const at = 'data-box="110 40 20 12"';
    expect(
      words(
        `<i ${at}>kept</i><i ${at} data-slot="chart-tooltip">a</i><i ${at} data-slot="button">b</i>` +
          `<i ${at} class="print:hidden">c</i><i ${at} style="opacity:0">d</i>` +
          `<i ${at} style="visibility:hidden">e</i><i ${at} data-slot="chart-export">f</i>` +
          `<i ${at} data-slot="live-chart-toggle">g</i>` +
          '<i data-box="0 0 1 1" style="position:absolute;overflow:hidden;overflow-x:hidden">h</i>',
      ),
    ).toEqual(["Sales &amp; more", "kept"]);
    const legend = `<i ${at} data-slot="chart-legend">Online</i>`;
    expect(words(legend)).toContain("Online");
    expect(words(legend, { include: ["title"] })).not.toContain("Online");
    expect(words("", { include: [], source: "Source: us" })).toEqual(["Source: us"]);
    expect(words("", { title: "Another" })).toEqual(["Another"]);
  });

  it("leaves the page as it was", () => {
    const element = chart(`${bar}<button data-slot="button" style="color:red">Zoom</button>`);
    const before = document.body.innerHTML;
    chartToSvg(element, { source: "Source" });
    expect(document.body.innerHTML).toBe(before);
  });

  it("throws when nothing of it is there", () => {
    expect(() => chartToSvg(document.createElement("figure"))).toThrow(/isn't shown on the page/);
    expect(() => chartToSvg(chart(""))).toThrow(/nothing of it is drawn yet/);
    expect(document.querySelector("figure")?.getAttribute("style")).toBeNull();
  });
});

describe("chartName", () => {
  it("is what the chart is called", () => {
    expect(chartName(chart(""))).toBe("Sales & more");
    expect(chartName(chart('<h3 id="own"> Orders </h3>', 'aria-labelledby="own"'))).toBe("Orders");
    expect(chartName(document.createElement("div"))).toBe("");
  });
});
