import { newest, type VersionId, versions } from "@/content/product";

export interface Place {
  version: VersionId;
  sheet: string | undefined;
}

/** Which version an address belongs to, and which sheet: "/docs/2/start/first-plot". A page beside the handbook has none. */
export function placeIn(path: string): Place {
  const [, folder, first = "", ...rest] = path.replace(/\/$/, "").split("/");
  if (folder !== "docs" || !first) return { version: newest.id, sheet: undefined };
  const older = versions.find(({ id }) => id === first);
  return older
    ? { version: older.id, sheet: rest.join("/") }
    : { version: newest.id, sheet: [first, ...rest].join("/") };
}
