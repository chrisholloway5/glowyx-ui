import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { isNew } from "../content/on-npm.ts";
import { readSnippet } from "../content/recipes.ts";
import { readRepo } from "../content/repo.ts";
import { Snippet } from "./guide-parts";
import { InlineCode, P } from "./prose";

/** The text and the code of a part of a guide, as far as its own file holds them. */
function written(part: ReactNode): string {
  if (typeof part === "string") return part;
  if (Array.isArray(part)) return part.map(written).join(" ");
  if (!isValidElement<{ children?: ReactNode; code?: string; file?: string }>(part)) return "";
  const { children, code = "", file } = part.props;
  const snippet = part.type === Snippet && file ? readSnippet(file) : "";
  return [code, snippet, written(children)].join(" ");
}

/** The paths of the package in it that npm's version doesn't have, such as "theme-only.css". */
function newPaths(part: ReactNode): string[] {
  const { exports } = JSON.parse(readRepo("packages/ui/package.json")) as { exports: object };
  const named = [...written(part).matchAll(/glowyx-ui\/([a-z][\w/-]*(?:\.css)?)/g)];
  return [...new Set(named.map(([, path = ""]) => path))].filter(
    // The guide to the icons says it itself, with what to do until then.
    (path) => `./${path}` in exports && path !== "icons" && isNew(path),
  );
}

/**
 * A section of a guide. Guides are written for the code beside them, which can be ahead of npm: the
 * code that a reader copies would then fail. So what npm doesn't have yet is said once, after the
 * paragraph that names it, or after the code that such a paragraph leads to.
 */
export function AheadOfNpm({ children }: { children: ReactNode }) {
  if (newPaths(children).length === 0) return children;
  const whole = isValidElement<{ children: ReactNode }>(children) && children.type === Fragment;
  const blocks = whole ? children.props.children : children;
  const last = Children.count(blocks) - 1;
  const told = new Set<string>();
  let paths: string[] = [];
  return Children.map(blocks, (block, i) => {
    paths.push(...newPaths(block).filter((path) => !told.has(path)));
    for (const path of paths) told.add(path);
    const leadsOn = i < last && /:\s*$/.test(written(block));
    if (paths.length === 0 || leadsOn) return block;
    const now = paths;
    paths = [];
    return (
      <>
        {block}
        <P>
          The version on npm doesn't have{" "}
          {now.map((path, i) => (
            <Fragment key={path}>
              {i === 0 ? null : i < now.length - 1 ? ", " : " or "}
              <InlineCode>{`glowyx-ui/${path}`}</InlineCode>
            </Fragment>
          ))}{" "}
          yet. The next one will.
        </P>
      </>
    );
  });
}
