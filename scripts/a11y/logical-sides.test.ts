import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const src = join(root, "packages", "ui", "src");
const docs = join(root, "apps", "docs", "src");

function sources(dir: string, extension: RegExp): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((name) => name.replaceAll("\\", "/"))
    .filter((name) => extension.test(name) && !/\.test\.tsx?$/.test(name));
}

const files = sources(src, /\.tsx?$/);

/** A class that names the left or the right: a padding, margin, inset, border, corner, float or text side. */
const physicalSide =
  /^-?((scroll-)?[mp][lr]-.+|(left|right)-(\d|\[|\(|auto|full|px).*|(border|rounded)-([lr]|[tb][lr])(-.+)?|(text|float|clear)-(left|right))$/;

/** Every physical side in a source, as written, without the variants in front of it. */
function physicalSides(source: string): string[] {
  return Array.from(source.matchAll(/[^\s"'`]+/g), ([token]) =>
    // Past the last colon that isn't inside brackets.
    token.replace(/^.*:(?![^[]*\])/, ""),
  ).filter((utility) => physicalSide.test(utility));
}

/** The places where left and right are meant, whichever way the page reads. */
const allowed: Record<string, { why: string; classes: string[] }[]> = {
  "components/ui/drawer.tsx": [
    {
      why: "the drawer's side prop says left or right",
      classes: ["right-0", "rounded-l-xl", "left-0", "rounded-r-xl"],
    },
  ],
  "components/ui/toast.tsx": [
    {
      why: "the Toaster's position prop says left or right",
      classes: ["left-4", "left-6", "right-4", "right-6"],
    },
    {
      why: "the room round the toasts reaches the edge of the screen on that side, and is wider on the other",
      classes: ["-ml-4", "-ml-6", "pl-4", "pl-6", "pl-8", "-mr-4", "-mr-6", "pr-4", "pr-6", "pr-8"],
    },
    { why: "with -translate-x-1/2, which is physical too, it centres", classes: ["left-1/2"] },
  ],
  "components/charts/chart-parts.tsx": [
    {
      why: "a plot's axis runs left to right on every page, with its scale on the left",
      classes: [
        "ml-(--chart-gutter)",
        "right-full",
        "pr-2",
        "text-right",
        "left-(--chart-px)",
        "left-[calc(var(--chart-px)+0.75rem)]",
        "right-[calc(100%-var(--chart-px)+0.75rem)]",
        "left-auto",
      ],
    },
  ],
};

describe("sides", () => {
  it("tells physical classes from logical ones and from prose", () => {
    const physical =
      "pl-2 sm:-mr-1 left-1/2 data-[side=left]:right-[calc(1rem+2px)] rounded-l-xl border-r text-left scroll-pl-1";
    expect(physicalSides(physical)).toHaveLength(8);
    const other =
      "ps-2 -me-1 start-1/2 inset-x-0 rounded-s-xl rounded-lg border-e text-start data-[side=left]:top-0 // right-to-left, a right-click";
    expect(physicalSides(other)).toEqual([]);
  });

  // className is merged by class group: a caller's ps-4 replaces our ps-2, but not our pl-2. So a
  // side that changed from one kind to the other later would break what callers wrote.
  it("follow the writing direction, but for the places that mean left and right", () => {
    const stray = files.flatMap((file) => {
      const fine = new Set(allowed[file]?.flatMap(({ classes }) => classes));
      return physicalSides(readFileSync(join(src, file), "utf8"))
        .filter((side) => !fine.has(side))
        .map((side) => `${file}: ${side}`);
    });
    expect(stray).toEqual([]);
  });

  // Only .tsx: the content files hold prose about top-right corners and the like.
  it("follow the writing direction on the docs site, whose examples people copy", () => {
    const pages = sources(docs, /\.tsx$/);
    expect(pages.length).toBeGreaterThan(100);
    const stray = pages.flatMap((file) =>
      physicalSides(readFileSync(join(docs, file), "utf8")).map((side) => `${file}: ${side}`),
    );
    expect(stray).toEqual([]);
  });

  it("allows no place that is gone", () => {
    for (const [file, places] of Object.entries(allowed)) {
      const used = physicalSides(readFileSync(join(src, file), "utf8"));
      expect(used, file).toEqual(expect.arrayContaining(places.flatMap(({ classes }) => classes)));
    }
  });
});
