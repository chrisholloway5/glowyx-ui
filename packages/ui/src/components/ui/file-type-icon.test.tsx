import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { clampRgb, interpolate, wcagContrast } from "culori";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FileTypeIcon } from "./file-type-icon.js";

const kinds = [
  "document",
  "sheet",
  "slides",
  "pdf",
  "image",
  "video",
  "audio",
  "archive",
  "code",
  "data",
  "font",
  "model",
  "text",
  "folder",
  "other",
] as const;

const icon = () => document.querySelector("[data-slot=file-type-icon]") as SVGSVGElement;
const ending = () => document.querySelector("[data-slot=file-type-icon-extension]")?.textContent;
const show = (name: string) => {
  document.body.innerHTML = renderToStaticMarkup(<FileTypeIcon name={name} />);
  const shown = { kind: icon().dataset.kind, ending: ending() };
  document.body.innerHTML = "";
  return shown;
};

describe("FileTypeIcon", () => {
  it("knows the kind from the name and the type, and kind wins over both", () => {
    const { rerender } = render(<FileTypeIcon name="prices.xlsx" />);
    expect(icon()).toHaveAttribute("data-kind", "sheet");
    rerender(<FileTypeIcon name="prices" type="application/pdf" />);
    expect(icon()).toHaveAttribute("data-kind", "pdf");
    rerender(<FileTypeIcon name="prices.xlsx" type="application/pdf" kind="image" />);
    expect(icon()).toHaveAttribute("data-kind", "image");
    expect(ending()).toBe("XLSX");
    rerender(<FileTypeIcon />);
    expect(icon()).toHaveAttribute("data-kind", "other");
  });

  it("shows an unknown ending on a neutral sheet", () => {
    expect(show("engine.qzx")).toEqual({ kind: "other", ending: "QZX" });
    render(<FileTypeIcon name="engine.qzx" />);
    expect(icon().getAttribute("class")).toContain("--color-muted-foreground");
  });

  it("writes at most four letters, and none where a name has no ending", () => {
    expect(show("letter.docx").ending).toBe("DOCX");
    expect(show("https://example.com/files/report.pdf?v=1.2").ending).toBe("PDF");
    expect(show("backup.tar.gz").ending).toBe("GZ");
    expect(show("Song #1.mp3").ending).toBe("MP3");
    expect(show("film.3gp").ending).toBe("3GP");
    expect(show("Inter.woff2")).toEqual({ kind: "font", ending: undefined });
    for (const name of [".gitignore", "src/.npmrc", "LICENSE", "Taxes 2024", "v1.2", "a.", ""]) {
      expect(show(name).ending, name).toBeUndefined();
    }
  });

  it("leaves the ending out where there is no room or no wish for it", () => {
    const { rerender } = render(<FileTypeIcon name="a.pdf" size="lg" />);
    expect(ending()).toBe("PDF");
    rerender(<FileTypeIcon name="a.pdf" size="sm" />);
    expect(ending()).toBeUndefined();
    rerender(<FileTypeIcon name="a.pdf" variant="line" />);
    expect(ending()).toBeUndefined();
    rerender(<FileTypeIcon name="photos.old" kind="folder" />);
    expect(ending()).toBeUndefined();
    rerender(<FileTypeIcon name="a.pdf" showExtension={false} />);
    expect(ending()).toBeUndefined();
    rerender(<FileTypeIcon name="a.pdf" variant="tile" />);
    expect(ending()).toBe("PDF");
  });

  it.each(["sheet", "tile", "line"] as const)("has a drawing of its own for each kind: %s", (v) => {
    const shapes = kinds.map((kind) =>
      renderToStaticMarkup(<FileTypeIcon kind={kind} variant={v} />)
        .replace(/ data-kind="\w+"/, "")
        // What is left differs in more than a colour.
        .replace(/class="[^"]*"/g, ""),
    );
    expect(new Set(shapes).size).toBe(kinds.length);
  });

  it("keeps its letters at 4.5:1 and its sign at 3:1, light and dark", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/tokens.css"), "utf8");
    for (const [selector, dark] of [
      [":root", 0],
      ["\\.dark", 1],
    ] as const) {
      const block = new RegExp(`\\n  ${selector} \\{([^}]*)\\}`).exec(css)?.[1] ?? "";
      const token = (name = "") => {
        const value = new RegExp(`--${name}: ([^;]+);`).exec(block)?.[1];
        if (!value) throw new Error(`tokens.css has no --${name}`);
        return clampRgb(value) as NonNullable<ReturnType<typeof clampRgb>>;
      };
      for (const kind of kinds) {
        const classes = renderToStaticMarkup(<FileTypeIcon kind={kind} />);
        const hue = token(/icon-hue:--theme\(--color-([\w-]+)\)/.exec(classes)?.[1]);
        const share = Number(/icon-hue\)_(\d+)%,--theme\(--color-foreground/.exec(classes)?.[1]);
        const tint = /icon-hue\)_calc\((\d+)%_\+_(\d+)%/.exec(classes);
        const ink = interpolate([token("foreground"), hue], "oklab")(share / 100);
        const under = (Number(tint?.[1]) + Number(tint?.[2]) * dark) / 100;
        const paper = interpolate([token("card"), hue], "oklab")(under);
        expect(classes).toContain("icon-letters:--theme(--color-background)");
        expect(wcagContrast(token("background"), ink), kind).toBeGreaterThanOrEqual(4.5);
        // On a tile the letters have the sign's colour.
        expect(wcagContrast(ink, paper), kind).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("is hidden beside the name, or an image with a label, and passes props, a ref and classes on", () => {
    const ref = createRef<SVGSVGElement>();
    const { rerender } = render(<FileTypeIcon ref={ref} id="file" className="size-6" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    expect(icon()).toHaveAttribute("id", "file");
    expect(icon()).toHaveClass("size-6");
    expect(icon()).not.toHaveClass("size-8");
    rerender(<FileTypeIcon name="a.pdf" label="PDF" />);
    expect(screen.getByRole("img", { name: "PDF" })).toBe(icon());
  });
});
