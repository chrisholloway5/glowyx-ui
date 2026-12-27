import type { TemplateItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { proTemplates } from "../../content/licence.ts";
import { items } from "../../lists/items.ts";
import { Picture } from "../picture";
import { P, PageHeader, TextLink } from "../prose";
import { SiteLink } from "../site-link";
import { factsOf } from "./template-page";

const templates = items.filter((item) => item.kind === "template");
const free = templates.find(({ id }) => id === proTemplates.free);

/** A template by its picture, its name, what it is for and how many pages it has. All of it is one link. */
function Card({ item }: { item: TemplateItem }) {
  return (
    <li className="group/card relative flex min-w-0 flex-col gap-3 @2xl:only:col-span-2 @2xl:only:grid @2xl:only:grid-cols-[3fr_2fr] @2xl:only:gap-8">
      <div className="overflow-hidden rounded-lg border border-border group-hover/card:border-input">
        <Picture id={item.id} width={1280} />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="font-semibold text-xl leading-snug">
          <SiteLink
            href={itemHref(item)}
            className="underline-offset-4 after:absolute after:inset-0 after:rounded-lg focus-visible:outline-hidden focus-visible:after:ring-[3px] focus-visible:after:ring-ring group-hover/card:underline"
          >
            {item.title}
          </SiteLink>
        </h2>
        <p className="max-w-[36rem] text-pretty leading-7">{item.description}</p>
        <p className="text-muted-foreground text-sm">{factsOf(item)}</p>
      </div>
    </li>
  );
}

/** Every whole template. Each has a picture of its first page: a dozen of them are looked at, not searched. */
export function TemplatesPage() {
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <PageHeader title="Templates">
        {templates.length} whole sites to begin with, each a Next.js project with its pages, its
        words and a look of its own. For one part of a page, to copy into an app that you have, take
        one of the <TextLink href="/docs/blocks/">sections</TextLink> that they are made of.
      </PageHeader>
      {free && (
        <P>
          With version {proTemplates.since}, {free.title} stays free for non-commercial use, and the
          others move to Pro. Every{" "}
          <TextLink href="/docs/pricing/">licence for commercial use</TextLink> includes Pro.
        </P>
      )}
      <div className="@container">
        <ul className="grid gap-x-6 gap-y-10 @2xl:grid-cols-2">
          {templates.map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </ul>
      </div>
    </div>
  );
}
