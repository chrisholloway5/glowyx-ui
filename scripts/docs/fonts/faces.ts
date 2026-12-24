import { hasSign, type Signs } from "../../../apps/docs/src/site/fonts/signs.ts";

/** One @font-face rule of a Fontsource stylesheet. */
export interface Face {
  /** "inter-latin-wght-normal.woff2" */
  file: string;
  /** Its lines but for the family and the address. */
  rest: string;
  /** What the browser asks this file for. None: everything. */
  range?: Signs;
}

const rangeOf = (text: string): Signs =>
  text.split(",").map((part) => {
    const [first = "", last = first] = part.trim().slice(2).split("-");
    return [Number.parseInt(first, 16), Number.parseInt(last, 16)] as const;
  });

export function facesIn(css: string): Face[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body = ""]) => {
    const lines = body
      .split(";")
      .map((line) => line.trim())
      .filter(Boolean);
    const file = /url\((?:\.\/)?files\/([^)]+\.woff2)\)/.exec(body)?.[1];
    if (!file) throw new Error(`A face without a woff2 file: ${body}`);
    const range = lines.find((line) => line.startsWith("unicode-range:"));
    return {
      file,
      rest: lines
        .filter((line) => !/^(?:src|font-family|font-display):/.test(line))
        .map((line) => line.replace(/\s*([,:])\s*/g, "$1"))
        .join(";"),
      ...(range && { range: rangeOf(range.slice("unicode-range:".length)) }),
    };
  });
}

/** Whether a browser needs this face for the text. */
export const isFor = ({ range }: Face, text: string): boolean =>
  !range || [...text].some((sign) => hasSign(range, sign.codePointAt(0) as number));

/** The face as the site serves it. `swap`: the text is there at once in what stands in for the font. */
export const faceRule = (family: string, folder: string, { file, rest }: Face): string =>
  `@font-face{font-family:"${family}";font-display:swap;src:url("${folder}/${file}") format("woff2");${rest}}`;

export const withoutRange = ({ file, rest }: Face): Face => ({
  file,
  rest: rest.replace(/;?unicode-range:[^;]*/, ""),
});
