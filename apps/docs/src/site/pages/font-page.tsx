import type { FontItem } from "../../content/item.ts";
import { REGISTRY_URL } from "../../content/site.ts";
import { CodeBlock } from "../code-block";
import { DocsPage } from "../docs-page";
import { stackOf } from "../fonts/family";
import { PageFoot } from "../page-foot";
import { InlineCode, P, TextLink } from "../prose";
import { Tabs } from "../tabs";
import { noteSections } from "./sections";

const licences: Record<FontItem["font"]["licence"], string> = {
  "OFL-1.1": "SIL Open Font License 1.1",
  "Apache-2.0": "Apache License 2.0",
  "UFL-1.0": "Ubuntu Font Licence 1.0",
};

const list = (values: readonly string[]) => values.map((value) => `"${value}"`).join(", ");

/** The page of a font. */
export function FontPage({ item }: { item: FontItem }) {
  const { font } = item;
  const weight = font.weights ? `\n  weight: [${list(font.weights)}],` : "";
  const package_ = font.dependency;
  const files = font.weights?.map((each) => `${package_}/${each}.css`) ?? [package_];
  const name = `${font.family}${package_.startsWith("@fontsource-variable/") ? " Variable" : ""}`;
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      wide={
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls
        <div
          role="group"
          aria-label={`${item.title} sample`}
          style={{ fontFamily: stackOf(item.font) }}
          className="flex flex-col gap-6 rounded-lg border border-border bg-background p-6 sm:p-10"
        >
          <p className="wrap-break-word font-semibold text-4xl leading-tight tracking-tight">
            Seven grey herons stood in the shallows
          </p>
          <p className="wrap-break-word text-lg leading-8">
            By six the fog had lifted from the river. We counted 1,284 birds between the old mill
            and the weir, and wrote each kind down with its hour.
          </p>
          <p className="wrap-break-word text-sm leading-6">
            ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 &amp; ! ? @ # % ( ) £ €
          </p>
        </div>
      }
      sections={[
        {
          id: "installation",
          title: "Installation",
          content: (
            <Tabs
              label="Installation"
              items={[
                {
                  title: "Next.js",
                  content: (
                    <CodeBlock
                      lang="tsx"
                      title="app/layout.tsx"
                      code={`import { ${font.import} } from "next/font/google";

const font = ${font.import}({
  subsets: [${list(font.subsets)}],${weight}
  variable: "${font.variable}",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}`}
                    />
                  ),
                },
                {
                  title: "npm",
                  content: (
                    <div className="flex flex-col gap-3">
                      <CodeBlock lang="bash" code={`npm install ${package_}`} />
                      <CodeBlock
                        lang="css"
                        code={`${files.map((file) => `@import "${file}";`).join("\n")}

:root {
  ${font.variable}: "${name}", ${font.fallback};
}`}
                      />
                    </div>
                  ),
                },
                {
                  title: "CLI",
                  content: (
                    <CodeBlock
                      lang="bash"
                      code={`npx shadcn@latest add ${REGISTRY_URL}/${item.id}.json`}
                    />
                  ),
                },
              ]}
            />
          ),
        },
        ...noteSections(item.notes),
        {
          id: "licence",
          title: "Licence",
          content: (
            <P>
              {font.family} is free to use under the{" "}
              <TextLink href={font.source}>{licences[font.licence]}</TextLink>. It comes{" "}
              {font.weights ? (
                <>
                  in the weights <InlineCode>{font.weights.join(", ")}</InlineCode>
                </>
              ) : (
                "as a variable font, in every weight it has"
              )}
              , for these scripts: {font.subsets.join(", ")}.
            </P>
          ),
        },
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}

/** The page of a pairing. */
export const PairingPage = FontPage;
