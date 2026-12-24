import type { StylesItem } from "../../content/item.ts";
import { CodeBlock } from "../code-block";
import { REGISTRY_URL } from "../install-tabs";
import { InlineCode, P, PageHeader, Section, TextLink } from "../prose";
import { Tabs } from "../tabs";
import { Accessibility, type Examples, FirstExample, MoreExamples, Notes } from "./sections";

/** The page of ready styles: a file with classes to put on any element. */
export function StylesPage({ item, examples }: { item: StylesItem; examples: Examples }) {
  return (
    <div className="flex flex-col gap-14">
      <div className="flex max-w-3xl flex-col gap-8">
        <PageHeader title={item.title}>{item.description}</PageHeader>
        <FirstExample item={item} examples={examples} />
      </div>

      <Section id="installation" title="Installation">
        <Tabs
          label="Installation"
          items={[
            {
              title: "Package",
              content: (
                <div className="flex flex-col gap-3">
                  <P>
                    The classes are in a file of their own. In a project with Tailwind, import it in
                    your stylesheet after <InlineCode>theme.css</InlineCode>, as{" "}
                    <TextLink href="/docs/getting-started/">Getting started</TextLink> shows.
                    Tailwind then writes only the classes that you use.
                  </P>
                  <CodeBlock
                    lang="css"
                    code={`@import "tailwindcss";\n@import "glowyx-ui/theme.css";\n@import "glowyx-ui/themes/${item.id}.css";`}
                  />
                  <P>
                    Without Tailwind, import the plain file after{" "}
                    <InlineCode>styles.css</InlineCode>. It has every class, and none with{" "}
                    <InlineCode>hover:</InlineCode> or <InlineCode>dark:</InlineCode> before it.
                  </P>
                  <CodeBlock
                    lang="tsx"
                    code={`import "glowyx-ui/styles.css";\nimport "glowyx-ui/themes/plain/${item.id}.css";`}
                  />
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
                    The CLI puts the file into the folder <InlineCode>styles</InlineCode> beside
                    your <InlineCode>package.json</InlineCode>. Import it from your stylesheet,
                    after Tailwind. From <InlineCode>src/index.css</InlineCode> or{" "}
                    <InlineCode>app/globals.css</InlineCode> that is:
                  </P>
                  <CodeBlock lang="css" code={`@import "../styles/${item.id}.css";`} />
                </div>
              ),
            },
          ]}
        />
      </Section>

      <Section id="usage" title="Usage">
        <CodeBlock lang="tsx" code={item.usage} />
      </Section>
      <Notes notes={item.notes} />
      <MoreExamples item={item} examples={examples} />
      <Accessibility keyboard={undefined} text={item.accessibility} />
    </div>
  );
}
