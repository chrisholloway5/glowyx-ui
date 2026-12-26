import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WebFont } from "../../lib/load-web-font.js";
import {
  FontGlyphs,
  FontSpecimen,
  FontTester,
  FontWaterfall,
  FontWeights,
} from "./font-specimen.js";

/** A font that needs no loading. */
const bookish: WebFont = {
  family: "Bookish",
  class: "serif",
  scripts: ["Latin", "Greek"],
  weights: [400, 700],
  italic: true,
  source: "system",
  stack: "Georgia, serif",
};
const varied: WebFont = {
  ...bookish,
  variable: true,
  weights: [200, 300, 400, 500, 600, 700],
  axes: [
    { tag: "wght", min: 200, max: 700 },
    { tag: "wdth", min: 75, max: 100 },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("FontSpecimen", () => {
  it("gives its font to all parts, under headings one below the name", () => {
    render(<FontSpecimen font={bookish} headingLevel={3} />);
    const name = screen.getByRole("heading", { level: 3, name: "Bookish" });
    expect(name.style.fontFamily).toBe("Georgia, serif");
    expect(screen.getByText("Serif · 2 weights · Latin, Greek")).toBeInTheDocument();
    expect(
      screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent),
    ).toEqual(["Try the font", "Weights", "Sizes", "Letters"]);
    expect(screen.getByRole("textbox").style.fontFamily).toBe("Georgia, serif");
  });

  it("draws the finished thing on a server", () => {
    const html = renderToString(<FontSpecimen font={bookish} />);
    expect(html).toContain("All human beings");
    expect(html).not.toContain("data-loading=");
  });

  it("covers the samples until the font is there, and says once when it doesn't come", async () => {
    const font = { family: "Never Comes", weights: [400] };
    let give: (address: null) => void = () => {};
    const source = vi.fn(() => new Promise<null>((resolve) => (give = resolve)));
    Object.defineProperty(document, "fonts", { configurable: true, value: [] });
    render(<FontSpecimen font={font} source={source} />);
    const [line] = screen.getAllByText(/^All human beings/);
    expect(line).toHaveAttribute("data-loading");
    expect(line?.style.fontFamily).not.toContain("Never Comes");
    await act(async () => give(null));
    expect(screen.getAllByText(/^Never Comes can’t be shown/)).toHaveLength(1);
    expect(screen.getByText(/can’t be shown/).parentElement).toHaveAttribute("role", "status");
    expect(source).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(source).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(/can’t be shown/)).not.toBeInTheDocument();
    await act(async () => give(null));
    Reflect.deleteProperty(document, "fonts");
  });
});

describe("FontWaterfall and FontWeights", () => {
  it("shows a line in each size, and says it once", () => {
    render(<FontWaterfall fontFamily="Georgia" sizes={[12, 24]} text="Hello" />);
    const list = screen.getByRole("list", { name: "Sizes" });
    expect(within(list).getByText("24 px")).toBeInTheDocument();
    const [small, large] = within(list).getAllByText("Hello");
    expect(small?.style.fontSize).toBe("0.75rem");
    expect(small).not.toHaveAttribute("aria-hidden");
    expect(large).toHaveAttribute("aria-hidden", "true");
  });

  it("writes in the script that the font is made for", () => {
    render(<FontWaterfall font={{ ...bookish, scripts: ["Arabic", "Latin"] }} sizes={[20]} />);
    const line = screen.getByText(/^يولد/);
    expect(line).toHaveAttribute("lang", "ar");
    expect(line).toHaveAttribute("dir", "rtl");
  });

  it("names each weight, and shows italics only of a font that has them", () => {
    const { rerender } = render(<FontWeights font={bookish} text="Hi" italic />);
    expect(screen.getByText("Regular 400")).toBeInTheDocument();
    expect(screen.getByText("Bold 700")).toBeInTheDocument();
    expect(screen.getAllByText("Hi").map((line) => line.style.fontStyle)).toEqual([
      "",
      "italic",
      "",
      "italic",
    ]);
    rerender(<FontWeights font={{ ...bookish, italic: false }} text="Hi" italic />);
    expect(screen.getAllByText("Hi")).toHaveLength(2);
  });
});

