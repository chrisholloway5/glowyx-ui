/**
 * The files a new piece starts with. They pass every check as they are, and each `TODO:` in them says
 * what a person has to write. A skeleton shows the pattern; it isn't a design.
 */

import type {
  BlockItem,
  ComponentItem,
  EffectItem,
  Kind,
} from "../../apps/docs/src/content/item.ts";
import { familyLines, readKnown } from "../items/families.ts";
import { SOURCES } from "../items/library.ts";
import { ENTRIES } from "../items/load.ts";
import { camel, pascal } from "../sync/docs-lists.ts";
import type { ThemeValues } from "../theme/tokens.ts";
import { themeRule } from "../theme/write-css.ts";

const every = <Category extends string>(categories: Record<Category, true>) =>
  Object.keys(categories) as Category[];

/** The categories to choose from, for each kind that has more than one. */
export const choices = {
  component: every<ComponentItem["category"]>({
    forms: true,
    dates: true,
    "data-display": true,
    media: true,
    navigation: true,
    layout: true,
    overlays: true,
    feedback: true,
    ai: true,
    commerce: true,
    typography: true,
  }),
  effect: every<EffectItem["category"]>({
    "text-effects": true,
    "background-effects": true,
    "interactive-effects": true,
  }),
  block: every<BlockItem["category"]>({
    "website-templates": true,
    "app-templates": true,
    "shop-templates": true,
  }),
} as const satisfies Partial<Record<Kind, readonly string[]>>;

export interface NewPiece {
  id: string;
  title: string;
  /** One of `choices`, for a kind that has some. */
  category?: string | undefined;
  /** For a theme: the values it begins with. */
  values?: ThemeValues;
  /** For a whole template: the version that it comes with. */
  since?: string;
}

type Files = Record<string, string>;

const examplePath = (id: string) => `apps/docs/src/examples/${id}-basic.tsx`;

const words = {
  description:
    'description: "TODO: say what it is for in one plain sentence of at most 90 characters.",',
  keywords:
    'keywords: ["TODO: three to eight other names for it and jobs people have for it, each a text of its own"],',
  accessibility:
    'accessibility: "TODO: say what it is to a screen reader, and what the page around it has to add.",',
  motion:
    'motion: "TODO: say what moves, what happens to it with reduced motion, and what it costs.",',
};

/** What the changelog says of it. A template and a font have none: the package doesn't hold them. */
function note({ id, title }: NewPiece): Files {
  return {
    [`.changeset/${id}.md`]: `---
"glowyx-ui": minor
---

**${title}:** TODO: say what it does for the people who use the library, in one or two sentences.
`,
  };
}

/** The tests that each piece with a class of its own starts with. */
const partTests = (
  name: string,
  folder: string,
  make: string,
) => `import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ${name} } from "./${folder}.js";

describe("${name}", () => {
  // TODO: prove what it does first, state by state. The tests below hold for every piece.
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(${make.replace("/>", `ref={ref} className="opacity-50" />`)});
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(${make})).not.toBe("");
  });

  it("has no axe violations", async () => {
    render(${make});
    await expectNoA11yViolations(document.body);
  });
});
`;

