import { Fragment } from "react";
import { itemHref } from "../content/kinds.ts";
import { items } from "../lists/items.ts";
import { TextLink } from "./prose";

/** Pieces and packages by name in a sentence, "Badge, Button and lucide-react", each piece linked to its page if it has one. */
export function ComponentLinks({
  slugs,
  last = " and ",
}: {
  slugs: readonly string[];
  /** What stands before the last one: ", " where the sentence goes on with "and 4 more". */
  last?: string;
}) {
  return slugs.map((slug, i) => {
    const item = items.find(({ id }) => id === slug);
    const before = i === 0 ? null : i === slugs.length - 1 ? last : ", ";
    return (
      <Fragment key={slug}>
        {before}
        {item && item.kind !== "lib" ? (
          <TextLink href={itemHref(item)}>{item.title}</TextLink>
        ) : (
          slug
        )}
      </Fragment>
    );
  });
}
