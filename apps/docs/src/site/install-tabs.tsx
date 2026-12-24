import { readFileSync } from "node:fs";
import { join } from "node:path";
import { importStatement } from "../content/snippets";
import type { BlockDoc, ComponentDoc } from "../content/types";
import { BlockFiles, readBlockFiles } from "./block-files";
import { CodeBlock } from "./code-block";
import { ComponentLinks } from "./component-links";
import { InlineCode, P, TextLink } from "./prose";
import { Tabs } from "./tabs";

export const REGISTRY_URL = "https://chrisholloway5.github.io/glowyx-ui/r";

interface RegistryItem {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; content: string }[];
}

function readItem(name: string): RegistryItem {
  // The docs build writes the registry into public/r before Next.js runs (scripts/docs/build.ts).
  return JSON.parse(readFileSync(join(process.cwd(), "public", "r", `${name}.json`), "utf8"));
}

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

/** The item's files and npm packages, followed by those of every item it depends on. */
function collect(name: string) {
  const files = new Map<string, string>();
  const packages = new Set<string>();
  const visit = (visited: string) => {
    const item = readItem(visited);
    for (const file of item.files) {
      const path = targetPath(file.path);
      if (!files.has(path)) files.set(path, withDefaultAliases(file.content));
    }
    for (const dependency of item.dependencies ?? []) packages.add(packageName(dependency));
    for (const url of item.registryDependencies ?? []) visit(itemName(url));
  };
  visit(name);
  return { files: [...files], packages: [...packages] };
}

function ThemeNote() {
  return (
    <P>
      Add the theme first, as <TextLink href="/docs/getting-started/">Getting started</TextLink>{" "}
      shows.
    </P>
  );
}

/** Package / CLI / Manual install instructions for one component. */
export function InstallTabs({ doc }: { doc: ComponentDoc }) {
  const { files, packages } = collect(doc.registryName);
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeNote />
              <CodeBlock lang="bash" code="npm install glowyx-ui" />
              <CodeBlock lang="tsx" code={importStatement(doc.imports, "glowyx-ui")} />
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock
                lang="bash"
                code={`npx shadcn@latest add ${REGISTRY_URL}/${doc.registryName}.json`}
              />
              <P>
                The CLI copies the source into your project, along with anything it builds on, and
                installs its packages. Import it from where the CLI put it, such as{" "}
                <InlineCode>@/components/ui/{doc.registryName}</InlineCode>.
              </P>
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <ThemeNote />
              <P>
                Install the packages, then copy each file into your project. The imports assume
                shadcn&apos;s default <InlineCode>@/</InlineCode> aliases.
              </P>
              <CodeBlock lang="bash" code={`npm install ${packages.join(" ")}`} />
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
export function BlockInstallTabs({ block }: { block: BlockDoc }) {
  const { files, dependencies = [], registryDependencies = [] } = readItem(block.registryName);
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
              <BlockFiles files={readBlockFiles(block)} />
            </div>
          ),
        },
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock
                lang="bash"
                code={`npx shadcn@latest add ${REGISTRY_URL}/${block.registryName}.json`}
              />
              <P>
                Or, with the Glowyx registry in <InlineCode>components.json</InlineCode>, as{" "}
                <TextLink href="/docs/getting-started/">Getting started</TextLink> shows:
              </P>
              <CodeBlock lang="bash" code={`npx shadcn@latest add @glowyx/${block.registryName}`} />
              <P>
                The CLI puts the block&apos;s files in{" "}
                <InlineCode>components/{block.slug}/</InlineCode> and the components they use in
                your <InlineCode>ui</InlineCode> folder, and installs their packages.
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