function component(piece: NewPiece): Files {
  const { id, title, category } = piece;
  const name = pascal(id);
  return {
    [`${SOURCES}/components/ui/${id}.tsx`]: `import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface ${name}OwnProps {
  /** The space inside. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
}

export type ${name}Props = ${name}OwnProps & PartProps<"div">;

const sizeClasses: Record<NonNullable<${name}OwnProps["size"]>, string> = {
  sm: "p-3 text-sm",
  md: "p-4 text-sm",
  lg: "p-6 text-base",
};

/** TODO: say what it is for, and make it. With state, effects or handlers it starts with "use client". */
export const ${name} = forwardRef<HTMLElement, ${name}Props>(function ${name}(
  { size = "md", ...props },
  ref,
) {
  return usePart(
    "div",
    "${id}",
    cn("rounded-xl border border-border bg-card text-card-foreground", sizeClasses[size]),
    props,
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
`,
    [`${SOURCES}/components/ui/${id}.test.tsx`]: partTests(name, id, `<${name} />`),
    [`${ENTRIES}/${id}.ts`]: `import type { ${name}OwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<${name}OwnProps> = {
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The space inside." },
};

export default {
  kind: "component",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "${category}",
  ${words.keywords}
  imports: ["${name}"],
  usage: "export function Example() {\\n  return <${name}>Hello</${name}>;\\n}",
  examples: ["${id}-basic"],
  props: [{ component: "${name}", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  ${words.accessibility}
} as const satisfies Item;
`,
    [examplePath(id)]: `import { ${name} } from "glowyx-ui";

// TODO: show the plainest use, with words that somebody would really write.
export default function ${name}Basic() {
  return <${name}>Hello</${name}>;
}
`,
    [`apps/docs/src/variants/${id}.tsx`]: `import { ${name} } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/${id}.ts";

export default function ${name}Variant({ size }: CombinationOf<typeof entry>) {
  return <${name} size={size}>Hello</${name}>;
}
`,
    ...note(piece),
  };
}

function chart(piece: NewPiece): Files {
  const { id, title } = piece;
  const name = pascal(id);
  return {
    [`${SOURCES}/components/charts/${id}.tsx`]: `import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface ${name}Point {
  label: string;
  value: number;
}

export interface ${name}OwnProps {
  /** One row for each value, in the order they are drawn. */
  data: readonly ${name}Point[];
  /** The chart's name. */
  label: string;
}

export type ${name}Props = ${name}OwnProps & Omit<PartProps<"figure">, "children">;

/** TODO: say what it shows, and draw it. lib/chart-utils and components/charts/chart-parts have the parts the charts share. */
export const ${name} = forwardRef<HTMLElement, ${name}Props>(function ${name}(
  { data, label, ...props },
  ref,
) {
  return usePart(
    "figure",
    "${id}",
    "text-foreground text-sm",
    {
      ...props,
      children: (
        <ul data-slot="${id}-values" className="grid gap-1">
          {data.map((point) => (
            <li key={point.label} data-slot="${id}-value">
              {point.label}: {point.value}
            </li>
          ))}
        </ul>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "aria-label": label },
  );
});
`,
    [`${SOURCES}/components/charts/${id}.test.tsx`]: partTests(
      name,
      id,
      `<${name} data={[{ label: "Mon", value: 3 }]} label="Orders" />`,
    ),
    [`${ENTRIES}/${id}.ts`]: `import type { ${name}OwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<${name}OwnProps> = {
  data: {
    type: "readonly ${name}Point[]",
    description: "One row for each value, in the order they are drawn: a label and a number.",
  },
  label: { type: "string", description: "The chart's name." },
};

export default {
  kind: "chart",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "charts",
  ${words.keywords}
  imports: ["${name}"],
  usage:
    'export function Orders() {\\n  return <${name} data={[{ label: "Mon", value: 3 }]} label="Orders" />;\\n}',
  examples: ["${id}-basic"],
  props: [{ component: "${name}", rows: ownProps, inherits: renderNote("figure") }],
  // TODO: name what its props can make of it, as line-chart.ts does, and draw it in src/variants/${id}.tsx.
  variants: null,
  notes: [
    layoutNote(
      "TODO: say how tall it is, and how to change that with Tailwind and without.",
      "TODO: say what of it follows the page in a right-to-left one, and what follows the screen.",
    ),
    chartColoursNote,
  ],
  ${words.accessibility}
} as const satisfies Item;
`,
    [examplePath(id)]: `import { ${name} } from "glowyx-ui";

const orders = [
  { label: "Mon", value: 32 },
  { label: "Tue", value: 41 },
  { label: "Wed", value: 38 },
];

// TODO: show the plainest use, with numbers that could be somebody's.
export default function ${name}Basic() {
  return <${name} data={orders} label="Orders per day" />;
}
`,
    ...note(piece),
  };
}

