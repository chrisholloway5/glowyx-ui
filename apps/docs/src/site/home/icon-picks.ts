/** The drawings that the front page has at the start. For server files. */
import { icons } from "../../generated/icons";
import { firstShapes, sampleOf } from "../icons/files";
import type { FirstIcon } from "./icon-finder";

const wanted = [
  "calendar",
  "camera",
  "truck",
  "wallet",
  "bell",
  "map-pin",
  "heart",
  "lock",
  "coffee",
  "rocket",
  "music",
  "leaf",
];

const known = new Map(
  icons.flatMap(([category, names]) =>
    names.map(([id, title]) => [id, { id, title, category }] as const),
  ),
);

/** Twelve drawings of quite different things, in outline. */
export function firstIcons(): readonly FirstIcon[] {
  const shapes = firstShapes(wanted);
  return wanted.map((id) => {
    const icon = known.get(id);
    if (!icon) throw new Error(`No icon is called "${id}"`);
    return { ...icon, art: shapes[id] };
  });
}

/** The first of them in all five styles. */
export function firstSample() {
  const icon = known.get(wanted[0] ?? "");
  return icon ? sampleOf(icon.id, icon.category) : undefined;
}
