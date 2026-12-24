import {
  areaOf,
  blockKinds,
  familiesOf,
  familyTitle,
  kindTitle,
  trades,
  tradesOf,
} from "../../content/families.ts";
import type { BlockItem } from "../../content/item.ts";
import { categories } from "../../content/kinds.ts";
import { pictures } from "../../generated/pictures";
import { items } from "../../lists/items.ts";
import { BlockGallery, PAGE } from "../block-gallery";
import { countKinds, inGalleryOrder, rowOf } from "../block-rows.ts";
import { PageHeader } from "../prose";
import { SiteLink } from "../site-link";

interface Group {
  title: string;
  /** Chooses just these in the gallery. */
  href?: string;
  items: readonly BlockItem[];
}

/** The kinds that have templates, each with its families. What has no family stands under its category. */
function groupsOf(templates: readonly BlockItem[]) {
  const byTitle = (a: BlockItem, b: BlockItem) => a.title.localeCompare(b.title, "en");
  const kinds = blockKinds.map((kind) => ({
    id: kind as string,
    title: kindTitle(kind),
    area: areaOf(kind),
    groups: familiesOf(kind).map(
      (family): Group => ({
        title: familyTitle(family),
        href: `/docs/blocks/?kind=${family}`,
        items: templates.filter((item) => item.family === family).sort(byTitle),
      }),
    ),
  }));
  const others = (["website-templates", "app-templates", "shop-templates"] as const).map((id) => ({
    id,
    title: categories[id],
    area: "",
    groups: [
      { title: "", items: templates.filter((item) => !item.family && item.category === id) },
    ] as Group[],
  }));
  return [...kinds, ...others]
    .map((kind) => ({ ...kind, groups: kind.groups.filter((group) => group.items.length > 0) }))
    .filter(({ groups }) => groups.length > 0);
}

/** Every template as a link, by kind and family: for whoever knows its name, and for a page without script. */
function EveryTemplate({ templates }: { templates: readonly BlockItem[] }) {
  return (
    <section aria-labelledby="every-template" className="mt-10 flex flex-col gap-2">
      <h2 id="every-template" className="font-bold text-2xl tracking-tight">
        Every template by name
      </h2>
      {/* The classes stand here once and not on each link: there are hundreds. */}
      <div className="[&_a:focus-visible]:outline-hidden [&_a:focus-visible]:ring-[3px] [&_a:focus-visible]:ring-ring [&_a:hover]:underline [&_a]:rounded-sm [&_a]:underline-offset-4">
        {groupsOf(templates).map(({ id, title, groups }) => (
          <section
            key={id}
            aria-labelledby={`all-${id}`}
            className="grid gap-x-8 gap-y-4 border-border border-t py-6 @3xl:grid-cols-[12rem_minmax(0,1fr)]"
          >
            <h3 id={`all-${id}`} className="font-semibold leading-7">
              {title}
            </h3>
            <div className="gap-x-8 text-sm leading-7 [&>div]:mb-5 [&>div]:break-inside-avoid @md:columns-2 @4xl:columns-3">
              {groups.map((group) => (
                <div key={group.title}>
                  {group.title ? (
                    <h4 className="text-muted-foreground">
                      {group.href ? (
                        <SiteLink href={group.href}>{group.title}</SiteLink>
                      ) : (
                        group.title
                      )}
                    </h4>
                  ) : null}
                  <ul>
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <SiteLink href={`/docs/blocks/${item.id}/`}>{item.title}</SiteLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

/** The gallery of templates. */
export function BlocksPage() {
  const templates = items.filter((item) => item.kind === "block");
  const used = new Set(templates.flatMap(tradesOf));
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <PageHeader title="Templates">
        Sections and whole pages made of the components, to copy and make your own. See them on a
        desktop, a tablet or a phone.
      </PageHeader>
      <BlockGallery
        first={inGalleryOrder(templates)
          .slice(0, PAGE)
          .map((item) => rowOf(item, pictures[item.id]))}
        total={templates.length}
        counts={countKinds(templates)}
        trades={trades.filter((trade) => used.has(trade))}
      >
        <EveryTemplate templates={templates} />
      </BlockGallery>
    </div>
  );
}