function effect(piece: NewPiece): Files {
  const { id, title, category } = piece;
  const name = pascal(id);
  const background = category === "background-effects";
  const element = category === "text-effects" ? "span" : "div";
  const [props, own, classes, use] = background
    ? [
        `Omit<UseRenderComponentProps<"div">, "ref" | "children">`,
        '"aria-hidden": "true",\n    ',
        "glowyx pointer-events-none absolute inset-0 -z-10 rounded-[inherit]",
        `<div style={{ position: "relative", isolation: "isolate" }}><${name} />Hello</div>`,
      ]
    : [
        `Omit<UseRenderComponentProps<"${element}">, "ref">`,
        "",
        element === "span" ? "glowyx inline-block" : "glowyx",
        `<${name}>Hello</${name}>`,
      ];
  return {
    [`${SOURCES}/components/effects/${id}.tsx`]: `import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef } from "react";
import { useRender } from "../../hooks/use-render.js";

export interface ${name}OwnProps {
  /** Holds it where it is. Default \`false\`. */
  paused?: boolean | undefined;
}

export type ${name}Props = ${props} & ${name}OwnProps;

/**
 * TODO: say what it does, and make it move. What keeps moving stops with \`paused\`, off-screen
 * (useInView), in a hidden tab (usePageVisible) and with reduced motion, as in aurora.tsx.
 */
export const ${name} = forwardRef<HTMLElement, ${name}Props>(function ${name}(
  { paused = false, render, className, ...props },
  ref,
) {
  const own: Record<string, unknown> = {
    ${own}"data-paused": paused ? "" : undefined,
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    className: cn("${classes}", className),
  };
  return useRender({
    defaultTagName: "${element}",
    render,
    ref,
    props: mergeProps<"${element}">(props, own),
  });
});
`,
    [`${SOURCES}/components/effects/${id}.test.tsx`]: partTests(name, id, `<${name} />`),
    [`${ENTRIES}/${id}.ts`]: `import type { ${name}OwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<${name}OwnProps> = {
  paused: { type: "boolean", default: "false", description: "Holds it where it is." },
};

export default {
  kind: "effect",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "${category}",
  ${words.keywords}
  imports: ["${name}"],
  usage: ${JSON.stringify(`export function Example() {\n  return ${use};\n}`)},
  examples: ["${id}-basic"],
  props: [{ component: "${name}", rows: ownProps, inherits: renderNote("${element}") }],
  // TODO: name what its props can make of it, as line-chart.ts does, or say why it has one look.
  variants: null,
  ${words.accessibility}
  ${words.motion}
} as const satisfies Item;
`,
    [examplePath(id)]: `import { ${name} } from "glowyx-ui";

// TODO: show it where somebody would use it.
export default function ${name}Basic() {
  return ${background ? `<div className="relative isolate p-8"><${name} />Hello</div>` : `<${name}>Hello</${name}>`};
}
`,
    ...note(piece),
  };
}

function icon(piece: NewPiece): Files {
  const { id, title } = piece;
  const name = pascal(id);
  return {
    [`${SOURCES}/components/icons/${id}.tsx`]: `import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef } from "react";

export interface ${name}OwnProps {
  /** Which of its two states it shows. Default \`false\`. */
  active?: boolean | undefined;
}

export type ${name}Props = ${name}OwnProps & Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** TODO: say what it shows in each state, and draw it on this grid of 24. It is decoration: the control around it has the name. */
export const ${name} = forwardRef<SVGSVGElement, ${name}Props>(function ${name}(
  { active = false, className, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      data-slot="${id}"
      data-active={active ? "" : undefined}
      viewBox="0 0 24 24"
      className={cn(
        "size-4 shrink-0 fill-none stroke-2 stroke-current [stroke-linecap:round] [stroke-linejoin:round]",
        className,
      )}
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        data-slot="${id}-shape"
        className={cn(
          "transition-[fill] duration-150 motion-reduce:transition-none",
          active ? "fill-current" : "fill-transparent",
        )}
      />
    </svg>
  );
});
`,
    [`${SOURCES}/components/icons/${id}.test.tsx`]: partTests(name, id, `<${name} />`),
    [`${ENTRIES}/${id}.ts`]: `import type { ${name}OwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<${name}OwnProps> = {
  active: {
    type: "boolean",
    default: "false",
    description: "Which of its two states it shows.",
  },
};

export default {
  kind: "icon",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "icons",
  ${words.keywords}
  imports: ["${name}"],
  usage: "export function Example() {\\n  return <${name} active />;\\n}",
  examples: ["${id}-basic"],
  props: [{ component: "${name}", rows: ownProps }],
  variants: { axes: { active: [false, true] } },
  ${words.accessibility}
  ${words.motion}
} as const satisfies Item;
`,
    [examplePath(id)]: `import { ${name} } from "glowyx-ui";

// TODO: show it in the control that people press.
export default function ${name}Basic() {
  return <${name} active />;
}
`,
    [`apps/docs/src/variants/${id}.tsx`]: `import { ${name} } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/${id}.ts";

export default function ${name}Variant({ active }: CombinationOf<typeof entry>) {
  return <${name} active={active} />;
}
`,
    ...note(piece),
  };
}

