import type { BlockItem, DrawnItem, HookItem } from "../content/item.ts";
import { hasPage } from "../content/kinds.ts";
import { importStatement, usageSnippet } from "../content/snippets.ts";
import { sourceLine } from "../content/source-line.ts";
import { files as filesByPiece } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { BlockFiles, readBlockFiles } from "./block-files";
import { CodeBlock } from "./code-block";
import { ComponentLinks } from "./component-links";
import { readExample } from "./preview";
import { InlineCode, P, TextLink } from "./prose";
import { importedNames, pieceWith } from "./public-names";
import { readItem } from "./registry-item";
import { Tabs } from "./tabs";

export const REGISTRY_URL = "https://chrisholloway5.github.io/glowyx-ui/r";

/** Where shadcn's default aliases put a registry file, e.g. registry/glowyx/ui/x.tsx → components/ui/x.tsx. */
function targetPath(path: string): string {
  return path
    .replace(/^registry\/glowyx\/ui\//, "components/ui/")
    .replace(/^registry\/glowyx\//, "");
}

/** The file as the CLI would write it with shadcn's default aliases. */
function withDefaultAliases(content: string): string {
  return content
    .replaceAll("@/registry/glowyx/ui/", "@/components/ui/")
    .replaceAll("@/registry/glowyx/", "@/");
}

/** "@base-ui/react@^1.10.0" → "@base-ui/react" */
function packageName(dependency: string): string {
  return dependency.replace(/(.)@[^@/]*$/, "$1");
}

/** "https://…/r/card.json" → "card" */
function itemName(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1).replace(/\.json$/, "");
}

/** The files and npm packages of these items, each followed by those of every item it depends on. */
function collect(...names: string[]) {
  const files = new Map<string, string>();
  const packages = new Set<string>();
  const items = new Set<string>();
  const visit = (visited: string) => {
    const item = readItem(visited);
    items.add(visited);
    for (const file of item.files) {
      const path = targetPath(file.path);
      if (!files.has(path)) files.set(path, withDefaultAliases(file.content));
    }
    for (const dependency of item.dependencies ?? []) packages.add(packageName(dependency));
    for (const url of item.registryDependencies ?? []) visit(itemName(url));
  };
  for (const name of names) visit(name);
  return { files: [...files], packages: [...packages], items };
}

/** What a page's own code, its usage and its examples, imports: our pieces, and npm packages. */
function importedOn(item: DrawnItem | HookItem) {
  const pieces = new Set<string>();
  const packages = new Set<string>();
  for (const code of [usageSnippet(item), ...item.examples.map(readExample)]) {
    for (const name of importedNames(code, "glowyx-ui")) pieces.add(pieceWith(name).id);
    // "./api" is a file of the reader's own.
    for (const [, from = ""] of code.matchAll(/^import [^"]* from "([^"]+)";/gm))
      if (from !== "glowyx-ui" && from !== "react" && !from.startsWith(".")) packages.add(from);
  }
  return { pieces: [...pieces], packages: [...packages] };
}

function ThemeNote() {
  return (
    <P>
      Add the theme first, as <TextLink href="/docs/getting-started/">Getting started</TextLink>{" "}
      shows.
    </P>
  );
}

/** For apps that would rather name what they use than have a class for everything in the package. */
function LightWay({ item }: { item: DrawnItem }) {
  return (
    <>
      <P>
        With <InlineCode>glowyx-ui/theme-only.css</InlineCode> in place of{" "}
        <InlineCode>theme.css</InlineCode>, your stylesheet holds only the classes of the components
        it names. The line for {item.title}:
      </P>
      <CodeBlock lang="css" code={sourceLine(filesByPiece[item.id] ?? [])} />
    </>
  );
}

/** Package / CLI / Manual install instructions for one piece that is a file of its own. */
export function InstallTabs({ item }: { item: DrawnItem | HookItem }) {
  const { items: copied } = collect(item.id);
  const used = importedOn(item);
  // What the page's own code needs beside the piece and what comes with it.
  const others = used.pieces.filter((slug) => !copied.has(slug)).sort();
  // Shared code has no page to be copied from, so its files stand with the piece's own.
  const withPage = others.filter((slug) => items.some((each) => each.id === slug && hasPage(each)));
  const { files, packages } = collect(
    item.id,
    ...others.filter((slug) => !withPage.includes(slug)),
  );
  const brought = new Set([item.id, ...others].flatMap((name) => collect(name).packages));
  const toInstall = [...new Set([...packages, ...used.packages])];
  const folder = item.kind === "hook" ? "hooks" : "components/ui";
  const otherPackages = used.packages.filter((name) => !brought.has(name));
  const otherCommands = [
    others.length > 0 &&
      `npx shadcn@latest add ${others.map((slug) => `${REGISTRY_URL}/${slug}.json`).join(" ")}`,
    otherPackages.length > 0 && `npm install ${otherPackages.join(" ")}`,
  ].filter(Boolean);
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeNote />
              <CodeBlock lang="bash" code={["npm install glowyx-ui", ...used.packages].join(" ")} />
              <CodeBlock lang="tsx" code={importStatement(item.imports, "glowyx-ui")} />
              {item.kind === "hook" ? null : <LightWay item={item} />}
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock
                lang="bash"
                code={`npx shadcn@latest add ${REGISTRY_URL}/${item.id}.json`}
              />
              <P>
                The CLI copies the source into your project, along with anything it builds on, and
                installs its packages. Import it from where the CLI put it, such as{" "}
                <InlineCode>
                  @/{folder}/{item.id}
                </InlineCode>
                .
              </P>
              {otherCommands.length > 0 ? (
                <>
                  <P>
                    The usage and examples on this page also need{" "}
                    <ComponentLinks slugs={[...others, ...otherPackages]} />:
                  </P>
                  <CodeBlock lang="bash" code={otherCommands.join("\n")} />
                </>
              ) : null}
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeNote />
              <P>
                {toInstall.length > 0
                  ? "Install the packages, then copy each file into your project."
                  : "Copy each file into your project."}{" "}
                The imports assume shadcn&apos;s default <InlineCode>@/</InlineCode> aliases.
              </P>
              {toInstall.length > 0 ? (
                <CodeBlock lang="bash" code={`npm install ${toInstall.join(" ")}`} />
              ) : null}
              {withPage.length > 0 ? (
                <P>
                  The usage and examples on this page also need <ComponentLinks slugs={withPage} />.
                  Copy each from its own page.
                </P>
              ) : null}
              {files.map(([path, content]) => (
                <CodeBlock key={path} title={path} lang="tsx" code={content} />
              ))}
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
