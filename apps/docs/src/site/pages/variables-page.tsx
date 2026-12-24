import { variables } from "../../generated/variables";
import { CodeBlock } from "../code-block";
import { InlineCode, P, PageHeader, TextLink } from "../prose";
import { SiteLink } from "../site-link";
import { countOf } from "../variables/rows.ts";
import { VariableFinder } from "../variables/variable-finder";
import { VariableParts } from "../variables/variable-table";
import { VariableTiles } from "../variables/variable-tiles";

const groups = variables.map((group) => ({
  id: group.id,
  title: group.title,
  count: countOf(group),
}));
const total = groups.reduce((sum, { count }) => sum + count, 0);

const heading = "font-bold font-stretch-expanded text-2xl tracking-tight";

const example = `:root {
  --primary: oklch(0.5 0.15 150);
  --radius: 0.5rem;
}

.dark {
  --primary: oklch(0.75 0.15 150);
}`;

/** Every group of variables, each seen at a glance, and how one is set. */
export function VariablesPage() {
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <PageHeader title="Variables">
        {total} CSS variables hold every colour, corner and text style. Set one, and everything that
        uses it follows, in light, dark and wireframe mode.
      </PageHeader>
      <VariableFinder groups={groups}>
        {variables.map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="flex flex-col gap-5">
            <div className="flex max-w-3xl flex-col gap-1">
              <h2 id={group.id} className={heading}>
                <SiteLink
                  href={`/docs/variables/${group.id}/`}
                  className="rounded-sm underline-offset-4 focus-visible:outline-hidden hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {group.title}
                </SiteLink>
              </h2>
              <p className="text-muted-foreground">{group.lead}</p>
            </div>
            <VariableTiles group={group} />
          </section>
        ))}
        <section aria-labelledby="set" className="flex max-w-3xl flex-col gap-4">
          <h2 id="set" className={heading}>
            Set one
          </h2>
          <P>
            Write it in your stylesheet, after <InlineCode>theme.css</InlineCode>. A class or a{" "}
            <InlineCode>style</InlineCode> on any element sets it for that part of a page alone.
          </P>
          <CodeBlock lang="css" code={example} />
          <P>
            In Tailwind every colour has its classes, such as <InlineCode>bg-primary</InlineCode>{" "}
            and <InlineCode>text-muted-foreground</InlineCode>. A{" "}
            <TextLink href="/docs/themes/">theme</TextLink> sets them all at once.
          </P>
        </section>
      </VariableFinder>
    </div>
  );
}

/** The page of one group: each variable with a sample, what it is for and its value in each mode. */
export function VariableGroupPage({ group: id }: { group: string }) {
  const group = variables.find((each) => each.id === id);
  if (!group) throw new Error(`There is no group of variables "${id}"`);
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm">
          <TextLink href="/docs/variables/">Variables</TextLink>
        </p>
        <PageHeader title={group.title}>{group.lead} A click on a name copies it.</PageHeader>
      </div>
      <VariableFinder groups={groups} current={id}>
        <VariableParts title={group.title} parts={group.parts} />
      </VariableFinder>
    </div>
  );
}
