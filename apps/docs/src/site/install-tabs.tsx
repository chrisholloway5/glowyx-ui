import { existsSync } from "node:fs";
import { join } from "node:path";
import { copied } from "../content/copied.ts";
import { withAllItNeeds } from "../content/copied-file.ts";
import { type GuideSlug, guideHref } from "../content/guides.ts";
import type { DrawnItem, HookItem } from "../content/item.ts";
import { hasPage } from "../content/kinds.ts";
import { notOnNpm, onNpm } from "../content/on-npm.ts";
import { readRepo, repoRoot } from "../content/repo.ts";
import { REGISTRY_URL, sourceUrl } from "../content/site.ts";
import { entryOf, importStatement, usageSnippet } from "../content/snippets.ts";
import { files as filesByPiece } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { copiedFile } from "./code/code-file";
import { CodeFiles } from "./code/code-files";
import { CodeBlock } from "./code-block";
import { ComponentLinks } from "./component-links";
import { InstallCommand } from "./install-command";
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

/** What an app is made with is there. To install it once more would bring its newest version. */
const inEveryApp = new Set(["react", "react-dom", "next"]);

/** What a page's own code, its usage and its examples, imports: our pieces, and npm packages. */
function importedOn(item: DrawnItem | HookItem) {
  const pieces = new Set<string>();
  const packages = new Set<string>();
  for (const code of [usageSnippet(item), ...sceneOf(item.id), ...item.examples.map(readExample)]) {
    for (const name of importedNames(code, "glowyx-ui")) pieces.add(pieceWith(name).id);
    // "./api" is a file of the reader's own.
    for (const [, from = ""] of code.matchAll(/^import [^"]* from "([^"]+)";/gm))
      if (from !== "glowyx-ui" && !from.startsWith("."))
        packages.add(/^(?:@[^/]+\/)?[^/]+/.exec(from)?.[0] ?? from);
  }
  return {
    pieces: [...pieces],
    packages: [...packages].filter((name) => !inEveryApp.has(name)),
  };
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

/** `light` adds how to get no more CSS than an app needs, which a copied file does by itself. */
function ThemeNote({ light = false }: { light?: boolean }) {
  return (
    <P>
      For the first piece in an app, add the theme too:{" "}
      <TextLink href="/docs/getting-started/">Getting started</TextLink> shows how.
      {light ? (
        <>
          {" "}
          With Tailwind, a command there keeps your stylesheet to{" "}
          <GuideLink slug="getting-started" to="only-what-you-use">
            only what you use
          </GuideLink>
          .
        </>
      ) : null}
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
  // The shared code among the files brings packages of its own.
  const toInstall = [...new Set([...manual.packages, ...used.packages])];
  const otherPackages = used.packages.filter((name) => !brought.includes(name));
  const statement = importStatement(item.imports, entryOf(item));
  const ownPackages = "ownPackages" in item ? (item.ownPackages ?? []) : [];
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
              <InstallCommand
                command={[
                  ...new Set(["npm install glowyx-ui", ...ownPackages, ...used.packages]),
                ].join(" ")}
                what="the npm command"
                choice
              />
              <CodeBlock lang="tsx" code={statement} />
              {item.kind === "hook" ? null : <ThemeNote light />}
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <InstallCommand
                command={`npx shadcn@latest add ${addressOf(item.id)}`}
                what="the CLI command"
                choice
              />
              <CliNeeds />
              {others.length > 0 || otherPackages.length > 0 ? (
                <>
                  <P>
                    The code on this page also needs{" "}
                    <ComponentLinks slugs={[...others, ...otherPackages]} />:
                  </P>
                  {others.length > 0 ? (
                    <InstallCommand
                      command={`npx shadcn@latest add ${others.map(addressOf).join(" ")}`}
                      what="the command for what the code on this page needs"
                    />
                  ) : null}
                  {otherPackages.length > 0 ? (
                    <InstallCommand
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
              <InstallCommand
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
                <InstallCommand
                  command={`npm install ${toInstall.join(" ")}`}
                  what="the npm command"
                  choice
                />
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
                  file: copiedFile(manual.itemOf.get(path) ?? item.id, path),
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
