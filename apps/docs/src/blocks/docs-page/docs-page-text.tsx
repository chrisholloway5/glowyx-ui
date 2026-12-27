import { Callout, CalloutContent, CodeBlock, Link } from "glowyx-ui";
import { DocsHeading, type DocsOption, DocsOptions, DocsTabs } from "./docs-page-parts";

const editor = `import { Editor } from "@quillfen/react";
import { together } from "@quillfen/together";

export function Page({ id, person }: { id: string; person: Person }) {
  return (
    <Editor
      document={id}
      extensions={[
        together({ server: "wss://documents.example.com/together", person, token: () => fetch(\`/api/together/\${id}\`).then((answer) => answer.text()) }),
      ]}
    />
  );
}`;

const listen = `editor.on("connection", ({ isOpen, waiting }) => {
  // How many changes are still on this device.
  status.textContent = isOpen ? "" : \`\${waiting} changes wait for the network\`;
});`;

const options: DocsOption[] = [
  {
    name: "server",
    type: "string",
    isRequired: true,
    text: "The address of your server. It begins with wss://.",
  },
  {
    name: "person",
    type: "{ name: string; color?: string }",
    isRequired: true,
    text: "Who writes here. Everybody else sees the name beside the cursor.",
  },
  {
    name: "token",
    type: "() => Promise<string>",
    text: "Proves to your server who this is. It is asked for again whenever the connection comes back.",
  },
  {
    name: "showCursors",
    type: "boolean",
    fallback: "true",
    text: "Whether the others' cursors are shown in the text.",
  },
  {
    name: "idleAfter",
    type: "number",
    fallback: "120",
    text: "After so many seconds without a key a cursor fades.",
  },
];

/** The sample's text. Your own comes in as the children of the page, from Markdown, MDX or a CMS. */
export function DocsPageText({ level }: { level: 2 | 3 | 4 | 5 }) {
  const inner = (level + 1) as 3;
  return (
    <>
      <DocsHeading level={level} id="turn-it-on">
        Turn it on
      </DocsHeading>
      <p>
        Add the package that keeps everybody in step. It has the same version number as the editor.
      </p>
      <DocsTabs
        label="Package manager"
        choice="package-manager"
        tabs={["npm install", "pnpm add", "yarn add"].map((command) => ({
          name: command.split(" ")[0] ?? "",
          content: <CodeBlock language="bash" code={`${command} @quillfen/together`} />,
        }))}
      />
      <p>
        Then tell the editor where your server is, and who writes. The name of the document is the
        same one that <code>save()</code> uses.
      </p>
      <CodeBlock
        title="app/page.tsx"
        language="tsx"
        code={editor}
        markLines="9"
        lineNumbers
        className="my-6"
      />
      <Callout tone="warning" className="my-6">
        <CalloutContent>
          Your server decides who may write. Without a <code>token</code> everybody who knows the
          name of a document can open it.
        </CalloutContent>
      </Callout>

      <DocsHeading level={level} id="show-who-is-there">
        Show who is there
      </DocsHeading>
      <p>
        Give each person a name. The others see it beside the cursor, and in a row of names above
        the text. Without a colour Quillfen picks one that nobody else in the document has.
      </p>
      <DocsHeading level={inner} size="title-sm" id="options">
        The options
      </DocsHeading>
      <DocsOptions caption="The options of together()" options={options} />

      <DocsHeading level={level} id="same-word">
        What happens when two people change the same word at the same time
      </DocsHeading>
      <p>
        Nobody’s letters are lost. Each change has a place of its own in the document, so the server
        never has to choose between two people:
      </p>
      <ul>
        <li>Letters that both of them type stay, those of one person together.</li>
        <li>A word that one deletes while the other adds to it keeps what was added.</li>
        <li>Undo takes back what you did yourself, and nothing that somebody else did.</li>
      </ul>

      <DocsHeading level={level} id="connection">
        When the connection breaks off
      </DocsHeading>
      <p>
        People go on writing. What they write is kept on their device and is sent as soon as there
        is a network again. Tell them so, or they stop and wait:
      </p>
      <CodeBlock language="ts" code={listen} className="my-6" />
      <p>
        How long a device keeps them is up to the browser.{" "}
        <Link href="https://developer.mozilla.org/en-US/docs/Web/API/Storage_API">
          The Storage API
        </Link>{" "}
        has a way to ask for more time.
      </p>

      <DocsHeading level={level} id="try-it">
        Try it alone
      </DocsHeading>
      <ol>
        <li>Open the same document in two windows, one of them private.</li>
        <li>Write in both. Each window has a cursor of its own.</li>
        <li>
          Turn the network off in the developer tools, write on, and turn it on again. Both windows
          show the same text after about a second.
        </li>
      </ol>
      <p>
        If they don’t, <Link href="/docs/host">look at what the server writes</Link> while they
        connect.
      </p>
    </>
  );
}
