import {
  Button,
  Field,
  FieldLabel,
  Form,
  HelpLink,
  HelpPanel,
  HelpPanelProvider,
  type HelpTopic,
  Input,
} from "glowyx-ui";

const topics: Record<string, HelpTopic> = {
  start: {
    title: "Registering a business",
    content: (
      <>
        <p>Have your tax number and the date of your first sale at hand. It takes five minutes.</p>
        <p>You can stop at any time. What you have typed is kept for 30 days.</p>
      </>
    ),
  },
  "tax-number": {
    title: "Tax number",
    content: (
      <>
        <p>Eleven digits, on the first page of every letter from the tax office.</p>
        <ul>
          <li>Leave out spaces and slashes.</li>
          <li>It isn't the number on your invoices, which begins with two letters.</li>
        </ul>
      </>
    ),
    more: [{ label: "Ask for a lost tax number", href: "#lost-tax-number" }],
  },
  "first-sale": {
    title: "Date of the first sale",
    content: (
      <p>
        The day you first sent an invoice or sold something, not the day you had the idea. If
        nothing is sold yet, give the day you expect it.
      </p>
    ),
  },
};

export default function HelpPanelForm() {
  return (
    <HelpPanelProvider topics={topics} home="start">
      {/* The page and the panel stand in a row. In an app leave `mode` out: then a drawer takes over
          where the row is too narrow, and a sheet on a phone. */}
      <div className="@container w-full max-w-4xl self-stretch">
        <div className="flex min-h-96 flex-col overflow-hidden rounded-lg border border-border @2xl:flex-row">
          <Form className="flex min-w-0 flex-1 flex-col gap-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-lg">Your business</h3>
              <HelpLink render={<Button variant="outline" size="sm" />}>Help</HelpLink>
            </div>
            <Field name="business">
              <FieldLabel>Name of the business</FieldLabel>
              <Input />
            </Field>
            <Field name="tax-number">
              <div className="flex items-center gap-1">
                <FieldLabel>Tax number</FieldLabel>
                <HelpLink topic="tax-number" />
              </div>
              <Input inputMode="numeric" />
            </Field>
            <Field name="first-sale">
              <div className="flex items-center gap-1">
                <FieldLabel>First sale</FieldLabel>
                <HelpLink topic="first-sale" />
              </div>
              <Input placeholder="March 2026" />
            </Field>
          </Form>
          <HelpPanel
            mode="beside"
            size="sm"
            className="@max-2xl:w-full @max-2xl:border-s-0 @max-2xl:border-t"
          />
        </div>
      </div>
    </HelpPanelProvider>
  );
}
