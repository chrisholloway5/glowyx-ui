import { Fragment } from "react";
import { itemHref } from "../content/kinds.ts";
import { items } from "../lists/items.ts";
import { TextLink } from "./prose";

/** Pieces and packages by name, with commas between them, each piece linked to its page if it has one. */
export function ComponentLinks({ slugs }: { slugs: readonly string[] }) {
  return slugs.map((slug, i) => {
    const item = items.find(({ id }) => id === slug);
    return (
      <Fragment key={slug}>
        {i > 0 ? ", " : null}
        {item && item.kind !== "lib" ? (
          <TextLink href={itemHref(item)}>{item.title}</TextLink>
        ) : (
          slug
        )}
      </Fragment>
    );
  });
}
