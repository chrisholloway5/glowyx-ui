import { withBasePath } from "../base-path";

/** The families that a stylesheet under /fonts/ brings, by its name there. */
const sheets = new Map<string, Promise<readonly string[]>>();

/** Only the faces: a pairing's file also dresses the page, which is for `showFonts` to do. */
const FACES = /@font-face\{[^}]*\}/g;
const FAMILY = /font-family:"([^"]+)"/;

async function bringSheet(name: string): Promise<readonly string[]> {
  const answer = await fetch(withBasePath(`/fonts/${name}.css`));
  if (!answer.ok) throw new Error(`The font ${name} can't be loaded: ${answer.status}`);
  const faces = (await answer.text()).match(FACES) ?? [];
  const style = document.createElement("style");
  style.dataset.face = name;
  style.textContent = faces.join("\n");
  document.head.append(style);
  return [...new Set(faces.flatMap((face) => FAMILY.exec(face)?.[1] ?? []))];
}

/**
 * Loads the files of a font, by the id of its entry, that a text needs. It resolves when the text can
 * be set in it, and rejects when a file can't be had: then it may be asked again. A pairing's id loads
 * all its fonts. "font-inter/axes" loads the file with every axis.
 */
export async function loadFace(id: string, text = " "): Promise<void> {
  let sheet = sheets.get(id);
  if (!sheet) {
    sheet = bringSheet(id);
    sheets.set(id, sheet);
  }
  let families: readonly string[];
  try {
    families = await sheet;
  } catch (error) {
    sheets.delete(id);
    throw error;
  }
  await Promise.all(families.map((family) => document.fonts.load(`1em "${family}"`, text)));
}
