import { Callout, CalloutContent, Link } from "glowyx-ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Article } from "@/components/article";
import { Contents } from "@/components/contents";
import { HandbookTree } from "@/components/handbook-tree";
import { TitleBlock } from "@/components/title-block";
import { newest, versions } from "@/content/product";
import { words } from "@/content/words";
import { allSheets, fullTitle, headingsOf, type Sheet, sheetsOf } from "@/lib/handbook";
import { metadataOf } from "@/lib/metadata";
import { placeIn } from "@/lib/place";

interface Props {
  params: Promise<{ page: string[] }>;
}

export const dynamicParams = false;

export const generateStaticParams = () =>
  allSheets().map(({ version, path }) => ({
    page: [...(version === newest.id ? [] : [version]), ...path.split("/")],
  }));

async function sheetOf({ params }: Props): Promise<Sheet> {
  const { page } = await params;
  const { version, sheet } = placeIn(`/docs/${page.join("/")}`);
  return sheetsOf(version).find(({ path }) => path === sheet) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const sheet = await sheetOf(props);
  const head = metadataOf({ ...sheet, title: fullTitle(sheet) });
  return {
    ...head,
    alternates: { ...head.alternates, types: { "text/markdown": sheet.textHref } },
  };
}

/** A sheet of an older version says so, and leads to the same one of today. */
function OlderNote({ sheet }: { sheet: Sheet }) {
  const now = sheetsOf(newest.id).find(({ path }) => path === sheet.path) ?? sheetsOf(newest.id)[0];
  const name = versions.find(({ id }) => id === sheet.version)?.name ?? sheet.version;
  return (
    <Callout tone="warning" variant="plain" size="sm" className="mb-8">
      <CalloutContent>
        {words.older(name)}{" "}
        {now && (
          <Link href={now.href} tone="default">
            {words.newer(newest.name)}
          </Link>
        )}
      </CalloutContent>
    </Callout>
  );
}

export default async function SheetPage(props: Props) {
  const sheet = await sheetOf(props);
  const all = sheetsOf(sheet.version);
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] print:block">
      <div className="border-e max-lg:hidden print:hidden">
        <div className="sticky top-(--glowyx-inset-top,3.5rem) max-h-[calc(100dvh-var(--glowyx-inset-top,3.5rem))] overflow-y-auto px-3 py-6">
          <HandbookTree
            path={sheet.href}
            sheets={all.map(({ number, title, chapter, href }) => ({
              number,
              title,
              chapter,
              href,
            }))}
          />
        </div>
      </div>
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] print:block">
        <div className="contents xl:col-start-2 xl:row-start-1 xl:block xl:border-s xl:px-6 xl:py-8">
          <Contents key={sheet.href} items={headingsOf(sheet)} />
        </div>
        <main
          id="main"
          className="mx-auto w-full max-w-184 px-4 pt-10 pb-20 sm:px-6 xl:col-start-1 xl:row-start-1 xl:pt-14 print:max-w-none print:p-0"
        >
          {sheet.version !== newest.id && <OlderNote sheet={sheet} />}
          <p className="text-muted-foreground">
            <span className="font-mono">{sheet.number}</span> {sheet.chapter}
          </p>
          <h1 className="lettering mt-1 wrap-break-word text-balance text-[clamp(2.75rem,9vw,4.25rem)]/[0.9]">
            {sheet.title}
          </h1>
          <p className="mt-5 mb-10 text-pretty border-b pb-8 text-lg/7 text-muted-foreground">
            {sheet.description}
          </p>
          <Article blocks={sheet.blocks} />
          <TitleBlock sheet={sheet} />
        </main>
      </div>
    </div>
  );
}
