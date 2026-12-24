import type { ReactNode } from "react";
import type { PageItem } from "../content/item.ts";
import { itemHref } from "../content/kinds.ts";
import { onNpm } from "../content/on-npm.ts";
import { Picture } from "./picture";
import { PieceTile } from "./piece-tile";

/** A piece in a list with pictures. For server files: whether there is a picture stays out of the browser. */
export function PieceCard({ item, children }: { item: PageItem; children?: ReactNode }) {
  return (
    <PieceTile
      id={item.id}
      href={itemHref(item)}
      title={item.title}
      fresh={!onNpm(item.id)}
      picture={<Picture id={item.id} />}
    >
      {children}
    </PieceTile>
  );
}
