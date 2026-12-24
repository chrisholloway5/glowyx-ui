import { withBasePath } from "../base-path";

/** The faces that a stylesheet under /fonts/ brings, by its name there: `italic "Inter Variable"` is one. */
interface Family {
  name: string;
  italic: boolean;
}
const sheets = new Map<string, Promise<readonly Family[]>>();

/** Only the faces: a pairing's file also dresses the page, which is for `showFonts` to do. */
const FACES = /@font-face\{[^}]*\}/g;
const FAMILY = /font-family:"([^"]+)"/;

async function bringSheet(name: string): Promise<readonly Family[]> {
  const answer = await fetch(withBasePath(`/fonts/${name}.css`));
  if (!answer.ok) throw new Error(`The font ${name} can't be loaded: ${answer.status}`);
  const faces = (await answer.text()).match(FACES) ?? [];
  const style = document.createElement("style");
  style.dataset.face = name;
  style.textContent = faces.join("\n");
  document.head.append(style);
  const families = new Map<string, Family>();
  for (const face of faces) {
    const family = FAMILY.exec(face)?.[1];
    const italic = face.includes("font-style:italic");
    if (family) families.set(`${italic} ${family}`, { name: family, italic });
  }
  return [...families.values()];
}

/**
 * Loads the files of a font, by the id of its entry, that a text needs. It resolves when the text can
 * be set in it, and rejects when a file can't be had: then it may be asked again. A pairing's id loads
 * all its fonts. "font-inter/axes" loads the file with every axis, and "font-inter/italic" the italics.
 * A font whose weights are files of their own brings the one that is nearest to `weight`.
 */
export async function loadFace(id: string, text = " ", weight = 400): Promise<void> {
  let sheet = sheets.get(id);
  if (!sheet) {
    sheet = bringSheet(id);
    sheets.set(id, sheet);
  }
  let families: readonly Family[];
  try {
    families = await sheet;
  } catch (error) {
    sheets.delete(id);
    throw error;
  }
  await Promise.all(
    families.map(({ name, italic }) =>
      document.fonts.load(
        `${italic ? "italic " : ""}${weight === 400 ? "" : `${weight} `}1em "${name}"`,
        text,
      ),
    ),
  );
}
