import type { Metadata } from "next";
import { CodeBlock } from "../../../site/code-block";
import { InlineCode, P, PageHeader, Section, SubHeading } from "../../../site/prose";

export const metadata: Metadata = { title: "Getting started" };

const REGISTRY = "https://chrisholloway5.github.io/glowyx-ui/r";

const followSystem = `<script>
  const saved = localStorage.getItem("theme");
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
</script>`;

export default function GettingStarted() {
  return (
    <div className="flex flex-col gap-14">
      <PageHeader title="Getting started">
        Glowyx UI works two ways. Install the package and import components, or copy their source
        into your project with the shadcn CLI. Both give you the same components and the same theme.
      </PageHeader>

      <Section id="install-the-package" title="Install the package">
        <P>Glowyx UI needs React 18.2 or later.</P>
        <CodeBlock language="bash" code="npm install glowyx-ui" />

        <SubHeading>With Tailwind CSS v4</SubHeading>
        <P>
          Add the theme to your main stylesheet. Tailwind then generates the classes the components
          use, and your own classes can use the theme too, such as{" "}
          <InlineCode>bg-primary</InlineCode>.
        </P>
        <CodeBlock language="css" code={'@import "tailwindcss";\n@import "glowyx-ui/theme.css";'} />

        <SubHeading>Without Tailwind</SubHeading>
        <P>
          Import the prebuilt stylesheet once, for example in your root layout. It holds the theme
          and every class the components use, and it leaves your own base styles alone.
        </P>
        <CodeBlock language="tsx" code={'import "glowyx-ui/styles.css";'} />

        <SubHeading>Use a component</SubHeading>
        <CodeBlock
          language="tsx"
          code={
            'import { Button } from "glowyx-ui";\n\nexport function SaveButton() {\n  return <Button>Save changes</Button>;\n}'
          }
        />
      </Section>

      <Section id="copy-with-the-shadcn-cli" title="Copy with the shadcn CLI">
        <P>
          Every component is also a registry item. The CLI copies its source into your project,
          installs the packages it needs and points its imports at your own folders.
        </P>
        <CodeBlock language="bash" code={`npx shadcn@latest add ${REGISTRY}/button.json`} />
        <P>
          To install by name, add the Glowyx registry to <InlineCode>components.json</InlineCode>:
        </P>
        <CodeBlock
          language="json"
          code={`{\n  "registries": {\n    "@glowyx": "${REGISTRY}/{name}.json"\n  }\n}`}
        />
        <CodeBlock language="bash" code="npx shadcn@latest add @glowyx/button @glowyx/dialog" />
        <P>
          Components use shadcn&apos;s token names, so they pick up the theme you already have. To
          use the Glowyx colours as well, add the theme:
        </P>
        <CodeBlock language="bash" code="npx shadcn@latest add @glowyx/theme" />
      </Section>

      <Section id="dark-mode" title="Dark mode">
        <P>
          Add the <InlineCode>dark</InlineCode> class to the <InlineCode>html</InlineCode> element
          and every component switches to its dark colours. To follow the system setting, and a
          choice saved in <InlineCode>localStorage</InlineCode>, run this in the page&apos;s head so
          it applies before the first paint:
        </P>
        <CodeBlock language="html" code={followSystem} />
      </Section>

      <Section id="reduced-motion" title="Reduced motion">
        <P>
          Every effect respects the system&apos;s reduced-motion setting and shows a still frame
          instead of moving. Effects also pause when they scroll off screen or the tab is hidden, so
          they use no power while nobody is looking.
        </P>
        <P>
          Your own components can do the same with the hooks the effects use:{" "}
          <InlineCode>useReducedMotion</InlineCode>, <InlineCode>useInView</InlineCode> and{" "}
          <InlineCode>usePageVisible</InlineCode>.
        </P>
      </Section>

      <Section id="content-security-policy" title="Strict Content Security Policy">
        <P>
          If your Content-Security-Policy restricts <InlineCode>style-src</InlineCode>, Glowyx UI
          needs <InlineCode>&apos;unsafe-inline&apos;</InlineCode> there. Effects add their
          keyframes in a <InlineCode>style</InlineCode> element, and components set CSS variables in{" "}
          <InlineCode>style</InlineCode> attributes. No component needs an inline script.
        </P>
      </Section>
    </div>
  );
}
