import type { ReactNode } from "react";
import { tradeTitle } from "../../content/families.ts";
import type { TemplateItem } from "../../content/item.ts";
import { itemHref } from "../../content/kinds.ts";
import { proTemplates } from "../../content/licence.ts";
import { addressIn } from "../../content/live-address.ts";
import { sourceUrl } from "../../content/site.ts";
import { presetOf } from "../../content/template-look.ts";
import {
  isOut,
  liveHref,
  notOutYet,
  pagePicture,
  startCommand,
  zipHref,
} from "../../content/templates.ts";
import { items } from "../../lists/items.ts";
import { withBasePath } from "../base-path";
import { ComponentLinks } from "../component-links";
import { DocsPage } from "../docs-page";
import { licences } from "../fonts/font-licence";
import { InstallCommand } from "../install-command";
import { PageFoot } from "../page-foot";
import { Picture } from "../picture";
import { InlineCode, P, TextLink } from "../prose";
import { drawnIn, fontsOf, sectionIdsOf } from "../template-files";
import { TemplateFrame } from "../template-frame";
import { accessibilitySection, makeItYoursSection, motionSection } from "./sections";

const LIST = "/docs/templates/";

/** "4 pages, 15 sections, for Software" */
export function factsOf(item: TemplateItem): string {
  const sections = sectionIdsOf(item).length;
  return [
    `${item.pages.length} ${item.pages.length === 1 ? "page" : "pages"}`,
    // One that is made of single pieces only has none, which is nothing to count.
    ...(sections > 0 ? [`${sections} ${sections === 1 ? "section" : "sections"}`] : []),
    ...(item.trades ?? []).map((trade) => tradeTitle(trade)),
  ].join(" · ");
}

/** A link to the template itself, or to a file of it. It is no page of the site's, so the router has no part in it. */
function LiveLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={withBasePath(href)} className="prose-link">
      {children}
    </a>
  );
}

/** How to get it. Nobody is given a command or a file that doesn't work yet. */
function Start({ item }: { item: TemplateItem }) {
  if (!isOut(item)) {
    return (
      <>
        <P>
          {notOutYet(item)} From then on, one command makes a project of your own from it, and a ZIP
          file has the same to download.
        </P>
        <P>
          Until then you can look at all of it here, and copy the{" "}
          <TextLink href="#made-of">sections that it is made of</TextLink> one by one.
        </P>
      </>
    );
  }
  return (
    <>
      <P>
        It is a Next.js app with TypeScript and Tailwind CSS. This puts it into a folder of its own,
        here <InlineCode>my-site</InlineCode>, and installs what it needs:
      </P>
      <InstallCommand command={startCommand(item)} what="the command for this template" choice />
      <P>
        Or <LiveLink href={zipHref(item)}>download it as a ZIP file</LiveLink>, unpack it, and run{" "}
        <InlineCode>npm install</InlineCode> in its folder.
      </P>
      <P>
        Then <InlineCode>npm run dev</InlineCode> starts it at{" "}
        <InlineCode>http://localhost:3000</InlineCode>. It needs no key, no account and no server.
      </P>
    </>
  );
}