function hook(piece: NewPiece): Files {
  const { id, title } = piece;
  const name = camel(id);
  const example = `${pascal(id)}Basic`;
  return {
    [`${SOURCES}/hooks/${id}.ts`]: `"use client";

import { useState } from "react";

/** TODO: say what it gives, when it changes and what it is on a server, and make it. */
export function ${name}(initial = false): boolean {
  const [value] = useState(initial);
  return value;
}
`,
    [`${SOURCES}/hooks/${id}.test.tsx`]: `import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ${name} } from "./${id}.js";

describe("${name}", () => {
  // TODO: prove when it changes, what it leaves behind when it goes, and what it is on a server.
  it("starts with what it is given", () => {
    expect(renderHook(() => ${name}()).result.current).toBe(false);
    expect(renderHook(() => ${name}(true)).result.current).toBe(true);
  });
});
`,
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "hooks",
  ${words.keywords}
  imports: ["${name}"],
  usage:
    'export function Example() {\\n  const value = ${name}();\\n  return <p>{value ? "Yes" : "No"}</p>;\\n}',
  clientUsage: true,
  examples: ["${id}-basic"],
  signature: "${name}(initial?: boolean): boolean",
  parameters: {
    initial: { type: "boolean", default: "false", description: "What it starts with." },
  },
  returns: { type: "boolean", description: "TODO: say what it returns, and when that changes." },
} as const satisfies Item;
`,
    [examplePath(id)]: `"use client";

import { ${name} } from "glowyx-ui";

// TODO: show what somebody does with it.
export default function ${example}() {
  const value = ${name}();
  return <p>{value ? "Yes" : "No"}</p>;
}
`,
    ...note(piece),
  };
}

/** The entry of a template, with where its texts stand if they have a file of their own. */
function blockEntry({ id, title, category }: NewPiece, hint = ""): Files {
  const placed = familyLines(id, readKnown());
  return {
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "${category}",
  ${placed.length > 0 ? placed.join("\n  ") : "// TODO: name its family, one of content/families.ts, for its place in the gallery."}
  ${words.keywords}
  makeItYours: [{ text: "${hint}TODO: say what to change first, and where it stands." }],
  ${words.accessibility}
} as const satisfies Item;
`,
  };
}

/**
 * A section of a website or a shop: in the frame that all of them share, with its words in a file of their
 * own, and with the test of what every section does.
 */
function section(piece: NewPiece): Files {
  const { id, title } = piece;
  const name = pascal(id);
  const folder = `apps/docs/src/blocks/${id}`;
  return {
    [`${folder}/${id}-data.tsx`]: `/** What people read, by the names of the props. A list or a picture is exported under its prop's name. */
export const text = {
  title: "${title}",
  description: "TODO: write what stands there on a real page. The company is made up.",
};
`,
    [`${folder}/${id}.tsx`]: `import {
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { text } from "./${id}-data";

export interface ${name}Props extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
}

/** TODO: make it, and say here what it is. Its columns go by the room it has, with @2xl: and @5xl:, not by the window. */
export function ${name}({
  title = text.title,
  description = text.description,
  ...props
}: ${name}Props) {
  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
    </Section>
  );
}
`,
    [`${folder}/${id}.test.tsx`]: `// @vitest-environment jsdom
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ${name} } from "./${id}";
import * as data from "./${id}-data";

// TODO: name its other looks and all that may be left out, and prove what somebody does with it.
testSectionContract(${name}, { looks: [], optional: { description: null }, data });
`,
    ...blockEntry(piece, `The texts stand in \`${id}-data.tsx\`. `),
  };
}

