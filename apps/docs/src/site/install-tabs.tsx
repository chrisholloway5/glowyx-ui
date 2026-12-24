import { existsSync } from "node:fs";
import { join } from "node:path";
import { copied } from "../content/copied.ts";
import {
  itemName,
  packageName,
  targetPath,
  withAllItNeeds,
  withDefaultAliases,
} from "../content/copied-file.ts";
import { type GuideSlug, guideHref } from "../content/guides.ts";
import type { BlockItem, DrawnItem, HookItem } from "../content/item.ts";
import { hasPage } from "../content/kinds.ts";
import { notOnNpm, onNpm } from "../content/on-npm.ts";
import { readRepo, repoRoot } from "../content/repo.ts";
import { REGISTRY_URL, sourceUrl } from "../content/site.ts";
import { importStatement, usageSnippet } from "../content/snippets.ts";
import { sourceLine } from "../content/source-line.ts";
import { files as filesByPiece } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { BlockFiles, readBlockFiles } from "./block-files";
import { codeFile } from "./code/code-file";
import { CodeFiles } from "./code/code-files";
import { CodeBlock } from "./code-block";
import { Command } from "./command";
import { ComponentLinks } from "./component-links";
import { isLive } from "./piece-links";
import { readExample } from "./preview";
import { InlineCode, P, TextLink } from "./prose";
import { importedNames, pieceWith } from "./public-names";
import { readItem } from "./registry-item";
import { Tabs } from "./tabs";

const addressOf = (id: string) => `${REGISTRY_URL}/${id}.json`;

/** The scene of a piece whose panel shows none of its examples. */
function sceneOf(id: string): string[] {
  const path = `apps/docs/src/playgrounds/${id}.tsx`;
  return existsSync(join(repoRoot(), path)) ? [readRepo(path)] : [];
}

/** What a page's own code, its usage and its examples, imports: our pieces, and npm packages. */
function importedOn(item: DrawnItem | HookItem) {
  const pieces = new Set<string>();
  const packages = new Set<string>();
  for (const code of [usageSnippet(item), ...sceneOf(item.id), ...item.examples.map(readExample)]) {
    for (const name of importedNames(code, "glowyx-ui")) pieces.add(pieceWith(name).id);
    // "./api" is a file of the reader's own.
    for (const [, from = ""] of code.matchAll(/^import [^"]* from "([^"]+)";/gm))
      if (from !== "glowyx-ui" && from !== "react" && !from.startsWith(".")) packages.add(from);
  }
  return { pieces: [...pieces], packages: [...packages] };
}

const sources = new Map(
  Object.values(filesByPiece).flatMap((paths) =>
    paths.map((path) => [path.slice(path.lastIndexOf("/") + 1), path] as const),
  ),
);

/** Where in the repository a copied file comes from: "lib/x.ts" → "packages/ui/src/lib/x.ts". */
function repoPath(target: string): string {
  const [, stem = "", ending = ""] = /([^/]+)(\.tsx?)$/.exec(target) ?? [];
  return `packages/ui/src/${sources.get(stem) ?? target.replace(/\.tsx?$/, "")}${ending}`;
}

function ThemeNote() {
  return (
    <P>
      For the first piece in an app, add the theme too:{" "}
      <TextLink href="/docs/getting-started/">Getting started</TextLink> shows how.
    </P>
  );
}

/** A guide by its name, for a sentence. */
function GuideLink({ slug, to, children }: { slug: GuideSlug; to: string; children: string }) {
  return <TextLink href={`${guideHref(slug)}#${to}`}>{children}</TextLink>;
}

/** What has to be there before the CLI can copy anything. */
function CliNeeds() {
  const app = (
    <GuideLink slug="getting-started" to="copy-with-the-shadcn-cli">
      the app you have
    </GuideLink>
  );
  return (
    <P>
      Needs Tailwind CSS v4 and a <InlineCode>components.json</InlineCode>. First time?{" "}
      {isLive(guideHref("nextjs")) && isLive(guideHref("vite")) ? (
        <>
          Set up a{" "}
          <GuideLink slug="nextjs" to="copy-the-source">
            Next.js
          </GuideLink>{" "}
          or{" "}
          <GuideLink slug="vite" to="copy-the-source">
            Vite
          </GuideLink>{" "}
          app in four steps, or {app}.
        </>
      ) : (
        <>Set up {app}.</>
      )}
    </P>
  );
}

/** For apps that would rather name what they use than have a class for everything in the package. */
function LightWay({ item }: { item: DrawnItem }) {
  return (
    <details className="group/light text-sm">
      <summary className="cursor-pointer self-start rounded-sm py-1 text-muted-foreground underline decoration-border underline-offset-4 focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring">
        For a smaller stylesheet
      </summary>
      <div className="flex flex-col gap-3 pt-2">
        <p className="leading-6">
          With <InlineCode>glowyx-ui/theme-only.css</InlineCode> in place of{" "}
          <InlineCode>theme.css</InlineCode>, your stylesheet holds only the classes of the
          components it names. The line for {item.title}:
        </p>
        <CodeBlock lang="css" code={sourceLine(filesByPiece[item.id] ?? [])} />
      </div>
    </details>
  );
}

/** Package / CLI / Manual install instructions for one piece that is a file of its own. */
export function InstallTabs({ item }: { item: DrawnItem | HookItem }) {
  const copying = withAllItNeeds([item.id], readItem);
  const used = importedOn(item);
  // What the page's own code needs beside the piece and what comes with it.
  const others = used.pieces.filter((slug) => !copying.items.has(slug)).sort();
  // Shared code has no page to be copied from, so its files stand with the piece's own.
  const withPage = others.filter((slug) => items.some((each) => each.id === slug && hasPage(each)));
  const manual = withAllItNeeds(
    [item.id, ...others.filter((slug) => !withPage.includes(slug))],
    readItem,
  );
  const brought = withAllItNeeds([item.id, ...others], readItem).packages;
  const toInstall = [...new Set([...copying.packages, ...used.packages])];
  const otherPackages = used.packages.filter((name) => !brought.includes(name));
  const statement = importStatement(item.imports, "glowyx-ui");
  // The one file somebody came for is open.
  const [own] = [...manual.files.keys()];
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              {onNpm(item.id) ? null : <P>{notOnNpm(item.title)}</P>}
              <Command
                command={["npm install glowyx-ui", ...used.packages].join(" ")}
                what="the npm command"
              />
              <CodeBlock lang="tsx" code={statement} />
              {item.kind === "hook" ? null : <ThemeNote />}
              {item.kind === "hook" ? null : <LightWay item={item} />}
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <Command
                command={`npx shadcn@latest add ${addressOf(item.id)}`}
                what="the CLI command"
              />
              <CliNeeds />
              {others.length > 0 || otherPackages.length > 0 ? (
                <>
                  <P>
                    The code on this page also needs{" "}
                    <ComponentLinks slugs={[...others, ...otherPackages]} />:
                  </P>
                  {others.length > 0 ? (
                    <Command
                      command={`npx shadcn@latest add ${others.map(addressOf).join(" ")}`}
                      what="the command for what the code on this page needs"
                    />
                  ) : null}
                  {otherPackages.length > 0 ? (
                    <Command
                      command={`npm install ${otherPackages.join(" ")}`}
                      what="the npm command for what the code on this page needs"
                    />
                  ) : null}
                </>
              ) : null}
              <P>
                The CLI copies the source, and anything it builds on, into your project and installs
                its packages. Then import it from where the CLI put it:
              </P>
              <CodeBlock lang="tsx" code={copied(statement)} />
              <P>
                It takes your project&apos;s colours. For ours, add the theme as well, and answer{" "}
                <InlineCode>y</InlineCode> when it asks:
              </P>
              <Command
                command={`npx shadcn@latest add ${addressOf("theme")}`}
                what="the command for the theme"
              />
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              {toInstall.length > 0 ? (
                <Command command={`npm install ${toInstall.join(" ")}`} what="the npm command" />
              ) : null}
              <P>
                {toInstall.length > 0 ? "Then copy" : "Copy"}{" "}
                {manual.files.size === 1
                  ? "this file into your project. Its"
                  : `these ${manual.files.size} files into your project. Their`}{" "}
                imports assume shadcn&apos;s default <InlineCode>@/</InlineCode> aliases.
              </P>
              <CodeFiles
                open={own}
                files={[...manual.files].map(([path, content]) => ({
                  file: codeFile(path, "copied"),
                  title: path,
                  source: sourceUrl(repoPath(path)),
                  lines: content.trimEnd().split("\n").length,
                }))}
              />
              {withPage.length > 0 ? (
                <P>
                  The code on this page also needs <ComponentLinks slugs={withPage} />. Copy{" "}
                  {withPage.length === 1 ? "it from its" : "each from its"} own page.
                </P>
              ) : null}
              {item.kind === "hook" ? null : <ThemeNote />}
            </div>
          ),
        },
      ]}
    />
  );
}