describe("FontGlyphs", () => {
  const cells = () => screen.getAllByRole("gridcell");

  it("is one Tab stop, and names each letter with its code", () => {
    render(<FontGlyphs fontFamily="Georgia" sets={["figures", "gé"]} />);
    expect(cells().filter((cell) => cell.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByRole("gridcell", { name: "g, U+0067" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "0, U+0030" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("goes through the letters by row, and opens one with Enter, Space or a press", async () => {
    const onValueChange = vi.fn();
    render(
      <FontGlyphs fontFamily="Georgia" sets={["abcdefghijklm"]} onValueChange={onValueChange} />,
    );
    // jsdom lays nothing out: eight to a row, as on a server.
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("gridcell", { name: /^a,/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("gridcell", { name: /^i,/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("j");
    expect(screen.getByText("U+006A")).toBeInTheDocument();
    // The last row ends before the others do.
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("gridcell", { name: /^m,/ })).toHaveFocus();
    await userEvent.keyboard("{Home} ");
    expect(onValueChange).toHaveBeenLastCalledWith("i");
    await userEvent.keyboard("c");
    expect(screen.getByRole("gridcell", { name: /^c,/ })).toHaveFocus();
    await userEvent.click(screen.getByRole("gridcell", { name: /^f,/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("f");
  });

  it("begins again with the first letter of another font, unless one was chosen", async () => {
    const code = () => document.querySelector("[data-slot=font-glyphs-code]")?.textContent;
    const greek: WebFont = { ...bookish, scripts: ["Greek"] };
    const { rerender } = render(<FontGlyphs font={{ ...bookish, scripts: ["Latin"] }} />);
    expect(code()).toBe("U+0041");
    rerender(<FontGlyphs font={greek} />);
    expect(code()).toBe("U+0391");
    await userEvent.click(screen.getByRole("gridcell", { name: /^Ω, / }));
    rerender(<FontGlyphs font={bookish} />);
    expect(code()).toBe("U+03A9");
  });

  it("leaves the large letter to its owner", async () => {
    render(<FontGlyphs fontFamily="Georgia" sets={["ab"]} value="a" />);
    await userEvent.click(screen.getByRole("gridcell", { name: /^b,/ }));
    expect(screen.getByRole("gridcell", { name: /^a,/ })).toHaveAttribute("aria-selected", "true");
  });

  it("marks a letter that the font lacks", async () => {
    vi.stubGlobal("CanvasRenderingContext2D", class {});
    const pen = {
      font: "",
      measureText(letter: string) {
        const isOwn = pen.font.includes("Georgia") && letter !== "ő" && letter < "\u{10FFFD}";
        return { width: isOwn ? 1 : pen.font.includes("mono") ? 2 : 3 };
      },
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(pen as never);
    render(<FontGlyphs fontFamily="Georgia" sets={["ao"]} defaultValue="a" />);
    await screen.findByRole("gridcell", { name: "a, U+0061" });
    render(<FontGlyphs fontFamily="Georgia, serif" sets={["ő"]} />);
    const cell = await screen.findByRole("gridcell", { name: "ő, U+0151, not in this font" });
    expect(cell).toHaveAttribute("data-missing");
    expect(cell.style.fontFamily).toBe("");
    expect(screen.getByText("Not in this font")).toBeInTheDocument();
    // Nor is a letter from outside the table passed off as the font's.
    render(<FontGlyphs fontFamily="Georgia, sans" sets={["b"]} defaultValue="ő" />);
    await waitFor(() => expect(screen.getAllByText("Not in this font")).toHaveLength(2));
  });

  it("draws only the rows near the window when there are thousands", () => {
    const signs = Array.from({ length: 4000 }, (_, at) => String.fromCodePoint(0x4e00 + at));
    render(<FontGlyphs fontFamily="Georgia" sets={[signs.join("")]} />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-rowcount", "500");
    expect(cells().length).toBeLessThan(400);
  });
});

describe("FontTester", () => {
  // A slider shows its thumb once it knows how wide it is.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 200, 20),
    );
  });

  it("takes plain text, and shows its first text when it is empty", async () => {
    const onValueChange = vi.fn();
    render(<FontTester fontFamily="Georgia" defaultValue="Hello" onValueChange={onValueChange} />);
    const field = screen.getByRole("textbox", { name: "Try the font" });
    await userEvent.clear(field);
    expect(field).toHaveAttribute("placeholder", "Hello");
    await userEvent.click(field);
    await userEvent.paste({
      getData: (type: string) => (type === "text/html" ? "<b>Bold</b>" : "Bold"),
    } as DataTransfer);
    expect(field).toHaveValue("Bold");
    await userEvent.keyboard("{Enter}!");
    expect(onValueChange).toHaveBeenLastCalledWith("Bold!");
  });

  it("changes its first text with the font, and keeps what somebody has written", async () => {
    const arabic: WebFont = { ...bookish, scripts: ["Arabic", "Latin"] };
    const { rerender } = render(<FontTester font={bookish} />);
    const field = screen.getByRole("textbox");
    const english = (field as HTMLInputElement).value;
    rerender(<FontTester font={arabic} />);
    expect(field).toHaveAttribute("dir", "rtl");
    expect((field as HTMLInputElement).value).toMatch(/^\p{Script=Arabic}/u);
    await userEvent.clear(field);
    expect(field).toHaveValue("");
    await userEvent.type(field, "Mine");
    rerender(<FontTester font={bookish} />);
    expect(field).toHaveValue("Mine");
    expect(field).toHaveAttribute("placeholder", english);
  });

  it("takes several lines as a block, with their height", async () => {
    render(<FontTester fontFamily="Georgia" defaultValue="" multiline />);
    const field = screen.getByRole("textbox");
    await userEvent.type(field, "a{Enter}b");
    expect(field).toHaveValue("a\nb");
    expect(await screen.findByRole("slider", { name: "Line height" })).toBeInTheDocument();
  });

  it("shows only controls that the font has something for", async () => {
    const { rerender } = render(<FontTester font={bookish} />);
    const names = async () => (await screen.findAllByRole("slider")).length;
    expect(await names()).toBe(3);
    expect(screen.queryByText("Width")).not.toBeInTheDocument();
    rerender(<FontTester font={varied} controls={["width"]} />);
    expect(await names()).toBe(1);
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });

  it("says a weight by its name, and goes from one that is there to the next", async () => {
    const onSettingsChange = vi.fn();
    render(<FontTester font={bookish} onSettingsChange={onSettingsChange} />);
    const weight = await screen.findByRole("slider", { name: "Weight" });
    expect(weight).toHaveAttribute("aria-valuetext", "Regular 400");
    fireEvent.change(weight, { target: { value: "1" } });
    expect(weight).toHaveAttribute("aria-valuetext", "Bold 700");
    expect(screen.getByRole("textbox").style.fontWeight).toBe("700");
    expect(onSettingsChange).toHaveBeenLastCalledWith(expect.objectContaining({ weight: 700 }));
  });

  it("leaves the text as it is while the file of another weight is on its way", async () => {
    const waiting: (() => void)[] = [];
    vi.stubGlobal(
      "FontFace",
      class {
        weight = "400";
        load = () => new Promise((resolve) => waiting.push(() => resolve(this)));
      },
    );
    Object.defineProperty(document, "fonts", { configurable: true, value: new Set() });
    const come = () => act(async () => waiting.shift()?.());
    const font = { family: "By Weight", weights: [400, 700] };
    const source = ({ weight }: { weight: number }) => `/by-${weight}.woff2`;
    render(<FontTester font={font} source={source} />);
    await act(async () => {});
    const field = screen.getByRole("textbox");
    expect(field).toHaveAttribute("data-loading");
    await come();
    expect(field).not.toHaveAttribute("data-loading");
    const weight = await screen.findByRole("slider", { name: "Weight" });
    fireEvent.change(weight, { target: { value: "1" } });
    await act(async () => {});
    expect(weight).toHaveAttribute("aria-valuetext", "Bold 700");
    expect(field).not.toHaveAttribute("data-loading");
    expect(field.style.fontFamily).toContain("By Weight");
    expect(field.style.fontWeight).toBe("400");
    await come();
    expect(field.style.fontWeight).toBe("700");
    Reflect.deleteProperty(document, "fonts");
  });

  it("takes a value past the end of an axis back to the end", async () => {
    render(<FontTester font={varied} defaultSettings={{ weight: 950, width: 40, size: 900 }} />);
    const { style } = screen.getByRole("textbox");
    expect([style.fontWeight, style.fontSize]).toEqual(["700", "10rem"]);
    expect(await screen.findByRole("slider", { name: "Width" })).toHaveAttribute(
      "aria-valuetext",
      "75%",
    );
  });

  it("aligns the text and switches features", async () => {
    render(<FontTester font={bookish} controls={["align", "features"]} />);
    await userEvent.click(screen.getByRole("radio", { name: "Centre" }));
    await userEvent.click(screen.getByRole("button", { name: "Slashed zero" }));
    const field = screen.getByRole("textbox");
    expect(field.style.textAlign).toBe("center");
    expect(field.style.fontFeatureSettings || field.getAttribute("style")).toContain("zero");
  });
});

it("says which part has no font", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<FontWaterfall />)).toThrow("needs a font");
});
