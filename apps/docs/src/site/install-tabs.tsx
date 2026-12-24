import type { BlockItem, DrawnItem, HookItem } from "../content/item.ts";
import { hasPage, isDrawn } from "../content/kinds.ts";
import { importStatement, usageSnippet } from "../content/snippets.ts";
import { sourceLine } from "../content/source-line.ts";
import { files as filesByPiece } from "../lists/files.ts";
import { items } from "../lists/items.ts";
import { BlockFiles, FileList } from "./block-files";
import { CodeBlock } from "./code-block";
import { CodeFile } from "./code-file";
import { copiedCode, exampleCode, readCode } from "./code-files";
import { ComponentLinks } from "./component-links";
import { collect, copiedFiles, itemName, packageName } from "./copied-files";
import { InlineCode, P, TextLink } from "./prose";
import { importedNames, pieceWith } from "./public-names";
import { readItem } from "./registry-item";
import { Tabs } from "./tabs";

export const REGISTRY_URL = "https://chrisholloway5.github.io/glowyx-ui/r";

/** What a page's own code, its usage and its examples, imports: our pieces, and npm packages. */
function importedOn(item: DrawnItem | HookItem) {
  const pieces = new Set<string>();
  const packages = new Set<string>();
  for (const code of [
    usageSnippet(item),
    ...item.examples.map((name) => readCode(exampleCode(name))),
  ]) {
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
function LightWay({ item, others }: { item: DrawnItem; others: readonly string[] }) {
  const drawn = others.filter((id) => items.some((one) => one.id === id && isDrawn(one)));
  const lineFor = (id: string) => sourceLine(filesByPiece[id] ?? []);
  return (
    <>
      <P>
        With <InlineCode>glowyx-ui/theme-only.css</InlineCode> in place of{" "}
        <InlineCode>theme.css</InlineCode>, your stylesheet holds only the classes of the components
        it names. The line for {item.title}:
      </P>
      <CodeBlock lang="css" code={lineFor(item.id)} />
      {drawn.length > 0 ? (
        <>
          <P>
            The usage and examples on this page also need <ComponentLinks slugs={drawn} />:
          </P>
          <CodeBlock lang="css" code={drawn.map(lineFor).join("\n")} />
        </>
      ) : null}
      <P>
        The paths suit a stylesheet in a folder beside <InlineCode>node_modules</InlineCode>, such
        as <InlineCode>src</InlineCode> or <InlineCode>app</InlineCode>.{" "}
        <TextLink href="/docs/getting-started/#install-the-package">Getting started</TextLink> shows
        the whole stylesheet.
      </P>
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
              {item.kind === "hook" ? null : <LightWay item={item} others={others} />}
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
              {files.map((path) => (
                <CodeFile key={path} path={copiedCode(path)} title={path} />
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
  const item = readItem(block.id);
  const { dependencies = [], registryDependencies = [] } = item;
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
              <BlockFiles id={block.id} />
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
              <FileList
                files={copiedFiles(item).map(([path]) => ({
                  path: copiedCode(path),
                  title: path,
                }))}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
