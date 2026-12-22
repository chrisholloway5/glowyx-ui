import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { importStatement } from "../content/snippets";
import type { ComponentDoc } from "../content/types";
import { CodeBlock } from "./code-block";
import { P } from "./prose";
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

/** The item's files and npm packages, followed by those of every item it depends on. */
function collect(name: string) {
  const files = new Map<string, string>();
  const packages = new Set<string>();
  const visit = (itemName: string) => {
    const item = readItem(itemName);
    for (const file of item.files) {
      const path = targetPath(file.path);
      if (!files.has(path)) files.set(path, withDefaultAliases(file.content));
    }
    for (const dependency of item.dependencies ?? []) {
      // "@base-ui/react@^1.10.0" → "@base-ui/react"
      packages.add(dependency.replace(/(.)@[^@/]*$/, "$1"));
    }
    for (const url of item.registryDependencies ?? []) {
      visit(url.slice(url.lastIndexOf("/") + 1).replace(/\.json$/, ""));
    }
  };
  visit(name);
  return { files: [...files], packages: [...packages] };
}

function ThemeNote() {
  return (
    <P>
      Add the theme first, as{" "}
      <Link
        href="/docs/getting-started/"
        className="rounded-sm underline underline-offset-4 outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Getting started
      </Link>{" "}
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
                <code className="font-mono text-[0.875em]">@/components/ui/{doc.registryName}</code>
                .
              </P>
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-4">
              <P>
                Install the packages, then copy each file into your project. The imports assume
                shadcn&apos;s default <code className="font-mono text-[0.875em]">@/</code> aliases.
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
