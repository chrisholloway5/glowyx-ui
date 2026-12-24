import type { ReactNode } from "react";
import type { PageItem } from "../content/item.ts";
import { itemHref } from "../content/kinds.ts";
import { isNew } from "../content/on-npm.ts";
import { plays } from "../content/plays.ts";
import { Picture } from "./picture";
import { PieceTile } from "./piece-tile";

/** A piece in a list with pictures. For server files: whether there is a picture stays out of the browser. */
export function PieceCard({ item, children }: { item: PageItem; children?: ReactNode }) {
  return (
    <PieceTile
      id={item.id}
      href={itemHref(item)}
      title={item.title}
      fresh={isNew(item.id)}
      picture={<Picture id={item.id} />}
      plays={plays(item)}
    >
      {children}
    </PieceTile>
  );
}
