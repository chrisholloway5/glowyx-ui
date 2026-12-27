import type { ReactNode } from "react";
import { isDrawn } from "../../content/kinds.ts";
import { onNpm } from "../../content/on-npm.ts";
import { icons } from "../../generated/icons";
import { counts } from "../../lists/counts.ts";
import { iconGroups } from "../../lists/groups.ts";
import { items } from "../../lists/items.ts";
import { withBasePath } from "../base-path";
import { DocsPage } from "../docs-page";
import { pageAt } from "../page-metadata";
import { TextLink } from "../prose";
import { StructuredData } from "../structured-data";
import { iconStyles, START } from "./art";
import { archive, firstShapes, sampleOf } from "./files";
import { IconFinder } from "./finder";
import type { IconList } from "./rows";

const number = (value: number) => value.toLocaleString("en");

/**
 * The names that stand in a page: those of its category, or the first ones of all, which a large
 * window shows before anything is fetched.
 */
function namesIn(category: string | undefined): IconList {
  if (category) return icons.filter(([id]) => id === category);
  let left = START;
  return icons.flatMap(([id, names]) => {
    const some = names.slice(0, left);
    left -= some.length;
    return some.length > 0 ? [[id, some] as const] : [];
  });
}

/** Has a frame, a lens and a light, so each style shows on it. */
const SAMPLE = { id: "camera", category: "media" };

function Archive({ file, children }: { file: ReturnType<typeof archive>; children: ReactNode }) {
  return (
    <span>
      <a
        href={withBasePath(file.href)}
        download
        className="rounded-sm text-foreground underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {children}
      </a>
      {file.size ? ` ${file.size}` : ""}
    </span>
  );
}

const Downloads = () => (
  <p className="flex flex-wrap gap-x-5 gap-y-1 print:hidden">
    All as SVG:
    {iconStyles.map((style) => (
      <Archive key={style} file={archive(style)}>
        {style.charAt(0).toUpperCase() + style.slice(1)}
      </Archive>
    ))}
  </p>
);

/** What else there is about icons, as far as it has a page. */
function More() {
  const guide = pageAt("/docs/using-icons/");
  const moving = items.filter(isDrawn).filter(({ kind }) => kind === "icon").length;
  return (
    <p className="max-w-3xl text-muted-foreground">
      {moving > 0 ? (
        <>
          Icons that move, such as a menu that turns into a cross, are components of their own:{" "}
          <TextLink href="/docs/components/#icons" className="text-foreground">
            {moving} animated icons
          </TextLink>
          .{" "}
        </>
      ) : null}
      {guide.soon ? null : (
        <>
          How to import, size and name them for screen readers is in{" "}
          <TextLink href={guide.path} className="text-foreground">
            {guide.title}
          </TextLink>
          .
        </>
      )}
    </p>
  );
}

/** Every category's page. They are the way on without script too, where the page of all draws only the first. */
const Categories = ({ but }: { but?: string }) => (
  <nav aria-labelledby="categories" className="flex flex-col gap-3 border-border border-t pt-6">
    <h2 id="categories" className="font-semibold text-lg">
      {but ? "Other categories" : "Categories"}
    </h2>
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {Object.entries(iconGroups)
        .filter(([id]) => id !== but)
        .map(([id, { title, count }]) => (
          <li key={id}>
            <TextLink href={`/docs/icons/${id}/`}>{title}</TextLink>{" "}
            <span className="text-muted-foreground tabular-nums">{count}</span>
          </li>
        ))}
    </ul>
  </nav>
);

/** The page of all drawn icons, or of one category, whose icons all stand in the HTML. */
export function IconsPage({ category }: { category?: string }) {
  const path = category ? `/docs/icons/${category}/` : "/docs/icons/";
  const names = namesIn(category);
  const count = category ? (iconGroups[category]?.count ?? 0) : counts.drawings;
  return (
    <>
      <StructuredData path={path} />
      <DocsPage
        title={pageAt(path).title}
        path={category ? <TextLink href="/docs/icons/">Icons</TextLink> : undefined}
        lead={`${number(count)} drawings, each in five styles, to copy as a component, JSX or SVG.`}
        facts={category ? undefined : <Downloads />}
        wide={
          <IconFinder
            {...(category && { category })}
            names={names}
            first={firstShapes(names)}
            sample={sampleOf(SAMPLE.id, SAMPLE.category)}
            onNpm={onNpm("icons")}
          />
        }
        sections={[]}
        foot={
          category ? (
            <Categories but={category} />
          ) : (
            <div className="flex flex-col gap-10">
              <Categories />
              <More />
            </div>
          )
        }
      />
    </>
  );
}
