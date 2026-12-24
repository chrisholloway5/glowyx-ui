import { itemName, packageName } from "../content/copied-file.ts";
import type { BlockItem } from "../content/item.ts";
import { REGISTRY_URL } from "../content/site.ts";
import { type BlockFile, BlockFiles } from "./block-files";
import { Command } from "./command";
import { ComponentLinks } from "./component-links";
import { InlineCode, P, TextLink } from "./prose";
import { readItem } from "./registry-item";
import { Tabs } from "./tabs";

const Start = () => <TextLink href="/docs/getting-started/">Getting started</TextLink>;

/** Brings a template into an app, and needs nothing set up before. */
export const addCommand = (id: string) => `npx shadcn@latest add ${REGISTRY_URL}/${id}.json`;

/** Three ways to get a template. Its files are yours to change with each, so the CLI, which brings them all, comes first. */
export function BlockInstallTabs({
  block: { id },
  files,
}: {
  block: BlockItem;
  files: readonly BlockFile[];
}) {
  const { dependencies = [], registryDependencies = [] } = readItem(id);
  const packages = dependencies.map(packageName);
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <Command what="the shadcn command" command={addCommand(id)} />
              <P>
                Or, with the Glowyx registry in <InlineCode>components.json</InlineCode>, as{" "}
                <Start /> shows:
              </P>
              <Command what="the short command" command={`npx shadcn@latest add @glowyx/${id}`} />
              <P>
                The CLI puts the template&apos;s files in <InlineCode>components/{id}/</InlineCode>{" "}
                and the components they use in your <InlineCode>ui</InlineCode> folder, and installs
                their packages.
              </P>
              <P>
                If your project already has a file of the same name as one of those, such as
                shadcn/ui&apos;s <InlineCode>card.tsx</InlineCode> or{" "}
                <InlineCode>table.tsx</InlineCode>, the CLI asks before replacing it. The template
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
          title: "Package",
          content: (
            <div className="flex flex-col gap-3">
              <P>
                The template&apos;s layout is Tailwind utilities, so add{" "}
                <InlineCode>glowyx-ui/theme.css</InlineCode> to your Tailwind CSS, as <Start />{" "}
                shows.
              </P>
              <Command
                what="the npm command"
                command={["npm install glowyx-ui", ...packages].join(" ")}
              />
              <P>
                Then copy {files.length === 1 ? "this file" : "these files"} into one folder of your
                project.
              </P>
              <BlockFiles id={id} form="ours" files={files} />
            </div>
          ),
        },
        {
          title: "Manual",
          content: (
            <div className="flex flex-col gap-3">
              <P>
                Add the theme first, as <Start /> shows.
              </P>
              {packages.length > 0 ? (
                <Command what="the npm command" command={`npm install ${packages.join(" ")}`} />
              ) : null}
              {registryDependencies.length > 0 ? (
                <P>
                  Install these first: <ComponentLinks slugs={registryDependencies.map(itemName)} />
                  .
                </P>
              ) : null}
              <P>
                Then copy {files.length === 1 ? "this file" : "each file"} into your project. The
                imports assume shadcn&apos;s default <InlineCode>@/</InlineCode> aliases.
              </P>
              <BlockFiles id={id} form="copied" files={files} />
            </div>
          ),
        },
      ]}
    />
  );
}