function Pages({ item }: { item: TemplateItem }) {
  const live = liveHref(item);
  return (
    <ul className="flex flex-col gap-8">
      {item.pages.map(({ path, query, title, does, sections }) => (
        <li key={path} className="grid gap-x-6 gap-y-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
          <div className="self-start overflow-hidden rounded-lg border border-border max-sm:max-w-xs">
            <Picture id={pagePicture(item.id, path)} width={1280} />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="font-semibold">
              <LiveLink href={addressIn(live, { path, query })}>{title}</LiveLink>
            </h3>
            <P>{does}</P>
            {sections.length > 0 && (
              <p className="text-pretty text-muted-foreground text-sm leading-6">
                <ComponentLinks slugs={sections} />
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function MadeOf({ item }: { item: TemplateItem }) {
  const { pairing, families } = fontsOf(item);
  const presets = Object.entries(item.look.settings).flatMap(([key, value]) => {
    const preset = items.find(({ id }) => id === presetOf[key as keyof typeof presetOf]);
    return preset && preset.kind !== "lib" ? [{ preset, value: String(value) }] : [];
  });
  const rows: readonly (readonly [string, ReactNode])[] = [
    ["Sections", <ComponentLinks key="sections" slugs={sectionIdsOf(item)} />],
    [
      "Components",
      <ComponentLinks key="components" slugs={drawnIn(item.id).map(({ id }) => id)} />,
    ],
    [
      "Fonts",
      <span key="fonts">
        <ComponentLinks slugs={families.map(({ id }) => id)} />
        {pairing ? (
          <>
            , together as <TextLink href={itemHref(pairing)}>{pairing.title}</TextLink>
          </>
        ) : null}
      </span>,
    ],
    [
      "Look",
      <ul key="look">
        {presets.map(({ preset, value }) => (
          <li key={preset.id}>
            <TextLink href={itemHref(preset)}>{preset.title}</TextLink>: {value}
          </li>
        ))}
      </ul>,
    ],
  ];
  return (
    <dl className="divide-y divide-border border-border border-y leading-7">
      {rows.map(([title, content]) => (
        <div key={title} className="gap-x-6 py-2 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)]">
          <dt className="text-muted-foreground">{title}</dt>
          <dd className="min-w-0">{content}</dd>
        </div>
      ))}
    </dl>
  );
}

function Licence({ item }: { item: TemplateItem }) {
  const byLicence = new Map<string, string[]>();
  for (const { id, font } of fontsOf(item).families) {
    const name = licences[font.licence];
    byLicence.set(name, [...(byLicence.get(name) ?? []), id]);
  }
  return (
    <>
      <P>
        Like all of Glowyx UI, the template is free for{" "}
        <TextLink href={sourceUrl("LICENSE")}>non-commercial use</TextLink>: change what you like.
        For a business, or for a customer, you need{" "}
        <TextLink href="/docs/pricing/">a licence for commercial use</TextLink>. The LICENSE file
        stays with the code. Your site needs no word about us.
      </P>
      {item.id !== proTemplates.free && (
        <P>
          With version {proTemplates.since} this template moves to Pro, which every licence for
          commercial use includes. A copy that you made before is yours to use as its LICENSE file
          says.
        </P>
      )}
      {[...byLicence].map(([name, ids]) => (
        <P key={name}>
          <ComponentLinks slugs={ids} /> {ids.length === 1 ? "is" : "are"} under the {name}, which
          lets you serve {ids.length === 1 ? "it" : "them"} from your own site.
        </P>
      ))}
    </>
  );
}

/** The page of a whole template, all of it from its entry and its folder: the next one needs nothing here. */
export function TemplatePage({ item }: { item: TemplateItem }) {
  return (
    <DocsPage
      path={
        <nav aria-label="Path">
          <TextLink href={LIST} className="not-hover:no-underline hover:text-foreground">
            Templates
          </TextLink>
        </nav>
      }
      title={item.title}
      lead={item.description}
      facts={factsOf(item)}
      wide={
        <TemplateFrame
          href={liveHref(item)}
          label={`${item.title} preview`}
          command={isOut(item) ? startCommand(item) : undefined}
          pages={item.pages.map(({ path, query, title }) => ({ path, query, title }))}
        >
          <Picture id={item.id} width={1280} />
        </TemplateFrame>
      }
      sections={[
        { id: "installation", title: "Start with it", content: <Start item={item} /> },
        { id: "pages", title: "Its pages", content: <Pages item={item} /> },
        { id: "made-of", title: "What it is made of", content: <MadeOf item={item} /> },
        makeItYoursSection(item.makeItYours),
        { id: "licence", title: "Licence", content: <Licence item={item} /> },
        ...accessibilitySection(item.accessibility),
        ...motionSection(item.motion),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