/** A screen of an app. */
function screen(piece: NewPiece): Files {
  const { id, title } = piece;
  const name = pascal(id);
  const folder = `apps/docs/src/blocks/${id}`;
  return {
    [`${folder}/${id}.tsx`]: `import { Card, CardContent, CardHeader, CardTitle } from "glowyx-ui";

/** TODO: make it. It has to be right at 320, 768 and 1280 px, and its text is for its reader to change. */
export function ${name}() {
  return (
    <section aria-labelledby="${id}-title" className="p-4">
      <Card>
        <CardHeader>
          <CardTitle render={<h2 id="${id}-title">${title}</h2>} />
        </CardHeader>
        <CardContent>Hello</CardContent>
      </Card>
    </section>
  );
}
`,
    [`${folder}/${id}.test.tsx`]: `// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../../../packages/ui/test/a11y";
import { ${name} } from "./${id}";

afterEach(cleanup);

describe("${name}", () => {
  // TODO: prove what somebody does with it. The two tests below hold for every template.
  it("is a section with a name", () => {
    render(<${name} />);
    expect(screen.getByRole("region").getAttribute("aria-labelledby")).toBe("${id}-title");
  });

  it("has no axe violations", async () => {
    render(<${name} />);
    await expectNoA11yViolations(document.body);
  });
});
`,
    ...blockEntry(piece),
  };
}

/** A site of one page that starts and builds as it is. `npm run sync` puts the files of its sections beside it. */
function template({ id, title, since }: NewPiece): Files {
  const folder = `templates/${id}`;
  return {
    [`${folder}/README.md`]: `# ${title}

TODO: say what it is for in one sentence. A Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com).

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:3000. It needs no key, no account and no server.

- **Words**: \`content/\` holds what several pages share, and \`components/<section>/<section>-data.tsx\` the words of one section.
- **Look**: \`content/look.ts\`.
- **Pages**: \`content/site.ts\` names each one once. The menus, the links and the sitemap take the address from there.
`,
    [`${folder}/content/site.ts`]: `/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const site = {
  // TODO: a name that belongs to nobody. Look it up first.
  name: "${title}",
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://${id}.example",
  /** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
  colour: "#1f2937",
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: \`/\${string}\`, title: string, description: string): Page => ({
  title,
  description,
  href: \`\${base}\${path}\`,
});

/** Every page, once. The menus, the sitemap and all links take the address from here. */
export const pages = {
  home: page("/", "${title}", "TODO: say in one sentence what the site is for."),
};

/** For the sitemap and the pictures of shared links: with the pages that are made from a list. */
export const allPages = (): Page[] => Object.values(pages);
`,
    [`${folder}/app/globals.css`]: `@import "tailwindcss";
@import "glowyx-ui/theme-only.css";
@import "./glowyx-ui.css";
@import "./look.css";
`,
    [`${folder}/app/icon.svg`]: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <title>${title}</title>
  <rect width="32" height="32" rx="8" fill="#1f2937" />
  <circle cx="16" cy="16" r="6" fill="#fff" />
</svg>
`,
    [`${folder}/app/layout.tsx`]: `import {
  SkipLink,
  ThemeProvider,
  ThemeScript,
  type ThemeScriptOptions,
  themeClasses,
} from "glowyx-ui";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LightOnPaper } from "@/components/light-on-paper";
import { RouterLinks } from "@/components/router-links";
import { look } from "@/content/look";
import { site } from "@/content/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: \`%s | \${site.name}\` },
};

export const viewport: Viewport = { themeColor: site.colour };

