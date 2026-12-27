import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { addressOf, folderOf, newest, url, type VersionId, versions } from "@/content/product";
import { type Block, type Inline, MarkdownError, readMarkdown, wordsOf } from "@/lib/markdown";

/*
 * The handbook as its folders have it: content/handbook/<version>/<number>-<chapter>/<number>-<sheet>.md. The
 * numbers give the order, and the rest of a name the address.
 */

/** A page of the handbook. */
export interface Sheet {
  version: VersionId;
  /** Where it stands: "1.2" is the second sheet of the first chapter. */
  number: string;
  /** Its place among all sheets of the version, from 1. */
  place: number;
  /** Its address without what stands before it: "start/first-plot". */
  path: string;
  title: string;
  description: string;
  /** The day of its last change, "2026-12-08". */
  changed: string;
  chapter: string;
  href: string;
  /** The address of its plain text. */
  textHref: string;
  blocks: Block[];
  /** Its text as it was written, with links that lead somewhere from outside too. */
  text: string;
}

export interface Chapter {
  number: string;
  title: string;
  sheets: Sheet[];
}

const NAME = /^(\d+)-([a-z\d-]+)$/;

/** What is in a folder of the handbook, in the order of its numbers: `[name without the number, name]`. */
function numbered(folder: string, ending: string): [string, string][] {
  const names = readdirSync(join(process.cwd(), "content/handbook", folder)).filter(
    (name) => !name.startsWith("."),
  );
  return names
    .map((name): [number, string, string] => {
      const [, number, rest] = NAME.exec(name.slice(0, name.length - ending.length)) ?? [];
      if (!number || !rest || !name.endsWith(ending)) {
        throw new Error(
          `content/handbook/${folder}/${name}: a name here is like 1-small-words${ending}`,
        );
      }
      return [Number(number), rest, name];
    })
    .sort(([a], [b]) => a - b)
    .map(([, rest, name]) => [rest, name]);
}

