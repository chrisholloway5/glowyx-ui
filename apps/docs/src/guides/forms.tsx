import { type FormFile, formFiles, formPackages, sendsWithFetch } from "../content/form-files.ts";
import { CodeBlock } from "../site/code-block";
import { A, List, Snippet } from "../site/guide-parts";
import { InstallCommand } from "../site/install-command";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

/** A file of the example, under its path in the reader's app. */
const File = ({ file }: { file: FormFile }) => <Snippet file={file} title={formFiles[file]} />;

export const guide: Guide = {
  lead: (
    <>
      Form and Field show the messages, move to what is wrong and tell a screen reader about it. Zod
      can hold the rules, React Hook Form the values, and your server has the last word.
    </>
  ),
  sections: [
    {
      id: "how-much-you-need",
      title: "How much you need",
      content: (
        <>
          <List>
            <li>
              A few fields with simple rules: <A href="/docs/components/form/">Form</A> alone.{" "}
              <A href="/docs/components/field/">Field</A> takes the browser's rules, such as{" "}
              <InlineCode>required</InlineCode>, and a <InlineCode>validate</InlineCode> function of
              your own.
            </li>
            <li>Rules that your server checks too: add Zod, and write them once.</li>
            <li>
              Many fields, lists that grow, or values that other parts of the page follow: add React
              Hook Form.
            </li>
          </List>
          <P>
            The example is one form that books seats in a workshop. It stands in a Next.js app. In
            another one, only the paths and the server's part differ.
          </P>
        </>
      ),
    },
    {
      id: "write-the-rules-once",
      title: "Write the rules once",
      content: (
        <>
          <InstallCommand command={formPackages.zod} what="the npm command for Zod" choice />
          <P>
            The form and the server both read this file. <InlineCode>check</InlineCode> gives the
            message for one field, and <InlineCode>errorsOf</InlineCode> those for all of them.
          </P>
          <File file="forms-booking.ts" />
        </>
      ),
    },
    {
      id: "a-form-with-zod",
      title: "A form with Zod",
      content: (
        <>
          <P>
            Give each Field its rule as <InlineCode>validate</InlineCode>. When somebody sends the
            form, it asks every rule, shows the messages and moves to the first wrong field. From
            then on, each field is checked again as it changes.
          </P>
          <File file="forms-zod.tsx" />
          <P>
            <A href="/docs/hooks/use-form-submit/">useFormSubmit</A> sends the values once, however
            often the button is pressed. Its <InlineCode>errors</InlineCode> are the server's words
            about single fields. Its <InlineCode>message</InlineCode> is about the whole form, and
            also says when no answer came.
          </P>
        </>
      ),
    },
    {
      id: "send-to-a-server-action",
      title: "Send it to a server action",
      content: (
        <>
          <P>
            Anybody can call a server action, with anything in it. So it checks the values again,
            and who is signed in where that matters. It answers with{" "}
            <InlineCode>ok: true</InlineCode>, or with what is wrong.
          </P>
          <File file="forms-action.ts" />
          <P>
            If the form has to work before the page's script has loaded, give the action to Form's{" "}
            <InlineCode>action</InlineCode> instead.{" "}
            <A href="/docs/components/form/#react-actions">Form's page</A> says how, with an
            example.
          </P>
        </>
      ),
    },
    {
      id: "send-with-fetch",
      title: "Send it with fetch",
      content: (
        <>
          <P>Any other server gives the same answer as JSON. Here it is a route of the same app:</P>
          <File file="forms-route.ts" />
          <P>
            This function sends the values. <InlineCode>signal</InlineCode> ends the request when
            the form has gone from the page.
          </P>
          <File file="forms-fetch.ts" />
          <P>In the form, two lines change:</P>
          <CodeBlock
            lang="tsx"
            title={formFiles["forms-zod.tsx"]}
            code={`${sendsWithFetch.import}

const { submit, pending, errors, message, done } = ${sendsWithFetch.use}`}
          />
        </>
      ),
    },
    {
      id: "with-react-hook-form",
      title: "With React Hook Form",
      content: (
        <>
          <InstallCommand
            command={formPackages.hookForm}
            what="the npm command for React Hook Form"
          />
          <P>
            The rules, the server and <InlineCode>useFormSubmit</InlineCode> stay as they are. React
            Hook Form holds the values and asks Zod, so a Field gets{" "}
            <InlineCode>invalid</InlineCode> in place of <InlineCode>validate</InlineCode>:
          </P>
          <File file="forms-hook-form.tsx" />
          <List>
            <li>
              <InlineCode>register</InlineCode> is for Input and Textarea. Controls that hand you a
              value, such as Select, Checkbox and Number Field, take a{" "}
              <InlineCode>Controller</InlineCode>.
            </li>
            <li>
              Pass <InlineCode>field.ref</InlineCode> on, so that React Hook Form can move to a
              wrong field. It goes to SelectTrigger as <InlineCode>ref</InlineCode>, and to
              Checkbox, Switch, Radio Group and Number Field as <InlineCode>inputRef</InlineCode>.
            </li>
            <li>
              Keep the <InlineCode>name</InlineCode> on every Field. A message of the server finds
              its field by it, and shows in the FieldError while Zod has nothing to say.
            </li>
          </List>
        </>
      ),
    },
    {
      id: "with-tanstack-form",
      title: "With TanStack Form",
      content: (
        <>
          <InstallCommand
            command={formPackages.tanstack}
            what="the npm command for TanStack Form"
          />
          <P>
            It works the same way, shown here with one field. TanStack Form doesn't move to a wrong
            field by itself, so <InlineCode>onSubmitInvalid</InlineCode> does.
          </P>
          <File file="forms-tanstack.tsx" />
        </>
      ),
    },
    {
      id: "if-the-form-does-not-send",
      title: "If the form doesn't send",
      content: (
        <>
          <P>
            Form waits until no Field is wrong, also when the messages come from elsewhere. Three
            things can hold it up:
          </P>
          <List>
            <li>
              A rule that compares two fields, such as a password and its repeat. If the message is
              at the second, a change to the first has to check it again. In React Hook Form, name
              it in <InlineCode>{'register("password", { deps: ["repeat"] })'}</InlineCode>. With
              Form alone, <InlineCode>validate</InlineCode> gets all values as its second argument,
              and nothing else is needed.
            </li>
            <li>
              The browser's own rules, such as <InlineCode>required</InlineCode> or{" "}
              <InlineCode>type="email"</InlineCode>. They come first, in the browser's words, and
              Zod isn't asked until they hold. Leave them out.{" "}
              <InlineCode>inputMode="email"</InlineCode> still brings the right keyboard on a phone.
            </li>
            <li>
              A message of the server. It stays until its field changes. Put what belongs to no
              field in <InlineCode>message</InlineCode>, which holds nothing up.
            </li>
          </List>
        </>
      ),
    },
  ],
};