const theme = { defaultSettings: look } satisfies ThemeScriptOptions;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script sets day or night before the first paint, so React finds another class than it wrote.
    <html lang="en" className={themeClasses(look)} suppressHydrationWarning>
      <head>
        <ThemeScript {...theme} />
      </head>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <ThemeProvider {...theme}>
          <SkipLink />
          {/* TODO: its header above, and its footer below. */}
          <main id="main" className="flex-1">
            {children}
          </main>
          <RouterLinks />
          <LightOnPaper />
        </ThemeProvider>
      </body>
    </html>
  );
}
`,
    [`${folder}/app/page.tsx`]: `import { Heading } from "glowyx-ui";
import type { Metadata } from "next";
import { CtaCentered } from "@/components/cta-centered/cta-centered";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: site.name },
};

export default function Home() {
  return (
    <>
      <Heading level={1} className="px-4 pt-16 text-center">
        {pages.home.title}
      </Heading>
      <CtaCentered />
    </>
  );
}
`,
    [`${folder}/app/not-found.tsx`]: `import { Heading, Link } from "glowyx-ui";
import { pages } from "@/content/site";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-4 px-4 py-24">
      <Heading level={1}>This page isn't here</Heading>
      <Link href={pages.home.href}>Go to the first page</Link>
    </div>
  );
}
`,
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "templates",
  ${words.keywords}
  // TODO: check the version of the package that it comes with: this is the one that is being built.
  since: "${since}",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "TODO: say what people can do on this page.",
      sections: ["cta-centered"],
    },
  ],
  // TODO: choose a look that no other template has.
  look: { pairing: "font-pairing-clear", settings: { brand: "blue" } },
  makeItYours: [{ text: "TODO: say what to change first, and where it stands." }],
  accessibility:
    "TODO: say what holds for the whole site, and what somebody who changes it has to keep.",
} as const satisfies Item;
`,
  };
}

const block = (piece: NewPiece) =>
  piece.category === "app-templates" ? screen(piece) : section(piece);

/** The default theme's values on a class of its own: `theme-forest` for themes/theme-forest.css. */
function theme(piece: NewPiece): Files {
  const { id, title, values = { light: {}, dark: {}, plain: {} } } = piece;
  return {
    [`${SOURCES}/themes/${id}.css`]: `/* ${title}: TODO: say in one line what it is, and choose its colours. These are the default theme's. */
@layer theme {
${themeRule(id.replace(/^theme-/, ""), values)}
}
`,
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "themes",
  ${words.keywords}
} as const satisfies Item;
`,
    ...note(piece),
  };
}

function font(piece: NewPiece): Files {
  const { id, title } = piece;
  return {
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "${id}",
  title: "${title}",
  ${words.description}
  category: "typography",
  ${words.keywords}
  // TODO: check each of these on the family's own page: its names, its files and its licence.
  font: {
    family: "${title}",
    import: "${title.replaceAll(" ", "_")}",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/${id}",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/${title.replaceAll(" ", "+")}/license",
  },
} as const satisfies Item;
`,
  };
}

function lib({ id, title }: NewPiece): Files {
  const name = camel(id);
  const isHook = id.startsWith("use-");
  const folder = `${SOURCES}/${isHook ? "hooks" : "lib"}`;
  const [first, remark] = isHook ? ['"use client";\n\n', ""] : ["", ' Never "use client" in lib/.'];
  return {
    [`${folder}/${id}.ts`]: `${first}/** TODO: say what it does for the pieces that share it, and make it.${remark} */
export function ${name}(value: string): string {
  return value;
}
`,
    [`${folder}/${id}.test.ts`]: `import { describe, expect, it } from "vitest";
import { ${name} } from "./${id}.js";

describe("${name}", () => {
  // TODO: prove what it does.
  it("gives what it is given", () => {
    expect(${name}("a")).toBe("a");
  });
});
`,
    // With `exports` people can import those names from glowyx-ui.
    [`${ENTRIES}/${id}.ts`]: `import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "${id}",
  title: "${title}",
  description: "TODO: say in one plain sentence what its pieces share.",
} as const satisfies Item;
`,
  };
}

/** The files of a new piece of each kind, by path. */
export const skeletons: Readonly<Record<Kind, (piece: NewPiece) => Files>> = {
  component,
  chart,
  effect,
  icon,
  hook,
  block,
  template,
  theme,
  font,
  lib,
};
