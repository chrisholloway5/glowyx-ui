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

/** A line in a piece's own file that says where it means left and right: classes, a full stop, and why. */
const statement = /^[ \t]*\/\/ Physical sides: (.*)$/gm;

/** What such lines of a source allow, and what is wrong with them. */
function stated(source: string): { fine: Set<string>; problems: string[] } {
  const code = source.replace(statement, "");
  const used = new Set(physicalSides(code));
  const fine = new Set<string>();
  const problems: string[] = [];
  for (const [line, text = ""] of source.matchAll(statement)) {
    const words = text.split(/\s+/);
    const end = words.findIndex((word) => word.endsWith("."));
    const classes = words.slice(0, end + 1).map((word) => word.replace(/[.,]$/, ""));
    if (classes.length === 0 || words.length < end + 3) {
      problems.push(`write "// Physical sides: left-0 right-0. <why>", not "${line.trim()}"`);
    }
    for (const side of classes) {
      if (used.has(side)) fine.add(side);
      else problems.push(`states ${side}, which it doesn't have`);
    }
  }
  return { fine, problems };
}

/** The physical sides of a source that nothing allows, and what is wrong with what it states. */
function straySides(source: string, also: Iterable<string> = []): string[] {
  const { fine, problems } = stated(source);
  const allowed = new Set([...fine, ...also]);
  const sides = physicalSides(source.replace(statement, ""));
  return [...sides.filter((side) => !allowed.has(side)), ...problems];
}

/**
 * The places where left and right are meant, whichever way the page reads. A new piece says so in its
 * own file instead: `// Physical sides: left-0 right-0. Its side prop says left or right.`
 */
const allowed: Record<string, { why: string; classes: string[] }[]> = {
  "components/ui/drawer.tsx": [
    {
      why: "the drawer's side prop says left or right",
      classes: [
        "right-0",
        "rounded-l-(--glowyx-drawer-radius,--theme(--radius-xl))",
        "left-0",
        "rounded-r-(--glowyx-drawer-radius,--theme(--radius-xl))",
      ],
    },
  ],
  "components/ui/toast.tsx": [
    {
      why: "the Toaster's position prop says left or right",
      classes: [
        "left-(--glowyx-toast-edge,--spacing(4))",
        "left-(--glowyx-toast-edge,--spacing(6))",
        "right-(--glowyx-toast-edge,--spacing(4))",
        "right-(--glowyx-toast-edge,--spacing(6))",
      ],
    },
    {
      why: "the room round the toasts reaches the edge of the screen on that side, and is wider on the other",
      classes: ["-ml-4", "-ml-6", "pl-6", "pl-8", "-mr-4", "-mr-6", "pr-6", "pr-8"],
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
        "left-(--chart-near)",
        "right-(--chart-near)",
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

  it("lets a file say where it means left and right, and why", () => {
    const code = 'cn("left-0", end && "sm:right-1.5")';
    expect(straySides(code)).toEqual(["left-0", "right-1.5"]);
    const why = "// Physical sides: left-0 right-1.5. The side prop says left or right.";
    expect(straySides(`${why}\n${code}`)).toEqual([]);
    expect(straySides(`// Physical sides: left-0. It hangs there.\n${code}`)).toEqual([
      "right-1.5",
    ]);
    expect(straySides(`// Physical sides: left-0 right-1.5.\n${code}`)).toHaveLength(1);
    expect(straySides(`${why}\ncn("left-0")`)).toEqual(["states right-1.5, which it doesn't have"]);
  });

  // className is merged by class group: a caller's ps-4 replaces our ps-2, but not our pl-2. So a
  // side that changed from one kind to the other later would break what callers wrote.
  it("follow the writing direction, but for the places that mean left and right", () => {
    const stray = files.flatMap((file) => {
      const fine = allowed[file]?.flatMap(({ classes }) => classes);
      return straySides(readFileSync(join(src, file), "utf8"), fine).map(
        (side) => `${file}: ${side}`,
      );
    });
    expect(stray).toEqual([]);
  });

  // Only .tsx: the content files hold prose about top-right corners and the like.
  it("follow the writing direction on the docs site, whose examples people copy", () => {
    const pages = sources(docs, /\.tsx$/);
    expect(pages.length).toBeGreaterThan(100);
    const stray = pages.flatMap((file) =>
      straySides(readFileSync(join(docs, file), "utf8")).map((side) => `${file}: ${side}`),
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
