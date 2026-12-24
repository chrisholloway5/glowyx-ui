import { Fragment } from "react";
import { familyTitle, kindOf, kindTitle, tradesOf, tradeTitle } from "../../content/families.ts";
import type { BlockItem } from "../../content/item.ts";
import { categories } from "../../content/kinds.ts";
import { pictures } from "../../generated/pictures";
import { items } from "../../lists/items.ts";
import { TemplateCard } from "../block-card";
import { readBlockFiles, sizeOf } from "../block-files";
import { BlockFrame } from "../block-frame";
import { BlockInstallTabs } from "../block-install";
import { rowOf } from "../block-rows.ts";
import { CodeBlock } from "../code-block";
import { ComponentLinks } from "../component-links";
import { DocsPage, type DocsSection } from "../docs-page";
import { PageFoot } from "../page-foot";
import { Picture } from "../picture";
import { InlineCode, P, TextLink, TextWithCode } from "../prose";
import { importedNames, pieceWith } from "../public-names";
import { accessibilitySection, motionSection, noteSections } from "./sections";

const GALLERY = "/docs/blocks/";

/** How to render a block, imported from where the CLI puts it. */
export function blockUsage(id: string): string {
  const name = id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());
  return `import { ${name} } from "@/components/${id}/${id}";

export default function Page() {
  return (
    <main>
      <${name} />
    </main>
  );
}`;
}

/** The pieces that a block's files import, by title. */
function importedBy(files: readonly { code: string }[]): string[] {
  const pieces = files.flatMap(({ code }) => importedNames(code, "glowyx-ui")).map(pieceWith);
  return [...new Set(pieces)].sort((a, b) => a.title.localeCompare(b.title)).map(({ id }) => id);
}

/** "Templates / Pricing / Pricing plans": the gallery, and the gallery with only those. */
function Path({ family, category }: Pick<BlockItem, "family" | "category">) {
  const steps: (readonly [title: string, href: string])[] = family
    ? [
        [kindTitle(kindOf(family)), `${GALLERY}?kind=${kindOf(family)}`],
        [familyTitle(family), `${GALLERY}?kind=${family}`],
      ]
    : [[categories[category], `${GALLERY}#all-${category}`]];
  return (
    <nav aria-label="Where this is" className="flex flex-wrap gap-x-2">
      {[["Templates", GALLERY] as const, ...steps].map(([title, href], index) => (
        <Fragment key={href}>
          {index > 0 ? <span aria-hidden="true">/</span> : null}
          <TextLink href={href} className="not-hover:no-underline hover:text-foreground">
            {title}
          </TextLink>
        </Fragment>
      ))}
    </nav>
  );
}

/** What there is to copy, what it is built from, and whom it is made for. */
function Facts({ item, size, components }: { item: BlockItem; size: string; components: number }) {
  const made = tradesOf(item);
  return (
    <>
      {size} · {components} {components === 1 ? "component" : "components"}
      {made.length > 0 ? " · " : null}
      {made.map((trade, index) => (
        <Fragment key={trade}>
          {index > 0 ? ", " : null}
          <TextLink href={`${GALLERY}?trade=${trade}`} className="hover:text-foreground">
            {tradeTitle(trade)}
          </TextLink>
        </Fragment>
      ))}
    </>
  );
}

const templates = items.filter((item) => item.kind === "block");

/** Three others of its family, or of its kind where the family has fewer. The next ones in the list, so that each is shown somewhere. */
export function othersLike(item: BlockItem, all: readonly BlockItem[] = templates): BlockItem[] {
  const { family } = item;
  if (!family) return [];
  const at = all.findIndex(({ id }) => id === item.id);
  const next = [...all.slice(at + 1), ...all.slice(0, at)];
  const same = next.filter((other) => other.family === family);
  const near = next.filter(
    (other) => other.family && other.family !== family && kindOf(other.family) === kindOf(family),
  );
  return [...same, ...near].slice(0, 3);
}

function moreSection(item: BlockItem): DocsSection[] {
  const others = othersLike(item);
  if (!item.family || others.length === 0) return [];
  const kind = kindOf(item.family);
  const count = templates.filter(({ family }) => family && kindOf(family) === kind).length;
  const content = (
    <>
      <ul className="grid gap-6 sm:grid-cols-3">
        {others.map((other) => (
          <TemplateCard
            key={other.id}
            row={rowOf(other, pictures[other.id])}
            screen="desktop"
            still
          />
        ))}
      </ul>
      <P>
        <TextLink href={`${GALLERY}?kind=${kind}`}>
          All {count} of “{kindTitle(kind)}”
        </TextLink>
      </P>
    </>
  );
  return [{ id: "more", title: "More like it", content }];
}

/** The page of a section or a page to copy. Its files aren't in it: they are fetched when somebody opens one. */
export function BlockPage({ item }: { item: BlockItem }) {
  const files = readBlockFiles(item.id);
  const imported = importedBy(files);
  return (
    <DocsPage
      path={<Path {...item} />}
      title={item.title}
      lead={item.description}
      facts={<Facts item={item} size={sizeOf(files)} components={imported.length} />}
      wide={
        <BlockFrame id={item.id} label={`${item.title} preview`}>
          <Picture id={item.id} width={1280} />
        </BlockFrame>
      }
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: <BlockInstallTabs block={item} files={files} />,
        },
        {
          id: "usage",
          title: "Usage",
          content: (
            <>
              <CodeBlock lang="tsx" code={blockUsage(item.id)} />
              <P>
                The CLI puts the template at that path. If you copied its files yourself, import it
                from the folder you put them in, such as{" "}
                <InlineCode>{`./${item.id}/${item.id}`}</InlineCode>.
              </P>
            </>
          ),
        },
        {
          id: "built-with",
          title: "Built with",
          content: item.builtWith ? (
            <dl className="divide-y divide-border border-border border-y leading-7">
              {item.builtWith.map(({ region, components }) => (
                <div
                  key={region}
                  className="gap-x-6 py-2 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)]"
                >
                  <dt className="text-muted-foreground">{region}</dt>
                  <dd>
                    <ComponentLinks slugs={components} />
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <P>
              <ComponentLinks slugs={imported} />.
            </P>
          ),
        },
        {
          id: "make-it-yours",
          title: "Make it yours",
          content: item.makeItYours.map(({ text, code, lang }) => (
            <div key={text} className="flex flex-col gap-3">
              <P>
                <TextWithCode>{text}</TextWithCode>
              </P>
              {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
            </div>
          )),
        },
        ...noteSections(item.notes),
        ...accessibilitySection(item.accessibility, item.keyboard),
        ...motionSection(item.motion),
        ...moreSection(item),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
