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
import { iconStyles } from "./art";
import { archive, firstShapes, sampleOf } from "./files";
import { IconFinder } from "./finder";

const number = (value: number) => value.toLocaleString("en");

/** So many of all icons are drawn in the HTML: what a large window shows before anything is fetched. */
const FIRST = 60;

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
  <div className="flex flex-wrap gap-x-5 gap-y-1 print:hidden">
    <Archive file={archive()}>Download all as SVG</Archive>
    <details className="open:basis-full">
      <summary className="cursor-pointer rounded-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring">
        Or one style
      </summary>
      <p className="flex flex-wrap gap-x-5 gap-y-1 pt-1">
        {iconStyles.map((style) => (
          <Archive key={style} file={archive(style)}>
            {style.charAt(0).toUpperCase() + style.slice(1)}
          </Archive>
        ))}
      </p>
    </details>
  </div>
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
  const names = icons.flatMap(([id, rows]) =>
    !category || id === category ? rows.map(([icon]) => icon) : [],
  );
  const count = category ? names.length : counts.drawings;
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
            first={firstShapes(category ? names : names.slice(0, FIRST))}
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
