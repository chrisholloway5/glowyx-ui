import { Heading, Text } from "glowyx-ui";

export default function HeadingLevels() {
  return (
    <section className="grid w-full max-w-lg gap-6">
      <div className="grid gap-1">
        <Heading level={2} size="title-sm" tone="muted">
          Your plan
        </Heading>
        <Heading level={3} size="title-xl">
          Studio, paid yearly
        </Heading>
        <Text tone="muted">Renews on 14 May for five people.</Text>
      </div>
      <div className="grid gap-1">
        <Heading level={3}>Invoices</Heading>
        <Text tone="muted">Sent to the owner of the workspace on the first of each month.</Text>
      </div>
    </section>
  );
}
