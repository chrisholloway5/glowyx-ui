/**
 * What the pages of the drawn icons know of a drawing, and what somebody copies of it. For the
 * browser, so nothing of the scripts that work out the styles is imported here: scripts/docs/icons.test.ts
 * holds the two together.
 */
export const iconStyles = ["outline", "thin", "bold", "solid", "duotone"] as const;
export type IconStyle = (typeof iconStyles)[number];

export const isIconStyle = (text: string | undefined): text is IconStyle =>
  (iconStyles as readonly (string | undefined)[]).includes(text);

/** One icon in one style: up to three paths, from the back to the front. */
export interface Art {
  /** Pale: filled, or stroked where it has a width. */
  tone?: { d: string; opacity: number; width?: number };
  stroke?: { d: string; width: number };
  /** Filled with the even-odd rule. */
  fill?: string;
}

/** The icons of one style by id, as public/icons/<style>.json has them. */
export type Shapes = Readonly<Record<string, Art>>;
/** The icons of one category in every style, as public/icons/categories/<category>.json has them. */
export type CategoryShapes = Readonly<Record<string, Readonly<Record<IconStyle, Art>>>>;

/** What a visitor chose for all icons. */
export interface Look {
  /** Pixels. */
  size: number;
  /** "" for the colour of the text, a name of `toneNames`, or a hex. */
  color: string;
  /** How opaque duotone's pale part is, in per cent. 0: as it is drawn. */
  tone: number;
}
export const SIZES = [16, 48] as const;
export const DEFAULT_LOOK: Look = { size: 24, color: "", tone: 0 };
/** What duotone's pale part has where nothing else is said, in per cent. */
export const TONE = 25;

/** The theme's colours for something that is drawn on the page, by their class: `text-primary`. */
export const themeColors: Readonly<Record<string, string>> = {
  "": "Text",
  "muted-foreground": "Quiet text",
  primary: "Primary",
  destructive: "Destructive",
};
export const isTheme = (color: string) => Object.hasOwn(themeColors, color);

/** The colour for a style attribute of this site. */
export const cssColor = (color: string) =>
  color === "" ? "currentColor" : isTheme(color) ? `var(--${color})` : color;

const words = (id: string) =>
  id.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

/** The component's name: `file-plus` in the solid style is `FilePlusSolidIcon`. */
export const componentName = (id: string, style: IconStyle) =>
  `${words(id)}${style === "outline" ? "" : words(style)}Icon`;

export const importLine = (id: string, style: IconStyle) =>
  `import { ${componentName(id, style)} } from "glowyx-ui/icons/${id}";`;

/** The attributes that size and colour an element in JSX, each after a space. */
function lookProps({ size, color, tone }: Look, style: IconStyle): string {
  const styles = [
    ...(color && !isTheme(color) ? [`color: "${color}"`] : []),
    ...(tone && style === "duotone" ? [`"--glowyx-icon-tone": ${tone / 100}`] : []),
  ];
  // React's types don't know a CSS variable as a style.
  const known = tone && style === "duotone" ? " as React.CSSProperties" : "";
  return [
    ` size={${size}}`,
    color && isTheme(color) ? ` className="text-${color}"` : "",
    styles.length > 0 ? ` style={{ ${styles.join(", ")} }${known}}` : "",
  ].join("");
}

export const componentCode = (id: string, style: IconStyle, look: Look) =>
  `<${componentName(id, style)}${lookProps(look, style)} />`;

type Attributes = readonly (readonly [name: string, value: string | number])[];

const pen = (width: number, color: string): Attributes => [
  ["fill", "none"],
  ["stroke", color],
  ["stroke-width", width],
  ["stroke-linecap", "round"],
  ["stroke-linejoin", "round"],
];
const paint = (color: string): Attributes => [
  ["fill", color],
  ["fill-rule", "evenodd"],
];

function pathsOf({ tone, stroke, fill }: Art, color: string, opacity?: number): Attributes[] {
  return [
    ...(tone
      ? [
          [
            ["opacity", opacity ?? tone.opacity] as const,
            ...(tone.width ? pen(tone.width, color) : paint(color)),
            ["d", tone.d] as const,
          ],
        ]
      : []),
    ...(stroke ? [[...pen(stroke.width, color), ["d", stroke.d] as const]] : []),
    ...(fill ? [[...paint(color), ["d", fill] as const]] : []),
  ];
}

/** What stands inside an svg element on this site. The pale tone follows `--glowyx-icon-tone`, as the component's does. */
export const inside = (art: Art) =>
  pathsOf(art, "currentColor")
    .map(
      (attributes) =>
        `<path ${attributes
          .map(([name, value]) =>
            name === "opacity"
              ? `style="opacity:var(--glowyx-icon-tone,${value})"`
              : `${name}="${value}"`,
          )
          .join(" ")}/>`,
    )
    .join("");

const opacityOf = ({ tone }: Look) => (tone ? tone / 100 : undefined);

/** A whole SVG file. `color`: what is painted, since a file doesn't know the page's variables. */
export function svgCode(art: Art, look: Look, color = "currentColor"): string {
  const paths = pathsOf(art, color, opacityOf(look)).map(
    (attributes) => `<path ${attributes.map(([name, value]) => `${name}="${value}"`).join(" ")}/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${look.size}" height="${look.size}" viewBox="0 0 24 24">${paths.join("")}</svg>\n`;
}

const camel = (name: string) => name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

/** The drawing as JSX, for a project without the package. */
export function jsxCode(art: Art, look: Look): string {
  const { size, color } = look;
  const paths = pathsOf(art, "currentColor", opacityOf(look)).map(
    (attributes) =>
      `  <path ${attributes
        .map(([name, value]) =>
          typeof value === "number" ? `${camel(name)}={${value}}` : `${camel(name)}="${value}"`,
        )
        .join(" ")} />`,
  );
  const colored = color
    ? isTheme(color)
      ? ` className="text-${color}"`
      : ` color="${color}"`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width={${size}} height={${size}} viewBox="0 0 24 24"${colored} aria-hidden="true">
${paths.join("\n")}
</svg>
`;
}
