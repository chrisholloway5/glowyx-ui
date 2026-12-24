import { Fragment } from "react";
import { componentDocs } from "../content/components";
import { TextLink } from "./prose";

/** Components by name, with commas between them, each linked to its page if it has one. */
export function ComponentLinks({ slugs }: { slugs: readonly string[] }) {
  return slugs.map((slug, i) => {
    const doc = componentDocs.find((entry) => entry.slug === slug);
    return (
      <Fragment key={slug}>
        {i > 0 ? ", " : null}
        {doc ? <TextLink href={`/docs/components/${slug}/`}>{doc.title}</TextLink> : slug}
      </Fragment>
    );
  });
}