/** Package / CLI / Manual install instructions for a block: its files are yours to copy each way. */
export function BlockInstallTabs({ block }: { block: BlockItem }) {
  const { files, dependencies = [], registryDependencies = [] } = readItem(block.id);
  const packages = dependencies.map(packageName).join(" ");
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <P>
                The block&apos;s layout is Tailwind utilities, so add{" "}
                <InlineCode>glowyx-ui/theme.css</InlineCode> to your Tailwind CSS, as{" "}
                <TextLink href="/docs/getting-started/">Getting started</TextLink> shows.
              </P>
              <CodeBlock lang="bash" code={`npm install glowyx-ui ${packages}`} />
              <P>Then copy these files into one folder of your project.</P>
              <BlockFiles files={readBlockFiles(block.id)} />
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock
                lang="bash"
                code={`npx shadcn@latest add ${REGISTRY_URL}/${block.id}.json`}
              />
              <P>
                Or, with the Glowyx registry in <InlineCode>components.json</InlineCode>, as{" "}
                <TextLink href="/docs/getting-started/">Getting started</TextLink> shows:
              </P>
              <CodeBlock lang="bash" code={`npx shadcn@latest add @glowyx/${block.id}`} />
              <P>
                The CLI puts the block&apos;s files in{" "}
                <InlineCode>components/{block.id}/</InlineCode> and the components they use in your{" "}
                <InlineCode>ui</InlineCode> folder, and installs their packages.
              </P>
              <P>
                If your project already has a file of the same name as one of those, such as
                shadcn/ui&apos;s <InlineCode>card.tsx</InlineCode> or{" "}
                <InlineCode>table.tsx</InlineCode>, the CLI asks before replacing it. The block
                needs ours, and doesn&apos;t compile with yours. To keep yours, use the Package tab
                instead.{" "}
                <TextLink href="/docs/getting-started/#coming-from-shadcn-ui">
                  Coming from shadcn/ui
                </TextLink>{" "}
                says what differs.
              </P>
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeNote />
              <CodeBlock lang="bash" code={`npm install ${packages}`} />
              <P>
                Install these first: <ComponentLinks slugs={registryDependencies.map(itemName)} />.
              </P>
              <P>
                Then copy each file into your project. The imports assume shadcn&apos;s default{" "}
                <InlineCode>@/</InlineCode> aliases.
              </P>
              <BlockFiles
                files={files.map(({ path, content }) => ({
                  name: targetPath(path),
                  code: withDefaultAliases(content),
                }))}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
