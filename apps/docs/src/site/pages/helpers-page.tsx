import { inDigits } from "../../content/category-words.ts";
import { isNew } from "../../content/on-npm.ts";
import { REGISTRY_URL, sourceUrl } from "../../content/site.ts";
import { helpers } from "../../generated/helpers";
import { CodeBlock } from "../code-block";
import { Command } from "../command";
import { HelperFilter } from "../helpers/helper-filter";
import type { HelperRow } from "../helpers/rows.ts";
import { InlineCode, P, PageHeader, TextLink } from "../prose";

const count = helpers.reduce((sum, { functions }) => sum + functions.length, 0);

/** What a file is for, what it is called in the registry and what can be imported from it. Its source says the rest. */
function Helper({ id, title, description, functions, source }: HelperRow) {
  return (
    <li data-piece={id} id={id}>
      <div className="name">
        <a href={sourceUrl(source)}>{title}</a>
        <code dir="ltr" className="font-mono text-code text-muted-foreground">
          {id}
        </code>
        {isNew(id) ? <small>New</small> : null}
      </div>
      <p>{description}</p>
      <p dir="ltr" className="wrap-anywhere font-mono text-code">
        {functions.join(", ")}
      </p>
    </li>
  );
}

/** The functions under the components, a file each. They have nothing to show, so this is all there is of them. */
export function HelpersPage() {
  const [first] = helpers;
  return (
    <div data-full-width="" className="flex flex-col gap-8">
      <PageHeader title="Helper functions">
        {inDigits(count)} functions and values that the components work with, in{" "}
        {inDigits(helpers.length)} files, for code of your own. They have no look. For behaviour
        that belongs to a component, see the <TextLink href="/docs/hooks/">hooks</TextLink>.
      </PageHeader>
      {first ? (
        <div className="flex max-w-3xl flex-col gap-3">
          <P>
            {helpers.some(({ id }) => isNew(id))
              ? "They come with the package, and those marked New with its next version:"
              : "All of them come with the package:"}
          </P>
          <CodeBlock lang="ts" code={`import { ${first.functions[0]} } from "glowyx-ui";`} />
          <P>
            Or copy a file into your app, by the name that stands beside its title below, such as{" "}
            <InlineCode>{first.id}</InlineCode>:
          </P>
          <Command
            what="the shadcn command"
            command={`npx shadcn@latest add ${REGISTRY_URL}/${first.id}.json`}
          />
          <P>
            Each title below leads to the source, which says what every function takes and gives.
          </P>
        </div>
      ) : null}
      <HelperFilter total={helpers.length}>
        <ul className="piece-list">
          {helpers.map((helper) => (
            <Helper key={helper.id} {...helper} />
          ))}
        </ul>
      </HelperFilter>
    </div>
  );
}