const titleOf = (name: string) => {
  const words = name.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** The chapters of a version. An empty folder is none: git doesn't keep it, so the site has no such chapter elsewhere. */
const chaptersIn = (version: VersionId) =>
  numbered(version, "").filter(([, own]) => numbered(`${version}/${own}`, ".md").length > 0);

/** Calls `change` with every link in some blocks. */
function eachLink(blocks: readonly Block[], change: (link: Inline & { kind: "link" }) => void) {
  const inline = (all: readonly Inline[]) => {
    for (const each of all) {
      if (each.kind === "link") change(each);
      if ("inside" in each) inline(each.inside);
    }
  };
  for (const block of blocks) {
    if (block.kind === "list") for (const item of block.items) eachLink(item, change);
    else if (block.kind === "table")
      for (const row of [block.head, ...block.rows]) row.forEach(inline);
    else if (block.kind === "picture") inline(block.caption);
    else if (block.kind === "note") {
      inline(block.title);
      eachLink(block.inside, change);
    } else if (block.kind === "quote") eachLink(block.inside, change);
    else if (block.kind !== "code") inline(block.inside);
  }
}

function readVersion(version: VersionId): Chapter[] {
  let place = 0;
  const files = new Map<string, { sheet: Sheet; source: string }>();
  const chapters = chaptersIn(version).map(([name, own], i): Chapter => {
    const chapter = titleOf(name);
    const sheets = numbered(`${version}/${own}`, ".md").map(([rest, file], j): Sheet => {
      const from = `content/handbook/${version}/${own}/${file}`;
      const source = readFileSync(
        join(process.cwd(), "content/handbook", version, own, file),
        "utf8",
      );
      const { head, text, blocks } = readMarkdown(source, from);
      const { title, description, changed } = head;
      if (!title || !description || !changed) {
        throw new MarkdownError(from, 2, "its head needs title, description and changed");
      }
      if (description.length < 41 || description.length > 169) {
        const long = `this has ${description.length} letters`;
        throw new MarkdownError(from, 3, `a description has 41 to 169 letters, and ${long}`);
      }
      if (!/^\d{4}-\d\d-\d\d$/.test(changed)) {
        throw new MarkdownError(from, 4, "changed is a day such as 2026-12-08");
      }
      place++;
      const path = `${name}/${rest}`;
      const sheet: Sheet = {
        version,
        number: `${i + 1}.${j + 1}`,
        place,
        path,
        title,
        description,
        changed,
        chapter,
        href: addressOf(`${folderOf(version)}/${path}`),
        textHref: addressOf(`/text/${version}/${path}.md`),
        blocks,
        text,
      };
      files.set(from, { sheet, source });
      return sheet;
    });
    return { number: `${i + 1}`, title: chapter, sheets };
  });

  // Only now is it known where the links lead.
  for (const [from, { sheet, source }] of files) {
    /** Where a link leads: on the site, and among the plain texts. */
    const target = (href: string): [string, string] => {
      if (/^(?:https?:|mailto:)/.test(href)) return [href, href];
      const [path = "", place] = href.split("#");
      if (path.startsWith("/")) {
        const own = addressOf(path as `/${string}`) + (place ? `#${place}` : "");
        return [own, new URL(own, url).href];
      }
      const other = path ? files.get(posix.join(posix.dirname(from), path))?.sheet : sheet;
      const line = source.slice(0, source.indexOf(`](${href})`)).split("\n").length;
      if (!other) throw new MarkdownError(from, line, `the link to ${href} leads to no file`);
      const hash = place ? `#${place}` : "";
      const isThere = other.blocks.some((block) => block.kind === "heading" && block.id === place);
      if (place && !isThere) {
        throw new MarkdownError(from, line, `${other.path} has no heading #${place}`);
      }
      return [(path ? other.href : "") + hash, path ? new URL(other.textHref, url).href : hash];
    };
    sheet.text = sheet.text
      .replace(
        /(?<!!)(\[(?:\\.|`[^`]*`|[^\]\\`])+\])\(([^()\s]+)\)/g,
        (_, words: string, href: string) => `${words}(${target(href)[1]})`,
      )
      // A drawing is made by code, so what it shows stands there in words.
      .replace(/!\[([^\]]+)\]\(drawing:\S+(?: "([^"]*)")?\)/g, "[$1]\n\n$2")
      .replace(/(!\[[^\]]+\]\()([^/:)\s]+)(?=[\s)])/g, (_, before: string, src: string) => {
        return before + new URL(addressOf(`/pictures/${src}`), url).href;
      });
    eachLink(sheet.blocks, (link) => {
      link.href = target(link.href)[0];
    });
  }
  return chapters;
}

const known = new Map<VersionId, Chapter[]>();

/** The chapters of a version with their sheets. While one writes, they are read anew each time. */
export function handbookOf(version: VersionId): Chapter[] {
  const chapters = known.get(version) ?? readVersion(version);
  if (process.env.NODE_ENV === "production") known.set(version, chapters);
  return chapters;
}

export const sheetsOf = (version: VersionId): Sheet[] =>
  handbookOf(version).flatMap(({ sheets }) => sheets);

export const allSheets = (): Sheet[] => versions.flatMap(({ id }) => sheetsOf(id));

/** The title of a sheet with its version, where that isn't the newest: no two pages have the same. */
export function fullTitle({ title, version }: Sheet): string {
  const name = versions.find(({ id }) => id === version)?.name;
  return version === newest.id ? title : `${title} (${name})`;
}

/** The headings of a sheet, for the list beside its text. */
export const headingsOf = ({ blocks }: Sheet) =>
  blocks.flatMap((block) =>
    block.kind === "heading"
      ? [{ id: block.id, label: wordsOf(block.inside), level: block.level }]
      : [],
  );

/** Whether a picture of this name is in public/pictures/, and where. */
export function pictureFile(src: string): string {
  const path = join(process.cwd(), "public/pictures", src);
  if (!existsSync(path)) throw new Error(`public/pictures/${src} isn't there`);
  return path;
}
